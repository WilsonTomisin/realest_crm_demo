import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { Badge, EmptyState, SearchInput } from '../components/ui/Primitives';
import { relativeDay, shortDate } from '../lib/format';
import { denialReason } from '../lib/permissions';
import { todayIso, useCrm } from '../store/CrmContext';
import type { DocumentStatus } from '../types';

const STATUSES: DocumentStatus[] = ['awaiting-upload', 'in-review', 'signed', 'expired'];

const STATUS_TONE: Record<DocumentStatus, 'neutral' | 'warning' | 'good' | 'critical'> = {
  'awaiting-upload': 'neutral',
  'in-review': 'warning',
  signed: 'good',
  expired: 'critical',
};

const STATUS_LABEL: Record<DocumentStatus, string> = {
  'awaiting-upload': 'Awaiting upload',
  'in-review': 'In review',
  signed: 'Signed',
  expired: 'Expired',
};

/** Documents inside this window raise an expiry alert. */
const EXPIRY_WINDOW_DAYS = 30;

export function Legal() {
  const { state, dispatch, allowed } = useCrm();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DocumentStatus | 'all'>('all');

  const canManage = allowed('document:manage');
  const clientName = (id: string) => state.clients.find((c) => c.id === id)?.name ?? id;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.documents.filter((d) => {
      if (filter !== 'all' && d.status !== filter) return false;
      if (!q) return true;
      return `${clientName(d.clientId)} ${d.kind}`.toLowerCase().includes(q);
    });
  }, [state.documents, state.clients, query, filter]);

  const today = todayIso();
  const expiring = state.documents.filter((d) => {
    if (!d.expiresAt) return false;
    const days = Math.round(
      (new Date(`${d.expiresAt}T09:00:00`).getTime() - new Date(`${today}T09:00:00`).getTime()) /
        86_400_000,
    );
    return days <= EXPIRY_WINDOW_DAYS;
  });

  // Contract of Sale is the one document every client must have.
  const missingContract = state.clients.filter(
    (c) =>
      !state.documents.some(
        (d) => d.clientId === c.id && d.kind === 'Contract of Sale' && d.status === 'signed',
      ),
  );

  return (
    <>
      {!canManage && (
        <p className="page-intro notice">
          <Icon name="bolt" size={14} />
          <span>Read-only for your role. {denialReason('document:manage')}</span>
        </p>
      )}

      {expiring.length > 0 && (
        <section className="card">
          <header className="card-head">
            <div className="stack">
              <span className="card-title">Document expiry alerts</span>
              <span className="card-sub">
                Titles and agreements expiring within {EXPIRY_WINDOW_DAYS} days, or already expired.
              </span>
            </div>
            <span className="topbar-spacer" />
            <Badge tone="critical">{expiring.length}</Badge>
          </header>
          <div className="feed">
            {expiring.map((d) => (
              <div key={d.id} className="feed-item">
                <Icon name="calendar" size={15} />
                <div className="stack" style={{ flex: 1 }}>
                  <span style={{ fontWeight: 600 }}>
                    {clientName(d.clientId)} — {d.kind}
                  </span>
                  <span className="task-meta">
                    Expires {d.expiresAt ? shortDate(d.expiresAt) : '—'}
                  </span>
                </div>
                <Badge tone={d.status === 'expired' ? 'critical' : 'warning'}>
                  {d.expiresAt ? relativeDay(d.expiresAt) : '—'}
                </Badge>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="toolbar">
        <SearchInput value={query} onChange={setQuery} placeholder="Search documents" />
        <div className="chip-row">
          <button
            className={`chip${filter === 'all' ? ' active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All {state.documents.length}
          </button>
          {STATUSES.map((s) => (
            <button
              key={s}
              className={`chip${filter === s ? ' active' : ''}`}
              onClick={() => setFilter(s)}
            >
              {STATUS_LABEL[s]} {state.documents.filter((d) => d.status === s).length}
            </button>
          ))}
        </div>
      </div>

      <section className="card">
        <header className="card-head">
          <div className="stack">
            <span className="card-title">Document register</span>
            <span className="card-sub">
              Contract of Sale tracking plus every title and agreement attached to a client.
            </span>
          </div>
        </header>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Client</th>
                <th>Document</th>
                <th>Uploaded</th>
                <th>Expires</th>
                <th>Status</th>
                {canManage && <th>Move to</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <td>{clientName(d.clientId)}</td>
                  <td className="secondary">{d.kind}</td>
                  <td className="secondary nowrap">
                    {d.uploadedAt ? shortDate(d.uploadedAt) : '—'}
                  </td>
                  <td className="secondary nowrap">{d.expiresAt ? shortDate(d.expiresAt) : '—'}</td>
                  <td>
                    <Badge tone={STATUS_TONE[d.status]}>{STATUS_LABEL[d.status]}</Badge>
                  </td>
                  {canManage && (
                    <td>
                      <div className="chip-row">
                        {STATUSES.filter((s) => s !== d.status).map((s) => (
                          <button
                            key={s}
                            className="chip"
                            onClick={() => dispatch({ type: 'document/status', id: d.id, status: s })}
                          >
                            {STATUS_LABEL[s]}
                          </button>
                        ))}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <EmptyState title="No documents match" hint="Clear the search or pick another status." />
        )}
      </section>

      {missingContract.length > 0 && (
        <section className="card">
          <header className="card-head">
            <div className="stack">
              <span className="card-title">Clients without a signed Contract of Sale</span>
              <span className="card-sub">These should not progress to allocation.</span>
            </div>
            <span className="topbar-spacer" />
            <Badge tone="warning">{missingContract.length}</Badge>
          </header>
          <div className="feed">
            {missingContract.map((c) => (
              <div key={c.id} className="feed-item">
                <div className="stack" style={{ flex: 1 }}>
                  <span style={{ fontWeight: 600 }}>{c.name}</span>
                  <span className="task-meta">
                    Client since {shortDate(c.createdAt)} · allocation{' '}
                    {c.allocationStatus.replace('-', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
