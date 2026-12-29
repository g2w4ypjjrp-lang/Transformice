// Yerel Supabase bileşenlerini tek adreste (54321) toplar; üretimde bu işi Supabase yapar.
import http from 'node:http';
const map = { '/auth/v1': 54331, '/rest/v1': 54332, '/storage/v1': 54333 };
http.createServer((req, res) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, prefer, x-client-info, x-upsert, accept-profile, content-profile, x-supabase-api-version, range', 'access-control-allow-methods': '*, PATCH, DELETE, PUT', 'access-control-expose-headers': '*' };
  if (req.method === 'OPTIONS') return res.writeHead(204, cors).end();
  const p = Object.keys(map).find((k) => req.url.startsWith(k));
  if (!p) return res.writeHead(404, cors).end();
  const up = http.request({ host: '127.0.0.1', port: map[p], method: req.method, path: req.url.slice(p.length) || '/', headers: { ...req.headers, authorization: req.headers.authorization ?? `Bearer ${req.headers.apikey}` } }, (r) => {
    const h = Object.fromEntries(Object.entries(r.headers).filter(([k]) => !k.startsWith('access-control')));
    res.writeHead(r.statusCode, { ...h, ...cors }); r.pipe(res);
  });
  up.on('error', () => res.writeHead(502, cors).end());
  req.pipe(up);
}).listen(54321, '127.0.0.1');
