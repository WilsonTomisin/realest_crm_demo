import { useState } from 'react';
import { barPath, niceTicks } from './geometry';

export interface ColumnDatum {
  label: string;
  value: number;
  tooltip: string;
}

const W = 620;
const H = 236;
const PAD = { top: 18, right: 8, bottom: 30, left: 40 };
const MAX_BAR = 24;

/**
 * Single-series columns — one hue, no legend (the card title names the series).
 * Only the largest column is direct-labeled; the axis and the tooltip carry the rest.
 */
export function ColumnChart({ data, unit = '' }: { data: ColumnDatum[]; unit?: string }) {
  const [hover, setHover] = useState<number | null>(null);

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const ticks = niceTicks(Math.max(...data.map((d) => d.value)));
  const top = ticks[ticks.length - 1];
  const band = plotW / data.length;
  const barW = Math.min(MAX_BAR, band - 10);
  const peak = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH;

  return (
    <div className="chart-figure">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Closed deals by month">
        {ticks.map((t) => (
          <g key={t}>
            <line className="chart-grid" x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
            <text className="chart-tick" x={PAD.left - 8} y={y(t) + 4} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        <line
          className="chart-axis"
          x1={PAD.left}
          x2={W - PAD.right}
          y1={PAD.top + plotH}
          y2={PAD.top + plotH}
        />

        {data.map((d, i) => {
          const cx = PAD.left + band * i + band / 2;
          const barH = Math.max(1, (d.value / top) * plotH);
          return (
            <g key={d.label}>
              <path
                d={barPath(cx - barW / 2, y(d.value), barW, barH, 'top')}
                fill="var(--accent)"
                opacity={hover === null || hover === i ? 1 : 0.55}
              />
              {i === peak && (
                <text className="chart-value" x={cx} y={y(d.value) - 7} textAnchor="middle">
                  {d.value}
                  {unit}
                </text>
              )}
              <text className="chart-label" x={cx} y={H - 10} textAnchor="middle">
                {d.label}
              </text>
              {/* Hit target spans the whole band, not just the 24px mark. */}
              <rect
                className="chart-hit"
                x={PAD.left + band * i}
                y={PAD.top}
                width={band}
                height={plotH}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                tabIndex={0}
                role="button"
                aria-label={d.tooltip}
              />
            </g>
          );
        })}
      </svg>

      {hover !== null && (
        <div
          className="chart-tooltip"
          style={{
            left: `${((PAD.left + band * hover + band / 2) / W) * 100}%`,
            top: `${((y(data[hover].value) - 12) / H) * 100}%`,
          }}
        >
          <div className="tt-title">{data[hover].label}</div>
          <div className="tt-value">{data[hover].tooltip}</div>
        </div>
      )}
    </div>
  );
}
