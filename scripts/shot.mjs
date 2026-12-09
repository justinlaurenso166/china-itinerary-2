// Screenshot helper: Chrome headless + CDP (tanpa dependency tambahan)
// Pemakaian: node scripts/shot.mjs <url> <out.png> <width> <height> [js] [delayMs]
import { spawn } from 'node:child_process'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [url, out, w = '1280', h = '900', js = '', delay = '1200'] = process.argv.slice(2)
const port = 9333 + Math.floor(Math.random() * 400)
const profile = process.env.SHOT_PROFILE || (await mkdtemp(join(tmpdir(), 'shot-')))
const chrome = spawn(
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${w},${h}`,
    'about:blank',
  ],
  { stdio: 'ignore' }
)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function endpoint() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`)
      const list = await r.json()
      const page = list.find((t) => t.type === 'page')
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl
    } catch {
      /* belum siap */
    }
    await sleep(200)
  }
  throw new Error('CDP tidak siap')
}

const ws = new WebSocket(await endpoint())
await new Promise((r) => (ws.onopen = r))

let id = 0
const pending = new Map()
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data)
  if (msg.method === 'Runtime.exceptionThrown') console.log('EXC:', msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text)
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') console.log('ERR:', JSON.stringify(msg.params.args.map((a) => a.value ?? a.description)))
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg)
    pending.delete(msg.id)
  }
}

function send(method, params = {}) {
  const n = ++id
  ws.send(JSON.stringify({ id: n, method, params }))
  return new Promise((resolve) => pending.set(n, resolve))
}

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', {
  width: Number(w),
  height: Number(h),
  deviceScaleFactor: 1,
  mobile: Number(w) < 700,
})
await send('Page.navigate', { url })
await sleep(Number(delay))
if (js) {
  const ev = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true })
  console.log('eval:', JSON.stringify(ev.result?.result?.value ?? ev.result?.exceptionDetails?.text ?? null))
  await sleep(900)
}
const shot = await send('Page.captureScreenshot', { format: 'png' })
await writeFile(out, Buffer.from(shot.result.data, 'base64'))
ws.close()
chrome.kill()
console.log('saved', out)
process.exit(0)