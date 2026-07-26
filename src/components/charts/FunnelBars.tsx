import { useState } from 'react';
import { barPath } from './geometry';

export interface FunnelDatum {
  label: string;
  count: number;
  value: string;
}

const W = 620;
const ROW = 34;
const BAR = 22;
const LABEL_W = 134;
const VALUE_W = 92;

/**
 * Ordinal ramp, light → dark: the stages have a real order, so the ramp carries
 * it. The sixth step extends the same hue past the darkest token rather than
 * repeating it, so a six-stage pipeline keeps one step per stage.
 */
const RAMP = [
  'var(--ordinal-1)',
  'var(--ordinal-2)',
  'var(--ordinal-3)',
  'var(--ordinal-4)',
  'var(--ordinal-5)',
  'color-mix(in srgb, var(--ordinal-5) 74%, #000)',
];

export function FunnelBars({ data }: { data: FunnelDatum[] }) {
  const [hover, setHover] = useState<number | null>(null);

  const H = data.length * ROW + 6;
  const trackW = W - LABEL_W - VALUE_W;
  const max = Math.max(1, ...data.map((d) => d.count));

  return (
    <div className="chart-figure">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Deals by pipeline stage">
        {data.map((d, i) => {
          const yTop = i * ROW + 4;
          const barW = Math.max(2, (d.count / max) * trackW);
          return (
            <g key={d.label}>
              <text className="chart-label" x={0} y={yTop + BAR / 2 + 4}>
                {d.label}
              </text>
              <path
                d={barPath(LABEL_W, yTop, barW, BAR, 'right')}
                fill={RAMP[Math.min(i, RAMP.length - 1)]}
                opacity={hover === null || hover === i ? 1 : 0.55}
              />
              <text className="chart-value" x={LABEL_W + barW + 8} y={yTop + BAR / 2 + 4}>
                {d.count}
              </text>
              <rect
                className="chart-hit"
                x={LABEL_W}
                y={i * ROW}
                width={W - LABEL_W}
                height={ROW}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                tabIndex={0}
                role="button"
                aria-label={`${d.label}: ${d.count} deals, ${d.value}`}
              />
            </g>
          );
        })}
      </svg>

      {hover !== null && (
        <div
          className="chart-tooltip"
          style={{
            left: `${((LABEL_W + Math.max(2, (data[hover].count / max) * trackW)) / W) * 100}%`,
            top: `${((hover * ROW + 2) / H) * 100}%`,
          }}
        >
          <div className="tt-title">{data[hover].label}</div>
          <div className="tt-value">
            {data[hover].count} deals · {data[hover].value}
          </div>
        </div>
      )}
    </div>
  );
}
