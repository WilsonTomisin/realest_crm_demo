import { useMemo, useState } from 'react';
import { BarList } from '../components/charts/BarList';
import { ChartCard } from '../components/charts/ChartCard';
import { ColumnChart } from '../components/charts/ColumnChart';
import { StatTile } from '../components/charts/StatTile';
import { Icon } from '../components/Icon';
import { Badge, EmptyState, Field, Modal } from '../components/ui/Primitives';
import { monthlySales, PENALTY_RATE } from '../data/seed';
import { money, moneyCompact, percent, relativeDay, shortDate } from '../lib/format';
import {
  clientStatus,
  daysOverdue,
  financeSummary,
  outstanding,
  paidTotal,
  penaltyAmount,
  shouldEscalate,
} from '../lib/finance';
import { denialReason } from '../lib/permissions';
import { useCrm } from '../store/CrmContext';

type Tab = 'queue' | 'ledger' | 'defaults' | 'reports';

export function Accounts() {
  const { state, dispatch, allowed } = useCrm();
  const [tab, setTab] = useState<Tab>('queue');
  const [rejecting, setRejecting] = useState<string | null>(null);

  const canConfirm = allowed('payment:confirm');
  const canPenalise = allowed('penalty:apply');

  const summary = useMemo(() => financeSummary(state), [state]);
  const pending = state.payments.filter((p) => p.status === 'pending');
  const confirmed = useMemo(
    () =>
      state.payments
        .filter((p) => p.status === 'confirmed')
        .sort((a, b) => (b.confirmedAt ?? '').localeCompare(a.confirmedAt ?? ''))
        .slice(0, 30),
    [state.payments],
  );
  const defaulters = state.clients
    .filter((c) => clientStatus(c, state.payments) === 'defaulting')
    .sort((a, b) => daysOverdue(b, state.payments) - daysOverdue(a, state.payments));

  const clientName = (id: string) => state.clients.find((c) => c.id === id)?.name ?? id;
  const staffName = (id: string | null) =>
    id ? (state.staff.find((s) => s.id === id)?.name ?? id) : '—';

  const byEstate = state.estates
    .map((e) => {
      const clients = state.clients.filter((c) => c.estateId === e.id);
      return {
        label: e.name,
        value: clients.reduce((s, c) => s + paidTotal(state.payments, c.id), 0),
        detail: `${clients.length} client${clients.length === 1 ? '' : 's'}`,
      };
    })
    .sort((a, b) => b.value - a.value);

  const TABS: { key: Tab; label: string; count?: number }[] = [
    { key: 'queue', label: 'Confirmation queue', count: pending.length },
    { key: 'ledger', label: 'Confirmed ledger' },
    { key: 'defaults', label: 'Defaults', count: defaulters.length },
    { key: 'reports', label: 'Reports' },
  ];

  return (
    <>
      {!canConfirm && (
        <p className="page-intro notice">
          <Icon name="bolt" size={14} />
          <span>
            Read-only for your role. {denialReason('payment:confirm')} Switch to an Accounts profile
            in Settings to work the queue.
          </span>
        </p>
      )}

      <div className="kpi-row">
        <StatTile
          label="Confirmed collections"
          value={moneyCompact(summary.confirmed)}
          delta={14}
          deltaLabel="vs last month"
          trend={[34, 36, 38, 41, 44, 46, 49, 53, 57, 60, 64, 68]}
        />
        <StatTile
          label="Awaiting confirmation"
          value={moneyCompact(summary.awaiting)}
          delta={pending.length}
          deltaLabel={`${pending.length} receipt${pending.length === 1 ? '' : 's'} queued`}
          upIsGood={false}
          trend={[3, 4, 2, 5, 3, 4, 6, 4, 3, 5, 4, pending.length || 1]}
        />
        <StatTile
          label="Outstanding balance"
          value={moneyCompact(summary.outstanding)}
          delta={-6}
          deltaLabel="vs last month"
          upIsGood={false}
          trend={[92, 90, 88, 87, 85, 84, 82, 80, 79, 77, 75, 74]}
        />
        <StatTile
          label="Default rate"
          value={percent(summary.defaultRate)}
          delta={-3}
          deltaLabel="vs last quarter"
          upIsGood={false}
          trend={[31, 30, 29, 29, 28, 27, 27, 26, 25, 25, 24, 24]}
        />
      </div>

      <div className="toolbar">
        <div className="chip-row">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`chip${tab === t.key ? ' active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              {t.count !== undefined ? ` ${t.count}` : ''}
            </button>
          ))}
        </div>
      </div>

      {tab === 'queue' && (
        <section className="card">
          <header className="card-head">
            <div className="stack">
              <span className="card-title">Payments awaiting confirmation</span>
              <span className="card-sub">
                Uploaded by Sales. Nothing here counts towards a balance, a commission or an
                allocation until Accounts validates it.
              </span>
            </div>
          </header>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Client</th>
                  <th className="num">Amount</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Uploaded by</th>
                  <th>Date</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pending.map((p) => (
                  <tr key={p.id}>
                    <td>{clientName(p.clientId)}</td>
                    <td className="num">{money(p.amount)}</td>
                    <td className="secondary">{p.method}</td>
                    <td className="secondary nowrap">{p.reference}</td>
                    <td className="secondary nowrap">{staffName(p.loggedBy).split(' ')[0]}</td>
                    <td className="secondary nowrap">{shortDate(p.paidAt)}</td>
                    <td>
                      <span className="row">
                        <button
                          className="btn btn-sm btn-primary"
                          disabled={!canConfirm}
                          title={canConfirm ? 'Confirm and generate a receipt' : denialReason('payment:confirm')}
                          onClick={() => dispatch({ type: 'payment/confirm', id: p.id })}
                        >
                          Confirm
                        </button>
                        <button
                          className="btn btn-sm btn-ghost btn-danger"
                          disabled={!canConfirm}
                          onClick={() => setRejecting(p.id)}
                        >
                          Reject
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pending.length === 0 && (
            <EmptyState title="Queue is clear" hint="Every uploaded receipt has been validated." />
          )}
        </section>
      )}

      {tab === 'ledger' && (
        <section className="card">
          <header className="card-head">
            <div className="stack">
              <span className="card-title">Confirmed payments</span>
              <span className="card-sub">
                Receipts are generated automatically on confirmation and cannot be edited without an
                approved request.
              </span>
            </div>
          </header>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Receipt</th>
                  <th>Client</th>
                  <th className="num">Amount</th>
                  <th>Kind</th>
                  <th>Confirmed by</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {confirmed.map((p) => (
                  <tr key={p.id}>
                    <td className="nowrap">
                      <code>{p.receiptNo}</code>
                    </td>
                    <td>{clientName(p.clientId)}</td>
                    <td className="num">{money(p.amount)}</td>
                    <td className="secondary">{p.kind}</td>
                    <td className="secondary nowrap">{staffName(p.confirmedBy).split(' ')[0]}</td>
                    <td className="secondary nowrap">{shortDate(p.confirmedAt ?? p.paidAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'defaults' && (
        <section className="card">
          <header className="card-head">
            <div className="stack">
              <span className="card-title">Defaulting clients</span>
              <span className="card-sub">
                Penalty is {percent(PENALTY_RATE * 100)} of the missed instalment. Past 30 days the
                framework escalates to Debt Recovery.
              </span>
            </div>
          </header>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Client</th>
                  <th className="num">Overdue</th>
                  <th className="num">Outstanding</th>
                  <th className="num">Penalties</th>
                  <th>Next due</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {defaulters.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className="stack">
                        <span style={{ fontWeight: 600 }}>{c.name}</span>
                        {c.escalated && <Badge tone="critical">Debt Recovery</Badge>}
                      </span>
                    </td>
                    <td className="num">{daysOverdue(c, state.payments)}d</td>
                    <td className="num">{money(outstanding(c, state.payments))}</td>
                    <td className="num">{c.penalties ? money(c.penalties) : '—'}</td>
                    <td className="secondary nowrap">{relativeDay(c.plan.nextDueDate)}</td>
                    <td>
                      <span className="row">
                        <button
                          className="btn btn-sm"
                          disabled={!canPenalise}
                          title={canPenalise ? undefined : denialReason('penalty:apply')}
                          onClick={() => dispatch({ type: 'penalty/apply', clientId: c.id })}
                        >
                          Apply {money(penaltyAmount(c, PENALTY_RATE))}
                        </button>
                        {shouldEscalate(c, state.payments) && (
                          <button
                            className="btn btn-sm btn-ghost btn-danger"
                            disabled={!allowed('client:escalate')}
                            onClick={() => dispatch({ type: 'client/escalate', id: c.id })}
                          >
                            Escalate
                          </button>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {defaulters.length === 0 && (
            <EmptyState title="No defaults" hint="Every active plan is inside its due date." />
          )}
        </section>
      )}

      {tab === 'reports' && (
        <div className="dash-grid">
          <div className="col-stack">
            <ChartCard
              title="Plots sold vs collections"
              subtitle="Rolling 8 months, company-wide"
              chart={
                <ColumnChart
                  data={monthlySales.map((m) => ({
                    label: m.month,
                    value: m.sold,
                    tooltip: `${m.sold} plots · ${moneyCompact(m.collected)} collected`,
                  }))}
                />
              }
              table={
                <table className="data">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th className="num">Plots sold</th>
                      <th className="num">Collected</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlySales.map((m) => (
                      <tr key={m.month}>
                        <td>{m.month}</td>
                        <td className="num">{m.sold}</td>
                        <td className="num">{money(m.collected)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            />
            <ChartCard
              title="Collections by estate"
              subtitle="Confirmed payments only"
              chart={
                <BarList
                  data={byEstate.map((e) => ({ ...e, value: Math.round(e.value / 1_000_000) }))}
                  ariaLabel="Collections by estate, in millions of naira"
                />
              }
              table={
                <table className="data">
                  <thead>
                    <tr>
                      <th>Estate</th>
                      <th className="num">Collected</th>
                      <th>Clients</th>
                    </tr>
                  </thead>
                  <tbody>
                    {byEstate.map((e) => (
                      <tr key={e.label}>
                        <td>{e.label}</td>
                        <td className="num">{money(e.value)}</td>
                        <td className="muted">{e.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            />
          </div>
          <div className="col-stack">
            <section className="card">
              <header className="card-head">
                <span className="card-title">Payment status segmentation</span>
              </header>
              <div className="card-body detail-grid">
                <div className="stack">
                  <span className="detail-key">Active</span>
                  <span className="detail-value">{summary.active}</span>
                </div>
                <div className="stack">
                  <span className="detail-key">Defaulting</span>
                  <span className="detail-value">{summary.defaulting}</span>
                </div>
                <div className="stack">
                  <span className="detail-key">Completed</span>
                  <span className="detail-value">{summary.completed}</span>
                </div>
                <div className="stack">
                  <span className="detail-key">Penalties charged</span>
                  <span className="detail-value">{money(summary.penalties)}</span>
                </div>
              </div>
            </section>
            <section className="card">
              <header className="card-head">
                <div className="stack">
                  <span className="card-title">Automation &amp; alerts</span>
                  <span className="card-sub">Runs off the plan dates, not a person remembering.</span>
                </div>
              </header>
              <div className="feed">
                {state.messages
                  .filter((m) => m.automated)
                  .slice(0, 5)
                  .map((m) => (
                    <div key={m.id} className="feed-item">
                      <Icon name="refresh" size={15} />
                      <div className="stack" style={{ flex: 1 }}>
                        <span style={{ fontWeight: 600 }}>{m.template}</span>
                        <span className="task-meta">
                          {m.channel} · {m.audience}
                        </span>
                      </div>
                      <span className="task-meta nowrap">{m.recipients}</span>
                    </div>
                  ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {rejecting && (
        <RejectModal
          onClose={() => setRejecting(null)}
          onReject={(reason) => {
            dispatch({ type: 'payment/reject', id: rejecting, reason });
            setRejecting(null);
          }}
        />
      )}
    </>
  );
}

function RejectModal({
  onClose,
  onReject,
}: {
  onClose: () => void;
  onReject: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  return (
    <Modal
      title="Reject payment"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-danger"
            disabled={reason.trim().length < 4}
            onClick={() => onReject(reason.trim())}
          >
            Reject and log
          </button>
        </>
      }
    >
      <div className="modal-body">
        <Field label="Reason (recorded in the audit trail)" span2>
          <textarea
            className="textarea"
            autoFocus
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reference not found on the bank statement."
          />
        </Field>
      </div>
    </Modal>
  );
}
