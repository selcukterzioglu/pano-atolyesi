// Bağımsız sürüm: web dosyaları başlatıcının içine gömülür, Windows ve Linux programı derlenip
// dagitim/ altında zip yapılır. Go ve python3 gerekir:  node tools/paketle.mjs
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const yol = (p) => fileURLToPath(new URL(p, import.meta.url))
const kok = yol('../')
const baslatici = yol('../baslatici')
const hedef = yol('../dagitim/Pano Atölyesi')
const surum = readFileSync(yol('../VERSION'), 'utf8').trim()

rmSync(`${baslatici}/web`, { recursive: true, force: true })
mkdirSync(`${baslatici}/web/assets`, { recursive: true })
for (const ad of ['index.html', 'styles.css', 'depo.js', 'sim.js', 'tasks.js', 'route.js', 'export.js', 'app.js']) {
  cpSync(`${kok}${ad}`, `${baslatici}/web/${ad}`)
}
cpSync(`${kok}assets`, `${baslatici}/web/assets`, { recursive: true })
execFileSync('go', ['test', './...'], { cwd: baslatici, stdio: 'inherit' })

// Yalnız programlar yenilenir; denemeden kalan .veri klasörü silinmez ve zip'e girmez
mkdirSync(hedef, { recursive: true })
const dosyalar = ['Pano Atölyesi.exe', 'Pano Atölyesi (Linux).com', 'OKU BENİ.txt', 'LICENSE']
cpSync(`${kok}LICENSE`, `${hedef}/LICENSE`)
for (const [GOOS, ad, ek] of [['windows', dosyalar[0], ' -H=windowsgui'], ['linux', dosyalar[1], '']]) {
  rmSync(`${hedef}/${ad}`, { force: true })
  execFileSync('go', ['build', '-trimpath', '-ldflags', `-s -w${ek}`, '-o', `${hedef}/${ad}`, '.'],
    { cwd: baslatici, stdio: 'inherit', env: { ...process.env, GOOS, GOARCH: 'amd64', CGO_ENABLED: '0' } })
}

writeFileSync(`${hedef}/${dosyalar[2]}`, `PANO ATÖLYESİ ${surum}

Kurulum ve internet gerekmez. Klasörü USB belleğe de kopyalayabilirsiniz.

Windows : "Pano Atölyesi.exe" dosyasına çift tıklayın.
          "Windows bilgisayarınızı korudu" uyarısı çıkarsa: Ek bilgi > Yine de çalıştır.
Linux   : "Pano Atölyesi (Linux).com" dosyasına çift tıklayın. Açılmazsa bu klasörde
          uçbirim açıp ./"Pano Atölyesi (Linux).com" yazın.

Program kendi penceresinde açılır; bilgisayardaki Edge, Chrome, Chromium ya da Brave
kullanılır. Hiçbiri yoksa varsayılan tarayıcıda açılır. Pencereyi kapatınca program da kapanır.

Taslaklar ve tamamlanan görevler bu klasördeki gizli ".veri" klasöründedir.
Yeni sürüme geçerken o klasörü silmeyin.
`)

const zip = yol(`../dagitim/Pano-Atolyesi-${surum}.zip`)
execFileSync('python3', ['-I', '-c', `
import sys, zipfile
zipyol, klasor, *adlar = sys.argv[1:]
with zipfile.ZipFile(zipyol, 'w', zipfile.ZIP_DEFLATED) as z:
    for ad in adlar:
        bilgi = zipfile.ZipInfo.from_file(f'{klasor}/{ad}', f'Pano Atölyesi/{ad}')
        bilgi.compress_type = zipfile.ZIP_DEFLATED
        bilgi.external_attr = (0o100755 if ad.endswith(('.exe', '.com')) else 0o100644) << 16
        z.writestr(bilgi, open(f'{klasor}/{ad}', 'rb').read())
`, zip, hedef, ...dosyalar], { stdio: 'inherit' })
console.log(zip)
