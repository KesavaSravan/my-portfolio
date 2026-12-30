import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

function localChatProxyPlugin() {
  return {
    name: 'local-chat-proxy',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      server.middlewares.use('/api/chat', async (req, res, next) => {
        if (req.method !== 'POST') {
          return next();
        }

        const apiKey = env.GROQ_API_KEY || env.VITE_GROQ_API_KEY;
        if (!apiKey) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: { message: 'GROQ_API_KEY is not set in .env' } }));
          return;
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', async () => {
          try {
            const parsed = JSON.parse(body || '{}');
            const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
              },
              body: JSON.stringify({
                model: 'openai/gpt-oss-120b',
                max_tokens: 512,
                messages: parsed.messages || [],
                tools: parsed.tools,
                tool_choice: parsed.tool_choice || 'auto',
              }),
            });
            const data = await upstream.text();
            res.statusCode = upstream.status;
            res.setHeader('Content-Type', 'application/json');
            res.end(data);
          } catch (err) {
            res.statusCode = 502;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: { message: err.message || 'Proxy error' } }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localChatProxyPlugin()],
})
