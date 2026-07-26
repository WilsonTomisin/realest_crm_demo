import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import type { ReactNode } from 'react';
import { initialState, PENALTY_RATE, TODAY } from '../data/seed';
import { penaltyAmount } from '../lib/finance';
import { can } from '../lib/permissions';
import type { Permission } from '../lib/permissions';
import type {
  Approval,
  Client,
  CrmState,
  DocumentStatus,
  Lead,
  LeadStage,
  MessageChannel,
  PaymentMethod,
  PlotStatus,
  Role,
  Task,
} from '../types';

const STORAGE_KEY = 'realest-crm:v3';

type Action =
  | { type: 'staff/switch'; id: string }
  | { type: 'lead/add'; lead: Lead }
  | { type: 'lead/stage'; id: string; stage: LeadStage }
  | { type: 'lead/convert'; id: string }
  | { type: 'payment/log'; clientId: string; amount: number; method: PaymentMethod; reference: string }
  | { type: 'payment/confirm'; id: string }
  | { type: 'payment/reject'; id: string; reason: string }
  | { type: 'penalty/apply'; clientId: string }
  | { type: 'client/escalate'; id: string }
  | { type: 'allocation/request'; clientId: string }
  | { type: 'approval/decide'; id: string; approved: boolean }
  | { type: 'document/status'; id: string; status: DocumentStatus }
  | { type: 'plot/status'; id: string; status: PlotStatus }
  | { type: 'task/toggle'; id: string }
  | { type: 'task/add'; task: Task }
  | { type: 'message/send'; channel: MessageChannel; template: string; audience: string; recipients: number }
  | { type: 'reset' };

function nextId(prefix: string, existing: { id: string }[]): string {
  const max = existing.reduce((acc, item) => {
    const n = Number(item.id.split('-').pop());
    return Number.isFinite(n) ? Math.max(acc, n) : acc;
  }, 0);
  return `${prefix}-${String(max + 1).padStart(3, '0')}`;
}

export function todayIso(): string {
  return TODAY.toISOString().slice(0, 10);
}

