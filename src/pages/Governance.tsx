import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Avatar, Badge, EmptyState } from '../components/ui/Primitives';
import { money, relativeTime } from '../lib/format';
import { can, denialReason, ROLE_LABEL } from '../lib/permissions';
import type { Permission } from '../lib/permissions';
import { useCrm } from '../store/CrmContext';
import type { ApprovalStatus, Role } from '../types';

type Tab = 'approvals' | 'audit' | 'policy';

const APPROVAL_TONE: Record<ApprovalStatus, 'warning' | 'good' | 'critical'> = {
  pending: 'warning',
  approved: 'good',
  declined: 'critical',
};

const ROLES: Role[] = ['realtor', 'accounts', 'legal', 'admin'];

const POLICY_ROWS: { permission: Permission; label: string }[] = [
  { permission: 'lead:manage', label: 'Capture and move leads' },
  { permission: 'client:manage', label: 'Onboard clients, hold plots' },
  { permission: 'payment:log', label: 'Upload a payment receipt' },
  { permission: 'payment:confirm', label: 'Confirm payment / issue receipt' },
  { permission: 'penalty:apply', label: 'Apply a default penalty' },
  { permission: 'client:escalate', label: 'Escalate to Debt Recovery' },
  { permission: 'allocation:request', label: 'Request an allocation' },
  { permission: 'approval:decide', label: 'Decide approval requests' },
  { permission: 'document:manage', label: 'Move documents through review' },
  { permission: 'message:send', label: 'Send bulk messages' },
  { permission: 'audit:view', label: 'View the audit trail' },
];

