const PROTOCOL_VERSION = '2025-03-26';
const SERVER_INFO = { name: 'romodel-mcp', version: '1.3.0' };

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, Mcp-Session-Id, Accept',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id',
};

const EDGE_TOOLS = [
  { name: 'get_scene_info', description: 'Inspect the current RoModel 3D scene hierarchy, transforms, mesh counts, VFX emitters, and timeline state.', inputSchema: { type: 'object', properties: {} } },
  { name: 'add_object', description: 'Add a 3D primitive, light, camera, bone, or Roblox R6/R15 rig to the scene.', inputSchema: { type: 'object', properties: { type: { type: 'string' }, name: { type: 'string' }, parentId: { type: 'string' }, position: { type: 'array', items: { type: 'number' } }, rotationDeg: { type: 'array', items: { type: 'number' } }, scale: { type: 'array', items: { type: 'number' } } }, required: ['type'] } },
  { name: 'add_custom_part', description: 'Create a parametric custom 3D part.', inputSchema: { type: 'object', properties: { name: { type: 'string' }, shape: { type: 'string' }, width: { type: 'number' }, height: { type: 'number' }, depth: { type: 'number' }, segments: { type: 'integer' }, wallThickness: { type: 'number' } }, required: ['shape'] } },
  { name: 'add_vfx', description: 'Spawn a live 3D particle VFX emitter (fire, smoke, sparkle, explosion, or rain).', inputSchema: { type: 'object', properties: { preset: { type: 'string' }, position: { type: 'array', items: { type: 'number' } }, nodeId: { type: 'string' }, name: { type: 'string' } }, required: ['preset'] } },
  { name: 'manage_vfx', description: 'List, replay, pause/resume, remove, or clear active VFX emitters.', inputSchema: { type: 'object', properties: { action: { type: 'string' }, emitterId: { type: 'string' } }, required: ['action'] } },
  { name: 'select_node', description: 'Select a scene node by nodeId or name.', inputSchema: { type: 'object', properties: { nodeId: { type: 'string' }, name: { type: 'string' } } } },
  { name: 'transform_node', description: 'Set position, rotationDeg, and/or scale on a node.', inputSchema: { type: 'object', properties: { nodeId: { type: 'string' }, name: { type: 'string' }, position: { type: 'array', items: { type: 'number' } }, rotationDeg: { type: 'array', items: { type: 'number' } }, scale: { type: 'array', items: { type: 'number' } } } } },
  { name: 'set_material', description: 'Edit PBR material properties of a mesh node.', inputSchema: { type: 'object', properties: { nodeId: { type: 'string' }, name: { type: 'string' }, baseColor: { type: 'array', items: { type: 'number' } }, metallic: { type: 'number' }, roughness: { type: 'number' }, opacity: { type: 'number' }, emissiveColor: { type: 'array', items: { type: 'number' } }, emissiveStrength: { type: 'number' }, doubleSided: { type: 'boolean' } } } },
  { name: 'set_light', description: 'Edit a light node color, intensity, range, and shadow casting.', inputSchema: { type: 'object', properties: { nodeId: { type: 'string' }, name: { type: 'string' }, color: { type: 'array', items: { type: 'number' } }, intensity: { type: 'number' }, range: { type: 'number' }, castShadows: { type: 'boolean' } } } },
  { name: 'run_mesh_op', description: 'Run a modeling operation on a mesh node.', inputSchema: { type: 'object', properties: { nodeId: { type: 'string' }, name: { type: 'string' }, operation: { type: 'string' } }, required: ['operation'] } },
  { name: 'duplicate_node', description: 'Duplicate a node (and its children).', inputSchema: { type: 'object', properties: { nodeId: { type: 'string' }, name: { type: 'string' } } } },
  { name: 'delete_node', description: 'Delete a node (and its children) from the scene.', inputSchema: { type: 'object', properties: { nodeId: { type: 'string' }, name: { type: 'string' } } } },
  { name: 'set_environment', description: 'Apply a studio lighting & post-processing preset.', inputSchema: { type: 'object', properties: { preset: { type: 'string' } }, required: ['preset'] } },
  { name: 'animation_keyframe', description: 'Insert or delete a keyframe for a node at a frame.', inputSchema: { type: 'object', properties: { action: { type: 'string' }, nodeId: { type: 'string' }, name: { type: 'string' }, frame: { type: 'number' } } } },
  { name: 'animation_control', description: 'Seek frame, change FPS, toggle Auto-Key, or play/pause timeline.', inputSchema: { type: 'object', properties: { frame: { type: 'number' }, fps: { type: 'integer' }, autoKey: { type: 'boolean' }, playback: { type: 'string' } } } },
  { name: 'export_scene', description: 'Export the scene to OBJ, STL, GLB, RBXMX, or RBXM.', inputSchema: { type: 'object', properties: { format: { type: 'string' } }, required: ['format'] } },
];

