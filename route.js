/* Tesisat Panosu — dik açılı kablo güzergâhı. Noktalar [x, y] dizisidir; arayüzden bağımsızdır. */
(() => {
  "use strict";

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
      // Başlangıç ucu hiç oynamaz.
      if (repeat && out.length > 1) out[out.length - 1] = [point[0], point[1]];
      else if (!repeat) out.push([point[0], point[1]]);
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

  globalThis.PanoRoute = { tidy, connect, shift };
})();

/* ---------- Bağlı kabloyu sürükleme ---------- */
(() => {
  "use strict";

  const STUB = 20; // Uçtaki parça sürüklenince uçtan düz çıkan pay.

  // Dik açılı kablonun index'inci parçasını kendine dik yönde kaydırır; uçlar yerinde kalır.
  function dragSegment(points, index, dx, dy) {
    const out = points.map((point) => [point[0], point[1]]);
    const a = out[index];
    const b = out[index + 1];
    const horizontal = Math.abs(a[1] - b[1]) < 0.5;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Çok kısa parçada pay bırakılmaz; yoksa kırık 0,5 px altında kalıp açıyı bozar.
    const stub = length < 8 ? 0 : Math.min(STUB, length / 4);
    const unit = [(b[0] - a[0]) / (length || 1), (b[1] - a[1]) / (length || 1)];
    const atStart = index === 0;
    const atEnd = index === out.length - 2;
    let first = index;
    if (atEnd) {
      const bend = [b[0] - unit[0] * stub, b[1] - unit[1] * stub];
      out.splice(out.length - 1, 0, bend, [bend[0], bend[1]]);
    }
    if (atStart) {
      const bend = [a[0] + unit[0] * stub, a[1] + unit[1] * stub];
      out.splice(1, 0, bend, [bend[0], bend[1]]);
      first += 2;
    }
    [out[first], out[first + 1]].forEach((point) => {
      if (horizontal) point[1] += dy;
      else point[0] += dx;
    });
    return out;
  }

  // Serbest çizimi tutulan noktadan esnetir; uçlara doğru etki sıfırlanır.
  function bend(points, index, grab, dx, dy) {
    const out = [...points.slice(0, index + 1), grab, ...points.slice(index + 1)];
    const lengths = [0];
    for (let i = 1; i < out.length; i += 1) {
      lengths.push(lengths[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
    }
    const total = lengths[lengths.length - 1];
    const held = lengths[index + 1];
    return out.map((point, i) => {
      const weight = lengths[i] <= held ? lengths[i] / (held || 1) : (total - lengths[i]) / (total - held || 1);
      return [point[0] + dx * weight, point[1] + dy * weight];
    });
  }

  Object.assign(globalThis.PanoRoute, { dragSegment, bend });
})();
