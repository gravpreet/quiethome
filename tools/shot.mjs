// Capture a screenshot of the launcher page via CDP. Usage: node tools/shot.mjs <port> <out.png>
import { writeFileSync } from 'node:fs';
const [port, out] = process.argv.slice(2);
const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json())[0];
const ws = new WebSocket(t.webSocketDebuggerUrl);
setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 15000);
await new Promise((r) => (ws.onopen = r));
ws.send(JSON.stringify({ id: 1, method: 'Page.captureScreenshot', params: {} }));
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id !== 1) return;
  if (d.result) { writeFileSync(out, Buffer.from(d.result.data, 'base64')); console.log('saved', out); } else console.log(JSON.stringify(d));
  process.exit(0); };
