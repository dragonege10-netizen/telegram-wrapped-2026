import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Connect } from 'vite';
import react from '@vitejs/plugin-react';

const SHARE_DIR = path.resolve(__dirname, '.wrapped-shares');
const STANDALONE_TEMPLATE = path.resolve(__dirname, 'dist', 'standalone.html');

function attachShareMiddleware(middlewares: Connect.Server) {
  middlewares.use('/api/share-template', (req: IncomingMessage, res: ServerResponse, next) => {
    if (req.method === 'GET' && fs.existsSync(STANDALONE_TEMPLATE)) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.statusCode = 200;
      res.end(fs.readFileSync(STANDALONE_TEMPLATE, 'utf8'));
      return;
    }
    next();
  });

  middlewares.use('/api/share', (req: IncomingMessage, res: ServerResponse, next) => {
    const reqPath = (req.url || '/').split('?')[0];

    if (req.method === 'POST' && (reqPath === '/' || reqPath === '')) {
      const chunks: Buffer[] = [];
      let totalBytes = 0;
      req.on('data', (chunk: Buffer) => {
        totalBytes += chunk.length;
        if (totalBytes <= 2 * 1024 * 1024) {
          chunks.push(chunk);
        }
      });
      req.on('end', () => {
        try {
          if (totalBytes > 2 * 1024 * 1024) {
            res.statusCode = 413;
            res.end(JSON.stringify({ error: 'Payload too large' }));
            return;
          }
          const raw = Buffer.concat(chunks).toString('utf8');
          const parsed = JSON.parse(raw);
          if (!parsed || typeof parsed.totalMessages !== 'number') {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Invalid wrapped payload' }));
            return;
          }
          fs.mkdirSync(SHARE_DIR, { recursive: true });
          const id = crypto.randomBytes(4).toString('hex');
          fs.writeFileSync(path.join(SHARE_DIR, `${id}.json`), raw, 'utf8');
          res.setHeader('Content-Type', 'application/json');
          res.statusCode = 200;
          res.end(JSON.stringify({ id }));
        } catch {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'Invalid JSON' }));
        }
      });
      return;
    }

    if (req.method === 'GET' && reqPath.length > 1) {
      const id = reqPath.replace(/^\/+/, '').replace(/[^a-zA-Z0-9_-]/g, '');
      const filePath = path.join(SHARE_DIR, `${id}.json`);
      if (!id || !fs.existsSync(filePath)) {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: 'Not found' }));
        return;
      }
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.statusCode = 200;
      res.end(fs.readFileSync(filePath, 'utf8'));
      return;
    }

    next();
  });
}

const PRODUCTION_CSP =
  "default-src 'self' data: blob: 'unsafe-inline'; connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; font-src 'self' https://fonts.gstatic.com data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob:; media-src 'self' blob: data:; script-src 'self' 'unsafe-inline' blob:; worker-src 'self' blob: data:;";

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'telegram-wrapped-local-share',
      configureServer(server) {
        attachShareMiddleware(server.middlewares);
      },
      configurePreviewServer(server) {
        attachShareMiddleware(server.middlewares);
      },
      transformIndexHtml(html, ctx) {
        if (ctx.server) return html;
        return html.replace(
          '<meta charset="UTF-8" />',
          `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />`
        );
      },
    },
  ],
  server: {
    port: 5173,
    host: true,
    allowedHosts: true,
  },
  preview: {
    port: 4173,
    host: true,
    allowedHosts: true,
  },
});