export function Governance() {
  const { state, dispatch, allowed, role } = useCrm();
  const [tab, setTab] = useState<Tab>('approvals');

  const canDecide = allowed('approval:decide');
  const canAudit = allowed('audit:view');

  const staffName = (id: string | null) =>
    id ? (state.staff.find((s) => s.id === id)?.name ?? id) : '—';

  const pending = state.approvals.filter((a) => a.status === 'pending');
  const decided = state.approvals.filter((a) => a.status !== 'pending');

  const TABS: { key: Tab; label: string; count?: number }[] = [
    { key: 'approvals', label: 'Approvals', count: pending.length },
    { key: 'audit', label: 'Audit trail' },
    { key: 'policy', label: 'Governance policy' },
  ];

  return (
    <>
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

      {tab === 'approvals' && (
        <>
          <section className="card">
            <header className="card-head">
              <div className="stack">
                <span className="card-title">Pending approvals</span>
                <span className="card-sub">
                  {canDecide
                    ? 'Discounts, special offers, allocations and transaction edits all land here.'
                    : denialReason('approval:decide')}
                </span>
              </div>
            </header>
            <div className="feed">
              {pending.map((a) => (
                <div key={a.id} className="feed-item">
                  <Avatar name={staffName(a.requestedBy)} />
                  <div className="stack" style={{ flex: 1 }}>
                    <span className="row">
                      <Badge tone="info">{a.kind}</Badge>
                      <span style={{ fontWeight: 600 }}>{a.subject}</span>
                    </span>
                    <span className="task-meta">{a.detail}</span>
                    <span className="task-meta">
                      Requested by {staffName(a.requestedBy)} {relativeTime(a.requestedAt)}
                      {a.amount ? ` · ${money(a.amount)}` : ''}
                    </span>
                  </div>
                  <span className="row">
                    <button
                      className="btn btn-sm btn-primary"
                      disabled={!canDecide}
                      title={canDecide ? undefined : denialReason('approval:decide')}
                      onClick={() => dispatch({ type: 'approval/decide', id: a.id, approved: true })}
                    >
                      Approve
                    </button>
                    <button
                      className="btn btn-sm btn-ghost btn-danger"
                      disabled={!canDecide}
                      onClick={() => dispatch({ type: 'approval/decide', id: a.id, approved: false })}
                    >
                      Decline
                    </button>
                  </span>
                </div>
              ))}
            </div>
            {pending.length === 0 && <EmptyState title="Nothing pending" />}
          </section>

          <section className="card">
            <header className="card-head">
              <span className="card-title">Decided</span>
            </header>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Kind</th>
                    <th>Subject</th>
                    <th>Requested by</th>
                    <th>Decided by</th>
                    <th>Outcome</th>
                  </tr>
                </thead>
                <tbody>
                  {decided.map((a) => (
                    <tr key={a.id}>
                      <td className="secondary">{a.kind}</td>
                      <td>{a.subject}</td>
                      <td className="secondary nowrap">{staffName(a.requestedBy).split(' ')[0]}</td>
                      <td className="secondary nowrap">{staffName(a.decidedBy).split(' ')[0]}</td>
                      <td>
                        <Badge tone={APPROVAL_TONE[a.status]}>{a.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {tab === 'audit' && (
        <section className="card">
          <header className="card-head">
            <div className="stack">
              <span className="card-title">Audit trail</span>
              <span className="card-sub">Who did what, when — appended, never edited.</span>
            </div>
          </header>
          {canAudit ? (
            <div className="feed">
              {state.audit.map((entry) => (
                <div key={entry.id} className="feed-item">
                  <Avatar name={staffName(entry.actorId)} />
                  <div className="stack" style={{ flex: 1 }}>
                    <span>
                      <strong>{staffName(entry.actorId)}</strong> {entry.action}{' '}
                      <strong>{entry.target}</strong>
                    </span>
                    <span className="task-meta">{entry.detail}</span>
                  </div>
                  <span className="task-meta nowrap">{relativeTime(entry.at)}</span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Audit trail is restricted"
              hint="Sales cannot read the audit log. Switch to Accounts, Legal or Admin in Settings."
            />
          )}
        </section>
      )}

      {tab === 'policy' && (
        <>
          <section className="card">
            <header className="card-head">
              <div className="stack">
                <span className="card-title">Roles &amp; permissions</span>
                <span className="card-sub">
                  This table is the live permission matrix — the same one the reducer enforces, not a
                  description of it. You are signed in as <strong>{ROLE_LABEL[role]}</strong>.
                </span>
              </div>
            </header>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Action</th>
                    {ROLES.map((r) => (
                      <th key={r} className="num">
                        {ROLE_LABEL[r]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {POLICY_ROWS.map((row) => (
                    <tr key={row.permission}>
                      <td>{row.label}</td>
                      {ROLES.map((r) => (
                        <td key={r} className="num">
                          {can(r, row.permission) ? (
                            <span className="perm-yes" title="Allowed">
                              <Icon name="check" size={13} />
                            </span>
                          ) : (
                            <span className="perm-no" title="Denied">
                              —
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <header className="card-head">
              <div className="stack">
                <span className="card-title">Critical controls</span>
                <span className="card-sub">The non-negotiables, and where they are enforced.</span>
              </div>
            </header>
            <div className="card-body stack" style={{ gap: 10 }}>
              <p className="secondary">
                <strong>Separation of duties.</strong> Sales uploads receipts; only Accounts confirms
                them. Admin is deliberately excluded from <code>payment:confirm</code> — a control the
                MD can override is not a control.
              </p>
              <p className="secondary">
                <strong>No silent edits.</strong> A confirmed payment cannot be changed from the
                ledger. Corrections go through a Transaction edit approval and stay in the audit
                trail.
              </p>
              <p className="secondary">
                <strong>Money is confirmed money.</strong> Balances, commission, default status and
                allocation eligibility all read confirmed payments only, so an unvalidated receipt
                cannot move any number in the business.
              </p>
              <p className="secondary">
                <strong>Approval hierarchy.</strong> Discounts, special offers and allocations are
                requested by Sales and decided by Admin. Nothing self-approves.
              </p>
            </div>
          </section>
        </>
      )}
    </>
  );
}
