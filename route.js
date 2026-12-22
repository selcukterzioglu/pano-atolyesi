/* Pano Atölyesi — dik açılı kablo güzergâhı. Noktalar [x, y] dizisidir; arayüzden bağımsızdır. */
(() => {
  "use strict";

  const JOG = 16; // Bundan kısa son kırılma, önceki parça kaydırılarak yok edilir.
  const same = (a, b) => Math.abs(a - b) < 0.5;

  // Üst üste binen ve aynı doğru üzerindeki ara noktaları atar.
  function tidy(points) {
    const out = [];
    points.forEach((point) => {
      let repeat = false;
      // Bir nokta atılınca kuyruk yeniden birleşebilir; değişmeyene kadar sürdür.
      while (out.length) {
        const last = out[out.length - 1];
        if (same(last[0], point[0]) && same(last[1], point[1])) {
          repeat = true;
          break;
        }
        const before = out[out.length - 2];
        if (!before || !((same(before[0], last[0]) && same(last[0], point[0])) ||
                         (same(before[1], last[1]) && same(last[1], point[1])))) break;
        out.pop();
      }
      if (repeat) out[out.length - 1] = [point[0], point[1]];
      else out.push([point[0], point[1]]);
    });
    return out;
  }

  const STUB = 20; // Uçtan geri dönmek gerekirse elemanın dışına çıkılan pay.
  const SIDES = { left: ["x", -1], right: ["x", 1], top: ["y", -1], bottom: ["y", 1] };
  const axisOf = (side) => (side ? SIDES[side][0] : null);

  // to noktası, from ucunun dışa baktığı tarafta mı? Serbest uç her yöne çıkabilir.
  function outward(from, to, side) {
    if (!side) return true;
    const [axis, sign] = SIDES[side];
    const index = axis === "x" ? 0 : 1;
    return (to[index] - from[index]) * sign >= 0;
  }

  const stub = (point, side) => {
    const [axis, sign] = SIDES[side];
    return axis === "x" ? [point[0] + sign * STUB, point[1]] : [point[0], point[1] + sign * STUB];
  };

  // İki nokta arası; sideA/sideB ucun dışa baktığı yön ("left"… ya da serbest için null).
  function connect(a, b, sideA, sideB) {
    const axisA = axisOf(sideA);
    const axisB = axisOf(sideB);
    if ((same(a[0], b[0]) || same(a[1], b[1])) && outward(a, b, sideA) && outward(b, a, sideB)) return [a, b];

    if (axisA && axisA === axisB) {
      const i = axisA === "x" ? 0 : 1;
      const point = (main, cross) => (i === 0 ? [main, cross] : [cross, main]);
      const middle = (a[i] + b[i]) / 2;
      const center = point(middle, a[1 - i]);
      if (outward(a, center, sideA) && outward(b, point(middle, b[1 - i]), sideB)) {
        return [a, center, point(middle, b[1 - i]), b];
      }
      const first = stub(a, sideA)[i];
      const second = stub(b, sideB)[i];
      const cross = (a[1 - i] + b[1 - i]) / 2;
      return [a, point(first, a[1 - i]), point(first, cross), point(second, cross), point(second, b[1 - i]), b];
    }

    const preferred = axisA || (axisB ? (axisB === "x" ? "y" : "x") : (Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? "x" : "y"));
    const corner = preferred === "x" ? [b[0], a[1]] : [a[0], b[1]];
    if (outward(a, corner, sideA) && outward(b, corner, sideB)) return [a, corner, b];

    const from = sideA ? stub(a, sideA) : a;
    const to = sideB ? stub(b, sideB) : b;
    const turn = preferred === "x" ? [from[0], to[1]] : [to[0], from[1]];
    return [a, from, turn, to, b];
  }

  // anchors: kullanıcının çizdiği yolun sadeleştirilmiş hali.
  function build(anchors, sideA, sideB) {
    const start = anchors[0];
    const end = anchors[anchors.length - 1];
    if (anchors.length < 3) return tidy(connect(start, end, sideA, sideB));

    const path = [start];
    for (let index = 1; index < anchors.length - 1; index += 1) {
      const from = path[path.length - 1];
      const to = anchors[index];
      path.push(Math.abs(to[0] - from[0]) >= Math.abs(to[1] - from[1]) ? [to[0], from[1]] : [from[0], to[1]]);
    }

    const route = tidy(path);
    const last = route[route.length - 1];
    if (route.length === 1) return tidy(connect(start, end, sideA, sideB));
    if (same(last[0], end[0]) || same(last[1], end[1])) return tidy([...route, end]);

    const previous = route[route.length - 2];
    const horizontal = same(previous[1], last[1]);
    const cross = horizontal ? 1 : 0;
    if (route.length > 2 && Math.abs(end[cross] - last[cross]) < JOG) {
      previous[cross] = end[cross];
      last[cross] = end[cross];
      return tidy([...route, end]);
    }
    const arrive = axisOf(sideB) || (horizontal ? "y" : "x");
    return tidy([...route, arrive === "x" ? [last[0], end[1]] : [end[0], last[1]], end]);
  }

  // Uçlar kaydığında komşu köşeyi de kaydırarak dik açıları korur. da/db: [dx, dy].
  function shift(points, da, db) {
    const move = (point, delta) => [point[0] + delta[0], point[1] + delta[1]];
    if (da[0] === db[0] && da[1] === db[1]) return points.map((point) => move(point, da));
    const last = points.length - 1;
    if (last === 1) {
      const horizontal = same(points[0][1], points[1][1]);
      const forward = horizontal ? points[1][0] > points[0][0] : points[1][1] > points[0][1];
      const sides = horizontal ? ["right", "left"] : ["bottom", "top"];
      if (!forward) sides.reverse();
      return connect(move(points[0], da), move(points[1], db), ...sides);
    }
    const out = points.map((point) => [point[0], point[1]]);
    const startCross = same(points[0][1], points[1][1]) ? 1 : 0;
    const endCross = same(points[last][1], points[last - 1][1]) ? 1 : 0;
    out[0] = move(points[0], da);
    out[last] = move(points[last], db);
    out[1][startCross] += da[startCross];
    out[last - 1][endCross] += db[endCross];
    return out;
  }

  globalThis.PanoRoute = { tidy, connect, build, shift };
})();
