// Pano görselini üretir: çıplak ahşap + delikler. Kullanım: node tools/pano-uret.mjs
// Delik listesi değişirse app.js içindeki HOLES de aynı olmalı.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { withBrowser } from "./tarayici.mjs";

const COLUMNS = [71, 191, 311, 431, 551]; // eşit aralıklı, orta sütun panonun ortası
const [FAR_LEFT, LEFT, CENTER, RIGHT, FAR_RIGHT] = COLUMNS;
const BUAT_ROWS = [80, 330, 580];
const KASA_ROWS = [205, 455];

const HOLES = [
  ...BUAT_ROWS.map((y) => [CENTER, y, 44]),
  ...KASA_ROWS.flatMap((y) => [FAR_LEFT, LEFT, RIGHT, FAR_RIGHT].map((x) => [x, y, 29])),
  ...BUAT_ROWS.flatMap((y) => [FAR_LEFT, FAR_RIGHT].map((x) => [x, y, 10])), // alıcılar
  [CENTER, 675, 10], [CENTER, 712, 10] // enerji girişi
];

const root = fileURLToPath(new URL("..", import.meta.url));
const wood = "data:image/webp;base64," + readFileSync(root + "assets/ahsap-zemin.webp").toString("base64");

const image = await withBrowser((run) => run(`(async () => {
  const img = new Image(); img.src = ${JSON.stringify(wood)}; await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.width; canvas.height = img.height;
  const context = canvas.getContext("2d");
  context.drawImage(img, 0, 0);
  context.scale(img.width / 622, img.height / 740);
  for (const [x, y, r] of ${JSON.stringify(HOLES)}) {
    const circle = (cx, cy, radius, fill) => {
      context.beginPath(); context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.fillStyle = fill; context.fill();
    };
    const halo = context.createRadialGradient(x, y + 1, r * 0.9, x, y + 1, r + 5);
    halo.addColorStop(0, "rgba(45,22,4,.45)"); halo.addColorStop(1, "rgba(45,22,4,0)");
    circle(x, y + 1, r + 5, halo);
    circle(x, y + 0.9, r, "rgba(255,226,170,.5)"); // alt kenarda ışık
    const depth = context.createRadialGradient(x, y + r * 0.2, 0, x, y, r);
    depth.addColorStop(0, "#14100b"); depth.addColorStop(0.7, "#0d0a07"); depth.addColorStop(1, "#2a1a0c");
    circle(x, y, r, depth);
  }
  return canvas.toDataURL("image/webp", 0.92);
})()`));

const base64 = image.split(",")[1];
writeFileSync(root + "assets/pano-temiz.webp", Buffer.from(base64, "base64"));
writeFileSync(root + "assets/pano-temiz-data.js",
  "/* assets/pano-temiz.webp kopyası: file:// altında PNG çıktısı alabilmek için gömülü. */\n" +
  `globalThis.PANO_BOARD_IMAGE = "data:image/webp;base64,${base64}";\n`);
console.log(`${HOLES.length} delik çizildi.`);
