# RoModel Cloud MCP Relay (Cloudflare Workers + Durable Objects)

Bridges **Claude (web/mobile)** and **ChatGPT** (which require a public `https://` Remote MCP URL) to **RoModel** running on your Android phone over Wi-Fi or 4G/5G.

## Deploy in 60 Seconds (Free Tier)

1. Install Wrangler or deploy directly from the Cloudflare Dashboard:
   ```bash
   cd cloudflare-mcp-relay
   npx wrangler login
   npx wrangler deploy
   ```
2. Cloudflare outputs your public Worker URL, e.g.:
   ```text
   https://romodel-mcp-relay.<your-subdomain>.workers.dev
   ```
3. Open **RoModel** on Android → tap the **MCP (Robot)** icon in the top bar → paste your Worker URL into **Cloud Relay URL** → tap **Connect Cloud**.
4. Tap **Copy Public URL** (looks like `https://romodel-mcp-relay.<your-subdomain>.workers.dev/mcp/A9X4K2`) and paste it into:
   * **Claude:** Settings → Connectors → Add custom connector
   * **ChatGPT:** Settings → Connectors / MCP → Add server