export function addDaysIso(days: number): string {
  const d = new Date(TODAY);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Nothing mutates without leaving a row here. */
function log(state: CrmState, action: string, target: string, detail: string): CrmState {
  return {
    ...state,
    audit: [
      {
        id: nextId('au', state.audit),
        actorId: state.currentStaffId,
        action,
        target,
        at: new Date(TODAY).toISOString(),
        detail,
      },
      ...state.audit,
    ].slice(0, 80),
  };
}

function nextReceiptNo(state: CrmState): string {
  const used = state.payments
    .map((p) => Number(p.receiptNo?.split('-').pop() ?? 0))
    .filter((n) => Number.isFinite(n));
  return `RCP-2026-${String(Math.max(0, ...used) + 1).padStart(4, '0')}`;
}

function currentRole(state: CrmState): Role {
  return state.staff.find((s) => s.id === state.currentStaffId)?.role ?? 'realtor';
}

function guard(state: CrmState, permission: Permission): boolean {
  return can(currentRole(state), permission);
}

export const STAGE_ORDER: LeadStage[] = [
  'new',
  'contacted',
  'inspection-scheduled',
  'inspection-done',
  'negotiation',
  'won',
];

export const STAGE_LABEL: Record<LeadStage, string> = {
  new: 'New',
  contacted: 'Contacted',
  'inspection-scheduled': 'Inspection scheduled',
  'inspection-done': 'Inspection done',
  negotiation: 'Negotiation',
  won: 'Closed won',
  lost: 'Closed lost',
};

const DEPOSIT_SHARE = 0.3;
const INSTALMENT_COUNT = 12;

function reducer(state: CrmState, action: Action): CrmState {
  switch (action.type) {
    case 'staff/switch': {
      const member = state.staff.find((s) => s.id === action.id);
      if (!member) return state;
      return { ...state, currentStaffId: action.id };
    }

    case 'lead/add': {
      if (!guard(state, 'lead:manage')) return state;
      const next = { ...state, leads: [action.lead, ...state.leads] };
      return log(next, 'added a new lead', action.lead.name, `Source: ${action.lead.source}.`);
    }

    case 'lead/stage': {
      if (!guard(state, 'lead:manage')) return state;
      const lead = state.leads.find((l) => l.id === action.id);
      if (!lead || lead.stage === action.stage) return state;
      const next = {
        ...state,
        leads: state.leads.map((l) =>
          l.id === action.id ? { ...l, stage: action.stage, lastTouch: todayIso() } : l,
        ),
      };
      return log(
        next,
        `moved lead to ${STAGE_LABEL[action.stage]}`,
        lead.name,
        `From ${STAGE_LABEL[lead.stage]}.`,
      );
    }

    case 'lead/convert': {
      if (!guard(state, 'client:manage')) return state;
      const lead = state.leads.find((l) => l.id === action.id);
      if (!lead || !lead.estateId) return state;
      const estate = state.estates.find((e) => e.id === lead.estateId);
      if (!estate) return state;

      // Take the requested number of plots off the top of the estate's pool.
      const free = state.plots.filter((p) => p.estateId === estate.id && p.status === 'available');
      if (free.length < lead.plots) return state;
      const taken = free.slice(0, lead.plots);
      const clientId = nextId('cl', state.clients);

      const total = estate.pricePerPlot * lead.plots;
      const deposit = Math.round(total * DEPOSIT_SHARE);
      const client: Client = {
        id: clientId,
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        city: estate.state,
        isExisting: false,
        realtorId: lead.realtorId,
        estateId: estate.id,
        plotIds: taken.map((p) => p.id),
        plan: {
          total,
          deposit,
          instalmentAmount: Math.round((total - deposit) / INSTALMENT_COUNT),
          instalmentCount: INSTALMENT_COUNT,
          frequency: 'Monthly',
          startDate: todayIso(),
          nextDueDate: addDaysIso(30),
        },
        penalties: 0,
        allocationStatus: 'not-eligible',
        allocationApprovedBy: null,
        allocatedAt: null,
        portalCode: `RC-${String(5000 + state.clients.length * 37).slice(0, 4)}`,
        createdAt: todayIso(),
        escalated: false,
      };

      const next: CrmState = {
        ...state,
        leads: state.leads.map((l) => (l.id === action.id ? { ...l, stage: 'won' } : l)),
        clients: [client, ...state.clients],
        plots: state.plots.map((p) =>
          taken.some((t) => t.id === p.id) ? { ...p, status: 'sold', clientId } : p,
        ),
        documents: [
          {
            id: nextId('dc', state.documents),
            clientId,
            kind: 'Contract of Sale',
            status: 'awaiting-upload',
            uploadedAt: null,
            expiresAt: null,
          },
          ...state.documents,
        ],
      };
      return log(
        next,
        'converted lead to client',
        lead.name,
        `${lead.plots} plot(s) at ${estate.name}. Contract of Sale queued with Legal.`,
      );
    }

    case 'payment/log': {
      if (!guard(state, 'payment:log')) return state;
      const client = state.clients.find((c) => c.id === action.clientId);
      if (!client) return state;
      const next: CrmState = {
        ...state,
        payments: [
          {
            id: nextId('pm', state.payments),
            clientId: action.clientId,
            amount: action.amount,
            method: action.method,
            reference: action.reference,
            paidAt: todayIso(),
            loggedBy: state.currentStaffId,
            status: 'pending',
            confirmedBy: null,
            confirmedAt: null,
            receiptNo: null,
            kind: 'instalment',
            note: 'Receipt uploaded — awaiting Accounts confirmation',
          },
          ...state.payments,
        ],
      };
      return log(
        next,
        'logged a payment',
        `${client.name} — ${action.reference}`,
        'Uploaded for validation. No balance changes until Accounts confirms.',
      );
    }

    case 'payment/confirm': {
      if (!guard(state, 'payment:confirm')) return state;
      const payment = state.payments.find((p) => p.id === action.id);
      if (!payment || payment.status !== 'pending') return state;
      const client = state.clients.find((c) => c.id === payment.clientId);
      const receiptNo = nextReceiptNo(state);
      const next: CrmState = {
        ...state,
        payments: state.payments.map((p) =>
          p.id === action.id
            ? {
                ...p,
                status: 'confirmed',
                confirmedBy: state.currentStaffId,
                confirmedAt: todayIso(),
                receiptNo,
              }
            : p,
        ),
        // Confirming a payment rolls the plan's next due date forward.
        clients: state.clients.map((c) =>
          c.id === payment.clientId
            ? { ...c, plan: { ...c.plan, nextDueDate: addDaysIso(30) } }
            : c,
        ),
      };
      return log(
        next,
        'confirmed payment',
        `${client?.name ?? payment.clientId} — ${payment.reference}`,
        `Receipt ${receiptNo} generated automatically.`,
      );
    }

    case 'payment/reject': {
      if (!guard(state, 'payment:confirm')) return state;
      const payment = state.payments.find((p) => p.id === action.id);
      if (!payment || payment.status !== 'pending') return state;
      const client = state.clients.find((c) => c.id === payment.clientId);
      const next: CrmState = {
        ...state,
        payments: state.payments.map((p) =>
          p.id === action.id ? { ...p, status: 'rejected', note: action.reason } : p,
        ),
      };
      return log(
        next,
        'rejected payment',
        `${client?.name ?? payment.clientId} — ${payment.reference}`,
        action.reason,
      );
    }

    case 'penalty/apply': {
      if (!guard(state, 'penalty:apply')) return state;
      const client = state.clients.find((c) => c.id === action.clientId);
      if (!client) return state;
      const charge = penaltyAmount(client, PENALTY_RATE);
      const next: CrmState = {
        ...state,
        clients: state.clients.map((c) =>
          c.id === action.clientId ? { ...c, penalties: c.penalties + charge } : c,
        ),
        messages: [
          {
            id: nextId('ms', state.messages),
            channel: 'SMS',
            template: 'Default notice — 5% penalty applied',
            audience: client.name,
            recipients: 1,
            sentAt: new Date(TODAY).toISOString(),
            automated: true,
          },
          ...state.messages,
        ],
      };
      return log(
        next,
        'applied default penalty',
        `${client.name} — ₦${charge.toLocaleString('en-NG')}`,
        `${Math.round(PENALTY_RATE * 100)}% of the missed instalment. Default notice sent.`,
      );
    }

    case 'client/escalate': {
      if (!guard(state, 'client:escalate')) return state;
      const client = state.clients.find((c) => c.id === action.id);
      if (!client || client.escalated) return state;
      const next: CrmState = {
        ...state,
        clients: state.clients.map((c) => (c.id === action.id ? { ...c, escalated: true } : c)),
      };
      return log(next, 'escalated client', client.name, 'Handed to Debt Recovery.');
    }

    case 'allocation/request': {
      if (!guard(state, 'allocation:request')) return state;
      const client = state.clients.find((c) => c.id === action.clientId);
      if (!client || client.allocationStatus !== 'eligible') return state;
      const approval: Approval = {
        id: nextId('ap', state.approvals),
        kind: 'Allocation',
        subject: `${client.name} — allocation request`,
        detail: 'Payment threshold met. Awaiting Admin approval before the letter is issued.',
        amount: null,
        requestedBy: state.currentStaffId,
        requestedAt: new Date(TODAY).toISOString(),
        status: 'pending',
        decidedBy: null,
        decidedAt: null,
        clientId: client.id,
      };
      const next: CrmState = {
        ...state,
        approvals: [approval, ...state.approvals],
        clients: state.clients.map((c) =>
          c.id === client.id ? { ...c, allocationStatus: 'pending-approval' } : c,
        ),
      };
      return log(next, 'requested allocation approval', client.name, 'Sent to Admin for approval.');
    }

    case 'approval/decide': {
      if (!guard(state, 'approval:decide')) return state;
      const approval = state.approvals.find((a) => a.id === action.id);
      if (!approval || approval.status !== 'pending') return state;

      let next: CrmState = {
        ...state,
        approvals: state.approvals.map((a) =>
          a.id === action.id
            ? {
                ...a,
                status: action.approved ? 'approved' : 'declined',
                decidedBy: state.currentStaffId,
                decidedAt: new Date(TODAY).toISOString(),
              }
            : a,
        ),
      };

      // Approving an allocation completes the workflow: status, letter, audit.
      if (approval.kind === 'Allocation' && approval.clientId) {
        const clientId = approval.clientId;
        next = {
          ...next,
          clients: next.clients.map((c) =>
            c.id === clientId
              ? {
                  ...c,
                  allocationStatus: action.approved ? 'allocated' : 'eligible',
                  allocationApprovedBy: action.approved ? state.currentStaffId : null,
                  allocatedAt: action.approved ? todayIso() : null,
                }
              : c,
          ),
          documents: action.approved
            ? [
                {
                  id: nextId('dc', next.documents),
                  clientId,
                  kind: 'Allocation letter' as const,
                  status: 'in-review' as const,
                  uploadedAt: todayIso(),
                  expiresAt: null,
                },
                ...next.documents,
              ]
            : next.documents,
        };
      }

      return log(
        next,
        action.approved ? `approved ${approval.kind.toLowerCase()}` : `declined ${approval.kind.toLowerCase()}`,
        approval.subject,
        approval.detail,
      );
    }

    case 'document/status': {
      if (!guard(state, 'document:manage')) return state;
      const doc = state.documents.find((d) => d.id === action.id);
      if (!doc) return state;
      const client = state.clients.find((c) => c.id === doc.clientId);
      const next: CrmState = {
        ...state,
        documents: state.documents.map((d) =>
          d.id === action.id
            ? {
                ...d,
                status: action.status,
                uploadedAt: d.uploadedAt ?? (action.status === 'awaiting-upload' ? null : todayIso()),
              }
            : d,
        ),
      };
      return log(
        next,
        `marked document ${action.status.replace('-', ' ')}`,
        `${client?.name ?? doc.clientId} — ${doc.kind}`,
        'Document status updated by Legal.',
      );
    }

    case 'plot/status': {
      if (!guard(state, 'client:manage')) return state;
      const plot = state.plots.find((p) => p.id === action.id);
      if (!plot || plot.status === 'sold') return state;
      const next: CrmState = {
        ...state,
        plots: state.plots.map((p) => (p.id === action.id ? { ...p, status: action.status } : p)),
      };
      return log(next, `marked plot ${action.status}`, plot.number, 'Plot status updated.');
    }

    case 'task/toggle':
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)),
      };

    case 'task/add':
      return { ...state, tasks: [action.task, ...state.tasks] };

    case 'message/send': {
      if (!guard(state, 'message:send')) return state;
      const next: CrmState = {
        ...state,
        messages: [
          {
            id: nextId('ms', state.messages),
            channel: action.channel,
            template: action.template,
            audience: action.audience,
            recipients: action.recipients,
            sentAt: new Date(TODAY).toISOString(),
            automated: false,
          },
          ...state.messages,
        ],
      };
      return log(
        next,
        'sent a bulk message',
        `${action.template} (${action.channel})`,
        `${action.recipients} recipient(s) — ${action.audience}.`,
      );
    }

    case 'reset':
      return initialState();

    default:
      return state;
  }
}

function loadState(): CrmState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as CrmState;
    // Guard against a stale shape from an older build of the demo.
    if (!parsed.clients || !parsed.payments || !parsed.estates || !parsed.staff) {
      return initialState();
    }
    return parsed;
  } catch {
    return initialState();
  }
}

interface CrmContextValue {
  state: CrmState;
  dispatch: React.Dispatch<Action>;
  nextId: typeof nextId;
  /** The signed-in staff member — every permission check reads from this. */
  me: CrmState['staff'][number];
  role: Role;
  allowed: (permission: Permission) => boolean;
}

const CrmContext = createContext<CrmContextValue | null>(null);

export function CrmProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked (private mode) — the demo still works in memory.
    }
  }, [state]);

  const value = useMemo(() => {
    const me = state.staff.find((s) => s.id === state.currentStaffId) ?? state.staff[0];
    return {
      state,
      dispatch,
      nextId,
      me,
      role: me.role,
      allowed: (permission: Permission) => can(me.role, permission),
    };
  }, [state]);

  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
}

export function useCrm(): CrmContextValue {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error('useCrm must be used inside <CrmProvider>');
  return ctx;
}
