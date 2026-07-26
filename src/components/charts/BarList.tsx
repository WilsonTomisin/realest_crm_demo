import { useState } from 'react';
import { barPath } from './geometry';

export interface BarDatum {
  label: string;
  value: number;
  detail: string;
}

const W = 620;
const ROW = 32;
const BAR = 20;
const LABEL_W = 96;
const VALUE_W = 56;

/**
 * Nominal categories, one measure → one hue for every bar. A darker-where-bigger
 * ramp here would double-encode length as color and say nothing new.
 */
export function BarList({ data, ariaLabel }: { data: BarDatum[]; ariaLabel: string }) {
  const [hover, setHover] = useState<number | null>(null);

  const H = data.length * ROW + 4;
  const trackW = W - LABEL_W - VALUE_W;
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="chart-figure">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
        {data.map((d, i) => {
          const yTop = i * ROW + 4;
          const barW = Math.max(2, (d.value / max) * trackW);
          return (
            <g key={d.label}>
              <text className="chart-label" x={0} y={yTop + BAR / 2 + 4}>
                {d.label}
              </text>
              <path
                d={barPath(LABEL_W, yTop, barW, BAR, 'right')}
                fill="var(--accent)"
                opacity={hover === null || hover === i ? 1 : 0.55}
              />
              <text className="chart-value" x={LABEL_W + barW + 8} y={yTop + BAR / 2 + 4}>
                {d.value}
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
                aria-label={`${d.label}: ${d.detail}`}
              />
            </g>
          );
        })}
      </svg>

      {hover !== null && (
        <div
          className="chart-tooltip"
          style={{
            left: `${((LABEL_W + Math.max(2, (data[hover].value / max) * trackW)) / W) * 100}%`,
            top: `${((hover * ROW + 2) / H) * 100}%`,
          }}
        >
          <div className="tt-title">{data[hover].label}</div>
          <div className="tt-value">{data[hover].detail}</div>
        </div>
      )}
    </div>
  );
}
