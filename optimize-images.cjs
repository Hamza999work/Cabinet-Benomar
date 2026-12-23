const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = __dirname;
const config = JSON.parse(fs.readFileSync(path.join(root, 'data', 'site-config.json'), 'utf8').replace(/^\uFEFF/, ''));
const basePath = `/${String(config.basePath || '').replace(/^\/+|\/+$/g, '')}`.replace(/^\/$/, '');
const port = 9234;
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = path.join(os.tmpdir(), 'benomar-image-encode');
const browser = spawn(chromePath, [`--headless=new`, '--no-sandbox', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore', windowsHide: true });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function getPage() {
  for (let i = 0; i < 60; i++) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = pages.find(item => item.type === 'page');
      if (page) return page;
    } catch {}
    await pause(200);
  }
  throw new Error('Chrome DevTools did not start');
}

async function run() {
  const target = await getPage();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  const waiting = new Map();
  let nextId = 0;
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  ws.onmessage = event => {
    const message = JSON.parse(event.data);
    const pending = waiting.get(message.id);
    if (pending) {
      waiting.delete(message.id);
      message.error ? pending.reject(new Error(message.error.message)) : pending.resolve(message.result);
    }
  };
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    waiting.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  await call('Page.enable');
  await call('Runtime.enable');
  await call('Page.navigate', { url: `http://127.0.0.1:8765${basePath}/fr/` });
  await pause(350);

  const images = [
    ['cabinet-bureau.jpeg', 'cabinet-bureau-640.webp', 0.74, 640],
    ['cabinet-reunion.jpeg', 'cabinet-reunion-640.webp', 0.78, 640],
    ['samir-benomar.jpeg', 'samir-benomar-720.webp', 0.8, 720],
    ['yousra-benomar.jpeg', 'yousra-benomar-720.webp', 0.78, 720],
    ['logo-benomar.jpeg', 'logo-benomar-500.webp', 0.85, 500]
  ];
  for (const [source, output, quality, maxWidth] of images) {
    const expression = `(async()=>{const img=new Image();img.src='${basePath}/assets/${source}';await img.decode();const scale=Math.min(1,${maxWidth}/img.naturalWidth);const canvas=document.createElement('canvas');canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',${quality}));const reader=new FileReader();return await new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)})})()`;
    const result = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    const url = result.result.value;
    if (!url.startsWith('data:image/webp;base64,')) throw new Error(`WebP encoding failed for ${source}`);
    const bytes = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
    fs.writeFileSync(path.join(root, 'assets', output), bytes);
    console.log(`${source}: ${fs.statSync(path.join(root, 'assets', source)).size} -> ${bytes.length} bytes`);
  }
  ws.close();
  browser.kill();
}

run().catch(error => {
  console.error(error);
  browser.kill();
  process.exitCode = 1;
});
