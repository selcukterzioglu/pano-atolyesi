/* Tesisat Panosu — devre hesabı. Arayüzden bağımsızdır. */
(() => {
  "use strict";

  const SWITCH_KINDS = ["anahtar", "komitator", "vaviyen", "ara", "buton", "sigorta"];
  const LOAD_KINDS = ["lamba", "lamba12", "zil", "kapi", "priz"];
  // Alıcıların çalışma gerilimi (volt).
  const RATINGS = { lamba: 220, lamba12: 12, priz: 220, zil: 12, kapi: 12 };
  const POSITIONS = { anahtar: 2, komitator: 4, vaviyen: 2, ara: 2, buton: 2, sigorta: 2 };

  // Anahtarın verilen konumda birbirine bağladığı uç çiftleri.
  function closedPairs(kind, position) {
    if (kind === "anahtar" || kind === "buton") return position ? [["sol", "sag"]] : [];
    // Sigortada 0 konumu devrede, 1 atmış/kapatılmış demektir.
    if (kind === "sigorta") return position ? [] : [["sol", "sag"]];
    if (kind === "ara") return position ? [["g1", "c2"], ["g2", "c1"]] : [["g1", "c1"], ["g2", "c2"]];
    if (kind === "vaviyen") return [["sol", position ? "alt" : "sag"]];
    if (kind === "komitator") {
      // 0: ikisi de kapalı, 1: yalnız 1, 2: yalnız 2, 3: ikisi birden
      const pairs = [];
      if (position & 1) pairs.push(["sol", "sag"]);
      if (position & 2) pairs.push(["sol", "alt"]);
      return pairs;
    }
    return [];
  }

  /*
   * Aynı uca gelen kablolar birbirine bağlıdır; bir elemanın farklı uçları ayrıdır
   * (kapalı anahtar kontakları dışında). Alıcılar iletken sayılmaz.
   */
  // Kablolarla (ve verilen ek çiftlerle) birleşen uçların ağını döndüren işlev üretir.
  function netFinder(wires, pairs = []) {
    const parent = new Map();
    const find = (key) => {
      if (!parent.has(key)) parent.set(key, key);
      while (parent.get(key) !== key) key = parent.get(key);
      return key;
    };
    const union = (a, b) => parent.set(find(a), find(b));
    const key = (componentId, terminalId) => `${componentId}:${terminalId}`;

    wires.forEach((wire) => {
      if (wire.from && wire.to) {
        union(key(wire.from.componentId, wire.from.terminalId), key(wire.to.componentId, wire.to.terminalId));
      }
    });
    pairs.forEach(([componentId, a, b]) => union(key(componentId, a), key(componentId, b)));
    return (componentId, terminalId) => find(key(componentId, terminalId));
  }

  function evaluate(components, wires, positions) {
    const net = netFinder(wires, components.flatMap((component) =>
      closedPairs(component.kind, positions.get(component.id) || 0).map(([a, b]) => [component.id, a, b])));

    // 220V: sol faz, sag nötr, alt toprak. 12V: sol artı, sag eksi.
    const netsOf = (kind, terminalId) => new Set(components
      .filter((component) => component.kind === kind)
      .map((source) => net(source.id, terminalId)));
    const systems = [["enerji", 220], ["enerji12", 12]].map(([kind, volts]) => (
      { volts, phase: netsOf(kind, "sol"), neutral: netsOf(kind, "sag") }));
    const [mains, low] = systems;
    const earth = netsOf("enerji", "alt");
    const meets = (a, b) => [...a].some((item) => b.has(item));
    const all = (system) => new Set([...system.phase, ...system.neutral]);
    const sources = components.filter((component) => component.kind === "enerji" || component.kind === "enerji12");

    let short = null;
    if (meets(mains.phase, mains.neutral)) short = "faz-nötr";
    else if (meets(mains.phase, earth)) short = "faz-toprak";
    else if (meets(low.phase, low.neutral)) short = "12V artı-eksi";
    else if (meets(new Set([...all(mains), ...earth]), all(low))) short = "220V-12V karışması";
    const phase = new Set([...mains.phase, ...low.phase]);
    const neutral = new Set([...mains.neutral, ...low.neutral]);
    // Alıcı, iki ucu aynı kaynağın iki kutbuna bağlıysa çalışır.
    // Alıcıyı besleyen sistem; yoksa undefined.
    const fed = ([a, b]) => systems.find((s) => (s.phase.has(a) && s.neutral.has(b)) || (s.phase.has(b) && s.neutral.has(a)));

    const loads = components
      .filter((component) => LOAD_KINDS.includes(component.kind))
      .map((component) => {
        const ends = ["sol", "sag"].map((terminalId) => net(component.id, terminalId));
        const phases = ends.filter((end) => phase.has(end)).length;
        const neutrals = ends.filter((end) => neutral.has(end)).length;
        let status = "ok";
        if (short || !sources.length) status = "off";
        else if (phases === 2) status = "two-phase";
        else if (!phases && !neutrals) status = "no-supply";
        else if (!phases) status = "no-phase";
        else if (!neutrals) status = "no-neutral";
        else if (!fed(ends)) status = "mixed";
        else if (fed(ends).volts > RATINGS[component.kind]) status = "over";
        else if (fed(ends).volts < RATINGS[component.kind]) status = "under";
        const earthed = component.kind === "priz" && earth.has(net(component.id, "alt"));
        return { id: component.id, kind: component.kind, status, earthed, rating: RATINGS[component.kind] };
      });

    return { hasSource: sources.length > 0, short, loads };
  }

  // Kısa devreyi gidermek için atması gereken sigortalar; gideremiyorlarsa boş liste.
  function fusesToBlow(components, wires, positions) {
    const fuses = components
      .filter((item) => item.kind === "sigorta" && !positions.get(item.id))
      .map((item) => item.id);
    const clears = (ids) => !evaluate(components, wires, new Map([...positions, ...ids.map((id) => [id, 1])])).short;
    const single = fuses.find((id) => clears([id]));
    if (single) return [single];
    return fuses.length && clears(fuses) ? fuses : [];
  }

  globalThis.PanoSim = { SWITCH_KINDS, RATINGS, POSITIONS, netFinder, evaluate, fusesToBlow };
})();
