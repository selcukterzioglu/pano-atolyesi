/* Pano Atölyesi — devre hesabı. Arayüzden bağımsızdır. */
(() => {
  "use strict";

  const SWITCH_KINDS = ["anahtar", "komitator", "vaviyen", "ara", "buton", "sigorta"];
  const LOAD_KINDS = ["lamba", "zil", "kapi", "priz"];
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

    const sources = components.filter((component) => component.kind === "enerji");
    const netsOf = (terminalId) => new Set(sources.map((source) => net(source.id, terminalId)));
    const phase = netsOf("sol");
    const neutral = netsOf("sag");
    const earth = netsOf("alt");

    let short = null;
    phase.forEach((net) => {
      if (neutral.has(net)) short = "faz-nötr";
      else if (earth.has(net) && !short) short = "faz-toprak";
    });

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
        const earthed = component.kind === "priz" && earth.has(net(component.id, "alt"));
        return { id: component.id, kind: component.kind, status, earthed };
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

  globalThis.PanoSim = { SWITCH_KINDS, POSITIONS, netFinder, evaluate, fusesToBlow };
})();