function jsonResponse(obj, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
      ...extraHeaders,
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
        protocol: PROTOCOL_VERSION,
        usage: {
          phoneWebSocket: 'wss://<host>/ws/<SESSION_CODE>',
          aiClientMcp: 'https://<host>/mcp/<SESSION_CODE>',
        },
      });
    }

    if (path.startsWith('/ws/')) {
      const sessionId = sanitizeSessionId(path.slice(4));
      if (!sessionId) {
        return jsonResponse({ error: 'Invalid session code (4-32 alphanumeric chars).' }, 400);
      }
      const id = env.MCP_SESSIONS.idFromName(sessionId);
      const stub = env.MCP_SESSIONS.get(id);
      return stub.fetch(request);
    }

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
    const sessionCode = path.startsWith('/mcp/') ? path.slice(5).toUpperCase() : '';
    const sessionHeaders = sessionCode ? { 'Mcp-Session-Id': sessionCode } : {};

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

    // 2. DELETE /mcp/<SESSION_CODE> — MCP session close
    if (request.method === 'DELETE' && path.startsWith('/mcp/')) {
      return new Response(null, { status: 200, headers: { ...CORS_HEADERS, ...sessionHeaders } });
    }

    // 3. GET /mcp/<SESSION_CODE> — per MCP 2025-03-26 spec, return 405 for SSE stream probes
    if (request.method === 'GET' && path.startsWith('/mcp/')) {
      const accept = (request.headers.get('Accept') || '').toLowerCase();
      if (accept.includes('text/event-stream')) {
        return new Response('SSE stream not enabled on GET; use POST for JSON-RPC.', {
          status: 405,
          headers: { Allow: 'POST, DELETE, OPTIONS', ...CORS_HEADERS },
        });
      }
      return jsonResponse({
        status: this.phoneSocket ? 'connected' : 'waiting_for_phone',
        sessionCode,
        connectedAt: this.connectedAt,
        protocol: PROTOCOL_VERSION,
      }, 200, sessionHeaders);
    }

    // 4. POST /mcp/<SESSION_CODE> — MCP Streamable HTTP JSON-RPC 2.0
    if (request.method === 'POST' && path.startsWith('/mcp/')) {
      const bodyText = await request.text();
      if (!bodyText || !bodyText.trim()) {
        return jsonResponse(
          { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Empty JSON-RPC body' } },
          400,
          sessionHeaders
        );
      }

      let parsed = null;
      try {
        parsed = JSON.parse(bodyText);
      } catch {
        return jsonResponse(
          { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Invalid JSON' } },
          400,
          sessionHeaders
        );
      }

      // Handle notifications (no id) immediately with 202 Accepted
      const hasId = parsed && parsed.id !== undefined && parsed.id !== null;
      if (!hasId) {
        return new Response(null, { status: 202, headers: { ...CORS_HEADERS, ...sessionHeaders } });
      }

      const method = parsed.method || '';

      // Always answer initialize / ping / tools/list at the edge so Claude & ChatGPT
      // can connect and discover all 16 tools even before the phone opens a project.
      if (method === 'initialize') {
        return jsonResponse({
          jsonrpc: '2.0',
          id: parsed.id,
          result: {
            protocolVersion: PROTOCOL_VERSION,
            capabilities: { tools: { listChanged: false } },
            serverInfo: SERVER_INFO,
          },
        }, 200, sessionHeaders);
      }

      if (method === 'ping') {
        return jsonResponse({ jsonrpc: '2.0', id: parsed.id, result: {} }, 200, sessionHeaders);
      }

      if (method === 'tools/list' && !this.phoneSocket) {
        return jsonResponse({
          jsonrpc: '2.0',
          id: parsed.id,
          result: { tools: EDGE_TOOLS },
        }, 200, sessionHeaders);
      }

      // If phone isn't connected when an actual tool is called, return a clean MCP tool error
      if (!this.phoneSocket) {
        return jsonResponse({
          jsonrpc: '2.0',
          id: parsed.id,
          result: {
            content: [
              {
                type: 'text',
                text: 'RoModel is not currently connected to this session. Open your project in RoModel on Android, tap the Robot (MCP) icon, and turn Cloud AI Link ON.',
              },
            ],
            isError: true,
          },
        }, 200, sessionHeaders);
      }

      const relayId = crypto.randomUUID();
      try {
        const reply = await this.forwardToPhone(relayId, bodyText, 25_000);
        if (reply.status === 202 || !reply.body) {
          return new Response(null, { status: 202, headers: { ...CORS_HEADERS, ...sessionHeaders } });
        }
        return new Response(reply.body, {
          status: reply.status || 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            ...CORS_HEADERS,
            ...sessionHeaders,
          },
        });
      } catch (err) {
        return jsonResponse({
          jsonrpc: '2.0',
          id: parsed.id,
          result: {
            content: [{ type: 'text', text: err?.message || 'Timed out waiting for RoModel on Android.' }],
            isError: true,
          },
        }, 200, sessionHeaders);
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
