import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import {
  Avatar,
  Badge,
  DetailRow,
  Drawer,
  EmptyState,
  Field,
  Modal,
  SearchInput,
} from '../components/ui/Primitives';
import { money, moneyCompact, percent, relativeDay, relativeTime, shortDate } from '../lib/format';
import {
  clientStatus,
  daysOverdue,
  outstanding,
  paidShare,
  paidTotal,
  pendingFor,
  totalDue,
} from '../lib/finance';
import type { ClientPaymentStatus } from '../lib/finance';
import { seesOnlyOwn } from '../lib/permissions';
import { useCrm } from '../store/CrmContext';
import type { Client, MessageChannel, PaymentMethod } from '../types';

const STATUS_TONE: Record<ClientPaymentStatus, 'good' | 'warning' | 'critical'> = {
  active: 'good',
  defaulting: 'critical',
  completed: 'warning',
};

const ALLOCATION_TONE = {
  'not-eligible': 'neutral',
  eligible: 'info',
  'pending-approval': 'warning',
  allocated: 'good',
} as const;

const ALLOCATION_LABEL = {
  'not-eligible': 'Not eligible',
  eligible: 'Allocation ready',
  'pending-approval': 'Awaiting approval',
  allocated: 'Allocated',
} as const;

type Filter = 'all' | ClientPaymentStatus | 'new' | 'existing';

