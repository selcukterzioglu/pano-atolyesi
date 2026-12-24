/* Tesisat Panosu — tek sayfalık, bağımlılıksız elektrik tesisatı taslağı */
(() => {
  "use strict";

  const BOARD_W = 622;
  const BOARD_H = 740;
  const STORAGE_KEY = "tesisat-panosu-v1";
  const PREVIOUS_KEY = "tesisat-panosu-onceki";
  const ORTHO_KEY = "tesisat-panosu-dik";
  const CORNER_RADIUS = 12;
  const TASK_KEY = "tesisat-panosu-gorevler";
  const HISTORY_LIMIT = 80;
  const SNAP_PAD = 12;

  const COMPONENTS = {
    buton: { name: "Buton", symbol: "sym-buton", size: 76, group: "switches" },
    zil: { name: "Zil", symbol: "sym-zil", size: 80, group: "loads" },
    anahtar: { name: "Adi anahtar", symbol: "sym-anahtar", size: 76, group: "switches" },
    komitator: { name: "Komütatör anahtar", symbol: "sym-komitator", size: 76, group: "switches" },
    vaviyen: { name: "Vaviyen anahtar", symbol: "sym-vaviyen", size: 76, group: "switches" },
    ara: { name: "Ara vaviyen", symbol: "sym-ara", size: 76, group: "switches" },
    lamba: { name: "Lamba", symbol: "sym-lamba", size: 80, group: "loads" },
    lamba12: { name: "Lamba 12V", symbol: "sym-lamba12", size: 72, group: "loads" },
    kapi: { name: "Kapı otomatiği", symbol: "sym-kapi", size: 76, group: "loads" },
    priz: { name: "Priz", symbol: "sym-priz", size: 78, group: "loads" },
    buat: { name: "Buat", symbol: "sym-buat", size: 112 },
    kasa: { name: "Kasa", symbol: "sym-kasa", size: 80 },
    enerji: { name: "220V kaynak", boardLabel: "220V", symbol: "sym-enerji", size: 68, group: "sources" },
    sigorta: { name: "Sigorta", symbol: "sym-sigorta", size: 70 },
    enerji12: { name: "12V kaynak", boardLabel: "12V", symbol: "sym-enerji12", size: 68, group: "sources" },
    ek: { name: "Ek noktası", boardLabel: "Ek", symbol: "sym-ek", size: 30, group: "connection" }
  };

  // Paletteki bölümler ve sıraları. Grubu olmayan elemanlar (buat, kasa, sigorta)
  // yalnızca eski kayıtlar açılsın diye tanımlıdır.
  const PALETTE = {
    loads: ["zil", "lamba", "lamba12", "kapi", "priz"],
    switches: ["anahtar", "komitator", "vaviyen", "ara", "buton"],
    sources: ["enerji", "enerji12"],
    connection: ["ek"]
  };

  /* Elemanların kablo bağlantı noktaları; x/y, ikon kutusuna göre 0-1 arasıdır. */
  const TERMINAL_LAYOUTS = {
    buton: [
      { id: "sol", label: "Sol", x: 0.05, y: 0.5 },
      { id: "sag", label: "Sağ", x: 0.95, y: 0.5 }
    ],
    zil: [
      { id: "sol", label: "Sol", x: 0.05, y: 0.5 },
      { id: "sag", label: "Sağ", x: 0.95, y: 0.5 }
    ],
    anahtar: [
      { id: "sol", label: "Sol", x: 0.05, y: 0.5 },
      { id: "sag", label: "Sağ", x: 0.95, y: 0.5 }
    ],
    komitator: [
      { id: "sol", label: "Ortak (L)", mark: "L", x: 0.05, y: 0.5 },
      { id: "sag", label: "1", mark: "1", x: 0.95, y: 0.5 },
      { id: "alt", label: "2", mark: "2", x: 0.5, y: 0.95 }
    ],
    vaviyen: [
      { id: "sol", label: "Ortak (L)", mark: "L", x: 0.05, y: 0.5 },
      { id: "sag", label: "1", mark: "1", x: 0.95, y: 0.5 },
      { id: "alt", label: "2", mark: "2", x: 0.5, y: 0.95 }
    ],
    lamba: [
      { id: "sol", label: "Sol", x: 0.05, y: 0.5 },
      { id: "sag", label: "Sağ", x: 0.95, y: 0.5 }
    ],
    lamba12: [
      { id: "sol", label: "Sol", x: 0.05, y: 0.5 },
      { id: "sag", label: "Sağ", x: 0.95, y: 0.5 }
    ],
    kapi: [
      { id: "sol", label: "Sol", x: 0.05, y: 0.5 },
      { id: "sag", label: "Sağ", x: 0.95, y: 0.5 }
    ],
    priz: [
      { id: "sol", label: "Faz (L)", mark: "L", x: 0.05, y: 0.5 },
      { id: "sag", label: "Nötr (N)", mark: "N", x: 0.95, y: 0.5 },
      { id: "alt", label: "Toprak (PE)", mark: "PE", x: 0.5, y: 0.95 }
    ],
    buat: [
      { id: "ust", label: "Üst", x: 0.5, y: 0.05 },
      { id: "sag", label: "Sağ", x: 0.95, y: 0.5 },
      { id: "alt", label: "Alt", x: 0.5, y: 0.95 },
      { id: "sol", label: "Sol", x: 0.05, y: 0.5 }
    ],
    kasa: [
      { id: "sol", label: "Sol", x: 0.05, y: 0.5 },
      { id: "sag", label: "Sağ", x: 0.95, y: 0.5 }
    ],
    enerji: [
      { id: "sol", label: "Faz (L)", mark: "L", x: 0.05, y: 0.5 },
      { id: "sag", label: "Nötr (N)", mark: "N", x: 0.95, y: 0.5 },
      { id: "alt", label: "Toprak (PE)", mark: "PE", x: 0.5, y: 0.95 }
    ],
    ara: [
      { id: "g1", label: "Giriş 1", mark: "1", x: 0.05, y: 0.3 },
      { id: "g2", label: "Giriş 2", mark: "2", x: 0.05, y: 0.7 },
      { id: "c1", label: "Çıkış 3", mark: "3", x: 0.95, y: 0.3 },
      { id: "c2", label: "Çıkış 4", mark: "4", x: 0.95, y: 0.7 }
    ],
    sigorta: [
      { id: "sol", label: "Giriş", x: 0.05, y: 0.5 },
      { id: "sag", label: "Çıkış", x: 0.95, y: 0.5 }
    ],
    enerji12: [
      { id: "sol", label: "Artı (+)", mark: "+", x: 0.05, y: 0.5 },
      { id: "sag", label: "Eksi (−)", mark: "−", x: 0.95, y: 0.5 }
    ],
    ek: [{ id: "o", label: "Ek", x: 0.5, y: 0.5 }]
  };

  const TERMINAL_SNAP = 26;
  const INTERSECTION_SNAP = 48;

  const COLORS = {
    brown: { name: "Kahverengi", role: "Faz", code: "L", value: "#5f341d" },
    black: { name: "Siyah", role: "Serbest", code: "—", value: "#24231f" },
    blue: { name: "Mavi", role: "Nötr", code: "N", value: "#2a6dca" },
    pe: {
      name: "Sarı-yeşil",
      role: "Toprak",
      code: "PE",
      value: "#d8d63a",
      pattern: "#48a64b",
      gradient: "linear-gradient(135deg, #d8d63a 0 46%, #48a64b 46% 100%)"
    },
    red: { name: "Kırmızı", role: "Serbest", code: "—", value: "#d34b3a" },
    gray: { name: "Gri", role: "Serbest", code: "—", value: "#7f7b73" },
    orange: { name: "Turuncu", role: "Serbest", code: "—", value: "#dd8730" },
    white: { name: "Beyaz", role: "Serbest", code: "—", value: "#e9e1d0" }
  };

  const COLOR_ORDER = ["brown", "black", "blue", "pe", "red", "gray", "orange", "white"];
  const DEFAULT_SETTINGS = { tool: "wire", color: "brown", width: 5 };

  /* Pano deliklerinin konumları; tools/pano-uret.mjs içindeki listeyle aynı olmalı. */
  const HOLES = [
    // Buatlar (orta sütun)
    ...[80, 330, 580].map((y) => ({ x: 311, y, r: 44 })),
    // Kasalar: iki yanda ikişer, eşit aralıklı
    ...[205, 455].flatMap((y) => [101, 241, 381, 521].map((x) => ({ x, y, r: 29 }))),
    // Alıcı çıkışları
    ...[80, 330, 580].flatMap((y) => [101, 521].map((x) => ({ x, y, r: 10 }))),
    // Enerji girişi
    { x: 311, y: 675, r: 10 },
    { x: 311, y: 712, r: 10 }
  ];

  const dom = {};
  let state = null;
  let settings = { ...DEFAULT_SETTINGS };
  let selectedId = null;
  let selectedWireId = null;
  let armedKind = null;
  let initialSource = "new";
  let history = [];
  let historyIndex = 0;
  let activeWire = null;
  let activeWireBefore = null;
  let activeWirePointerId = null;
  let wireRenderFrame = 0;
  let widthEditBefore = null;
  let simulating = false;
  const switchPositions = new Map();
  let pressedButtonId = null;
  let taskProgress = { selected: "", done: [] };
  let checkedSnapshot = null;
  let ortho = true;
  let deviceDrag = null;
  let wireDrag = null;
  let paletteDrag = null;
  let toastTimer = 0;
  let saveTimer = 0;
  let suppressPaletteClickUntil = 0;
  let fitFrame = 0;
  let intersectionCache = null;

  const GUIDE_KEY = "tesisat-panosu-kilavuz-gizle";

  // Betik gövdenin sonunda; DOM hazır olduğu için ilk boyamadan önce kurulum yapılır.
  init();

  function init() {
    cacheDom();
    buildPalette();
    buildSwatches();
    bindUi();
    buildTasks();
    loadInitialState();
    dom.restoreBtn.hidden = !readStorage(PREVIOUS_KEY);

    setProjectNameInUi();
    syncSettingsUi();
    renderAll();
    resetHistory();
    updateHistoryUi();
    fitBoard();

    requestAnimationFrame(() => {
      fitBoard();
      if (initialSource === "new") {
        setSaveState("idle", "Yeni taslak");
      } else {
        setSaveState("saved", "Örnek düzen");
      }
    });

    if ("ResizeObserver" in window) {
      const stageObserver = new ResizeObserver(scheduleFit);
      stageObserver.observe(dom.stageBody);
      const previewObserver = new ResizeObserver(() => renderPreview());
      previewObserver.observe(dom.wirePreview);
    } else {
      window.addEventListener("resize", scheduleFit);
    }

    window.addEventListener("beforeunload", () => {
      if (saveTimer) writeStorage();
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => layoutLabels());
    }

    showWelcome();
  }

  // "Bir daha gösterme" işaretlenene kadar her açılışta gelir.
  function showWelcome() {
    const dialog = document.getElementById("welcome");
    const hide = document.getElementById("welcomeHide");
    if (localStorage.getItem(GUIDE_KEY) || typeof dialog.showModal !== "function") return;
    hide.addEventListener("change", () => {
      if (hide.checked) localStorage.setItem(GUIDE_KEY, "1");
      else localStorage.removeItem(GUIDE_KEY);
    });
    dialog.showModal();
  }

  function cacheDom() {
    [
      "projectName", "saveState", "saveText", "undoBtn", "redoBtn", "loadBtn", "saveBtn",
      "fileInput", "loadsPalette", "switchesPalette", "sourcesPalette", "connectionPalette", "wireTool", "selectTool", "stageMeta",
      "stageBody", "boardShell", "board", "wireLayer", "snapHint", "componentLayer",
      "placementBanner", "placementName", "colorName", "widthRange", "widthValue",
      "swatchGrid", "wirePreview", "previewCanvas", "selectionSection", "selectionDivider", "selectionHint",
      "boardEmpty", "scopeNote", "scopeNoteText", "selectionIcon", "selectionName", "deleteSelected",
      "demoBtn", "orthoToggle", "pngBtn", "printBtn", "printSheet", "restoreBtn", "clearBtn", "toast", "powerBtn", "powerText", "simSection", "simList",
      "taskCount", "taskSelect", "taskDetail", "taskText", "taskParts", "taskCheck", "taskResult",
      "paletteGhost", "paletteScroll"
    ].forEach((id) => {
      dom[id] = document.getElementById(id);
    });
  }

  /* ---------- Başlangıç verisi ---------- */

  function blankState() {
    return { name: "Yeni pano", components: [], wires: [] };
  }

  function createDemoState() {
    const components = [
      { id: uid(), kind: "enerji", x: 311, y: 675 },
      { id: uid(), kind: "anahtar", x: 241, y: 455 },
      { id: uid(), kind: "lamba", x: 101, y: 330 },
      { id: uid(), kind: "lamba", x: 521, y: 330 },
      { id: uid(), kind: "ek", x: 311, y: 330 }, // anahtarlanmış faz eki (orta buat)
      { id: uid(), kind: "ek", x: 311, y: 580 } // nötr eki (alt buat)
    ];

    const [enerji, anahtar, sol, sag, fazEki, notrEki] = components;
    // Uçtan uca dik açılı kablo; via ara köşelerdir.
    const link = ([from, fromId], [to, toId], via, color) => {
      const [start, end] = [terminalPoint(from, fromId), terminalPoint(to, toId)];
      return {
        id: uid(),
        color,
        width: 5,
        ortho: true,
        points: [[start.x, start.y], ...via(start, end), [end.x, end.y]].map((point) => point.map(round1)),
        from: { componentId: from.id, terminalId: fromId },
        to: { componentId: to.id, terminalId: toId }
      };
    };

    const wires = [
      // Faz: enerji L -> anahtar
      link([enerji, "sol"], [anahtar, "sol"], (a, b) => [[180, a.y], [180, b.y]], "brown"),
      // Anahtarlanmış faz: anahtar -> ek -> iki lamba (paralel)
      link([anahtar, "sag"], [fazEki, "o"], (a, b) => [[b.x, a.y]], "black"),
      link([fazEki, "o"], [sol, "sag"], () => [], "black"),
      link([fazEki, "o"], [sag, "sol"], () => [], "black"),
      // Nötr: enerji N -> ek -> iki lamba
      link([enerji, "sag"], [notrEki, "o"], (a, b) => [[360, a.y], [360, b.y]], "blue"),
      link([notrEki, "o"], [sol, "sol"], (a, b) => [[40, a.y], [40, b.y]], "blue"),
      link([notrEki, "o"], [sag, "sag"], (a, b) => [[590, a.y], [590, b.y]], "blue")
    ];

    return { name: "Örnek aydınlatma", components, wires };
  }

  // Açılışta pano boş gelir; önceki çalışma ayrı anahtarda saklanır.
  function loadInitialState() {
    const stored = readStorage(STORAGE_KEY);
    if (stored && (stored.state.components.length || stored.state.wires.length)) {
      try {
        localStorage.setItem(PREVIOUS_KEY, localStorage.getItem(STORAGE_KEY));
      } catch (error) {
        /* Yedeklenemezse asıl kayıt ilk değişikliğe kadar yerinde kalır. */
      }
    }

    settings = { ...DEFAULT_SETTINGS };
    if (new URLSearchParams(window.location.search).has("demo")) {
      state = createDemoState();
      initialSource = "demo";
      return;
    }
    state = blankState();
  }

  function readStorage(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return normalizePayload(JSON.parse(raw));
    } catch (error) {
      return null;
    }
  }

  function restorePrevious() {
    const previous = readStorage(PREVIOUS_KEY);
    if (!previous) {
      toast("Getirilecek bir çalışma yok.");
      return;
    }
    cancelPlacement();
    cancelPointerGestures();
    const before = snapshot();
    state.name = previous.state.name;
    state.components = previous.state.components;
    state.wires = previous.state.wires;
    selectedId = null;
    selectedWireId = null;
    setProjectNameInUi();
    commit(before);
    renderAll();
    toast("Son çalışma getirildi. Geri alabilirsin.");
  }

  // Görev seçiliyken hazır çözüm yüklenemez.
  function updateDemoUi() {
    const task = currentTask();
    dom.demoBtn.disabled = simulating || Boolean(task);
    dom.demoBtn.title = task ? "Görev seçiliyken kapalıdır." : "";
  }

  function writeStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(buildPayload()));
      return true;
    } catch (error) {
      return false;
    }
  }

  function buildPayload() {
    return {
      app: "tesisat-panosu",
      version: 1,
      project: {
        name: state.name,
        components: state.components,
        wires: state.wires
      },
      settings: {
        tool: settings.tool,
        color: settings.color,
        width: settings.width
      }
    };
  }

  function normalizePayload(raw) {
    if (!raw || typeof raw !== "object") throw new Error("Geçersiz pano verisi");
    const project = raw.project && typeof raw.project === "object" ? raw.project : raw;
    const hasProjectArrays = Boolean(
      (raw.project && typeof raw.project === "object" &&
        (Array.isArray(raw.project.components) || Array.isArray(raw.project.wires))) ||
      Array.isArray(raw.components) || Array.isArray(raw.wires)
    );
    if (!hasProjectArrays) throw new Error("Geçersiz pano verisi");

    const name = typeof project.name === "string" && project.name.trim()
      ? project.name.trim().slice(0, 64)
      : "Yeni pano";

    const rawComponents = Array.isArray(project.components) ? project.components : [];
    const rawWires = Array.isArray(project.wires) ? project.wires : [];
    const usedIds = new Set();

    const components = [];
    rawComponents.forEach((component) => {
      if (!component || !COMPONENTS[component.kind]) return;
      const x = Number(component.x);
      const y = Number(component.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      let id = typeof component.id === "string" && component.id ? component.id : uid();
      if (usedIds.has(id)) id = uid();
      usedIds.add(id);
      components.push({
        id,
        kind: component.kind,
        x: clamp(x, 0, BOARD_W),
        y: clamp(y, 0, BOARD_H)
      });
    });

    const wires = [];
    rawWires.forEach((wire) => {
      if (!wire || !Array.isArray(wire.points)) return;
      const points = wire.points
        .map((point) => {
          if (Array.isArray(point)) return [Number(point[0]), Number(point[1])];
          if (point && typeof point === "object") return [Number(point.x), Number(point.y)];
          return [NaN, NaN];
        })
        .filter((point) => Number.isFinite(point[0]) && Number.isFinite(point[1]))
        .map((point) => [clamp(point[0], 0, BOARD_W), clamp(point[1], 0, BOARD_H)]);

      if (points.length < 2) return;

      let id = typeof wire.id === "string" && wire.id ? wire.id : uid();
      if (usedIds.has(id)) id = uid();
      usedIds.add(id);

      wires.push({
        id,
        color: COLORS[wire.color] ? wire.color : "brown",
        width: clamp(Math.round(Number(wire.width) || 5), 1, 12),
        points,
        ortho: wire.ortho === true,
        from: normalizeLink(wire.from, points[0], components),
        to: normalizeLink(wire.to, points[points.length - 1], components)
      });
      reanchor(wires[wires.length - 1], components);
    });

    const rawSettings = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
    const normalizedSettings = {
      tool: rawSettings.tool === "select" ? "select" : "wire",
      color: COLORS[rawSettings.color] ? rawSettings.color : "brown",
      width: clamp(Math.round(Number(rawSettings.width) || 5), 1, 12)
    };

    return {
      state: { name, components, wires },
      settings: normalizedSettings
    };
  }

  // link === undefined: bağlantı bilgisi olmayan eski kayıt. null: bilerek boşta.
  function normalizeLink(link, point, components) {
    if (link === undefined) {
      const near = nearestTerminal(point[0], point[1], null, components);
      return near && near.distance <= 1.5 ? linkTo(near) : null;
    }
    if (!link) return null;
    const component = components.find((item) => item.id === link.componentId);
    return component && terminalPoint(component, link.terminalId)
      ? { componentId: component.id, terminalId: link.terminalId }
      : null;
  }

  function reanchor(wire, components) {
    const offset = (link, point) => {
      if (!link) return [0, 0];
      const terminal = terminalPoint(components.find((item) => item.id === link.componentId), link.terminalId);
      return [round1(terminal.x) - point[0], round1(terminal.y) - point[1]];
    };
    const start = offset(wire.from, wire.points[0]);
    const end = offset(wire.to, wire.points[wire.points.length - 1]);
    if (Math.hypot(...start) < 0.2 && Math.hypot(...end) < 0.2) return;
    if (wire.ortho) {
      wire.points = PanoRoute.tidy(PanoRoute.shift(wire.points, start, end)).map((point) => point.map(round1));
      return;
    }
    const last = wire.points.length - 1;
    wire.points[0] = [wire.points[0][0] + start[0], wire.points[0][1] + start[1]].map(round1);
    wire.points[last] = [wire.points[last][0] + end[0], wire.points[last][1] + end[1]].map(round1);
  }

  function linkTo(terminal) {
    return { componentId: terminal.componentId, terminalId: terminal.id };
  }

  /* ---------- Arayüz kurulumu ---------- */

  function buildPalette() {
    Object.entries(PALETTE).forEach(([group, kinds]) => {
      kinds.forEach((kind) => dom[`${group}Palette`].appendChild(createPaletteItem(kind)));
    });
  }

  function createPaletteItem(kind) {
    const meta = COMPONENTS[kind];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "palette-item";
    button.dataset.kind = kind;
    const volts = PanoSim.RATINGS[kind] ? `${PanoSim.RATINGS[kind]}V` : "";
    button.title = `${meta.name}${volts && !meta.name.includes(volts) ? ` (${volts})` : ""} — sürükle veya tıklayıp panoya yerleştir`;
    button.setAttribute("aria-label", `${meta.name}${volts && !meta.name.includes(volts) ? `, ${volts}` : ""} ekle`);
    button.innerHTML = `
      <span class="palette-art" aria-hidden="true">
        <svg viewBox="0 0 120 120" focusable="false"><use href="#${meta.symbol}"></use></svg>
      </span>
      <span class="palette-name">${meta.boardLabel && meta.group === "sources" ? meta.boardLabel : meta.name}</span>
      ${volts && !meta.name.includes(volts) ? `<span class="palette-volts">${volts}</span>` : ""}
    `;
    button.addEventListener("pointerdown", (event) => onPalettePointerDown(event, kind));
    button.addEventListener("click", (event) => {
      if (event.detail !== 0 && Date.now() < suppressPaletteClickUntil) {
        suppressPaletteClickUntil = 0;
        return;
      }
      togglePlacement(kind);
    });
    return button;
  }

  function buildSwatches() {
    COLOR_ORDER.forEach((colorId) => {
      const color = COLORS[colorId];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "swatch";
      button.dataset.color = colorId;
      button.style.setProperty("--swatch", color.gradient || color.value);
      button.title = `${color.name} · ${color.role}`;
      button.setAttribute("aria-label", `${color.name}, ${color.role}`);
      button.setAttribute("aria-pressed", "false");
      const roleText = color.code === "—" ? color.role : `${color.code} · ${color.role}`;
      button.innerHTML = `
        <span class="swatch-dot" aria-hidden="true"></span>
        <span class="swatch-copy">
          <span class="swatch-name">${color.name}</span>
          <span class="swatch-role">${roleText}</span>
        </span>
      `;
      button.addEventListener("click", () => setColor(colorId));
      dom.swatchGrid.appendChild(button);
    });
  }

  function bindUi() {
    dom.wireTool.addEventListener("click", () => setTool("wire"));
    dom.selectTool.addEventListener("click", () => setTool("select"));
    dom.undoBtn.addEventListener("click", undo);
    dom.redoBtn.addEventListener("click", redo);
    dom.loadBtn.addEventListener("click", () => dom.fileInput.click());
    dom.saveBtn.addEventListener("click", downloadProject);
    dom.fileInput.addEventListener("change", onFileSelected);
    dom.deleteSelected.addEventListener("click", deleteSelected);
    dom.clearBtn.addEventListener("click", clearBoard);
    dom.demoBtn.addEventListener("click", loadDemo);
    dom.restoreBtn.addEventListener("click", restorePrevious);
    dom.pngBtn.addEventListener("click", downloadImage);
    try {
      ortho = localStorage.getItem(ORTHO_KEY) !== "0";
    } catch (error) {
      /* Kayıt okunamazsa dik açı açık kalır. */
    }
    dom.orthoToggle.checked = ortho;
    dom.orthoToggle.addEventListener("change", () => {
      ortho = dom.orthoToggle.checked;
      try {
        localStorage.setItem(ORTHO_KEY, ortho ? "1" : "0");
      } catch (error) {
        toast("Tercih kaydedilemedi.");
      }
    });
    dom.printBtn.addEventListener("click", printBoard);
    dom.widthRange.addEventListener("input", (event) => setWidth(event.target.value));
    ["change", "pointerup", "pointercancel", "blur"].forEach((type) => {
      dom.widthRange.addEventListener(type, commitWidthEdit);
    });
    dom.projectName.addEventListener("input", onProjectNameInput);
    dom.projectName.addEventListener("blur", normalizeProjectName);
    dom.projectName.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        dom.projectName.blur();
      }
    });

    dom.powerBtn.addEventListener("click", () => setSimulating(!simulating));
    dom.componentLayer.addEventListener("click", onSimClick);
    dom.componentLayer.addEventListener("pointerdown", onSimPointerDown);
    dom.componentLayer.addEventListener("keydown", onSimButtonKey);
    dom.componentLayer.addEventListener("keyup", onSimButtonKey);
    window.addEventListener("pointerup", releaseButton);
    window.addEventListener("pointercancel", releaseButton);
    window.addEventListener("blur", releaseButton);
    dom.board.addEventListener("pointerdown", onBoardPointerDown);
    dom.board.addEventListener("pointermove", onBoardPointerMove);
    dom.board.addEventListener("pointerleave", () => dom.board.classList.remove("wire-hover"));
    document.addEventListener("pointerdown", onDocumentPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", () => {
      activeWirePointerId = null;
      cancelDragGestures();
    });
  }

  /* ---------- Proje adı ve ayarlar ---------- */

  function onProjectNameInput() {
    const value = dom.projectName.value.trim();
    state.name = value || "Yeni pano";
    updateTitle();
    scheduleAutosave();
  }

  function normalizeProjectName() {
    const value = dom.projectName.value.trim();
    state.name = value || "Yeni pano";
    dom.projectName.value = state.name;
    updateTitle();
    scheduleAutosave();
  }

  function setProjectNameInUi() {
    dom.projectName.value = state.name;
    updateTitle();
  }

  function updateTitle() {
    document.title = `${state.name || "Yeni pano"} — Tesisat Panosu`;
  }

  function setTool(tool) {
    if (tool !== "wire" && tool !== "select") return;
    if (settings.tool === tool) {
      updateToolUi();
      return;
    }
    settings.tool = tool;
    cancelActiveWire();
    if (tool === "wire") setSelected(null);
    dom.board.classList.remove("wire-hover");
    cancelPlacement();
    updateToolUi();
    persistSilently();
  }

  function updateToolUi() {
    dom.wireTool.setAttribute("aria-pressed", String(settings.tool === "wire"));
    dom.selectTool.setAttribute("aria-pressed", String(settings.tool === "select"));
    dom.board.dataset.tool = settings.tool;
  }

  function setColor(colorId) {
    if (!COLORS[colorId]) return;
    const wire = getSelectedWire();
    const before = wire ? snapshot() : null;
    settings.color = colorId;
    if (wire) wire.color = colorId;
    renderColorUi();
    renderPreview();
    if (wire) {
      const changed = commit(before);
      if (changed) renderAll(); else updateSelectionUi();
    } else {
      persistSilently();
    }
  }

  function renderColorUi() {
    const color = COLORS[settings.color];
    dom.swatchGrid.querySelectorAll(".swatch").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.color === settings.color));
    });
    dom.colorName.textContent = color.name;
  }

  function setWidth(value) {
    const next = clamp(Math.round(Number(value) || 5), 1, 12);
    if (settings.width === next) {
      renderWidthUi();
      return;
    }
    const wire = getSelectedWire();
    if (wire && widthEditBefore === null) widthEditBefore = snapshot();
    settings.width = next;
    if (wire) wire.width = next;
    renderWidthUi();
    if (wire) {
      renderWires();
      updateSelectionUi();
    } else {
      persistSilently();
    }
  }

  // Sürgü bırakılınca, sürükleme boyunca yapılan değişiklik tek kayıt olur.
  function commitWidthEdit() {
    if (widthEditBefore === null) return;
    const before = widthEditBefore;
    widthEditBefore = null;
    if (commit(before)) renderAll();
  }

  function renderWidthUi() {
    dom.widthRange.value = String(settings.width);
    dom.widthValue.textContent = `${settings.width} px`;
    const fill = ((settings.width - 1) / 11) * 100;
    dom.widthRange.style.setProperty("--fill", `${fill}%`);
    renderPreview();
  }

  function syncSettingsUi() {
    updateToolUi();
    renderColorUi();
    renderWidthUi();
  }

  function persistSilently() {
    writeStorage();
  }

  function scheduleAutosave() {
    setSaveState("saving", "Kaydediliyor…");
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      saveTimer = 0;
      if (writeStorage()) {
        setSaveState("saved", "Taslak kaydedildi");
      } else {
        setSaveState("error", "Kayıt yapılamadı");
      }
    }, 320);
  }

  function setSaveState(stateName, text) {
    dom.saveState.dataset.state = stateName;
    dom.saveText.textContent = text;
  }

  /* ---------- Eleman yerleştirme ---------- */

  function togglePlacement(kind) {
    if (armedKind === kind) {
      cancelPlacement();
      return;
    }
    armPlacement(kind);
  }

  function armPlacement(kind) {
    if (!COMPONENTS[kind]) return;
    armedKind = kind;
    document.querySelectorAll(".palette-item").forEach((item) => {
      item.classList.toggle("active", item.dataset.kind === kind);
    });
    dom.placementName.textContent = COMPONENTS[kind].name;
    dom.placementBanner.hidden = false;
    dom.board.classList.add("placing");
    dom.stageBody.classList.add("has-placement");
    updateEmptyHint();
  }

  function cancelPlacement() {
    if (!armedKind) return;
    armedKind = null;
    document.querySelectorAll(".palette-item.active").forEach((item) => item.classList.remove("active"));
    dom.placementBanner.hidden = true;
    dom.board.classList.remove("placing");
    dom.stageBody.classList.remove("has-placement");
    hideSnap();
    updateEmptyHint();
  }

  function onBoardPointerDown(event) {
    if (simulating) return;
    if (event.button !== undefined && event.button !== 0 && event.pointerType === "mouse") return;
    if (activeWire) {
      event.preventDefault();
      activeWirePointerId = event.pointerId;
      activeWire.cursor = clampPoint(pointFromEvent(event));
      return;
    }
    if (deviceDrag || wireDrag || paletteDrag) return;

    const terminalElement = event.target.closest ? event.target.closest(".terminal") : null;
    if (terminalElement) {
      startWireFromTerminal(event, terminalElement);
      return;
    }

    if (armedKind) {
      event.preventDefault();
      const point = pointFromEvent(event);
      placeArmed(point.x, point.y);
      return;
    }

    if (settings.tool === "wire") {
      // Elemanın gövdesinden tutulursa taşınır; boş yerden tutulursa kablo çizilir.
      const body = event.target.closest ? event.target.closest(".device-hit") : null;
      if (body) {
        const element = body.closest(".device");
        const component = state.components.find((item) => item.id === element.dataset.id);
        if (!component) return;
        event.preventDefault();
        setSelected(null);
        startDeviceDrag(event, component, element);
        return;
      }
      const point = pointFromEvent(event);
      const near = nearestTerminal(point.x, point.y);
      if (near) {
        startWire(event, near, linkTo(near));
        return;
      }
      const hit = findWireHit(point.x, point.y);
      if (hit) startWireDrag(event, hit, true);
      else toast("Kabloyu bir bağlantı noktasından ya da başka bir kablonun üzerinden başlat.");
      return;
    }

    const device = event.target.closest ? event.target.closest(".device") : null;
    if (device) {
      const component = state.components.find((item) => item.id === device.dataset.id);
      if (!component) return;
      event.preventDefault();
      setSelected(component.id);
      startDeviceDrag(event, component, device);
    } else {
      const point = pointFromEvent(event);
      const wire = hitTestWire(point.x, point.y);
      if (wire) {
        setSelectedWire(wire.id);
        const hit = findWireHit(point.x, point.y);
        if (hit) startWireDrag(event, hit, false);
      } else {
        setSelected(null);
      }
    }
  }

  function onDocumentPointerDown(event) {
    if (!activeWire) return;
    if (event.target.closest && event.target.closest("#board")) return;
    abandonWire();
  }

  function onBoardPointerMove(event) {
    if (simulating || activeWire || deviceDrag || wireDrag || paletteDrag) {
      dom.board.classList.remove("wire-hover");
      return;
    }
    if (event.target.closest && event.target.closest(".device")) {
      dom.board.classList.remove("wire-hover");
      return;
    }
    const point = pointFromEvent(event);
    const overTerminal = settings.tool === "wire" && nearestTerminal(point.x, point.y);
    dom.board.classList.toggle("wire-hover", !overTerminal && Boolean(findWireHit(point.x, point.y)));
  }

  function startWireFromTerminal(event, terminalElement) {
    const deviceElement = terminalElement.closest(".device");
    if (!deviceElement) return;
    const component = state.components.find((item) => item.id === deviceElement.dataset.id);
    if (!component) return;
    const terminal = terminalPoint(component, terminalElement.dataset.terminal);
    if (!terminal) return;

    event.preventDefault();
    cancelPlacement();
    if (settings.tool !== "wire") setTool("wire");
    setSelected(null);
    startWire(event, terminal, { componentId: component.id, terminalId: terminal.id });
  }

  function placeArmed(x, y) {
    const kind = armedKind;
    if (!kind) return;
    if (kind === "ek" && !boxAt(x, y)) {
      toast(EK_RULE);
      return;
    }

    const before = snapshot();
    const component = createComponent(kind, x, y);
    state.components.push(component);
    if (kind === "ek") joinWiresAt(component);
    cancelPlacement();

    selectedWireId = null;
    if (settings.tool === "select") selectedId = component.id;
    commit(before);
    renderAll();

    const element = dom.componentLayer.querySelector(`[data-id="${cssEscape(component.id)}"]`);
    if (element) {
      element.classList.add("just-added");
      element.addEventListener("animationend", () => element.classList.remove("just-added"), { once: true });
    }
  }

  function createComponent(kind, x, y) {
    const snap = findSnap(kind, x, y);
    return {
      id: uid(),
      kind,
      x: snap ? snap.x : clamp(x, 0, BOARD_W),
      y: snap ? snap.y : clamp(y, 0, BOARD_H)
    };
  }

  function addComponentAt(kind, x, y) {
    if (kind === "ek" && !boxAt(x, y)) {
      toast(EK_RULE);
      return;
    }
    const before = snapshot();
    const component = createComponent(kind, x, y);
    state.components.push(component);
    if (kind === "ek") joinWiresAt(component);

    selectedWireId = null;
    if (settings.tool === "select") selectedId = component.id;
    commit(before);
    renderAll();

    const element = dom.componentLayer.querySelector(`[data-id="${cssEscape(component.id)}"]`);
    if (element) {
      element.classList.add("just-added");
      element.addEventListener("animationend", () => element.classList.remove("just-added"), { once: true });
    }
  }

  function findSnap(kind, x, y) {
    if (kind === "ek") {
      const box = boxAt(x, y);
      if (!box) return null;
      // Kutu içindeki kesişime ya da kabloya, yoksa kutunun ortasına oturur.
      const hit = findWireHit(x, y);
      const onWire = [findNearestIntersection(x, y), hit && { x: hit.point[0], y: hit.point[1] }]
        .find((place) => place && boxAt(place.x, place.y) === box);
      const place = onWire || box;
      return { x: place.x, y: place.y, hole: { x: place.x, y: place.y, r: 15 }, distance: 0 };
    }

    let best = null;
    HOLES.forEach((hole) => {
      const distance = Math.hypot(x - hole.x, y - hole.y);
      if (distance <= hole.r + SNAP_PAD && (!best || distance < best.distance)) {
        best = { x: hole.x, y: hole.y, hole, distance };
      }
    });
    return best;
  }

  function terminalPoints(component) {
    const layout = TERMINAL_LAYOUTS[component.kind] || [];
    const size = COMPONENTS[component.kind].size;
    return layout.map((terminal) => ({
      id: terminal.id,
      label: terminal.label,
      x: component.x + (terminal.x - 0.5) * size,
      y: component.y + (terminal.y - 0.5) * size
    }));
  }

  function terminalPoint(component, terminalId) {
    return terminalPoints(component).find((terminal) => terminal.id === terminalId) || null;
  }

  function nearestTerminal(x, y, excluded = null, components = state.components) {
    let best = null;
    components.forEach((component) => {
      terminalPoints(component).forEach((terminal) => {
        if (
          excluded &&
          excluded.componentId === component.id &&
          excluded.terminalId === terminal.id
        ) return;
        const distance = Math.hypot(x - terminal.x, y - terminal.y);
        if (distance <= TERMINAL_SNAP && (!best || distance < best.distance)) {
          best = { ...terminal, componentId: component.id, distance };
        }
      });
    });
    return best;
  }

  function getWireIntersections() {
    if (intersectionCache) return intersectionCache;
    const intersections = [];
    for (let first = 0; first < state.wires.length; first += 1) {
      const wireA = state.wires[first];
      for (let second = first + 1; second < state.wires.length; second += 1) {
        const wireB = state.wires[second];
        for (let a = 0; a < wireA.points.length - 1; a += 1) {
          for (let b = 0; b < wireB.points.length - 1; b += 1) {
            const hit = segmentIntersection(
              wireA.points[a],
              wireA.points[a + 1],
              wireB.points[b],
              wireB.points[b + 1]
            );
            if (hit) intersections.push({ x: hit[0], y: hit[1] });
          }
        }
      }
    }
    intersectionCache = intersections;
    return intersections;
  }

  function findNearestIntersection(x, y) {
    let best = null;
    getWireIntersections().forEach((intersection) => {
      const distance = Math.hypot(x - intersection.x, y - intersection.y);
      if (distance <= INTERSECTION_SNAP && (!best || distance < best.distance)) {
        best = { x: intersection.x, y: intersection.y, distance };
      }
    });
    return best;
  }

  function segmentIntersection(a, b, c, d) {
    const rx = b[0] - a[0];
    const ry = b[1] - a[1];
    const sx = d[0] - c[0];
    const sy = d[1] - c[1];
    const denominator = rx * sy - ry * sx;
    if (Math.abs(denominator) < 0.00001) return null;

    const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / denominator;
    const u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / denominator;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    return [a[0] + t * rx, a[1] + t * ry];
  }

  function hitTestWire(x, y) {
    let best = null;
    state.wires.forEach((wire) => {
      const tolerance = Math.max(5, wire.width / 2 + 3.5);
      const distance = distanceToPolyline(x, y, wire.points);
      if (distance <= tolerance && (!best || distance < best.distance)) {
        best = { wire, distance };
      }
    });
    return best ? best.wire : null;
  }

  function distanceToPolyline(x, y, points) {
    let closest = Infinity;
    for (let index = 0; index < points.length - 1; index += 1) {
      const distance = distanceToSegment(x, y, points[index], points[index + 1]);
      if (distance < closest) closest = distance;
    }
    return closest;
  }

  function distanceToSegment(x, y, a, b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const lengthSquared = dx * dx + dy * dy;
    if (!lengthSquared) return Math.hypot(x - a[0], y - a[1]);
    const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / lengthSquared, 0, 1);
    return Math.hypot(x - (a[0] + t * dx), y - (a[1] + t * dy));
  }

  /* ---------- Palet sürükleme ---------- */

  function onPalettePointerDown(event, kind) {
    if (event.button !== undefined && event.button !== 0 && event.pointerType === "mouse") return;
    if (paletteDrag || activeWire || deviceDrag) return;
    // Dokunmatikte palet yatay kaydırılabilir kalır; eleman tıklanarak yerleştirilir.
    if (event.pointerType === "touch") return;
    event.preventDefault();

    paletteDrag = {
      kind,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      ghostVisible: false
    };

    window.addEventListener("pointermove", onPalettePointerMove);
    window.addEventListener("pointerup", onPalettePointerUp);
    window.addEventListener("pointercancel", onPalettePointerUp);
  }

  function onPalettePointerMove(event) {
    if (!paletteDrag || event.pointerId !== paletteDrag.pointerId) return;
    const dx = event.clientX - paletteDrag.startX;
    const dy = event.clientY - paletteDrag.startY;

    if (!paletteDrag.moved && Math.hypot(dx, dy) > 5) {
      paletteDrag.moved = true;
      cancelPlacement();
      updateEmptyHint();
      dom.paletteGhost.hidden = false;
      const meta = COMPONENTS[paletteDrag.kind];
      dom.paletteGhost.innerHTML = `
        <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false"><use href="#${meta.symbol}"></use></svg>
        <span>${meta.name}</span>
      `;
    }

    if (!paletteDrag.moved) return;
    paletteDrag.ghostVisible = true;
    dom.paletteGhost.hidden = false;
    dom.paletteGhost.style.left = `${event.clientX}px`;
    dom.paletteGhost.style.top = `${event.clientY}px`;

    const point = pointInsideBoard(event);
    if (point) {
      dom.board.classList.add("drop-hover");
      const snap = findSnap(paletteDrag.kind, point.x, point.y);
      if (snap) showSnap(snap.hole); else hideSnap();
    } else {
      dom.board.classList.remove("drop-hover");
      hideSnap();
    }
  }

  function onPalettePointerUp(event) {
    if (!paletteDrag || event.pointerId !== paletteDrag.pointerId) return;
    const drag = paletteDrag;
    paletteDrag = null;

    window.removeEventListener("pointermove", onPalettePointerMove);
    window.removeEventListener("pointerup", onPalettePointerUp);
    window.removeEventListener("pointercancel", onPalettePointerUp);

    dom.paletteGhost.hidden = true;
    dom.board.classList.remove("drop-hover");

    if (drag.moved) {
      const point = pointInsideBoard(event);
      if (point) {
        addComponentAt(drag.kind, point.x, point.y);
      }
      hideSnap();
    } else {
      suppressPaletteClickUntil = Date.now() + 450;
      togglePlacement(drag.kind);
    }
    updateEmptyHint();
  }

  /* ---------- Ek noktaları ---------- */

  const EK_RULE = "Ek yalnızca buat veya kasa içinde yapılır.";

  // Noktanın içinde kaldığı buat ya da kasa deliği (küçük delikler sayılmaz).
  function boxAt(x, y) {
    return HOLES.find((hole) => hole.r > 20 && Math.hypot(x - hole.x, y - hole.y) <= hole.r) || null;
  }

  function closestOnSegment(x, y, a, b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return [a[0] + t * dx, a[1] + t * dy];
  }

  // Verilen noktanın üzerine geldiği kablo yeri. from: açık kablonun başladığı uç.
  function findWireHit(x, y, from = null) {
    let best = null;
    state.wires.forEach((wire) => {
      const onStart = (link) => from && link &&
        link.componentId === from.componentId && link.terminalId === from.terminalId;
      if (onStart(wire.from) || onStart(wire.to)) return;
      const tolerance = Math.max(7, wire.width / 2 + 4);
      const ends = [wire.points[0], wire.points[wire.points.length - 1]];
      for (let index = 0; index < wire.points.length - 1; index += 1) {
        const a = wire.points[index];
        const b = wire.points[index + 1];
        const point = closestOnSegment(x, y, a, b).map(round1);
        const distance = Math.hypot(x - point[0], y - point[1]);
        if (distance > tolerance || (best && distance >= best.distance)) continue;
        if (ends.some((end) => Math.hypot(point[0] - end[0], point[1] - end[1]) < 6)) continue;
        const axis = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? "x" : "y";
        best = { wire, index, point, axis, distance };
      }
    });
    return best;
  }

  // Kabloyu vurulan yerden ikiye böler; iki parça da eke bağlanır.
  function splitWire(hit, componentId) {
    const { wire, index, point } = hit;
    const link = { componentId, terminalId: "o" };
    const clean = (points) => (wire.ortho
      ? PanoRoute.tidy(points)
      : points.filter((item, i) => !i || Math.hypot(item[0] - points[i - 1][0], item[1] - points[i - 1][1]) > 0.1));
    const first = { ...wire, points: clean([...wire.points.slice(0, index + 1), point]), to: { ...link } };
    const second = { ...wire, id: uid(), points: clean([point, ...wire.points.slice(index + 1)]), from: { ...link } };
    state.wires.splice(state.wires.indexOf(wire), 1, first, second);
    intersectionCache = null;
  }

  function tapWire(hit) {
    const component = { id: uid(), kind: "ek", x: hit.point[0], y: hit.point[1] };
    state.components.push(component);
    splitWire(hit, component.id);
    return { componentId: component.id, id: "o", x: component.x, y: component.y };
  }

  // Paletten kablonun üzerine bırakılan ek, oradan geçen bütün kabloları birleştirir.
  function joinWiresAt(component) {
    const touched = state.wires.filter((wire) => distanceToPolyline(component.x, component.y, wire.points) <= 2);
    touched.forEach((wire) => {
      for (let index = 0; index < wire.points.length - 1; index += 1) {
        if (distanceToSegment(component.x, component.y, wire.points[index], wire.points[index + 1]) > 2) continue;
        const ends = [wire.points[0], wire.points[wire.points.length - 1]];
        if (ends.some((end) => Math.hypot(component.x - end[0], component.y - end[1]) < 6)) return;
        splitWire({ wire, index, point: [round1(component.x), round1(component.y)] }, component.id);
        return;
      }
    });
  }

  function wiresOn(componentId) {
    return state.wires.filter((wire) => [wire.from, wire.to].some((link) => link && link.componentId === componentId));
  }

  // Ekte yalnız iki kablo kaldıysa ek kalkar, iki parça tek kablo olur.
  function mergeJunction(componentId) {
    const attached = wiresOn(componentId);
    if (attached.length !== 2) return;
    const reverse = (wire) => ({ ...wire, points: [...wire.points].reverse(), from: wire.to, to: wire.from });
    let [first, second] = attached;
    if (!(first.to && first.to.componentId === componentId)) first = reverse(first);
    if (!(second.from && second.from.componentId === componentId)) second = reverse(second);
    const straight = Boolean(first.ortho && second.ortho);
    const points = [...first.points, ...second.points.slice(1)];
    const merged = { ...first, ortho: straight, points: straight ? PanoRoute.tidy(points) : points, to: second.to };
    state.wires.splice(state.wires.indexOf(attached[0]), 1, merged);
    state.wires.splice(state.wires.indexOf(attached[1]), 1);
    state.components = state.components.filter((component) => component.id !== componentId);
  }

  // Kablo silinince boşa çıkan ekler de temizlenir.
  function removeWires(ids) {
    const removed = state.wires.filter((wire) => ids.includes(wire.id));
    state.wires = state.wires.filter((wire) => !ids.includes(wire.id));
    removed.flatMap((wire) => [wire.from, wire.to]).filter(Boolean).forEach(({ componentId }) => {
      const component = state.components.find((item) => item.id === componentId);
      if (!component || component.kind !== "ek") return;
      if (!wiresOn(componentId).length) {
        state.components = state.components.filter((item) => item.id !== componentId);
      } else {
        mergeJunction(componentId);
      }
    });
  }

  /* ---------- Bağlı kabloyu taşıma ---------- */

  // tapOnClick: kıpırdatmadan bırakılırsa ek yapılıp yeni kablo başlar.
  function startWireDrag(event, hit, tapOnClick) {
    event.preventDefault();
    const point = pointFromEvent(event);
    wireDrag = {
      hit,
      tapOnClick,
      pointerId: event.pointerId,
      start: point,
      original: hit.wire.points,
      before: snapshot(),
      moved: false
    };
    window.addEventListener("pointermove", onWireDragMove);
    window.addEventListener("pointerup", onWireDragUp);
    window.addEventListener("pointercancel", onWireDragUp);
  }

  function onWireDragMove(event) {
    if (!wireDrag || event.pointerId !== wireDrag.pointerId) return;
    event.preventDefault();
    const point = clampPoint(pointFromEvent(event));
    const dx = point.x - wireDrag.start.x;
    const dy = point.y - wireDrag.start.y;
    if (!wireDrag.moved && Math.hypot(dx, dy) < 4) return;
    wireDrag.moved = true;
    const { wire, index, point: grab } = wireDrag.hit;
    const points = wire.ortho
      ? PanoRoute.dragSegment(wireDrag.original, index, dx, dy)
      : PanoRoute.bend(wireDrag.original, index, grab, dx, dy);
    wire.points = points.map(([x, y]) => [round1(clamp(x, 0, BOARD_W)), round1(clamp(y, 0, BOARD_H))]);
    scheduleWireRender();
  }

  function endWireDrag() {
    const drag = wireDrag;
    wireDrag = null;
    window.removeEventListener("pointermove", onWireDragMove);
    window.removeEventListener("pointerup", onWireDragUp);
    window.removeEventListener("pointercancel", onWireDragUp);
    return drag;
  }

  function onWireDragUp(event) {
    if (!wireDrag || event.pointerId !== wireDrag.pointerId) return;
    const drag = endWireDrag();
    const { wire, axis } = drag.hit;
    if (drag.moved) {
      if (wire.ortho) wire.points = PanoRoute.tidy(wire.points);
      if (commit(drag.before)) renderAll(); else renderWires();
    } else if (drag.tapOnClick && event.type !== "pointercancel") {
      if (!boxAt(...drag.hit.point)) {
        toast(EK_RULE);
        return;
      }
      const junction = tapWire(drag.hit);
      startWire(event, junction, linkTo(junction), { before: drag.before, axis });
      activeWirePointerId = null;
      activeWire.opening = false;
    }
  }

  function cancelWireDrag() {
    if (!wireDrag) return;
    const drag = endWireDrag();
    drag.hit.wire.points = drag.original;
    renderWires();
  }

  /* ---------- Kablo çizimi ---------- */

  /*
   * Kablo bir uçtan başlar ve başka bir uca bağlanana kadar açık kalır.
   * Her bas-bırak bir "tıklama"dır: uca denk gelirse bağlar, boşa denk gelirse
   * dik açıda köşe koyup yönü değiştirir. Bağlanmayan kablo kaydedilmez.
   */
  // tapped: kablo üzerinden ek yaparak başlandıysa { before, axis }.
  function startWire(event, terminal, link, tapped = null) {
    event.preventDefault();
    if (selectedId || selectedWireId) setSelected(null);
    const start = [round1(terminal.x), round1(terminal.y)];
    activeWireBefore = tapped ? tapped.before : snapshot();
    activeWirePointerId = event.pointerId;
    activeWire = {
      id: uid(),
      color: settings.color,
      width: settings.width,
      points: [start], // Dik açıda konan köşeler, serbest çizimde farenin izi.
      ortho,
      from: { ...link },
      to: null,
      cursor: { x: start[0], y: start[1] },
      axis: null,
      tapAxis: tapped ? tapped.axis : null,
      opening: true // İlk basışın bırakılışı, uçta kaldıysa tıklama sayılmaz.
    };
    const side = linkSide(activeWire.from);
    activeWire.axis = side === "top" || side === "bottom" ? "y" : "x";
    // Ekten çıkan kol, ana hatta dik başlar.
    if (tapped) activeWire.axis = tapped.axis === "x" ? "y" : "x";

    window.addEventListener("pointermove", onWireMove);
    window.addEventListener("pointerup", onWireUp);
    window.addEventListener("pointercancel", onWireUp);
    if (tapped) renderAll(); else renderWires();
    updateEmptyHint();
  }

  function onWireMove(event) {
    if (!activeWire) return;
    // Basılıyken pano dışına taşarsa kenarda tutulur.
    const point = activeWirePointerId === null ? pointInsideBoard(event) : clampPoint(pointFromEvent(event));
    if (!point) return;
    activeWire.cursor = point;
    if (!activeWire.ortho) addTrailPoint(point);
    scheduleWireRender();
  }

  function addTrailPoint(point) {
    const last = activeWire.points[activeWire.points.length - 1];
    if (Math.hypot(point.x - last[0], point.y - last[1]) < 1.1) return;
    activeWire.points.push([round1(point.x), round1(point.y)]);
  }

  function onWireUp(event) {
    if (!activeWire || event.pointerId !== activeWirePointerId) return;
    activeWirePointerId = null;
    const opening = activeWire.opening;
    activeWire.opening = false;
    if (event.type === "pointercancel") return;

    const point = clampPoint(pointFromEvent(event));
    const start = activeWire.points[0];
    if (opening && Math.hypot(point.x - start[0], point.y - start[1]) <= TERMINAL_SNAP) {
      // Kısa sürüklemeyle komşu uca bağlanmak mümkün kalsın.
      if (!nearestTerminal(point.x, point.y, activeWire.from)) return;
    }
    clickWire(point);
  }

  function clickWire(point) {
    const target = nearestTerminal(point.x, point.y, activeWire.from);
    if (target) {
      connectWire(target);
      return;
    }
    const hit = tapTarget(activeWire, point);
    if (hit) {
      const sides = tapSides(activeWire, hit);
      connectWire(tapWire(hit), sides);
      return;
    }
    // Kutu dışındaki kabloya tıklamak ek yapmaz; köşe olarak sayılır.
    const crossed = findWireHit(point.x, point.y, activeWire.from);
    if (crossed && !boxAt(...crossed.point)) toast(EK_RULE);
    activeWire.cursor = point;
    if (activeWire.ortho) {
      const start = activeWire.points[0];
      if (activeWire.points.length === 1 && Math.hypot(point.x - start[0], point.y - start[1]) <= TERMINAL_SNAP) {
        activeWire.axis = activeWire.axis === "x" ? "y" : "x";
        activeWire.chosen = true; // Güzergâh artık kullanıcının seçtiği yönde başlar.
        toast(activeWire.axis === "x" ? "Başlangıç yönü: yatay" : "Başlangıç yönü: düşey");
        renderWires();
        return;
      }
      const last = activeWire.points[activeWire.points.length - 1];
      const corner = alongAxis(last, point, activeWire.axis);
      if (Math.hypot(corner[0] - last[0], corner[1] - last[1]) > 4) activeWire.points.push(corner);
      activeWire.axis = activeWire.axis === "x" ? "y" : "x";
    } else {
      addTrailPoint(point);
    }
    renderWires();
  }

  function alongAxis(from, point, axis) {
    return axis === "x" ? [round1(point.x), from[1]] : [from[0], round1(point.y)];
  }

  // Başlangıç ucunun hemen yanı, yön değiştirme tıklamalarına bırakılır.
  function tapTarget(wire, point) {
    const start = wire.points[0];
    if (Math.hypot(point.x - start[0], point.y - start[1]) <= TERMINAL_SNAP) return null;
    const hit = findWireHit(point.x, point.y, wire.from);
    return hit && boxAt(...hit.point) ? hit : null;
  }

  // Eke bir uçtan değil kablodan gelinirken ana hatta dik varılır.
  function sideToward(axis, point, other) {
    if (axis === "x") return other[1] < point[1] ? "top" : "bottom";
    return other[0] < point[0] ? "left" : "right";
  }

  function tapSides(wire, hit) {
    return { end: sideToward(hit.axis, hit.point, wire.points[0]) };
  }

  // Açık kablonun verilen noktaya bağlanmış hali.
  function routeTo(wire, target, sides = {}) {
    const end = [round1(target.x), round1(target.y)];
    if (!wire.ortho) return [...wire.points.slice(0, wire.points.length > 1 ? -1 : 1), end];
    const last = wire.points[wire.points.length - 1];
    let startSide = wire.tapAxis ? sideToward(wire.tapAxis, last, end) : linkSide(wire.from);
    if (wire.chosen) startSide = sideToward(wire.axis === "x" ? "y" : "x", last, end);
    const endSide = sides.end || (target.componentId ? linkSide(linkTo(target)) : null);
    // Köşe konmadıysa güzergâh uçların yönüne göre kurulur.
    const path = wire.points.length === 1
      ? PanoRoute.connect(last, end, startSide, endSide)
      : PanoRoute.tidy([...wire.points, wire.axis === "x" ? [end[0], last[1]] : [last[0], end[1]], end]);
    return path.map((point) => [round1(point[0]), round1(point[1])]);
  }

  function connectWire(target, sides) {
    const points = routeTo(activeWire, target, sides);
    const { cursor, axis, opening, tapAxis, chosen, ...wire } = activeWire;
    wire.points = wire.ortho ? points : cleanWirePath(points);
    wire.to = linkTo(target);
    const before = activeWireBefore;
    activeWire.tapAxis = null; // Bağlandı: kapanışta ek geri alınmaz.
    closeWire();
    state.wires.push(wire);
    selectedId = null;
    selectedWireId = null;
    commit(before);
    renderAll();
  }

  function closeWire() {
    window.removeEventListener("pointermove", onWireMove);
    window.removeEventListener("pointerup", onWireUp);
    window.removeEventListener("pointercancel", onWireUp);
    if (wireRenderFrame) {
      cancelAnimationFrame(wireRenderFrame);
      wireRenderFrame = 0;
    }
    activeWire = null;
    activeWireBefore = null;
    activeWirePointerId = null;
  }

  function abandonWire() {
    if (!activeWire) return;
    cancelActiveWire();
    toast("Kablo bir uca bağlanmadı; iptal edildi.");
  }

  function linkSide(link) {
    if (!link) return null;
    const component = state.components.find((item) => item.id === link.componentId);
    if (component && component.kind === "ek") return null;
    const terminal = component && TERMINAL_LAYOUTS[component.kind].find((item) => item.id === link.terminalId);
    return terminal ? terminalSide(terminal) : null;
  }

  // Çizim sürerken görünen hal.
  function previewWire(wire) {
    const near = nearestTerminal(wire.cursor.x, wire.cursor.y, wire.from);
    if (near) return { ...wire, points: routeTo(wire, near) };
    const hit = tapTarget(wire, wire.cursor);
    if (hit) return { ...wire, points: routeTo(wire, { x: hit.point[0], y: hit.point[1] }, tapSides(wire, hit)) };
    if (!wire.ortho) return wire;
    const last = wire.points[wire.points.length - 1];
    return { ...wire, points: [...wire.points, alongAxis(last, wire.cursor, wire.axis)] };
  }

  function scheduleWireRender() {
    if (wireRenderFrame) return;
    wireRenderFrame = requestAnimationFrame(() => {
      wireRenderFrame = 0;
      renderWires();
    });
  }

  /* ---------- Eleman taşıma ---------- */

  function startDeviceDrag(event, component, element) {
    const point = clampPoint(pointFromEvent(event));
    deviceDrag = {
      id: component.id,
      component,
      element,
      pointerId: event.pointerId,
      startX: point.x,
      startY: point.y,
      originX: component.x,
      originY: component.y,
      before: snapshot(),
      wires: state.wires
        .filter((wire) => [wire.from, wire.to].some((link) => link && link.componentId === component.id))
        .map((wire) => ({ wire, points: wire.points })),
      moved: false
    };

    element.classList.add("dragging");
    try {
      dom.board.setPointerCapture(event.pointerId);
    } catch (error) {
      /* Pointer yakalama yoksa pencere dinleyicileri devam eder. */
    }

    window.addEventListener("pointermove", onDevicePointerMove);
    window.addEventListener("pointerup", onDevicePointerUp);
    window.addEventListener("pointercancel", onDevicePointerUp);
  }

  function onDevicePointerMove(event) {
    if (!deviceDrag || event.pointerId !== deviceDrag.pointerId) return;
    event.preventDefault();
    const point = clampPoint(pointFromEvent(event));
    // Tıklamadaki küçük titreme elemanı yerinden oynatmasın.
    if (!deviceDrag.moved && Math.hypot(point.x - deviceDrag.startX, point.y - deviceDrag.startY) < 3) return;
    let x = deviceDrag.originX + (point.x - deviceDrag.startX);
    let y = deviceDrag.originY + (point.y - deviceDrag.startY);
    x = clamp(x, 0, BOARD_W);
    y = clamp(y, 0, BOARD_H);

    if (deviceDrag.component.kind === "ek" && !boxAt(x, y)) return;
    const snap = deviceDrag.component.kind === "ek" ? null : findSnap(deviceDrag.component.kind, x, y);
    if (snap) {
      x = snap.x;
      y = snap.y;
      showSnap(snap.hole);
    } else {
      hideSnap();
    }

    deviceDrag.component.x = x;
    deviceDrag.component.y = y;
    applyDevicePosition(deviceDrag.element, deviceDrag.component);
    moveAttachedWires(deviceDrag, x - deviceDrag.originX, y - deviceDrag.originY);
    deviceDrag.moved = true;
  }

  // Uç kayması kablo boyunca orantılı dağıtılır; her seferinde ilk şekilden hesaplanır.
  function moveAttachedWires(drag, dx, dy) {
    if (!drag.wires.length) return;
    drag.wires.forEach(({ wire, points }) => {
      const atStart = wire.from && wire.from.componentId === drag.id ? 1 : 0;
      const atEnd = wire.to && wire.to.componentId === drag.id ? 1 : 0;
      if (wire.ortho) {
        wire.points = PanoRoute.shift(points, atStart ? [dx, dy] : [0, 0], atEnd ? [dx, dy] : [0, 0])
          .map((point) => [round1(clamp(point[0], 0, BOARD_W)), round1(clamp(point[1], 0, BOARD_H))]);
        return;
      }
      const total = pathLength(points) || 1;
      let travelled = 0;
      wire.points = points.map((point, index) => {
        if (index) travelled += Math.hypot(point[0] - points[index - 1][0], point[1] - points[index - 1][1]);
        const ratio = travelled / total;
        const weight = atStart * (1 - ratio) + atEnd * ratio;
        return [
          round1(clamp(point[0] + dx * weight, 0, BOARD_W)),
          round1(clamp(point[1] + dy * weight, 0, BOARD_H))
        ];
      });
    });
    scheduleWireRender();
  }

  function onDevicePointerUp(event) {
    if (!deviceDrag || event.pointerId !== deviceDrag.pointerId) return;
    window.removeEventListener("pointermove", onDevicePointerMove);
    window.removeEventListener("pointerup", onDevicePointerUp);
    window.removeEventListener("pointercancel", onDevicePointerUp);

    try {
      dom.board.releasePointerCapture(deviceDrag.pointerId);
    } catch (error) {
      /* Pointer zaten serbest bırakılmış olabilir. */
    }

    const drag = deviceDrag;
    deviceDrag = null;
    drag.element.classList.remove("dragging");
    hideSnap();

    if (drag.moved) {
      drag.wires.forEach(({ wire }) => { if (wire.ortho) wire.points = PanoRoute.tidy(wire.points); });
      const changed = commit(drag.before);
      if (changed) renderAll();
    }
  }

  /* ---------- Seçim ve silme ---------- */

  function setSelected(id) {
    if (id && !state.components.some((component) => component.id === id)) id = null;
    if (selectedId === id && !selectedWireId) {
      updateSelectionUi();
      return;
    }
    const hadWire = selectedWireId !== null;
    selectedId = id;
    selectedWireId = null;
    updateDeviceSelectionClasses();
    updateSelectionUi();
    if (hadWire) renderWires();
  }

  function setSelectedWire(id) {
    let wire = id ? state.wires.find((item) => item.id === id) : null;
    if (!wire) id = null;
    if (selectedWireId === id && !selectedId) {
      updateSelectionUi();
      return;
    }
    const hadComponent = selectedId !== null;
    selectedWireId = id;
    selectedId = null;

    if (wire) {
      settings.color = wire.color;
      settings.width = wire.width;
      renderColorUi();
      renderWidthUi();
      persistSilently();
    }

    if (hadComponent) updateDeviceSelectionClasses();
    updateSelectionUi();
    renderWires();
  }

  function getSelectedWire() {
    return selectedWireId
      ? state.wires.find((wire) => wire.id === selectedWireId) || null
      : null;
  }

  function updateDeviceSelectionClasses() {
    dom.componentLayer.querySelectorAll(".device").forEach((element) => {
      element.classList.toggle("selected", element.dataset.id === selectedId);
    });
  }

  function updateSelectionUi() {
    const component = selectedId
      ? state.components.find((item) => item.id === selectedId)
      : null;
    const wire = getSelectedWire();

    dom.selectionSection.hidden = !component && !wire;
    dom.selectionDivider.hidden = !component && !wire;
    dom.scopeNote.classList.toggle("editing", Boolean(wire));
    dom.scopeNoteText.textContent = wire
      ? "Seçili kablonun rengi ve kalınlığı düzenleniyor."
      : "Renk ve kalınlık yeni çizgiler içindir; bir hattı düzenlemek için Seç aracıyla seç.";

    if (!component && !wire) return;

    if (wire) {
      const color = COLORS[wire.color] || COLORS.brown;
      dom.selectionName.textContent = "Kablo";
      dom.selectionHint.textContent = `${color.name} · ${wire.width} px`;
      dom.selectionIcon.classList.add("wire-swatch");
      dom.selectionIcon.innerHTML = wireSelectionIcon(wire);
      dom.deleteSelected.title = "Seçili kabloyu kaldır";
      dom.deleteSelected.setAttribute("aria-label", "Seçili kabloyu kaldır");
      return;
    }

    const meta = COMPONENTS[component.kind];
    dom.selectionName.textContent = meta.name;
    dom.selectionHint.textContent = "Sürükleyerek taşı";
    dom.selectionIcon.classList.remove("wire-swatch");
    dom.selectionIcon.innerHTML = `
      <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false"><use href="#${meta.symbol}"></use></svg>
    `;
    dom.deleteSelected.title = "Seçili elemanı kaldır";
    dom.deleteSelected.setAttribute("aria-label", "Seçili elemanı kaldır");
  }

  function wireSelectionIcon(wire) {
    const color = COLORS[wire.color] || COLORS.brown;
    const pattern = color.pattern
      ? `<path d="M16 80C34 28 54 96 74 48S98 34 104 40" fill="none" stroke="${color.pattern}" stroke-width="8" stroke-dasharray="15 14" stroke-linecap="round"/>`
      : "";
    return `
      <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
        <path d="M16 80C34 28 54 96 74 48S98 34 104 40" fill="none" stroke="rgba(8,6,3,.4)" stroke-width="20" stroke-linecap="round"/>
        <path d="M16 80C34 28 54 96 74 48S98 34 104 40" fill="none" stroke="${color.value}" stroke-width="13" stroke-linecap="round"/>
        ${pattern}
      </svg>
    `;
  }

  function deleteSelected() {
    if (selectedWireId) {
      const before = snapshot();
      removeWires([selectedWireId]);
      selectedWireId = null;
      commit(before);
      renderAll();
      toast("Kablo kaldırıldı.");
      return;
    }
    const target = state.components.find((component) => component.id === selectedId);
    if (!target) return;
    const before = snapshot();
    if (target.kind === "ek") {
      // Ana hat (ilk iki parça) birleşir, ekten çıkan kollar silinir.
      const attached = wiresOn(target.id);
      if (attached.length === 2) mergeJunction(target.id);
      else removeWires(attached.slice(attached.length > 2 ? 2 : 0).map((wire) => wire.id));
    }
    state.components = state.components.filter((component) => component.id !== target.id);
    state.wires.forEach((wire) => {
      if (wire.from && wire.from.componentId === target.id) wire.from = null;
      if (wire.to && wire.to.componentId === target.id) wire.to = null;
    });
    selectedId = null;
    commit(before);
    renderAll();
    toast("Eleman kaldırıldı.");
  }

  function clearBoard() {
    if (!state.components.length && !state.wires.length) return;
    cancelPlacement();
    cancelPointerGestures();
    const before = snapshot();
    state.components = [];
    state.wires = [];
    selectedId = null;
    selectedWireId = null;
    commit(before);
    renderAll();
    toast("Pano temizlendi. Geri alabilirsin.");
  }

  function loadDemo() {
    cancelPlacement();
    cancelPointerGestures();
    const before = snapshot();
    const demo = createDemoState();
    state.components = demo.components;
    state.wires = demo.wires;
    selectedId = null;
    selectedWireId = null;
    if (!state.name || state.name === "Yeni pano") {
      state.name = demo.name;
      setProjectNameInUi();
    }
    commit(before);
    renderAll();
    toast("Örnek düzen yüklendi. Geri alabilirsin.");
  }

  /* ---------- Görevler ---------- */

  function buildTasks() {
    try {
      const saved = JSON.parse(localStorage.getItem(TASK_KEY));
      if (saved && Array.isArray(saved.done)) taskProgress = { selected: String(saved.selected || ""), done: saved.done };
    } catch (error) {
      /* Bozuk ya da erişilemeyen kayıt yok sayılır. */
    }
    PanoTasks.TASKS.forEach((task) => dom.taskSelect.add(new Option(task.title, task.id)));
    dom.taskSelect.addEventListener("change", () => {
      taskProgress.selected = dom.taskSelect.value;
      saveTaskProgress();
      renderTask();
    });
    dom.taskCheck.addEventListener("click", checkTask);
    renderTask();
  }

  function currentTask() {
    return PanoTasks.TASKS.find((task) => task.id === taskProgress.selected) || null;
  }

  function saveTaskProgress() {
    try {
      localStorage.setItem(TASK_KEY, JSON.stringify(taskProgress));
    } catch (error) {
      toast("Görev ilerlemesi kaydedilemedi.");
    }
  }

  function renderTask() {
    const task = currentTask();
    PanoTasks.TASKS.forEach((item, index) => {
      const mark = taskProgress.done.includes(item.id) ? "✓ " : "";
      dom.taskSelect.options[index + 1].textContent = mark + item.title;
    });
    dom.taskSelect.value = task ? task.id : "";
    const done = PanoTasks.TASKS.filter((item) => taskProgress.done.includes(item.id)).length;
    dom.taskCount.textContent = `${done}/${PanoTasks.TASKS.length}`;
    dom.taskDetail.hidden = !task;
    updateDemoUi();
    clearTaskResult();
    if (!task) return;
    dom.taskText.textContent = task.text;
    dom.taskParts.textContent = "Gerekenler: " +
      Object.entries(task.parts).map(([kind, count]) => `${count} ${PanoTasks.NAMES[kind]}`).join(", ");
  }

  function clearTaskResult() {
    checkedSnapshot = null;
    dom.taskResult.replaceChildren();
  }

  function checkTask() {
    const task = currentTask();
    if (!task) return;
    const result = PanoTasks.check(task, state.components, state.wires);
    if (result.passed && !taskProgress.done.includes(task.id)) {
      taskProgress.done.push(task.id);
      saveTaskProgress();
      renderTask();
    }
    checkedSnapshot = snapshot();
    const lines = result.passed
      ? [{ ok: true, text: "Görev tamamlandı!" }]
      : result.errors.map((text) => ({ ok: false, text }));
    result.hints.forEach((text) => lines.push({ ok: false, text: `İpucu: ${text}` }));
    dom.taskResult.replaceChildren(...lines.map((line) => {
      const item = document.createElement("li");
      item.className = line.ok ? "ok" : "";
      item.textContent = line.text;
      return item;
    }));
  }

  /* ---------- Simülasyon ---------- */

  function setSimulating(on) {
    if (on === simulating) return;
    if (on) {
      cancelPlacement();
      cancelPointerGestures();
      commitWidthEdit();
      setSelected(null);
    }
    simulating = on;
    switchPositions.clear();
    pressedButtonId = null;

    dom.powerBtn.setAttribute("aria-pressed", String(on));
    dom.powerText.textContent = on ? "Enerjiyi kes" : "Enerji ver";
    dom.board.classList.toggle("simulating", on);
    dom.board.classList.remove("wire-hover");
    dom.simSection.hidden = !on;
    [dom.wireTool, dom.selectTool, dom.loadBtn, dom.restoreBtn].forEach((button) => { button.disabled = on; });
    document.querySelectorAll(".palette-item").forEach((button) => { button.disabled = on; });
    updateHistoryUi();
    updateDemoUi();
    renderAll();
  }

  function simTarget(event) {
    if (!simulating) return null;
    const element = event.target.closest(".device");
    if (!element || !PanoSim.SWITCH_KINDS.includes(element.dataset.kind)) return null;
    return { id: element.dataset.id, kind: element.dataset.kind };
  }

  // Anahtarlar tıklayınca konum değiştirir; buton yalnız basılıyken kapalıdır.
  function onSimClick(event) {
    const target = simTarget(event);
    if (!target || target.kind === "buton") return;
    const next = ((switchPositions.get(target.id) || 0) + 1) % PanoSim.POSITIONS[target.kind];
    switchPositions.set(target.id, next);
    applySimulation();
  }

  function onSimPointerDown(event) {
    const target = simTarget(event);
    if (!target || target.kind !== "buton" || event.button > 0) return;
    pressButton(target.id);
  }

  function onSimButtonKey(event) {
    const target = simTarget(event);
    if (!target || target.kind !== "buton" || (event.key !== " " && event.key !== "Enter")) return;
    event.preventDefault();
    if (event.type === "keyup") releaseButton();
    else if (!event.repeat) pressButton(target.id);
  }

  function pressButton(id) {
    pressedButtonId = id;
    switchPositions.set(id, 1);
    applySimulation();
  }

  function releaseButton() {
    if (!pressedButtonId) return;
    switchPositions.delete(pressedButtonId);
    pressedButtonId = null;
    applySimulation();
  }

  function applySimulation() {
    if (!simulating) return;
    dom.clearBtn.disabled = true;
    const result = PanoSim.evaluate(state.components, state.wires, switchPositions);

    // Kısa devreyi kesen bir sigorta varsa o atar; yoksa enerji tümden kesilir.
    if (result.short) {
      const blown = PanoSim.fusesToBlow(state.components, state.wires, switchPositions);
      if (blown.length) {
        blown.forEach((id) => switchPositions.set(id, 1));
        toast(`Kısa devre (${result.short})! Sigorta attı.`);
        applySimulation();
        return;
      }
      setSimulating(false);
      toast(`Kısa devre (${result.short})! Enerji kesildi; bağlantıları kontrol et.`);
      return;
    }

    const elements = new Map();
    dom.componentLayer.querySelectorAll(".device").forEach((element) => elements.set(element.dataset.id, element));

    state.components.forEach((component) => {
      if (!PanoSim.SWITCH_KINDS.includes(component.kind)) return;
      const position = switchPositions.get(component.id) || 0;
      let badge = String(position ? "I" : "0");
      if (component.kind === "vaviyen") badge = position ? "→2" : "→1";
      if (component.kind === "komitator") badge = ["0", "1", "2", "1+2"][position];
      if (component.kind === "ara") badge = position ? "✕" : "=";
      if (component.kind === "sigorta") badge = position ? "0" : "I";
      const element = elements.get(component.id);
      let output = element.querySelector(".device-state");
      if (!output) {
        output = document.createElement("span");
        output.className = "device-state";
        element.appendChild(output);
      }
      output.textContent = badge;
    });

    const active = { lamba: "yanıyor", lamba12: "yanıyor", zil: "çalıyor", kapi: "çalışıyor", priz: "gerilim var" };
    const problems = {
      "no-supply": "faz ve nötr ulaşmıyor",
      "no-phase": "faz ulaşmıyor",
      "no-neutral": "nötr ulaşmıyor",
      "two-phase": "iki ucunda da faz var",
      mixed: "uçları farklı kaynaklardan besleniyor",
      over: "12V'luk alıcı 220V'a bağlı, yanar!",
      under: "220V'luk alıcı 12V ile çalışmaz",
      off: "enerji yok"
    };
    const counts = {};
    const lines = result.loads.map((load) => {
      elements.get(load.id).classList.toggle("powered", load.status === "ok");
      counts[load.kind] = (counts[load.kind] || 0) + 1;
      const total = result.loads.filter((other) => other.kind === load.kind).length;
      const name = COMPONENTS[load.kind].name + (total > 1 ? ` ${counts[load.kind]}` : "");
      let message = load.status === "ok" ? active[load.kind] : problems[load.status];
      // 12V devrede faz/nötr yerine artı/eksi denir.
      if (load.rating === 12) message = message.replace("faz ve nötr", "artı ve eksi").replace("faz", "artı").replace("nötr", "eksi");
      return { ok: load.status === "ok", text: `${name}: ${message}` };
    });
    if (!result.hasSource) lines.unshift({ ok: false, text: "Panoda kaynak (220V / 12V) yok." });
    else if (!result.loads.length) lines.push({ ok: false, text: "Panoda alıcı (lamba, zil, priz…) yok." });

    dom.simList.replaceChildren(...lines.map((line) => {
      const item = document.createElement("li");
      item.className = line.ok ? "ok" : "";
      item.textContent = line.text;
      return item;
    }));
  }

  /* ---------- Çizim ---------- */

  function renderAll() {
    if (!state) return;
    if (selectedId && !state.components.some((component) => component.id === selectedId)) {
      selectedId = null;
    }
    if (selectedWireId && !state.wires.some((wire) => wire.id === selectedWireId)) {
      selectedWireId = null;
    }
    intersectionCache = null;
    renderComponents();
    renderWires();
    updateSelectionUi();
    updateCounts();
    updatePreview();
    layoutLabels();
    updateEmptyHint();
    applySimulation();
    // Pano değiştiyse eski değerlendirme geçersizdir.
    if (checkedSnapshot !== null && checkedSnapshot !== snapshot()) clearTaskResult();
  }

  function renderComponents() {
    const fragment = document.createDocumentFragment();
    state.components.forEach((component) => fragment.appendChild(createDeviceElement(component)));
    dom.componentLayer.replaceChildren(fragment);
  }

  function createDeviceElement(component) {
    const meta = COMPONENTS[component.kind];
    const element = document.createElement("div");
    element.className = "device";
    element.dataset.id = component.id;
    element.dataset.kind = component.kind;
    element.style.setProperty("--size", String(meta.size));

    const terminals = TERMINAL_LAYOUTS[component.kind] || [];
    const terminalMarkup = terminals.map((terminal) => `
      <button class="terminal" type="button" data-terminal="${terminal.id}" style="left:${terminal.x * 100}%;top:${terminal.y * 100}%" title="${meta.name} · ${terminal.label} bağlantı noktası" aria-label="${meta.name}, ${terminal.label} bağlantı noktası; kabloyu buradan başlat"></button>
      ${terminal.mark ? `<span class="terminal-mark" data-side="${terminalSide(terminal)}" style="left:${terminal.x * 100}%;top:${terminal.y * 100}%" aria-hidden="true">${terminal.mark}</span>` : ""}
    `).join("");

    element.innerHTML = `
      <button class="device-hit" type="button" aria-label="${meta.name}. Seçmek veya taşımak için tut.">
        <svg class="device-art" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><use href="#${meta.symbol}"></use></svg>
      </button>
      <span class="device-label">${meta.boardLabel || meta.name}</span>
      ${terminalMarkup}
    `;
    if (component.id === selectedId) element.classList.add("selected");
    applyDevicePosition(element, component);
    return element;
  }

  function terminalSide(terminal) {
    if (terminal.y > 0.9) return "bottom";
    if (terminal.y < 0.1) return "top";
    return terminal.x < 0.5 ? "left" : "right";
  }

  function applyDevicePosition(element, component) {
    element.style.left = `${(component.x / BOARD_W) * 100}%`;
    element.style.top = `${(component.y / BOARD_H) * 100}%`;
  }

  function layoutLabels() {
    const devices = Array.from(dom.componentLayer.querySelectorAll(".device"));
    devices.forEach((device) => {
      device.classList.remove("label-hidden", "label-top", "label-west", "label-east");
    });

    if (!devices.length) return;
    if (window.matchMedia("(max-width: 640px)").matches) return;

    const boardRect = dom.board.getBoundingClientRect();
    if (!boardRect.width || !boardRect.height) return;

    const scaleX = boardRect.width / BOARD_W;
    const scaleY = boardRect.height / BOARD_H;
    const icons = devices.map((device) => {
      const rect = device.getBoundingClientRect();
      return {
        device,
        label: device.querySelector(".device-label"),
        rect: {
          left: rect.left - boardRect.left,
          top: rect.top - boardRect.top,
          width: rect.width,
          height: rect.height
        }
      };
    });

    const wireSegments = [];
    state.wires.forEach((wire) => {
      const pad = (wire.width * scaleX) / 2 + 2;
      for (let index = 0; index < wire.points.length - 1; index += 1) {
        const from = wire.points[index];
        const to = wire.points[index + 1];
        wireSegments.push({
          from: [from[0] * scaleX, from[1] * scaleY],
          to: [to[0] * scaleX, to[1] * scaleY],
          pad
        });
      }
    });

    const placed = [];

    icons
      .slice()
      .sort((a, b) => a.rect.top - b.rect.top)
      .forEach((item) => {
        if (!item.label) return;
        const width = item.label.offsetWidth;
        const height = item.label.offsetHeight;
        if (!width || !height) return;

        const centerX = item.rect.left + item.rect.width / 2;
        const centerY = item.rect.top + item.rect.height / 2;
        // Uç harfleri varsa yandaki etiket onların dışında durur (CSS ile aynı boşluk).
        const sideGap = item.device.querySelector(".terminal-mark") ? 24 : 6;
        const candidates = [
          {
            side: "",
            penalty: 0,
            rect: { left: centerX - width / 2, top: item.rect.top + item.rect.height + 5, width, height }
          },
          {
            side: "label-top",
            penalty: 4,
            rect: { left: centerX - width / 2, top: item.rect.top - 5 - height, width, height }
          },
          {
            side: "label-east",
            penalty: 6,
            rect: { left: item.rect.left + item.rect.width + sideGap, top: centerY - height / 2, width, height }
          },
          {
            side: "label-west",
            penalty: 7,
            rect: { left: item.rect.left - sideGap - width, top: centerY - height / 2, width, height }
          }
        ];

        let best = null;
        candidates.forEach((candidate) => {
          let penalty = candidate.penalty;
          let clean = true;

          icons.forEach((other) => {
            if (other === item) return;
            if (rectsOverlap(candidate.rect, other.rect, 3)) {
              penalty += 50000;
              clean = false;
            }
          });

          placed.forEach((box) => {
            if (rectsOverlap(candidate.rect, box, 3)) {
              penalty += 30000;
              clean = false;
            }
          });

          wireSegments.forEach((segment) => {
            if (segmentIntersectsRect(segment.from, segment.to, candidate.rect, segment.pad)) {
              penalty += 7000;
              clean = false;
            }
          });

          penalty += outsideAmount(candidate.rect, boardRect.width, boardRect.height) * 30;

          if (!best || penalty < best.penalty) {
            best = { ...candidate, penalty, clean };
          }
        });

        if (!best) return;
        if (best.side) item.device.classList.add(best.side);
        if (!best.clean && !item.device.classList.contains("selected")) {
          item.device.classList.add("label-hidden");
        }
        placed.push(best.rect);
      });
  }

  function rectsOverlap(a, b, pad = 0) {
    return (
      a.left < b.left + b.width + pad &&
      a.left + a.width + pad > b.left &&
      a.top < b.top + b.height + pad &&
      a.top + a.height + pad > b.top
    );
  }

  function outsideAmount(rect, boardWidth, boardHeight) {
    return (
      Math.max(0, -rect.left) +
      Math.max(0, rect.left + rect.width - boardWidth) +
      Math.max(0, -rect.top) +
      Math.max(0, rect.top + rect.height - boardHeight)
    );
  }

  function segmentIntersectsRect(from, to, rect, pad) {
    const minX = rect.left - pad;
    const maxX = rect.left + rect.width + pad;
    const minY = rect.top - pad;
    const maxY = rect.top + rect.height + pad;
    if (
      Math.max(from[0], to[0]) < minX ||
      Math.min(from[0], to[0]) > maxX ||
      Math.max(from[1], to[1]) < minY ||
      Math.min(from[1], to[1]) > maxY
    ) return false;

    const inside = (point) =>
      point[0] >= minX && point[0] <= maxX && point[1] >= minY && point[1] <= maxY;
    if (inside(from) || inside(to)) return true;

    const corners = [
      [minX, minY],
      [maxX, minY],
      [maxX, maxY],
      [minX, maxY]
    ];
    for (let index = 0; index < corners.length; index += 1) {
      const next = corners[(index + 1) % corners.length];
      if (segmentIntersection(from, to, corners[index], next)) return true;
    }
    return false;
  }

  function renderWires() {
    const canvas = dom.wireLayer;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const pixelWidth = Math.round(rect.width * dpr);
    const pixelHeight = Math.round(rect.height * dpr);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

    const context = canvas.getContext("2d");
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(
      (rect.width / BOARD_W) * dpr,
      0,
      0,
      (rect.height / BOARD_H) * dpr,
      0,
      0
    );

    state.wires.forEach((wire) => {
      if (wire.id === selectedWireId) drawWireSelection(context, wire);
      drawWire(context, wire);
    });
    if (activeWire) drawWire(context, previewWire(activeWire));
  }

  function drawWireSelection(context, wire) {
    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "rgba(255, 240, 210, 0.2)";
    context.lineWidth = wire.width + 6;
    traceWire(context, wire);
    context.stroke();
    context.restore();
  }

  function drawWire(context, wire) {
    const color = COLORS[wire.color] || COLORS.brown;
    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";

    context.strokeStyle = "rgba(10, 7, 3, 0.28)";
    context.lineWidth = wire.width + 1.5;
    traceWire(context, wire);
    context.stroke();

    context.strokeStyle = color.value;
    context.lineWidth = wire.width;
    traceWire(context, wire);
    context.stroke();

    if (color.pattern) {
      const dash = Math.max(4.5, wire.width * 1.55);
      context.setLineDash([dash, dash]);
      context.strokeStyle = color.pattern;
      context.stroke();
    }

    context.restore();
  }

  function traceWire(context, wire) {
    const points = wire.points;
    if (!points.length) return;
    context.beginPath();
    context.moveTo(points[0][0], points[0][1]);

    if (wire.ortho) {
      for (let index = 1; index < points.length - 1; index += 1) {
        const [previous, corner, next] = [points[index - 1], points[index], points[index + 1]];
        const radius = Math.min(
          CORNER_RADIUS,
          Math.hypot(corner[0] - previous[0], corner[1] - previous[1]) / 2,
          Math.hypot(next[0] - corner[0], next[1] - corner[1]) / 2
        );
        context.arcTo(corner[0], corner[1], next[0], next[1], radius);
      }
      const end = points[points.length - 1];
      context.lineTo(end[0], end[1]);
      return;
    }

    if (points.length === 2) {
      context.lineTo(points[1][0], points[1][1]);
      return;
    }

    for (let index = 1; index < points.length - 1; index += 1) {
      const x = (points[index][0] + points[index + 1][0]) / 2;
      const y = (points[index][1] + points[index + 1][1]) / 2;
      context.quadraticCurveTo(points[index][0], points[index][1], x, y);
    }

    const last = points[points.length - 1];
    context.lineTo(last[0], last[1]);
  }

  function renderPreview() {
    if (!dom.previewCanvas) return;
    const canvas = dom.previewCanvas;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const pixelWidth = Math.round(rect.width * dpr);
    const pixelHeight = Math.round(rect.height * dpr);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

    const context = canvas.getContext("2d");
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(
      (rect.width / 280) * dpr,
      0,
      0,
      (rect.height / 84) * dpr,
      0,
      0
    );

    drawWire(context, {
      color: settings.color,
      width: settings.width,
      points: [
        [17, 57],
        [67, 33],
        [120, 55],
        [175, 29],
        [231, 52],
        [266, 35]
      ]
    });
  }

  function updatePreview() {
    renderPreview();
  }

  function updateEmptyHint() {
    const isEmpty = state.components.length === 0 && state.wires.length === 0;
    dom.boardEmpty.hidden = !(isEmpty && !armedKind && !activeWire && !paletteDrag && !deviceDrag);
  }

  function updateCounts() {
    const components = state.components.length;
    const wires = state.wires.length;
    dom.stageMeta.innerHTML = `
      <span>${components} eleman</span>
      <span class="meta-dot" aria-hidden="true"></span>
      <span>${wires} kablo</span>
    `;
    dom.clearBtn.disabled = components === 0 && wires === 0;
  }

  /* ---------- Geçmiş ---------- */

  function snapshot() {
    return JSON.stringify({ components: state.components, wires: state.wires });
  }

  function resetHistory() {
    history = [snapshot()];
    historyIndex = 0;
    updateHistoryUi();
  }

  function commit(before) {
    if (before === undefined || before === null) return false;
    const after = snapshot();
    if (after === before) return false;

    history = history.slice(0, historyIndex + 1);
    history.push(after);
    if (history.length > HISTORY_LIMIT + 1) history.shift();
    historyIndex = history.length - 1;
    updateHistoryUi();
    scheduleAutosave();
    return true;
  }

  function applySnapshot(raw) {
    const parsed = JSON.parse(raw);
    state.components = parsed.components;
    state.wires = parsed.wires;
    selectedId = null;
    selectedWireId = null;
    renderAll();
  }

  function undo() {
    if (simulating || historyIndex <= 0 || activeWire || wireDrag || deviceDrag || paletteDrag) return;
    historyIndex -= 1;
    applySnapshot(history[historyIndex]);
    updateHistoryUi();
    scheduleAutosave();
    toast("Geri alındı.");
  }

  function redo() {
    if (simulating || historyIndex >= history.length - 1 || activeWire || wireDrag || deviceDrag || paletteDrag) return;
    historyIndex += 1;
    applySnapshot(history[historyIndex]);
    updateHistoryUi();
    scheduleAutosave();
    toast("Yinelendi.");
  }

  function updateHistoryUi() {
    dom.undoBtn.disabled = simulating || historyIndex <= 0;
    dom.redoBtn.disabled = simulating || historyIndex >= history.length - 1;
  }

  /* ---------- Dosya işlemleri ---------- */

  function downloadProject() {
    const payload = buildPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    downloadBlob(blob, `${slugify(state.name) || "pano"}.json`);
    toast("Proje JSON olarak indirildi.");
  }

  function partsSummary() {
    return Object.entries(COMPONENTS)
      .map(([kind, meta]) => [state.components.filter((item) => item.kind === kind).length, meta.name])
      .filter(([count]) => count)
      .map(([count, name]) => `${count} ${name}`)
      .join(", ");
  }

  function renderImage() {
    return PanoExport.render({
      title: state.name,
      subtitle: `${new Date().toLocaleDateString("tr-TR")} · ${partsSummary() || "Boş pano"}`,
      width: BOARD_W,
      height: BOARD_H,
      wires: state.wires,
      drawWire,
      devices: state.components.map((component) => {
        const meta = COMPONENTS[component.kind];
        const points = terminalPoints(component);
        return {
          x: component.x,
          y: component.y,
          size: meta.size,
          symbol: meta.symbol,
          label: component.kind === "ek" ? "" : meta.name,
          terminals: (component.kind === "ek" ? [] : TERMINAL_LAYOUTS[component.kind]).map((terminal, index) => {
            const side = terminalSide(terminal);
            return {
              x: points[index].x,
              y: points[index].y,
              mark: terminal.mark,
              dx: side === "left" ? -1 : side === "right" ? 1 : 0,
              dy: side === "bottom" ? 1 : side === "top" ? -1 : 0
            };
          })
        };
      })
    });
  }

  function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadImage() {
    renderImage()
      .then((canvas) => new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG üretilemedi"))), "image/png");
      }))
      .then((blob) => {
        downloadBlob(blob, `${slugify(state.name) || "pano"}.png`);
        toast("Görüntü PNG olarak indirildi.");
      })
      .catch(() => toast("Görüntü oluşturulamadı."));
  }

  function printBoard() {
    renderImage()
      .then((canvas) => {
        const image = new Image();
        image.alt = state.name;
        image.src = canvas.toDataURL("image/png");
        dom.printSheet.replaceChildren(image);
        return image.decode();
      })
      .then(() => window.print())
      .catch(() => toast("Yazdırma görüntüsü oluşturulamadı."));
  }

  function onFileSelected(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;

    file.text()
      .then((text) => {
        const payload = normalizePayload(JSON.parse(text));
        const hasWork = state.components.length || state.wires.length;
        if (hasWork && !window.confirm(
          "Açılan dosya mevcut çalışmanın yerini alacak ve geri alınamayacak. Devam edilsin mi?"
        )) return;
        cancelPlacement();
        cancelPointerGestures();
        state = payload.state;
        settings = payload.settings;
        selectedId = null;
        selectedWireId = null;
        setProjectNameInUi();
        syncSettingsUi();
        renderAll();
        resetHistory();
        writeStorage();
        setSaveState("saved", "Taslak kaydedildi");
        toast("Proje yüklendi.");
      })
      .catch(() => {
        toast("Bu dosya geçerli bir pano projesi değil.");
      });
  }

  /* ---------- Etkileşim yardımcıları ---------- */

  function onKeyDown(event) {
    // Pencere açıkken pano kısayolları çalışmaz.
    if (document.querySelector("dialog[open]")) return;
    const typing = isTypingTarget(event.target);
    // Simülasyonda düzenleme kısayolları kapalıdır.
    if (simulating) {
      if (event.key === "Escape" && !typing) setSimulating(false);
      return;
    }
    const modifier = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if (modifier && key === "z") {
      if (typing) return;
      event.preventDefault();
      if (event.shiftKey) redo(); else undo();
      return;
    }

    if (modifier && key === "y") {
      if (typing) return;
      event.preventDefault();
      redo();
      return;
    }

    if (event.key === "Delete" || event.key === "Backspace") {
      if (typing) return;
      if (selectedId || selectedWireId) {
        event.preventDefault();
        deleteSelected();
      }
      return;
    }

    if (event.key === "Escape") {
      if (typing) {
        event.target.blur();
        return;
      }
      if (paletteDrag) {
        finishPaletteDragWithoutAction();
        return;
      }
      if (wireDrag) {
        cancelWireDrag();
        return;
      }
      if (activeWire) {
        abandonWire();
        return;
      }
      cancelPlacement();
      setSelected(null);
    }
  }

  function isTypingTarget(target) {
    if (!target) return false;
    if (target.isContentEditable) return true;
    if (target.tagName === "TEXTAREA" || target.tagName === "SELECT") return true;
    if (target.tagName !== "INPUT") return false;
    return !["range", "file", "checkbox", "radio", "button"].includes(target.type);
  }

  function cancelActiveWire() {
    if (!activeWire) return;
    // Ekle başlayan yarım kablo iptal olunca ek de geri alınır.
    const restore = activeWire.tapAxis ? JSON.parse(activeWireBefore) : null;
    closeWire();
    if (restore) {
      state.components = restore.components;
      state.wires = restore.wires;
      renderAll();
    } else {
      renderWires();
      updateEmptyHint();
    }
  }

  function cancelPointerGestures() {
    cancelActiveWire();
    cancelDragGestures();
  }

  function cancelDragGestures() {
    cancelWireDrag();
    if (deviceDrag) {
      window.removeEventListener("pointermove", onDevicePointerMove);
      window.removeEventListener("pointerup", onDevicePointerUp);
      window.removeEventListener("pointercancel", onDevicePointerUp);
      try {
        dom.board.releasePointerCapture(deviceDrag.pointerId);
      } catch (error) {
        /* Pointer zaten serbest bırakılmış olabilir. */
      }
      deviceDrag.component.x = deviceDrag.originX;
      deviceDrag.component.y = deviceDrag.originY;
      applyDevicePosition(deviceDrag.element, deviceDrag.component);
      deviceDrag.wires.forEach(({ wire, points }) => { wire.points = points; });
      renderWires();
      deviceDrag.element.classList.remove("dragging");
      deviceDrag = null;
      hideSnap();
    }
    if (paletteDrag) {
      finishPaletteDragWithoutAction();
    }
  }

  function finishPaletteDragWithoutAction() {
    if (!paletteDrag) return;
    window.removeEventListener("pointermove", onPalettePointerMove);
    window.removeEventListener("pointerup", onPalettePointerUp);
    window.removeEventListener("pointercancel", onPalettePointerUp);
    paletteDrag = null;
    dom.paletteGhost.hidden = true;
    dom.board.classList.remove("drop-hover");
    hideSnap();
    updateEmptyHint();
  }

  function showSnap(hole) {
    dom.snapHint.style.left = `${(hole.x / BOARD_W) * 100}%`;
    dom.snapHint.style.top = `${(hole.y / BOARD_H) * 100}%`;
    dom.snapHint.style.width = `${((hole.r * 2 + 12) / BOARD_W) * 100}%`;
    dom.snapHint.style.height = `${((hole.r * 2 + 12) / BOARD_H) * 100}%`;
    dom.snapHint.classList.add("visible");
  }

  function hideSnap() {
    dom.snapHint.classList.remove("visible");
  }

  function pointFromEvent(event) {
    return pointerToBoard(event);
  }

  function pointerToBoard(event) {
    const rect = dom.board.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return {
      x: ((event.clientX - rect.left) / rect.width) * BOARD_W,
      y: ((event.clientY - rect.top) / rect.height) * BOARD_H
    };
  }

  function pointInsideBoard(event) {
    const rect = dom.board.getBoundingClientRect();
    if (
      event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom
    ) return null;
    const point = pointerToBoard(event);
    if (point.x < 0 || point.x > BOARD_W || point.y < 0 || point.y > BOARD_H) return null;
    return point;
  }

  function clampPoint(point) {
    return { x: clamp(point.x, 0, BOARD_W), y: clamp(point.y, 0, BOARD_H) };
  }

  function fitBoard() {
    if (!dom.stageBody || !dom.boardShell) return;
    const style = window.getComputedStyle(dom.stageBody);
    const availableWidth = dom.stageBody.clientWidth -
      parseFloat(style.paddingLeft || "0") - parseFloat(style.paddingRight || "0");
    const availableHeight = dom.stageBody.clientHeight -
      parseFloat(style.paddingTop || "0") - parseFloat(style.paddingBottom || "0");

    if (availableWidth < 40 || availableHeight < 40) return;

    const scale = Math.min(availableWidth / BOARD_W, availableHeight / BOARD_H);
    const width = Math.max(160, Math.floor(BOARD_W * scale));
    const height = Math.max(1, Math.floor(BOARD_H * scale));

    dom.boardShell.style.width = `${width}px`;
    dom.boardShell.style.height = `${height}px`;
    dom.boardShell.style.setProperty("--s", String(width / BOARD_W));

    renderWires();
    renderPreview();
    layoutLabels();
  }

  function scheduleFit() {
    if (fitFrame) return;
    fitFrame = requestAnimationFrame(() => {
      fitFrame = 0;
      fitBoard();
    });
  }

  /* ---------- Küçük yardımcılar ---------- */

  function cleanWirePath(points) {
    const deduped = [];
    points.forEach((point) => {
      const last = deduped[deduped.length - 1];
      if (!last || Math.hypot(point[0] - last[0], point[1] - last[1]) > 0.6) {
        deduped.push([point[0], point[1]]);
      }
    });
    if (deduped.length <= 2) return deduped;

    const smoothed = smoothPolyline(deduped, 2);
    const simplified = simplifyRdp(smoothed, 2.3);
    return simplified.map((point) => [round1(point[0]), round1(point[1])]);
  }

  function smoothPolyline(points, passes) {
    let current = points.map((point) => [point[0], point[1]]);
    for (let pass = 0; pass < passes; pass += 1) {
      const next = current.map((point) => [point[0], point[1]]);
      for (let index = 1; index < current.length - 1; index += 1) {
        const previous = current[index - 1];
        const point = current[index];
        const following = current[index + 1];
        next[index] = [
          (previous[0] + point[0] * 2 + following[0]) / 4,
          (previous[1] + point[1] * 2 + following[1]) / 4
        ];
      }
      current = next;
    }
    return current;
  }

  function simplifyRdp(points, epsilon) {
    if (points.length < 3) return points;
    const keep = new Array(points.length).fill(false);
    const lastIndex = points.length - 1;
    keep[0] = true;
    keep[lastIndex] = true;
    const stack = [[0, lastIndex]];

    while (stack.length) {
      const [start, end] = stack.pop();
      let farthest = 0;
      let farthestIndex = -1;
      for (let index = start + 1; index < end; index += 1) {
        const distance = distanceToSegment(points[index][0], points[index][1], points[start], points[end]);
        if (distance > farthest) {
          farthest = distance;
          farthestIndex = index;
        }
      }
      if (farthest > epsilon && farthestIndex !== -1) {
        keep[farthestIndex] = true;
        stack.push([start, farthestIndex], [farthestIndex, end]);
      }
    }

    return points.filter((point, index) => keep[index]);
  }

  function pathLength(points) {
    let length = 0;
    for (let index = 1; index < points.length; index += 1) {
      length += Math.hypot(
        points[index][0] - points[index - 1][0],
        points[index][1] - points[index - 1][1]
      );
    }
    return length;
  }

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function slugify(value) {
    const replacements = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
    return String(value || "")
      .replace(/İ/g, "i")
      .toLowerCase()
      .replace(/[çğıöşü]/g, (letter) => replacements[letter] || letter)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
  }

  function cssEscape(value) {
    if (window.CSS && typeof window.CSS.escape === "function") return window.CSS.escape(value);
    return String(value).replace(/"/g, '\\"');
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function round1(value) {
    return Math.round(value * 10) / 10;
  }

  function toast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove("show");
    }, 2400);
  }
})();
