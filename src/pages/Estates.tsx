import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { Badge, DetailRow, Modal, SearchInput } from '../components/ui/Primitives';
import { money, moneyCompact, number, percent, shortDate } from '../lib/format';
import { paidTotal } from '../lib/finance';
import { useCrm } from '../store/CrmContext';
import type { Estate, PlotStatus } from '../types';

export function Estates() {
  const { state, dispatch, allowed } = useCrm();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.estates.filter((e) =>
      q ? `${e.name} ${e.area} ${e.lga} ${e.state}`.toLowerCase().includes(q) : true,
    );
  }, [state.estates, query]);

  const stats = (estateId: string) => {
    const plots = state.plots.filter((p) => p.estateId === estateId);
    const sold = plots.filter((p) => p.status === 'sold').length;
    const reserved = plots.filter((p) => p.status === 'reserved').length;
    const clients = state.clients.filter((c) => c.estateId === estateId);
    const collected = clients.reduce((s, c) => s + paidTotal(state.payments, c.id), 0);
    return {
      total: plots.length,
      sold,
      reserved,
      available: plots.length - sold - reserved,
      clients: clients.length,
      collected,
      soldShare: plots.length ? (sold / plots.length) * 100 : 0,
    };
  };

  const estate = state.estates.find((e) => e.id === open) ?? null;

  return (
    <>
      <div className="toolbar">
        <SearchInput value={query} onChange={setQuery} placeholder="Search estates" />
        <span className="topbar-spacer" />
        <span className="secondary nowrap">
          <strong>{state.plots.filter((p) => p.status === 'available').length}</strong> plots
          available across {state.estates.length} estates
        </span>
      </div>

      <div className="property-grid">
        {rows.map((e) => {
          const s = stats(e.id);
          return (
            <button key={e.id} className="property-card" onClick={() => setOpen(e.id)}>
              <div
                className="property-thumb"
                style={{
                  background: `linear-gradient(140deg, var(--surface-sunken), var(--accent-wash))`,
                  color: 'var(--text-muted)',
                }}
                aria-hidden="true"
              >
                <Icon name="pin" size={34} />
              </div>
              <div className="property-body">
                <div className="row">
                  <span className="property-price">{moneyCompact(e.pricePerPlot)}</span>
                  <span className="task-meta">per plot</span>
                  <span className="topbar-spacer" />
                  <Badge tone={e.titleStatus === 'Excision in view' ? 'warning' : 'good'}>
                    {e.titleStatus}
                  </Badge>
                </div>
                <span style={{ fontWeight: 600 }}>{e.name}</span>
                <span className="task-meta">
                  <Icon name="pin" size={12} />
                  {e.area} · {e.lga} LGA, {e.state}
                </span>
                <div className="meter" aria-hidden="true">
                  <span style={{ width: `${Math.round(s.soldShare)}%` }} />
                </div>
                <div className="property-specs">
                  <span>{s.sold} sold</span>
                  <span>{s.reserved} reserved</span>
                  <span>{s.available} available</span>
                </div>
                <span className="task-meta">
                  {number(e.plotSizeSqm)} sqm plots · {moneyCompact(s.collected)} collected
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {estate && (
        <EstateModal
          estate={estate}
          onClose={() => setOpen(null)}
          canEdit={allowed('client:manage')}
          onPlotStatus={(id, status) => dispatch({ type: 'plot/status', id, status })}
        />
      )}
    </>
  );
}

function EstateModal({
  estate,
  onClose,
  canEdit,
  onPlotStatus,
}: {
  estate: Estate;
  onClose: () => void;
  canEdit: boolean;
  onPlotStatus: (id: string, status: PlotStatus) => void;
}) {
  const { state } = useCrm();
  const plots = state.plots.filter((p) => p.estateId === estate.id);
  const clients = state.clients.filter((c) => c.estateId === estate.id);
  const collected = clients.reduce((s, c) => s + paidTotal(state.payments, c.id), 0);
  const sold = plots.filter((p) => p.status === 'sold').length;

  const clientName = (id: string | null) =>
    id ? (state.clients.find((c) => c.id === id)?.name ?? 'Unknown') : null;

  return (
    <Modal
      title={estate.name}
      onClose={onClose}
      footer={
        <button className="btn" onClick={onClose}>
          Close
        </button>
      }
    >
      <div className="modal-body">
        <span className="secondary">
          {estate.area} · {estate.lga} LGA, {estate.state}
        </span>
        <div className="detail-grid">
          <DetailRow label="Price per plot" value={money(estate.pricePerPlot)} />
          <DetailRow label="Plot size" value={`${number(estate.plotSizeSqm)} sqm`} />
          <DetailRow label="Title" value={estate.titleStatus} />
          <DetailRow label="Launched" value={shortDate(estate.launchedAt)} />
          <DetailRow label="Clients on this estate" value={String(clients.length)} />
          <DetailRow label="Confirmed collections" value={money(collected)} />
        </div>

        <div className="stack">
          <div className="row">
            <span className="detail-key">Plot board</span>
            <span className="topbar-spacer" />
            <span className="task-meta">
              {sold} of {plots.length} sold ({percent((sold / plots.length) * 100)})
            </span>
          </div>
          <div className="legend">
            {(['available', 'reserved', 'sold'] as PlotStatus[]).map((s) => (
              <span key={s} className="legend-item">
                <span className={`legend-swatch plot-swatch plot-${s}`} />
                {s}
              </span>
            ))}
          </div>
          <div className="plot-grid">
            {plots.map((p) => {
              const owner = clientName(p.clientId);
              const title = owner ? `${p.number} — ${owner}` : `${p.number} — ${p.status}`;
              const clickable = canEdit && p.status !== 'sold';
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`plot plot-${p.status}`}
                  title={title}
                  aria-label={title}
                  disabled={!clickable}
                  onClick={() =>
                    onPlotStatus(p.id, p.status === 'available' ? 'reserved' : 'available')
                  }
                >
                  {p.number.split('-')[1]}
                </button>
              );
            })}
          </div>
          {canEdit && (
            <span className="task-meta">
              Click an available or reserved plot to toggle its hold. Sold plots are locked to their
              client.
            </span>
          )}
        </div>

        <div className="stack">
          <span className="detail-key">Clients on this estate</span>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Client</th>
                  <th className="num">Plots</th>
                  <th className="num">Confirmed paid</th>
                  <th>Allocation</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td className="num">{c.plotIds.length}</td>
                    <td className="num">{moneyCompact(paidTotal(state.payments, c.id))}</td>
                    <td>
                      <Badge tone={c.allocationStatus === 'allocated' ? 'good' : 'neutral'}>
                        {c.allocationStatus.replace('-', ' ')}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Modal>
  );
}
