export function hourComparison(best, worst) {
  const differences = best.flatMap((point, hour) => {
    const other = worst[hour];
    return point.ok && other?.ok ? [other.value - point.value] : [];
  });
  if (!differences.length) return { n: 0 };
  return {
    n: differences.length,
    higher: differences.filter(d => d > 0).length,
    meanGap: differences.reduce((sum, d) => sum + d, 0) / differences.length
  };
}

export function correlationInference(points) {
  const valid = points.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const n = valid.length;
  if (n < 4) return { n, reason: "At least four valid groups are needed for a correlation interval." };
  const meanX = valid.reduce((sum, [x]) => sum + x, 0) / n;
  const meanY = valid.reduce((sum, [, y]) => sum + y, 0) / n;
  let xx = 0, yy = 0, xy = 0;
  for (const [x, y] of valid) {
    xx += (x - meanX) ** 2;
    yy += (y - meanY) ** 2;
    xy += (x - meanX) * (y - meanY);
  }
  if (!xx || !yy) return { n, reason: "Correlation is unavailable when either measure is constant." };
  const r = Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy)));
  if (Math.abs(r) >= 1 - 1e-12) return { n, r, reason: "An interval is unavailable for a perfect correlation." };
  const z = Math.atanh(r), margin = 1.96 / Math.sqrt(n - 3);
  return { n, r, lower: Math.tanh(z - margin), upper: Math.tanh(z + margin) };
}

export function routeInference(eligible, topK) {
  const hot = eligible.filter(d => d.hot);
  const other = eligible.filter(d => !d.hot);
  const top = [...eligible].sort((a, b) => b.mean - a.mean).slice(0, topK);
  if (!hot.length || !other.length) {
    return { reason: "Both hotspot and other routes are needed for this comparison." };
  }
  const mean = rows => rows.reduce((sum, d) => sum + d.mean, 0) / rows.length;
  const hotMean = mean(hot), otherMean = mean(other);
  const result = {
    hotCount: hot.length,
    otherCount: other.length,
    hotMean,
    otherMean,
    topCount: top.length,
    topHotCount: top.filter(d => d.hot).length,
    expected: top.length * hot.length / eligible.length
  };
  if (hot.length >= 30 && other.length >= 30) {
    const variance = (rows, average) => rows.reduce((sum, d) => sum + (d.mean - average) ** 2, 0) / (rows.length - 1);
    const margin = 1.96 * Math.sqrt(variance(hot, hotMean) / hot.length + variance(other, otherMean) / other.length);
    result.lower = hotMean - otherMean - margin;
    result.upper = hotMean - otherMean + margin;
  }
  return result;
}
