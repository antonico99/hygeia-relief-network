'use strict';
/**
 * Serves the web app and passes its calls to the Fabric network.
 * DEMO ONLY: this process holds every user's key, so whoever opens the page can act as anyone.
 * It therefore listens on this machine only and refuses requests from other sites.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const PORT = Number(process.env.PORT || 8080);
const simulator = process.argv.includes('--simulator');
const WEB = path.join(__dirname, '../web');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
let net = null; let verify = null;
if (!simulator) { const f = require('./fabric'); net = new f.FabricNetwork(); verify = f.firstBrokenFabric; }

const api = {
  submit: (b) => net.submit(b.user, b.channel, b.fn, b.args, b.transient),
  evaluate: (b) => net.evaluate(b.user, b.channel, b.fn, b.args),
  blocks: (b) => net.blocks(b.channel),
  verify: async (b) => ({ broken: verify(await net.blocks(b.channel)) }),
  status: () => net.status(),
  node: (b) => net.setNode(b.id, b.up),
};

http.createServer(async (req, res) => {
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(body); };
  if (![`localhost:${PORT}`, `127.0.0.1:${PORT}`].includes(req.headers.host)) return send(403, '{"error":"Open this on localhost"}');
  const url = new URL(req.url, 'http://localhost').pathname;
  if (req.method === 'POST' && url.startsWith('/api/')) {
    const fn = net && Object.prototype.hasOwnProperty.call(api, url.slice(5)) ? api[url.slice(5)] : null;
    if (!fn) return send(404, '{"error":"Not available"}');
    if (req.headers['x-hygeia'] !== '1') return send(403, '{"error":"Refused"}');
    try {
      let raw = '';
      for await (const c of req) { raw += c; if (raw.length > 100000) return send(413, '{"error":"Too large"}'); }
      return send(200, JSON.stringify({ result: (await fn(JSON.parse(raw || '{}'))) ?? null }));
    } catch (e) { return send(400, JSON.stringify({ error: e.message })); }
  }
  const file = { '/': 'index.html', '/engine.js': 'engine.js' }[url];
  if (url === '/mode.js') return send(200, `globalThis.HYGEIA_LIVE=${!simulator};`, TYPES['.js']);
  if (req.method !== 'GET' || !file) return send(404, 'Not found', 'text/plain');
  return send(200, fs.readFileSync(path.join(WEB, file)), TYPES[path.extname(file)]);
}).listen(PORT, '127.0.0.1', () => console.log(`  Hygeia is at http://localhost:${PORT} (${simulator ? 'simulator' : 'live Fabric network'})`));
