// Evaluate JS inside the launcher on the TV via Chrome DevTools Protocol.
// Usage: node tools/cdp.mjs <port> '<expression>'   (expression may return a Promise)
const [port, expr] = process.argv.slice(2);
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
setTimeout(() => { console.log("TIMEOUT (app suspended?)"); process.exit(2); }, 8000);
await new Promise((r) => (ws.onopen = r));
const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
const r = res.result && res.result.result;
console.log(r && 'value' in r ? (typeof r.value === 'string' ? r.value : JSON.stringify(r.value, null, 1)) : JSON.stringify(res, null, 1));
ws.close(); process.exit(0);
