/* Tesisat Panosu — görevler ve değerlendirme. Arayüzden bağımsızdır; sim.js'e dayanır. */
(() => {
  "use strict";

  const NAMES = {
    enerji: "220V kaynak", enerji12: "12V kaynak", anahtar: "adi anahtar", komitator: "komütatör anahtar",
    vaviyen: "vaviyen anahtar", ara: "ara vaviyen", sigorta: "sigorta", buton: "buton", lamba: "lamba (220V)", lamba12: "12V lamba", zil: "zil",
    kapi: "kapı otomatiği", priz: "priz"
  };

  /*
   * expect(konumlar, etkinAlıcılar): konumlar anahtarların, etkinAlıcılar ise
   * alıcıların panodaki sırasıyladır. Her konum bileşimi için doğruysa görev tamamdır.
   */
  const TASKS = [
    {
      id: "adi", title: "Adi anahtarla lamba",
      text: "Lamba bir adi anahtarla yanıp sönsün. Anahtar faz hattında olsun.",
      parts: { enerji: 1, anahtar: 1, lamba: 1 },
      expect: ([a], [lamp]) => lamp === Boolean(a)
    },
    {
      id: "priz", title: "Topraklı priz",
      text: "Prize faz, nötr ve toprak bağlantısını yap.",
      parts: { enerji: 1, priz: 1 },
      expect: (positions, [socket]) => socket,
      earth: true
    },
    {
      id: "zil", title: "Butonla zil",
      text: "12V zil yalnızca butona basılıyken çalsın.",
      parts: { enerji12: 1, buton: 1, zil: 1 },
      expect: ([a], [bell]) => bell === Boolean(a)
    },
    {
      id: "iki-buton", title: "İki butonla kapı otomatiği",
      text: "12V kapı otomatiği iki butonun herhangi birine basılınca çalışsın.",
      parts: { enerji12: 1, buton: 2, kapi: 1 },
      expect: ([a, b], [door]) => door === Boolean(a || b)
    },
    {
      id: "komutator", title: "Komütatör anahtarla iki lamba",
      text: "İki lamba tek komütatör anahtardan ayrı ayrı ve birlikte yakılabilsin.",
      parts: { enerji: 1, komitator: 1, lamba: 2 },
      expect: ([k], [first, second], all) => {
        if (k === 0) return !first && !second;
        if (k === 3) return first && second;
        // 1 ve 2 konumlarında farklı birer lamba yanmalı.
        const [one, two] = [all([1]), all([2])];
        return first !== second && one[0] !== two[0];
      }
    },
    {
      id: "vaviyen", title: "Vaviyen devresi",
      text: "Bir lamba iki ayrı yerden yakılıp söndürülebilsin.",
      parts: { enerji: 1, vaviyen: 2, lamba: 1 },
      // Hangi konumda yandığı serbest; her anahtar lambanın durumunu değiştirmeli.
      expect: ([a, b], [lamp], all) => lamp === (all([0, 0])[0] !== Boolean(a ^ b))
    },
    {
      id: "ara", title: "Üç yerden kumanda (ara vaviyen)",
      text: "İki vaviyen ve bir ara vaviyenle lambayı üç ayrı yerden yakıp söndür.",
      parts: { enerji: 1, vaviyen: 2, ara: 1, lamba: 1 },
      expect: ([a, b, c], [lamp], all) => lamp === (all([0, 0, 0])[0] !== Boolean(a ^ b ^ c))
    }
  ];

  function combinations(switches) {
    return switches.reduce(
      (list, item) => list.flatMap((head) =>
        Array.from({ length: PanoSim.POSITIONS[item.kind] }, (_, position) => [...head, position])),
      [[]]
    );
  }

  // Renk kuralları görevi engellemez; yalnızca hatırlatılır.
  function colorHints(wires, components) {
    const energy = components.find((item) => item.kind === "enerji");
    if (!energy) return [];
    const nets = PanoSim.netFinder(wires);
    const neutral = nets(energy.id, "sag");
    const earth = nets(energy.id, "alt");
    const hints = new Set();
    wires.forEach((wire) => {
      if (!wire.from) return;
      const net = nets(wire.from.componentId, wire.from.terminalId);
      if (net === neutral && wire.color !== "blue") hints.add("Nötr hattında mavi kablo kullan.");
      else if (net === earth && wire.color !== "pe") hints.add("Toprak hattında sarı-yeşil kablo kullan.");
      else if (net !== neutral && wire.color === "blue") hints.add("Mavi kablo yalnızca nötr içindir.");
      else if (net !== earth && wire.color === "pe") hints.add("Sarı-yeşil kablo yalnızca toprak içindir.");
    });
    return [...hints];
  }

  function check(task, components, wires) {
    const errors = [];
    Object.keys(NAMES).forEach((kind) => {
      // Sigorta istenmeyen görevlerde de kullanılabilir.
      if (kind === "sigorta" && !task.parts.sigorta) return;
      const need = task.parts[kind] || 0;
      const have = components.filter((item) => item.kind === kind).length;
      if (have !== need) errors.push(`${need} adet ${NAMES[kind]} olmalı (panoda ${have}).`);
    });
    if (errors.length) return { passed: false, errors, hints: [] };

    // Sigortalar devrede sayılır; konumları yalnızca faz denetiminde değiştirilir.
    const switches = components.filter((item) => item.kind !== "sigorta" && PanoSim.SWITCH_KINDS.includes(item.kind));
    const fuses = components.filter((item) => item.kind === "sigorta");
    const run = (positions, fusesOpen = false) => PanoSim.evaluate(components, wires, new Map([
      ...switches.map((item, index) => [item.id, positions[index]]),
      ...fuses.map((item) => [item.id, fusesOpen ? 1 : 0])
    ]));
    const powered = (positions) => run(positions).loads.map((load) => load.status === "ok");

    for (const positions of combinations(switches)) {
      const result = run(positions);
      if (result.short) {
        errors.push(`Kısa devre oluşuyor (${result.short}).`);
        break;
      }
      if (fuses.length && run(positions, true).loads.some((load) => ["ok", "no-neutral", "two-phase", "mixed"].includes(load.status))) {
        errors.push("Sigorta faz hattının başında olmalı; atınca alıcıda faz kalmamalı.");
        break;
      }
      if (result.loads.some((load) => load.status === "over" || load.status === "under")) {
        errors.push("Alıcı yanlış gerilime bağlı: zil ve kapı otomatiği 12V, lamba ve priz 220V ister.");
        break;
      }
      // Sönük alıcıda faz kalmamalı: anahtar nötrü değil fazı kesmeli.
      if (result.loads.some((load) => load.rating === 220 && (load.status === "no-neutral" || load.status === "two-phase")) && switches.length) {
        errors.push("Alıcı çalışmazken üzerinde faz kalıyor. Anahtar ya da buton faz hattında olmalı; nötr alıcıya doğrudan gitmeli.");
        break;
      }
      if (!task.expect(positions, result.loads.map((load) => load.status === "ok"), powered)) {
        errors.push(switches.length
          ? "Devre her anahtar konumunda istendiği gibi çalışmıyor. Enerji verip dene."
          : "Alıcıya faz ve nötr ulaşmıyor.");
        break;
      }
      if (task.earth && result.loads.some((load) => !load.earthed)) {
        errors.push("Prizin alt ucuna toprak (PE) bağlanmalı.");
        break;
      }
    }

    return { passed: !errors.length, errors, hints: colorHints(wires, components) };
  }

  globalThis.PanoTasks = { TASKS, NAMES, check };
})();
