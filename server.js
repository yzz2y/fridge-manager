// 로컬 실행용 서버
//  - 개발: `npm run dev:api` (3001) + `npm run dev` (Vite가 /api를 3001로 넘김)
//  - 빌드 확인: `npm start` → dist/ 화면 + /api 를 한 포트에서 제공
// 배포(Vercel)에서는 이 파일 대신 api/ 폴더의 함수가 쓰인다. 처리 로직은 api/_lib/handlers.js로 같다.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const envFile = path.join(dir, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !line.trim().startsWith('#') && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const { config, gemini, send } = await import('./api/_lib/handlers.js');

const DIST = path.join(dir, 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/api/config') return config(req, res);
  if (url === '/api/gemini') {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    try { req.body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { req.body = {}; }
    return gemini(req, res);
  }
  if (req.method === 'GET' && fs.existsSync(DIST)) {
    let file = path.normalize(path.join(DIST, url === '/' ? 'index.html' : url));
    if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html');
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    return fs.createReadStream(file).pipe(res);
  }
  send(res, 404, { error: 'not found' });
}).listen(Number(process.env.PORT || 3001), '127.0.0.1', () => {
  console.log(`냉장고 매니저 서버 → http://localhost:${process.env.PORT || 3001}`);
});
