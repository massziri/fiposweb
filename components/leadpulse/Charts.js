'use client';

/* Graphiques SVG maison : aucun paquet externe, rendu net et imprimable. */

export function BarChart({ data, height = 190, color = '#4f46e5', label = '' }) {
  const w = 640;
  const padL = 34;
  const padB = 26;
  const padT = 12;
  const max = Math.max(1, ...data.map((d) => d.value));
  const bw = (w - padL - 10) / Math.max(data.length, 1);
  const h = height - padB - padT;
  const ticks = [0, 0.5, 1].map((t) => Math.round(max * t));
  return (
    <svg className="lp-chart" viewBox={`0 0 ${w} ${height}`} role="img" aria-label={label || 'Graphique en barres'}>
      {ticks.map((t) => {
        const y = padT + h - (t / max) * h;
        return (
          <g key={t}>
            <line x1={padL} x2={w - 6} y1={y} y2={y} stroke="#e8edf5" strokeWidth="1" />
            <text x={padL - 6} y={y + 3.5} textAnchor="end" fontSize="9.5" fill="#8896ab">{t}</text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const bh = (d.value / max) * h;
        const x = padL + i * bw + bw * 0.18;
        const y = padT + h - bh;
        return (
          <g key={d.label + i}>
            <rect x={x} y={y} width={bw * 0.64} height={bh} rx="3" fill={d.color || color} opacity="0.92" />
            {bh > 16 && <text x={x + bw * 0.32} y={y - 4} textAnchor="middle" fontSize="9" fill="#42526b">{d.value}</text>}
            <text x={x + bw * 0.32} y={height - 9} textAnchor="middle" fontSize="9" fill="#8896ab">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function LineChart({ series, height = 190, label = '' }) {
  const w = 640;
  const padL = 30;
  const padB = 24;
  const padT = 12;
  const h = height - padB - padT;
  const len = Math.max(1, ...series.map((s) => s.points.length));
  const max = Math.max(1, ...series.flatMap((s) => s.points.map((p) => p.value)));
  const x = (i) => padL + (i / Math.max(len - 1, 1)) * (w - padL - 12);
  const y = (v) => padT + h - (v / max) * h;
  return (
    <svg className="lp-chart" viewBox={`0 0 ${w} ${height}`} role="img" aria-label={label || 'Évolution'}>
      {[0, 0.5, 1].map((t) => (
        <line key={t} x1={padL} x2={w - 6} y1={padT + h - t * h} y2={padT + h - t * h} stroke="#e8edf5" />
      ))}
      {series.map((s) => {
        const d = s.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
        return (
          <g key={s.name}>
            <path d={d} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
            {s.points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.value)} r="2.6" fill="#fff" stroke={s.color} strokeWidth="1.8" />)}
          </g>
        );
      })}
      {series[0]?.points.map((p, i) => (
        <text key={p.label + i} x={x(i)} y={height - 7} textAnchor="middle" fontSize="8.5" fill="#8896ab">{p.label}</text>
      ))}
    </svg>
  );
}

export function donutSegments(items) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  let acc = 0;
  return items.map((i) => {
    const start = acc / total;
    acc += i.value;
    return { ...i, start, end: acc / total, pct: Math.round((i.value / total) * 100) };
  });
}
