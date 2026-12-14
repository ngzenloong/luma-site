import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { limits } from '../limits.ts';
import { LandingValidationError } from '../schema.ts';
import { snapshot, saveLanding } from '../local-store.ts';

const host = '127.0.0.1';
export function editorConfig(file: string, port = 6010) {
  return defineConfig({
    preview: { host, port, strictPort: true, cors: false },
    plugins: [
      {
        name: 'luma-local-editor',
        configurePreviewServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.url !== '/__luma/landing') return next();
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            const respond = (code: number, body: unknown) => {
              res.statusCode = code;
              res.end(JSON.stringify(body));
            };
            const authority = host + ':' + req.socket.localPort;
            if (
              req.headers.host !== authority ||
              req.socket.remoteAddress !== host ||
              req.socket.localAddress !== host
            )
              return respond(403, { error: 'Local requests only.' });
            try {
              if (req.method === 'GET') return respond(200, snapshot(file));
              if (req.method !== 'PUT') return respond(405, { error: 'Unsupported method.' });
              if (
                req.headers.origin !== 'http://' + authority ||
                req.headers['content-type'] !== 'application/json'
              )
                return respond(403, { error: 'Save from the local editor.' });
              let body = '';
              let bytes = 0;
              req.setEncoding('utf8');
              for await (const chunk of req) {
                bytes += Buffer.byteLength(chunk);
                if (bytes > limits.documentBytes)
                  return respond(413, { error: 'Content exceeds the document limit.' });
                body += chunk;
              }
              const input = JSON.parse(body);
              if (typeof input?.revision !== 'string' || !input.revision)
                return respond(400, { error: 'Open the local file before saving.' });
              const saved = saveLanding(file, input.revision, input.copy, input.recover === true);
              if (!saved)
                return respond(409, {
                  error:
                    'The file changed elsewhere. Download your draft, then reload before saving.',
                });
              respond(200, saved);
            } catch (error) {
              if (error instanceof SyntaxError || error instanceof LandingValidationError)
                return respond(400, { error: 'Content is invalid. Check the highlighted fields.' });
              respond(500, {
                error: 'Cannot access src/content/landing.json. Check the file and try again.',
              });
            }
          });
        },
      },
    ],
  });
}

export default editorConfig(resolve('src/content/landing.json'));
