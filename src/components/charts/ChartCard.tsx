import { useState } from 'react';
import type { ReactNode } from 'react';

/**
 * Every chart ships with a table-view twin: the tooltip enhances, it never gates
 * a value. The toggle lives in the card head so the plot area stays uncluttered.
 */
export function ChartCard({
  title,
  subtitle,
  chart,
  table,
  action,
}: {
  title: string;
  subtitle?: string;
  chart: ReactNode;
  table: ReactNode;
  action?: ReactNode;
}) {
  const [view, setView] = useState<'chart' | 'table'>('chart');

  return (
    <section className="card">
      <header className="card-head">
        <div className="stack">
          <span className="card-title">{title}</span>
          {subtitle && <span className="card-sub">{subtitle}</span>}
        </div>
        <span className="topbar-spacer" />
        {action}
        <div className="chart-toggle" role="group" aria-label={`${title} view`}>
          <button
            className={view === 'chart' ? 'active' : ''}
            aria-pressed={view === 'chart'}
            onClick={() => setView('chart')}
          >
            Chart
          </button>
          <button
            className={view === 'table' ? 'active' : ''}
            aria-pressed={view === 'table'}
            onClick={() => setView('table')}
          >
            Table
          </button>
        </div>
      </header>
      {view === 'chart' ? <div className="card-body">{chart}</div> : <div className="table-wrap">{table}</div>}
    </section>
  );
}
