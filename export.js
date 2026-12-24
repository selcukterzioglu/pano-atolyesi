/* Tesisat Panosu — panoyu PNG / yazdırma için tek bir görüntüye çizer. */
(() => {
  "use strict";

  const SCALE = 2;
  const HEADER = 56;

  function loadImage(source) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Görsel yüklenemedi"));
      image.src = source;
    });
  }

  // Gömülü pano görseli yalnızca ilk çıktıda yüklenir.
  function loadBoardImage() {
    if (globalThis.PANO_BOARD_IMAGE) return loadImage(globalThis.PANO_BOARD_IMAGE);
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "assets/pano-temiz-data.js";
      script.onload = () => loadImage(globalThis.PANO_BOARD_IMAGE).then(resolve, reject);
      script.onerror = () => reject(new Error("Pano görseli bulunamadı"));
      document.head.appendChild(script);
    });
  }

  function loadSymbol(symbolId) {
    const serializer = new XMLSerializer();
    const serialize = (parent) => Array.from(parent.children, (node) => serializer.serializeToString(node)).join("");
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240">' +
      `<defs>${serialize(document.querySelector(".svg-sprite defs"))}</defs>` +
      `${serialize(document.getElementById(symbolId))}</svg>`;
    return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
  }

  const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function drawText(context, text, box, background, color) {
    context.fillStyle = background;
    context.fillRect(box.x, box.y, box.w, box.h);
    context.fillStyle = color;
    context.fillText(text, box.x + box.w / 2, box.y + box.h / 2 + 0.5);
  }

  async function render({ title, subtitle, width, height, devices, wires, drawWire }) {
    const board = await loadBoardImage();
    const symbols = new Map();
    await Promise.all([...new Set(devices.map((device) => device.symbol))]
      .map(async (symbol) => symbols.set(symbol, await loadSymbol(symbol))));
    if (document.fonts) await document.fonts.ready;

    const canvas = document.createElement("canvas");
    canvas.width = width * SCALE;
    canvas.height = (height + HEADER) * SCALE;
    const context = canvas.getContext("2d");
    context.scale(SCALE, SCALE);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height + HEADER);
    context.fillStyle = "#1b170e";
    context.textBaseline = "middle";
    context.font = '700 20px "Manrope", sans-serif';
    context.fillText(title, 14, 21, width - 28);
    context.font = '400 11px "IBM Plex Mono", monospace';
    context.fillText(subtitle, 14, 42, width - 28);

    context.translate(0, HEADER);
    context.drawImage(board, 0, 0, width, height);
    wires.forEach((wire) => drawWire(context, wire));
    devices.forEach((device) => {
      context.drawImage(symbols.get(device.symbol), device.x - device.size / 2, device.y - device.size / 2, device.size, device.size);
    });

    context.textAlign = "center";
    context.font = '500 9px "IBM Plex Mono", monospace';
    const taken = devices.map((device) => ({
      x: device.x - device.size / 2, y: device.y - device.size / 2, w: device.size, h: device.size
    }));
    devices.forEach((device) => {
      device.terminals.forEach((terminal) => {
        context.beginPath();
        context.arc(terminal.x, terminal.y, 3.5, 0, Math.PI * 2);
        context.fillStyle = "#231f18";
        context.fill();
        context.lineWidth = 1;
        context.strokeStyle = "#fff7e6";
        context.stroke();
        if (!terminal.mark) return;
        const w = context.measureText(terminal.mark).width + 4;
        const box = { x: terminal.x + terminal.dx * 11 - w / 2, y: terminal.y + terminal.dy * 11 - 5.5, w, h: 11 };
        drawText(context, terminal.mark, box, "rgba(255,248,233,0.92)", "#1b170e");
        taken.push(box);
      });
    });

    // Etiket: alt, üst, sağ, sol sırasıyla boş ve pano içinde kalan ilk yer.
    context.font = '400 11px "IBM Plex Mono", monospace';
    devices.filter((device) => device.label).forEach((device) => {
      const w = context.measureText(device.label).width + 10;
      const h = 17;
      const half = device.size / 2;
      const places = [
        { x: device.x - w / 2, y: device.y + half + 6 },
        { x: device.x - w / 2, y: device.y - half - 6 - h },
        { x: device.x + half + 14, y: device.y - h / 2 },
        { x: device.x - half - 14 - w, y: device.y - h / 2 }
      ].map((place) => ({ ...place, w, h }));
      const fits = (box) => box.x >= 0 && box.y >= 0 && box.x + box.w <= width && box.y + box.h <= height;
      const box = places.find((place) => fits(place) && !taken.some((other) => overlaps(place, other))) ||
        places.find(fits) || places[0];
      taken.push(box);
      drawText(context, device.label, box, "rgba(22,19,14,0.85)", "#fff7e7");
    });

    return canvas;
  }

  globalThis.PanoExport = { render };
})();
