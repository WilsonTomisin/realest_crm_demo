import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { Avatar, Badge, DetailRow, Drawer, Field, Modal, SearchInput } from '../components/ui/Primitives';
import { moneyCompact, relativeDay, shortDate } from '../lib/format';
import { seesOnlyOwn } from '../lib/permissions';
import { addDaysIso, STAGE_LABEL, STAGE_ORDER, todayIso, useCrm } from '../store/CrmContext';
import type { Lead, LeadSource, LeadStage } from '../types';

const SOURCES: LeadSource[] = ['Website', 'Walk-in', 'Referral', 'Social media'];

const STAGE_COLOR: Record<LeadStage, string> = {
  new: 'var(--ordinal-1)',
  contacted: 'var(--ordinal-2)',
  'inspection-scheduled': 'var(--ordinal-3)',
  'inspection-done': 'var(--ordinal-4)',
  negotiation: 'var(--ordinal-5)',
  won: 'var(--ordinal-5)',
  lost: 'var(--ordinal-1)',
};

export function Leads() {
  const { state, dispatch, nextId, me, allowed } = useCrm();
  const [query, setQuery] = useState('');
  const [owner, setOwner] = useState('all');
  const [dragging, setDragging] = useState<string | null>(null);
  const [dropStage, setDropStage] = useState<LeadStage | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const canManage = allowed('lead:manage');
  const ownOnly = seesOnlyOwn(me.role);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.leads.filter((l) => {
      if (ownOnly && l.realtorId !== me.id) return false;
      if (!ownOnly && owner !== 'all' && l.realtorId !== owner) return false;
      if (!q) return true;
      return `${l.name} ${l.email} ${l.notes}`.toLowerCase().includes(q);
    });
  }, [state.leads, query, owner, ownOnly, me.id]);

  const lost = visible.filter((l) => l.stage === 'lost');
  const open = visible.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
  const won = visible.filter((l) => l.stage === 'won');
  const overdueFollowUps = open.filter((l) => l.nextFollowUp <= todayIso()).length;

  const realtorName = (id: string) => state.staff.find((s) => s.id === id)?.name ?? 'Unassigned';
  const estateName = (id: string | null) =>
    id ? (state.estates.find((e) => e.id === id)?.name ?? '—') : 'No estate yet';

  const move = (id: string, stage: LeadStage) => dispatch({ type: 'lead/stage', id, stage });

  const shift = (lead: Lead, direction: -1 | 1) => {
    const index = STAGE_ORDER.indexOf(lead.stage) + direction;
    if (index < 0 || index >= STAGE_ORDER.length) return;
    move(lead.id, STAGE_ORDER[index]);
  };

  const selectedLead = state.leads.find((l) => l.id === selected) ?? null;

  return (
    <>
      <div className="toolbar">
        <SearchInput value={query} onChange={setQuery} placeholder="Search leads" />
        {!ownOnly && (
          <select
            className="select"
            value={owner}
            aria-label="Filter by realtor"
            onChange={(e) => setOwner(e.target.value)}
          >
            <option value="all">All realtors</option>
            {state.staff
              .filter((s) => s.role === 'realtor')
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
        )}
        <span className="topbar-spacer" />
        <span className="secondary nowrap">
          <strong>{open.length}</strong> open · <strong>{won.length}</strong> won ·{' '}
          <strong>{lost.length}</strong> lost
        </span>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setAdding(true)}>
            <Icon name="plus" size={15} />
            New lead
          </button>
        )}
      </div>

      {overdueFollowUps > 0 && (
        <p className="page-intro">
          <Icon name="bolt" size={14} /> {overdueFollowUps} follow-up
          {overdueFollowUps === 1 ? '' : 's'} due today or earlier.
        </p>
      )}

      <div className="board">
        {STAGE_ORDER.map((stage) => {
          const inStage = visible.filter((l) => l.stage === stage);
          const value = inStage.reduce((s, l) => s + l.budget, 0);
          return (
            <div
              key={stage}
              className={`board-col${dropStage === stage ? ' drop-target' : ''}`}
              onDragOver={(e) => {
                if (!canManage) return;
                e.preventDefault();
                setDropStage(stage);
              }}
              onDragLeave={() => setDropStage((s) => (s === stage ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                if (dragging && canManage) move(dragging, stage);
                setDragging(null);
                setDropStage(null);
              }}
            >
              <div className="board-col-head">
                <span className="board-col-title">{STAGE_LABEL[stage]}</span>
                <span className="board-col-meta">
                  {inStage.length} · {moneyCompact(value)}
                </span>
              </div>
              <div className="board-stage-bar" style={{ background: STAGE_COLOR[stage] }} />
              <div className="board-col-body">
                {inStage.map((lead) => {
                  const due = lead.nextFollowUp <= todayIso();
                  return (
                    <article
                      key={lead.id}
                      className={`deal-card${dragging === lead.id ? ' dragging' : ''}`}
                      draggable={canManage}
                      onDragStart={() => setDragging(lead.id)}
                      onDragEnd={() => {
                        setDragging(null);
                        setDropStage(null);
                      }}
                    >
                      <button className="link-cell deal-title" onClick={() => setSelected(lead.id)}>
                        {lead.name}
                      </button>
                      <span className="deal-value">{moneyCompact(lead.budget)}</span>
                      <span className="task-meta">
                        {estateName(lead.estateId)} · {lead.plots} plot{lead.plots === 1 ? '' : 's'}
                      </span>
                      <div className="deal-meta">
                        <Avatar name={realtorName(lead.realtorId)} />
                        <span className={due ? 'delta delta-down' : ''}>
                          {relativeDay(lead.nextFollowUp)}
                        </span>
                        <span className="topbar-spacer" />
                        {canManage && (
                          <span className="stage-move">
                            <button
                              className="btn btn-ghost btn-icon btn-sm"
                              aria-label={`Move ${lead.name} back a stage`}
                              disabled={stage === STAGE_ORDER[0]}
                              onClick={() => shift(lead, -1)}
                            >
                              <Icon name="chevronLeft" size={13} />
                            </button>
                            <button
                              className="btn btn-ghost btn-icon btn-sm"
                              aria-label={`Move ${lead.name} forward a stage`}
                              disabled={stage === STAGE_ORDER[STAGE_ORDER.length - 1]}
                              onClick={() => shift(lead, 1)}
                            >
                              <Icon name="chevronRight" size={13} />
                            </button>
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
                {inStage.length === 0 && (
                  <p className="muted" style={{ padding: '8px 4px', fontSize: 12 }}>
                    {canManage ? 'Drop a lead here' : 'Nothing here'}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {lost.length > 0 && (
        <section className="card">
          <header className="card-head">
            <div className="stack">
              <span className="card-title">Closed lost</span>
              <span className="card-sub">Kept for nurture campaigns rather than deleted.</span>
            </div>
          </header>
          <div className="feed">
            {lost.map((l) => (
              <div key={l.id} className="feed-item">
                <Avatar name={l.name} />
                <div className="stack" style={{ flex: 1 }}>
                  <button className="link-cell" onClick={() => setSelected(l.id)}>
                    {l.name}
                  </button>
                  <span className="task-meta">{l.notes}</span>
                </div>
                <span className="task-meta nowrap">{moneyCompact(l.budget)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <p className="demo-note">
        <Icon name="bolt" size={15} />
        <span>
          Stages follow the framework: New → Contacted → Inspection scheduled → Inspection done →
          Negotiation → Closed. Converting a won lead creates the client, takes plots off the estate
          pool and queues the Contract of Sale with Legal.
        </span>
      </p>

      {selectedLead && (
        <LeadDrawer
          lead={selectedLead}
          realtorName={realtorName(selectedLead.realtorId)}
          estateName={estateName(selectedLead.estateId)}
          canManage={canManage}
          alreadyClient={state.clients.some((c) => c.email === selectedLead.email)}
          onClose={() => setSelected(null)}
          onStage={(s) => move(selectedLead.id, s)}
          onConvert={() => {
            dispatch({ type: 'lead/convert', id: selectedLead.id });
            setSelected(null);
          }}
        />
      )}

      {adding && (
        <NewLeadModal
          realtors={state.staff.filter((s) => s.role === 'realtor')}
          estates={state.estates}
          defaultRealtor={me.role === 'realtor' ? me.id : state.staff.find((s) => s.role === 'realtor')!.id}
          onClose={() => setAdding(false)}
          onSave={(draft) => {
            dispatch({ type: 'lead/add', lead: { ...draft, id: nextId('ld', state.leads) } });
            setAdding(false);
          }}
        />
      )}
    </>
  );
}

function LeadDrawer({
  lead,
  realtorName,
  estateName,
  canManage,
  alreadyClient,
  onClose,
  onStage,
  onConvert,
}: {
  lead: Lead;
  realtorName: string;
  estateName: string;
  canManage: boolean;
  alreadyClient: boolean;
  onClose: () => void;
  onStage: (s: LeadStage) => void;
  onConvert: () => void;
}) {
  const convertible = canManage && lead.estateId !== null && !alreadyClient && lead.stage !== 'lost';
  return (
    <Drawer
      title="Lead"
      onClose={onClose}
      footer={
        <>
          {canManage && lead.stage !== 'lost' && (
            <button className="btn btn-ghost btn-danger" onClick={() => onStage('lost')}>
              Mark lost
            </button>
          )}
          <button className="btn btn-primary" onClick={onConvert} disabled={!convertible}>
            Convert to client
            <Icon name="chevronRight" size={14} />
          </button>
        </>
      }
    >
      <div className="detail-section">
        <div className="row">
          <Avatar name={lead.name} large />
          <div className="stack">
            <span style={{ fontSize: 16, fontWeight: 650 }}>{lead.name}</span>
            <span className="task-meta">
              {estateName} · {lead.plots} plot{lead.plots === 1 ? '' : 's'}
            </span>
          </div>
        </div>
        <div className="chip-row">
          {STAGE_ORDER.map((s) => (
            <button
              key={s}
              className={`chip${lead.stage === s ? ' active' : ''}`}
              disabled={!canManage}
              onClick={() => onStage(s)}
            >
              {STAGE_LABEL[s]}
            </button>
          ))}
        </div>
        {alreadyClient && (
          <Badge tone="good">Already onboarded as a client</Badge>
        )}
      </div>

      <div className="detail-section">
        <div className="detail-grid">
          <DetailRow
            label="Phone"
            value={
              <a className="row" href={`tel:${lead.phone.replace(/[^\d]/g, '')}`}>
                <Icon name="phone" size={13} />
                {lead.phone}
              </a>
            }
          />
          <DetailRow
            label="Email"
            value={
              <a className="row" href={`mailto:${lead.email}`}>
                <Icon name="mail" size={13} />
                {lead.email}
              </a>
            }
          />
          <DetailRow label="Budget" value={moneyCompact(lead.budget)} />
          <DetailRow label="Source" value={lead.source} />
          <DetailRow label="Assigned to" value={realtorName} />
          <DetailRow label="Created" value={shortDate(lead.createdAt)} />
          <DetailRow label="Last touch" value={relativeDay(lead.lastTouch)} />
          <DetailRow label="Next follow-up" value={relativeDay(lead.nextFollowUp)} />
        </div>
      </div>

      <div className="detail-section">
        <span className="detail-key">Notes</span>
        <p className="secondary">{lead.notes}</p>
      </div>
    </Drawer>
  );
}

function NewLeadModal({
  realtors,
  estates,
  defaultRealtor,
  onClose,
  onSave,
}: {
  realtors: { id: string; name: string; estateIds: string[] }[];
  estates: { id: string; name: string; pricePerPlot: number }[];
  defaultRealtor: string;
  onClose: () => void;
  onSave: (lead: Omit<Lead, 'id'>) => void;
}) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    source: 'Website' as LeadSource,
    estateId: estates[0]?.id ?? '',
    plots: '1',
    realtorId: defaultRealtor,
    notes: '',
  });

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const valid = form.name.trim().length > 1 && form.phone.trim().length > 5;
  const estate = estates.find((e) => e.id === form.estateId);
  const budget = (estate?.pricePerPlot ?? 0) * (Number(form.plots) || 1);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onSave({
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || '—',
      source: form.source,
      stage: 'new',
      estateId: form.estateId || null,
      plots: Number(form.plots) || 1,
      budget,
      realtorId: form.realtorId,
      createdAt: todayIso(),
      lastTouch: todayIso(),
      nextFollowUp: addDaysIso(1),
      notes: form.notes.trim() || 'Captured from the leads board.',
    });
  };

  return (
    <Modal
      title="New lead"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={submit} disabled={!valid}>
            Add lead
          </button>
        </>
      }
    >
      <form className="modal-body" onSubmit={submit}>
        <div className="form-grid">
          <Field label="Full name">
            <input
              className="input"
              autoFocus
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="Chidi Eze"
            />
          </Field>
          <Field label="Phone">
            <input
              className="input"
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
              placeholder="0803 555 0000"
            />
          </Field>
          <Field label="Email">
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              placeholder="chidi@example.com"
            />
          </Field>
          <Field label="Source">
            <select
              className="select"
              value={form.source}
              onChange={(e) => set('source', e.target.value as LeadSource)}
            >
              {SOURCES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Estate of interest">
            <select
              className="select"
              value={form.estateId}
              onChange={(e) => set('estateId', e.target.value)}
            >
              {estates.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Plots">
            <input
              className="input"
              type="number"
              min={1}
              value={form.plots}
              onChange={(e) => set('plots', e.target.value)}
            />
          </Field>
          <Field label="Assigned realtor" span2>
            <select
              className="select"
              value={form.realtorId}
              onChange={(e) => set('realtorId', e.target.value)}
            >
              {realtors.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Notes" span2>
            <textarea
              className="textarea"
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="Where the lead came from, timeline, payment preference…"
            />
          </Field>
        </div>
        <p className="secondary" style={{ fontSize: 12.5 }}>
          Budget is derived from the estate price: {moneyCompact(budget)}.
        </p>
      </form>
    </Modal>
  );
}
