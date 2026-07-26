import { Icon } from '../Icon';

/** 12-point trend: de-emphasis line, accent on the current period + end dot. */
function Sparkline({ points }: { points: number[] }) {
  const w = 92;
  const h = 26;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const step = w / (points.length - 1);
  const xy = points.map((p, i) => [i * step, h - 2 - ((p - min) / span) * (h - 4)] as const);
  const path = xy.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const [lx, ly] = xy[xy.length - 1];
  const [px, py] = xy[xy.length - 2];

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ overflow: 'visible' }}>
      <path d={path} fill="none" stroke="var(--axis)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <path d={`M${px},${py} L${lx},${ly}`} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinecap="round" />
      <circle cx={lx} cy={ly} r={3.5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
    </svg>
  );
}

export function StatTile({
  label,
  value,
  delta,
  deltaLabel,
  upIsGood = true,
  trend,
}: {
  label: string;
  value: string;
  delta?: number;
  deltaLabel?: string;
  upIsGood?: boolean;
  trend?: number[];
}) {
  const up = (delta ?? 0) >= 0;
  const good = up === upIsGood;

  return (
    <div className="card stat-tile">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      <div className="stat-foot">
        {delta !== undefined && (
          <span className={`delta ${good ? 'delta-up' : 'delta-down'}`}>
            <Icon name={up ? 'arrowUp' : 'arrowDown'} size={13} />
            {up ? '+' : ''}
            {delta}%
          </span>
        )}
        {deltaLabel && <span>{deltaLabel}</span>}
        {trend && (
          <span style={{ marginLeft: 'auto', lineHeight: 0 }}>
            <Sparkline points={trend} />
          </span>
        )}
      </div>
    </div>
  );
}
