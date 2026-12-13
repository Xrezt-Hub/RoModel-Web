const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, Mcp-Session-Id',
};

function jsonResponse(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

function sanitizeSessionId(raw) {
  const cleaned = (raw || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (cleaned.length < 4 || cleaned.length > 32) return null;
  return cleaned;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (path === '/' || path === '/health') {
      return jsonResponse({
        status: 'ok',
        service: 'romodel-mcp-relay',
        protocol: '2025-03-26',
        usage: {
          phoneWebSocket: 'wss://<host>/ws/<SESSION_CODE>',
          aiClientMcp: 'https://<host>/mcp/<SESSION_CODE>',
        },
      });
    }

    // Phone outbound WebSocket connection: /ws/<SESSION_CODE>
    if (path.startsWith('/ws/')) {
      const sessionId = sanitizeSessionId(path.slice(4));
      if (!sessionId) {
        return jsonResponse({ error: 'Invalid session code (4-32 alphanumeric chars).' }, 400);
      }
      const id = env.MCP_SESSIONS.idFromName(sessionId);
      const stub = env.MCP_SESSIONS.get(id);
      return stub.fetch(request);
    }

    // Claude / ChatGPT Remote MCP endpoint: /mcp/<SESSION_CODE>
    if (path.startsWith('/mcp/')) {
      const sessionId = sanitizeSessionId(path.slice(5));
      if (!sessionId) {
        return jsonResponse({ error: 'Invalid session code.' }, 400);
      }
      const id = env.MCP_SESSIONS.idFromName(sessionId);
      const stub = env.MCP_SESSIONS.get(id);
      return stub.fetch(request);
    }

    return jsonResponse({ error: 'Not found. Use /mcp/<SESSION_CODE> or /ws/<SESSION_CODE>.' }, 404);
  },
};

export class McpSessionDurableObject {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.phoneSocket = null;
    this.pending = new Map();
    this.connectedAt = null;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '');

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // 1. Phone WebSocket upgrade
    if (path.startsWith('/ws/')) {
      const upgrade = request.headers.get('Upgrade') || '';
      if (upgrade.toLowerCase() !== 'websocket') {
        return jsonResponse({ error: 'Expected WebSocket upgrade.' }, 426);
      }

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);

      server.accept();

      // Replace any stale phone socket
      if (this.phoneSocket) {
        try {
          this.phoneSocket.close(1000, 'Replaced by new RoModel connection');
        } catch {}
      }
      this.phoneSocket = server;
      this.connectedAt = new Date().toISOString();

      server.addEventListener('message', (event) => {
        this.handlePhoneMessage(event.data);
      });

      const cleanup = () => {
        if (this.phoneSocket === server) {
          this.phoneSocket = null;
          this.connectedAt = null;
        }
        for (const [relayId, entry] of this.pending.entries()) {
          clearTimeout(entry.timer);
          entry.reject(new Error('RoModel phone disconnected'));
          this.pending.delete(relayId);
        }
      };

      server.addEventListener('close', cleanup);
      server.addEventListener('error', cleanup);

      return new Response(null, { status: 101, webSocket: client });
    }

    // 2. GET /mcp/<SESSION_CODE> — status probe for AI clients
    if (request.method === 'GET' && path.startsWith('/mcp/')) {
      return jsonResponse({
        status: this.phoneSocket ? 'connected' : 'waiting_for_phone',
        connectedAt: this.connectedAt,
        protocol: '2025-03-26',
      });
    }

    // 3. POST /mcp/<SESSION_CODE> — MCP Streamable HTTP JSON-RPC 2.0
    if (request.method === 'POST' && path.startsWith('/mcp/')) {
      const bodyText = await request.text();
      if (!bodyText || !bodyText.trim()) {
        return jsonResponse(
          { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Empty JSON-RPC body' } },
          400
        );
      }

      if (!this.phoneSocket) {
        let reqId = null;
        try {
          const parsed = JSON.parse(bodyText);
          if (parsed && parsed.id !== undefined) reqId = parsed.id;
        } catch {}
        return jsonResponse(
          {
            jsonrpc: '2.0',
            id: reqId,
            error: {
              code: -32000,
              message: 'RoModel is not connected to this session. Open RoModel on Android and enable Cloud MCP Relay.',
            },
          },
          503
        );
      }

      const relayId = crypto.randomUUID();
      try {
        const reply = await this.forwardToPhone(relayId, bodyText, 25_000);
        if (reply.status === 202 || !reply.body) {
          return new Response(null, { status: 202, headers: CORS_HEADERS });
        }
        return new Response(reply.body, {
          status: reply.status || 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            ...CORS_HEADERS,
          },
        });
      } catch (err) {
        return jsonResponse(
          {
            jsonrpc: '2.0',
            id: null,
            error: { code: -32001, message: err?.message || 'Relay timeout waiting for RoModel' },
          },
          504
        );
      }
    }

    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  handlePhoneMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw));
    } catch {
      return;
    }

    if (msg.type === 'ping') {
      try {
        this.phoneSocket?.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
      } catch {}
      return;
    }

    if (msg.relayId && this.pending.has(msg.relayId)) {
      const entry = this.pending.get(msg.relayId);
      clearTimeout(entry.timer);
      this.pending.delete(msg.relayId);
      entry.resolve({
        status: typeof msg.status === 'number' ? msg.status : 200,
        body: typeof msg.body === 'string' ? msg.body : '',
      });
    }
  }

  forwardToPhone(relayId, bodyText, timeoutMs) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(relayId);
        reject(new Error('Timed out waiting for RoModel phone response'));
      }, timeoutMs);

      this.pending.set(relayId, { resolve, reject, timer });

      try {
        this.phoneSocket.send(JSON.stringify({ relayId, body: bodyText }));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(relayId);
        reject(err);
      }
    });
  }
}
