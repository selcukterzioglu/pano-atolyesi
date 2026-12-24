// Kullanma kılavuzunun ekran görüntülerini üretir (docs/img). Brave ya da Chromium gerekir:
//   node tools/kilavuz-gorsel.mjs
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const kok = fileURLToPath(new URL('../', import.meta.url))
const port = 9371
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const tarayici = spawn(process.env.BROWSER_BIN || '/usr/bin/brave',
  ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'kilavuz-'))}`, 'about:blank'], { stdio: 'ignore' })

try {
  let sekme
  for (let i = 0; i < 50 && !sekme; i++) {
    await bekle(200)
    try { sekme = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page') } catch { /* açılıyor */ }
  }
  const ws = new WebSocket(sekme.webSocketDebuggerUrl)
  await new Promise((r) => { ws.onopen = r })
  let no = 0
  const bekleyen = new Map()
  ws.onmessage = (e) => { const m = JSON.parse(e.data); bekleyen.get(m.id)?.(m.result) }
  const gonder = (method, params = {}) => new Promise((r) => { bekleyen.set(++no, r); ws.send(JSON.stringify({ id: no, method, params })) })
  const js = async (expression) => (await gonder('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value

  const sayfa = pathToFileURL(kok + 'index.html').href
  const ac = async (ek = '') => {
    await gonder('Page.navigate', { url: 'about:blank' }); await bekle(300)
    await gonder('Page.navigate', { url: sayfa + ek }); await bekle(2000)
  }
  const cek = async (ad, kutu) => {
    const clip = kutu ? { ...kutu, scale: 1 } : undefined
    const { data } = await gonder('Page.captureScreenshot', clip ? { clip } : {})
    writeFileSync(`${kok}docs/img/${ad}.png`, Buffer.from(data, 'base64'))
  }
  const alan = (secici) => js(`(()=>{const r=document.querySelector('${secici}').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  const tikla = async (x, y) => {
    await gonder('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
    for (const type of ['mousePressed', 'mouseReleased']) await gonder('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
    await bekle(250)
  }
  // Pano koordinatını (622 x 740) ekrana çevirir
  const panoda = async (x, y) => { const k = await alan('#board'); return [k.x + x * k.width / 622, k.y + y * k.height / 740] }
  const numara = (liste) => js(`${JSON.stringify(liste)}.forEach(([n,x,y])=>{const d=document.createElement('div');d.textContent=n;
    d.style.cssText='position:fixed;z-index:999;width:30px;height:30px;border-radius:50%;background:#d9480f;border:2px solid #fff;color:#fff;font:700 15px/26px system-ui;text-align:center;left:'+(x-15)+'px;top:'+(y-15)+'px';
    document.body.appendChild(d)})`)

  await gonder('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
  await ac()
  await cek('karsilama')
  await js(`localStorage.setItem('tesisat-panosu-kilavuz-gizle','1')`)

  await ac('?demo')
  const pano = await alan('#boardShell')
  await cek('ek', { x: pano.x, y: pano.y + pano.height * 0.3, width: pano.width, height: pano.height * 0.7 })
  await numara([[1, 255, 91], [2, 484, 90], [3, 790, 90], [4, pano.x + 30, pano.y + 30], [5, 1146, 94], [6, 1058, 31]])
  await cek('genel')

  await ac('?demo')
  await js(`document.getElementById('powerBtn').click();document.querySelector('.device[data-kind="anahtar"] .device-hit').click()`)
  await bekle(1500)
  await cek('simulasyon', { x: 276, y: 64, width: 1164, height: 836 })

  await ac('?demo')
  await cek('palet', { x: 0, y: 64, width: 276, height: 836 })

  // Yarım kalmış bir kablo: anahtardan lambaya
  await ac()
  await js(`(()=>{const f=new File([JSON.stringify({project:{name:'Kablo çizimi',wires:[],components:[
    {id:'a',kind:'anahtar',x:241,y:455},{id:'l',kind:'lamba',x:521,y:330}]}})],'k.json');
    const t=new DataTransfer();t.items.add(f);const i=document.getElementById('fileInput');i.files=t.files;i.dispatchEvent(new Event('change'))})()`)
  await bekle(3500) // 'Proje yüklendi' bildirimi kaybolsun
  for (const nokta of [[275, 455], [381, 455], [381, 330]]) await tikla(...await panoda(...nokta))
  const [x, y] = await panoda(440, 330)
  await gonder('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await bekle(600)
  await cek('kablo', await alan('#boardShell'))

  await ac('?demo')
  await ac()
  await js(`(()=>{const s=document.getElementById('taskSelect');s.value='vaviyen';s.dispatchEvent(new Event('change'));document.getElementById('taskCheck').click()})()`)
  await bekle(800)
  await cek('gorev', { x: 1138, y: 64, width: 302, height: 560 })
  ws.close()
} finally {
  tarayici.kill()
}