export function Clients() {
  const { state, dispatch, me, allowed } = useCrm();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [messaging, setMessaging] = useState(false);

  const ownOnly = seesOnlyOwn(me.role);
  const scoped = useMemo(
    () => state.clients.filter((c) => !ownOnly || c.realtorId === me.id),
    [state.clients, ownOnly, me.id],
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped.filter((c) => {
      const status = clientStatus(c, state.payments);
      if (filter === 'new' && c.isExisting) return false;
      if (filter === 'existing' && !c.isExisting) return false;
      if (filter !== 'all' && filter !== 'new' && filter !== 'existing' && status !== filter) {
        return false;
      }
      if (!q) return true;
      return `${c.name} ${c.email} ${c.phone} ${c.portalCode}`.toLowerCase().includes(q);
    });
  }, [scoped, state.payments, query, filter]);

  const counts = {
    all: scoped.length,
    active: scoped.filter((c) => clientStatus(c, state.payments) === 'active').length,
    defaulting: scoped.filter((c) => clientStatus(c, state.payments) === 'defaulting').length,
    completed: scoped.filter((c) => clientStatus(c, state.payments) === 'completed').length,
    new: scoped.filter((c) => !c.isExisting).length,
    existing: scoped.filter((c) => c.isExisting).length,
  };

  const estateName = (id: string) => state.estates.find((e) => e.id === id)?.name ?? '—';
  const staffName = (id: string) => state.staff.find((s) => s.id === id)?.name ?? 'Unassigned';
  const client = state.clients.find((c) => c.id === selected) ?? null;

  const FILTERS: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'defaulting', label: 'Defaulting' },
    { key: 'completed', label: 'Completed' },
    { key: 'new', label: 'New' },
    { key: 'existing', label: 'Existing' },
  ];

  return (
    <>
      <div className="toolbar">
        <SearchInput value={query} onChange={setQuery} placeholder="Search clients or portal code" />
        <div className="chip-row">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={`chip${filter === f.key ? ' active' : ''}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label} {counts[f.key]}
            </button>
          ))}
        </div>
        <span className="topbar-spacer" />
        {allowed('message:send') && (
          <button className="btn" onClick={() => setMessaging(true)}>
            <Icon name="mail" size={15} />
            Bulk message
          </button>
        )}
      </div>

      <section className="card">
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Client</th>
                <th>Estate</th>
                <th>Plots</th>
                <th>Plan</th>
                <th className="num">Paid</th>
                <th className="num">Outstanding</th>
                <th>Payment status</th>
                <th>Allocation</th>
                <th>Realtor</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const status = clientStatus(c, state.payments);
                const overdue = daysOverdue(c, state.payments);
                return (
                  <tr key={c.id}>
                    <td>
                      <button className="link-cell" onClick={() => setSelected(c.id)}>
                        <span className="row">
                          <Avatar name={c.name} />
                          <span className="stack">
                            <span style={{ fontWeight: 600 }}>{c.name}</span>
                            <span className="task-meta">
                              {c.isExisting ? 'Existing' : 'New'} · {c.portalCode}
                            </span>
                          </span>
                        </span>
                      </button>
                    </td>
                    <td className="secondary">{estateName(c.estateId)}</td>
                    <td className="num">{c.plotIds.length}</td>
                    <td className="secondary nowrap">{c.plan.frequency}</td>
                    <td className="num">
                      <span className="stack">
                        <span>{moneyCompact(paidTotal(state.payments, c.id))}</span>
                        <span className="task-meta">
                          {percent(paidShare(c, state.payments) * 100)}
                        </span>
                      </span>
                    </td>
                    <td className="num">{moneyCompact(outstanding(c, state.payments))}</td>
                    <td>
                      <Badge tone={STATUS_TONE[status]}>
                        {status}
                        {overdue > 0 ? ` · ${overdue}d` : ''}
                      </Badge>
                    </td>
                    <td>
                      <Badge tone={ALLOCATION_TONE[c.allocationStatus]}>
                        {ALLOCATION_LABEL[c.allocationStatus]}
                      </Badge>
                    </td>
                    <td className="secondary nowrap">{staffName(c.realtorId).split(' ')[0]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <EmptyState title="No clients match" hint="Clear the search or pick another segment." />
        )}
      </section>

      <section className="card">
        <header className="card-head">
          <div className="stack">
            <span className="card-title">Engagement</span>
            <span className="card-sub">
              Automated reminders run on a 30-day cycle; default notices carry the 5% penalty.
            </span>
          </div>
        </header>
        <div className="feed">
          {state.messages.slice(0, 6).map((m) => (
            <div key={m.id} className="feed-item">
              <Icon name={m.channel === 'Email' ? 'mail' : 'phone'} size={15} />
              <div className="stack" style={{ flex: 1 }}>
                <span style={{ fontWeight: 600 }}>{m.template}</span>
                <span className="task-meta">
                  {m.channel} · {m.audience} · {m.recipients} recipient
                  {m.recipients === 1 ? '' : 's'}
                </span>
              </div>
              <span className="task-meta nowrap">
                {m.automated ? 'Automated' : 'Manual'} · {relativeTime(m.sentAt)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {client && (
        <ClientDrawer
          client={client}
          estateName={estateName(client.estateId)}
          realtor={staffName(client.realtorId)}
          onClose={() => setSelected(null)}
        />
      )}

      {messaging && (
        <BulkMessageModal
          audienceSize={rows.length}
          onClose={() => setMessaging(false)}
          onSend={(channel, template, audience) => {
            dispatch({ type: 'message/send', channel, template, audience, recipients: rows.length });
            setMessaging(false);
          }}
        />
      )}
    </>
  );
}

function ClientDrawer({
  client,
  estateName,
  realtor,
  onClose,
}: {
  client: Client;
  estateName: string;
  realtor: string;
  onClose: () => void;
}) {
  const { state, dispatch, allowed } = useCrm();
  const [logging, setLogging] = useState(false);

  const payments = state.payments
    .filter((p) => p.clientId === client.id)
    .sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  const paid = paidTotal(state.payments, client.id);
  const owed = outstanding(client, state.payments);
  const share = paidShare(client, state.payments);
  const status = clientStatus(client, state.payments);
  const overdue = daysOverdue(client, state.payments);
  const pending = pendingFor(state.payments, client.id);
  const plotNumbers = state.plots
    .filter((p) => client.plotIds.includes(p.id))
    .map((p) => p.number)
    .join(', ');

  return (
    <>
      <Drawer
        title="Client"
        onClose={onClose}
        footer={
          <>
            {allowed('client:escalate') && !client.escalated && status === 'defaulting' && (
              <button
                className="btn btn-ghost btn-danger"
                onClick={() => dispatch({ type: 'client/escalate', id: client.id })}
              >
                Escalate to Debt Recovery
              </button>
            )}
            {allowed('allocation:request') && client.allocationStatus === 'eligible' && (
              <button
                className="btn btn-primary"
                onClick={() => dispatch({ type: 'allocation/request', clientId: client.id })}
              >
                Request allocation
                <Icon name="chevronRight" size={14} />
              </button>
            )}
            {allowed('payment:log') && owed > 0 && (
              <button className="btn btn-primary" onClick={() => setLogging(true)}>
                Log a payment
              </button>
            )}
          </>
        }
      >
        <div className="detail-section">
          <div className="row">
            <Avatar name={client.name} large />
            <div className="stack">
              <span style={{ fontSize: 16, fontWeight: 650 }}>{client.name}</span>
              <span className="task-meta">
                {estateName} · {client.plotIds.length} plot
                {client.plotIds.length === 1 ? '' : 's'} ({plotNumbers})
              </span>
            </div>
          </div>
          <div className="row">
            <Badge tone={STATUS_TONE[status]}>
              {status}
              {overdue > 0 ? ` · ${overdue} days overdue` : ''}
            </Badge>
            <Badge tone={ALLOCATION_TONE[client.allocationStatus]}>
              {ALLOCATION_LABEL[client.allocationStatus]}
            </Badge>
            {client.escalated && <Badge tone="critical">Debt Recovery</Badge>}
          </div>
        </div>

        <div className="detail-section">
          <span className="detail-key">Payment plan</span>
          <div className="meter" aria-hidden="true">
            <span style={{ width: `${Math.round(share * 100)}%` }} />
          </div>
          <span className="task-meta">
            {money(paid)} of {money(totalDue(client))} — {percent(share * 100)} paid
          </span>
          <div className="detail-grid">
            <DetailRow label="Contract value" value={money(client.plan.total)} />
            <DetailRow label="Deposit" value={money(client.plan.deposit)} />
            <DetailRow
              label="Instalment"
              value={
                client.plan.frequency === 'Outright'
                  ? 'Outright purchase'
                  : `${money(client.plan.instalmentAmount)} × ${client.plan.instalmentCount}`
              }
            />
            <DetailRow label="Next due" value={`${shortDate(client.plan.nextDueDate)} (${relativeDay(client.plan.nextDueDate)})`} />
            <DetailRow label="Penalties applied" value={client.penalties ? money(client.penalties) : '—'} />
            <DetailRow label="Outstanding" value={<strong>{money(owed)}</strong>} />
          </div>
          {pending.length > 0 && (
            <p className="secondary" style={{ fontSize: 12.5 }}>
              {pending.length} payment{pending.length === 1 ? '' : 's'} worth{' '}
              {money(pending.reduce((s, p) => s + p.amount, 0))} uploaded but not yet confirmed by
              Accounts — excluded from every figure above.
            </p>
          )}
        </div>

        <div className="detail-section">
          <span className="detail-key">Client portal</span>
          <div className="detail-grid">
            <DetailRow label="Portal code" value={<code>{client.portalCode}</code>} />
            <DetailRow label="Phone" value={client.phone} />
            <DetailRow label="Email" value={client.email} />
            <DetailRow label="Realtor" value={realtor} />
            <DetailRow label="Client since" value={shortDate(client.createdAt)} />
            <DetailRow label="Classification" value={client.isExisting ? 'Existing' : 'New'} />
          </div>
        </div>

        <div className="detail-section">
          <span className="detail-key">Payment history</span>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Date</th>
                  <th className="num">Amount</th>
                  <th>Method</th>
                  <th>Receipt</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="secondary nowrap">{shortDate(p.paidAt)}</td>
                    <td className="num">{money(p.amount)}</td>
                    <td className="secondary">{p.method}</td>
                    <td className="secondary nowrap">{p.receiptNo ?? '—'}</td>
                    <td>
                      <Badge
                        tone={
                          p.status === 'confirmed'
                            ? 'good'
                            : p.status === 'pending'
                              ? 'warning'
                              : 'critical'
                        }
                      >
                        {p.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Drawer>

      {logging && (
        <LogPaymentModal
          suggested={client.plan.instalmentAmount || owed}
          onClose={() => setLogging(false)}
          onSave={(amount, method, reference) => {
            dispatch({ type: 'payment/log', clientId: client.id, amount, method, reference });
            setLogging(false);
          }}
        />
      )}
    </>
  );
}

const METHODS: PaymentMethod[] = ['Bank transfer', 'POS', 'Cash', 'Cheque'];

function LogPaymentModal({
  suggested,
  onClose,
  onSave,
}: {
  suggested: number;
  onClose: () => void;
  onSave: (amount: number, method: PaymentMethod, reference: string) => void;
}) {
  const [amount, setAmount] = useState(String(suggested));
  const [method, setMethod] = useState<PaymentMethod>('Bank transfer');
  const [reference, setReference] = useState('');

  const valid = Number(amount) > 0 && reference.trim().length > 3;

  return (
    <Modal
      title="Log a payment"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            disabled={!valid}
            onClick={() => onSave(Number(amount), method, reference.trim())}
          >
            Submit for confirmation
          </button>
        </>
      }
    >
      <div className="modal-body">
        <div className="form-grid">
          <Field label="Amount (₦)">
            <input
              className="input"
              type="number"
              step={10000}
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <Field label="Method">
            <select
              className="select"
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
            >
              {METHODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Field>
          <Field label="Bank reference" span2>
            <input
              className="input"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="TRF/GTB/00193842"
            />
          </Field>
        </div>
        <p className="secondary" style={{ fontSize: 12.5 }}>
          This uploads the receipt only. The balance, the commission and the allocation threshold do
          not move until Accounts confirms it.
        </p>
      </div>
    </Modal>
  );
}

const CHANNELS: MessageChannel[] = ['SMS', 'Email', 'WhatsApp'];

function BulkMessageModal({
  audienceSize,
  onClose,
  onSend,
}: {
  audienceSize: number;
  onClose: () => void;
  onSend: (channel: MessageChannel, template: string, audience: string) => void;
}) {
  const [channel, setChannel] = useState<MessageChannel>('SMS');
  const [template, setTemplate] = useState('');

  return (
    <Modal
      title="Bulk message"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            disabled={template.trim().length < 3}
            onClick={() => onSend(channel, template.trim(), 'Current client filter')}
          >
            Send to {audienceSize}
          </button>
        </>
      }
    >
      <div className="modal-body">
        <div className="form-grid">
          <Field label="Channel">
            <select
              className="select"
              value={channel}
              onChange={(e) => setChannel(e.target.value as MessageChannel)}
            >
              {CHANNELS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Recipients">
            <input className="input" value={`${audienceSize} clients in view`} readOnly />
          </Field>
          <Field label="Template or message" span2>
            <textarea
              className="textarea"
              autoFocus
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              placeholder="Independence promo — ₦500,000 off per plot before 1 October"
            />
          </Field>
        </div>
      </div>
    </Modal>
  );
}
