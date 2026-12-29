// YALNIZCA TEST: Google, Anthropic, Pexels ve WhatsApp isteklerini sahte yanıtlarla karşılar. Üretimde yüklenmez.
import { appendFileSync } from 'node:fs';
const real = globalThis.fetch, json = (x, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { 'content-type': 'application/json' } }), log = (h, b) => process.env.TEST_LOG && appendFileSync(process.env.TEST_LOG, JSON.stringify({ h, b }) + '\n');
/** JSON şemasına uyan en küçük örneği üretir. */
function fill(s, root, k = '') { if (s.$ref) return fill(s.$ref.split('/').slice(1).reduce((a, x) => a[x], root), root, k); if (s.enum) return s.enum[0]; if (s.anyOf) return fill(s.anyOf[0], root, k); if (s.type === 'object') return Object.fromEntries(Object.entries(s.properties ?? {}).map(([n, v]) => [n, fill(v, root, n)])); if (s.type === 'array') return [0, 1, 2].map(() => fill(s.items, root, k)); if (s.type === 'integer' || s.type === 'number') return 6; if (s.type === 'null') return null; const c = { zemin: '#0d1216', murekkep: '#f3efe8', vurgu: '#d9854a', ikinci: '#6fa8a0', derin: '#080b0e', site: 'https://ornek.test', instagram: 'https://instagram.com/test' }; return c[k] ?? `Test ${k.replaceAll('_', ' ')}`; }
function sse(content, stop = 'end_turn') {
  const ev = [['message_start', { type: 'message_start', message: { id: 'msg_test', type: 'message', role: 'assistant', model: 'test', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } }]];
  content.forEach((c, i) => { ev.push(['content_block_start', { type: 'content_block_start', index: i, content_block: c.type === 'text' ? { type: 'text', text: '' } : c }]); if (c.type === 'text') ev.push(['content_block_delta', { type: 'content_block_delta', index: i, delta: { type: 'text_delta', text: c.text } }]); ev.push(['content_block_stop', { type: 'content_block_stop', index: i }]); });
  ev.push(['message_delta', { type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 9 } }], ['message_stop', { type: 'message_stop' }]);
  return new Response(ev.map(([e, d]) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`).join(''), { headers: { 'content-type': 'text/event-stream' } });
}
const place = (n, name, web) => ({ id: `test_${n}`, displayName: { text: name }, formattedAddress: 'Test Cad. 1, Çerkezköy', location: { latitude: 41.286, longitude: 28.001 }, rating: 4.6, userRatingCount: 90 + n, nationalPhoneNumber: `0532 000 00 0${n}`, googleMapsUri: 'https://maps.google.com/?cid=1', websiteUri: web, businessStatus: 'OPERATIONAL', photos: [] });
globalThis.fetch = async (u, o = {}) => {
  const url = String(u?.url ?? u), h = new URL(url).hostname, body = o.body ? String(o.body) : '';
  if (h === 'places.googleapis.com') { log(h, body); const key = new Headers(o.headers).get('x-goog-api-key'); return key === 'gecersiz' ? json({ error: { message: 'API key not valid. Please pass a valid API key.' } }, 400) : json({ places: [place(1, 'Deneme Otomotiv'), place(2, 'Sınama Galeri', 'https://www.instagram.com/sinama'), place(3, 'Prova Oto', 'http://127.0.0.1/')] }); }
  if (h === 'api.anthropic.com') { log(h, body); if (url.includes('/models/')) return json({ id: 'x', type: 'model' }); const b = JSON.parse(body); if (b.output_config?.format) return sse([{ type: 'text', text: JSON.stringify(fill(b.output_config.format.schema, b.output_config.format.schema)) }]); if (b.tools) return sse([{ type: 'text', text: 'Araştırma notu.' }]); return sse([{ type: 'text', text: 'Merhaba, bu bir deneme yanıtıdır. {demo}' }]); }
  if (h === 'api.pexels.com') return json({ photos: [] });
  if (h === 'graph.facebook.com') { log(h, body); return json({ messages: [{ id: 'wamid.test' }], display_phone_number: '1' }); }
  return real(u, o);
};
