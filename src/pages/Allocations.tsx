import { Icon } from '../components/Icon';
import { Avatar, Badge, EmptyState, Modal } from '../components/ui/Primitives';
import { ALLOCATION_THRESHOLD } from '../data/seed';
import { money, moneyCompact, percent, relativeTime, shortDate } from '../lib/format';
import { outstanding, paidShare, paidTotal } from '../lib/finance';
import { denialReason } from '../lib/permissions';
import { useCrm } from '../store/CrmContext';
import { useState } from 'react';
import type { Client } from '../types';

export function Allocations() {
  const { state, dispatch, allowed } = useCrm();
  const [letter, setLetter] = useState<string | null>(null);

  const canDecide = allowed('approval:decide');
  const canRequest = allowed('allocation:request');

  const eligible = state.clients.filter((c) => c.allocationStatus === 'eligible');
  const awaiting = state.clients.filter((c) => c.allocationStatus === 'pending-approval');
  const allocated = state.clients.filter((c) => c.allocationStatus === 'allocated');
  const progressing = state.clients
    .filter((c) => c.allocationStatus === 'not-eligible')
    .sort((a, b) => paidShare(b, state.payments) - paidShare(a, state.payments));

  const pendingApprovals = state.approvals.filter(
    (a) => a.kind === 'Allocation' && a.status === 'pending',
  );

  const estateName = (id: string) => state.estates.find((e) => e.id === id)?.name ?? '—';
  const staffName = (id: string | null) =>
    id ? (state.staff.find((s) => s.id === id)?.name ?? id) : '—';
  const plotNumbers = (c: Client) =>
    state.plots
      .filter((p) => c.plotIds.includes(p.id))
      .map((p) => p.number)
      .join(', ');

  const letterClient = state.clients.find((c) => c.id === letter) ?? null;

  return (
    <>
      <p className="page-intro">
        <Icon name="bolt" size={14} />
        <span>
          A client becomes allocation-ready at {percent(ALLOCATION_THRESHOLD * 100)} of the plan paid
          — counting confirmed payments only. Sales raises the request; Admin approves it; the
          allocation letter follows.
        </span>
      </p>

      <section className="card">
        <header className="card-head">
          <div className="stack">
            <span className="card-title">Awaiting approval</span>
            <span className="card-sub">
              {canDecide ? 'Your decision.' : denialReason('approval:decide')}
            </span>
          </div>
          <span className="topbar-spacer" />
          <Badge tone={awaiting.length ? 'warning' : 'neutral'}>{awaiting.length} queued</Badge>
        </header>
        <div className="feed">
          {awaiting.map((c) => {
            const approval = pendingApprovals.find((a) => a.clientId === c.id);
            return (
              <div key={c.id} className="feed-item">
                <Avatar name={c.name} />
                <div className="stack" style={{ flex: 1 }}>
                  <span style={{ fontWeight: 600 }}>{c.name}</span>
                  <span className="task-meta">
                    {estateName(c.estateId)} · plots {plotNumbers(c)} ·{' '}
                    {percent(paidShare(c, state.payments) * 100)} paid
                  </span>
                  {approval && (
                    <span className="task-meta">
                      Requested by {staffName(approval.requestedBy).split(' ')[0]}{' '}
                      {relativeTime(approval.requestedAt)}
                    </span>
                  )}
                </div>
                <span className="row">
                  <button
                    className="btn btn-sm btn-primary"
                    disabled={!canDecide || !approval}
                    title={canDecide ? undefined : denialReason('approval:decide')}
                    onClick={() =>
                      approval && dispatch({ type: 'approval/decide', id: approval.id, approved: true })
                    }
                  >
                    Approve
                  </button>
                  <button
                    className="btn btn-sm btn-ghost btn-danger"
                    disabled={!canDecide || !approval}
                    onClick={() =>
                      approval &&
                      dispatch({ type: 'approval/decide', id: approval.id, approved: false })
                    }
                  >
                    Decline
                  </button>
                </span>
              </div>
            );
          })}
        </div>
        {awaiting.length === 0 && (
          <EmptyState title="Nothing awaiting approval" hint="Eligible clients appear below." />
        )}
      </section>

      <section className="card">
        <header className="card-head">
          <div className="stack">
            <span className="card-title">Allocation-ready</span>
            <span className="card-sub">
              Threshold met. Sales raises the request; nothing is issued automatically.
            </span>
          </div>
        </header>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Client</th>
                <th>Estate</th>
                <th>Plots</th>
                <th className="num">Paid</th>
                <th className="num">Outstanding</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {eligible.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td className="secondary">{estateName(c.estateId)}</td>
                  <td className="secondary nowrap">{plotNumbers(c)}</td>
                  <td className="num">
                    {moneyCompact(paidTotal(state.payments, c.id))} (
                    {percent(paidShare(c, state.payments) * 100)})
                  </td>
                  <td className="num">{moneyCompact(outstanding(c, state.payments))}</td>
                  <td>
                    <button
                      className="btn btn-sm"
                      disabled={!canRequest}
                      onClick={() => dispatch({ type: 'allocation/request', clientId: c.id })}
                    >
                      Request approval
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {eligible.length === 0 && (
          <EmptyState title="No client is allocation-ready" hint="Confirmed payments drive this." />
        )}
      </section>

      <div className="dash-grid">
        <div className="col-stack">
          <section className="card">
            <header className="card-head">
              <span className="card-title">Allocated</span>
              <span className="topbar-spacer" />
              <Badge tone="good">{allocated.length}</Badge>
            </header>
            <div className="feed">
              {allocated.map((c) => (
                <div key={c.id} className="feed-item">
                  <Avatar name={c.name} />
                  <div className="stack" style={{ flex: 1 }}>
                    <span style={{ fontWeight: 600 }}>{c.name}</span>
                    <span className="task-meta">
                      {estateName(c.estateId)} · plots {plotNumbers(c)}
                    </span>
                    <span className="task-meta">
                      Approved by {staffName(c.allocationApprovedBy)}
                      {c.allocatedAt ? ` on ${shortDate(c.allocatedAt)}` : ''}
                    </span>
                  </div>
                  <button className="btn btn-sm btn-ghost" onClick={() => setLetter(c.id)}>
                    Letter
                  </button>
                </div>
              ))}
            </div>
            {allocated.length === 0 && <EmptyState title="No allocations yet" />}
          </section>
        </div>

        <div className="col-stack">
          <section className="card">
            <header className="card-head">
              <div className="stack">
                <span className="card-title">Working towards the threshold</span>
                <span className="card-sub">Closest first.</span>
              </div>
            </header>
            <div className="feed">
              {progressing.slice(0, 6).map((c) => (
                <div key={c.id} className="feed-item">
                  <div className="stack" style={{ flex: 1 }}>
                    <span style={{ fontWeight: 600 }}>{c.name}</span>
                    <div className="meter" aria-hidden="true">
                      <span style={{ width: `${Math.round(paidShare(c, state.payments) * 100)}%` }} />
                    </div>
                    <span className="task-meta">
                      {percent(paidShare(c, state.payments) * 100)} of{' '}
                      {percent(ALLOCATION_THRESHOLD * 100)} needed ·{' '}
                      {moneyCompact(outstanding(c, state.payments))} outstanding
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {letterClient && (
        <Modal
          title="Allocation letter"
          onClose={() => setLetter(null)}
          footer={
            <button className="btn" onClick={() => setLetter(null)}>
              Close
            </button>
          }
        >
          <div className="modal-body">
            <div className="letter">
              <div className="letter-head">
                <span className="brand-name">Realest Properties Limited</span>
                <span className="brand-sub">Lagos · Abuja · Port Harcourt</span>
              </div>
              <p>
                <strong>ALLOCATION OF PLOT{letterClient.plotIds.length > 1 ? 'S' : ''}</strong>
              </p>
              <p>
                We are pleased to confirm the allocation of plot
                {letterClient.plotIds.length > 1 ? 's' : ''} <strong>{plotNumbers(letterClient)}</strong> at{' '}
                <strong>{estateName(letterClient.estateId)}</strong> to{' '}
                <strong>{letterClient.name}</strong>.
              </p>
              <p>
                Contract value {money(letterClient.plan.total)}; confirmed payments to date{' '}
                {money(paidTotal(state.payments, letterClient.id))}. Approved by{' '}
                {staffName(letterClient.allocationApprovedBy)}
                {letterClient.allocatedAt ? ` on ${shortDate(letterClient.allocatedAt)}` : ''}.
              </p>
              <p className="secondary">
                Client portal reference <code>{letterClient.portalCode}</code>. This preview stands in
                for the downloadable PDF in the framework.
              </p>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
