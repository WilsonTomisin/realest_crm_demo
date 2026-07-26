import { ALLOCATION_THRESHOLD, TODAY } from '../data/seed';
import type { Client, CrmState, Lead, Payment, Staff } from '../types';

/**
 * Every money figure in the app is derived from *confirmed* payments only.
 * A receipt a realtor has uploaded but Accounts has not validated changes
 * nothing — no balance, no commission, no allocation eligibility. That is the
 * framework's separation of duties expressed as arithmetic.
 */

export function confirmedFor(payments: Payment[], clientId: string): Payment[] {
  return payments.filter((p) => p.clientId === clientId && p.status === 'confirmed');
}

export function pendingFor(payments: Payment[], clientId: string): Payment[] {
  return payments.filter((p) => p.clientId === clientId && p.status === 'pending');
}

export function paidTotal(payments: Payment[], clientId: string): number {
  return confirmedFor(payments, clientId).reduce((s, p) => s + p.amount, 0);
}

export function pendingTotal(payments: Payment[], clientId: string): number {
  return pendingFor(payments, clientId).reduce((s, p) => s + p.amount, 0);
}

/** Contract value plus any penalties the client has accrued. */
export function totalDue(client: Client): number {
  return client.plan.total + client.penalties;
}

export function outstanding(client: Client, payments: Payment[]): number {
  return Math.max(0, totalDue(client) - paidTotal(payments, client.id));
}

export function paidShare(client: Client, payments: Payment[]): number {
  const due = totalDue(client);
  return due === 0 ? 1 : Math.min(1, paidTotal(payments, client.id) / due);
}

export function daysOverdue(client: Client, payments: Payment[]): number {
  if (outstanding(client, payments) <= 0) return 0;
  const due = new Date(`${client.plan.nextDueDate}T09:00:00`).getTime();
  const days = Math.floor((TODAY.getTime() - due) / 86_400_000);
  return days > 0 ? days : 0;
}

export type ClientPaymentStatus = 'active' | 'defaulting' | 'completed';

export function clientStatus(client: Client, payments: Payment[]): ClientPaymentStatus {
  if (outstanding(client, payments) <= 0) return 'completed';
  return daysOverdue(client, payments) > 0 ? 'defaulting' : 'active';
}

/** The framework escalates to Debt Recovery once a default has run 30 days. */
export function shouldEscalate(client: Client, payments: Payment[]): boolean {
  return !client.escalated && daysOverdue(client, payments) >= 30;
}

export function allocationEligible(client: Client, payments: Payment[]): boolean {
  return paidShare(client, payments) >= ALLOCATION_THRESHOLD;
}

/** One missed instalment's worth of penalty, at the configured rate. */
export function penaltyAmount(client: Client, rate: number): number {
  const base = client.plan.instalmentAmount || client.plan.total;
  return Math.round(base * rate);
}

export interface RealtorStats {
  staff: Staff;
  leadsHandled: number;
  inspections: number;
  closed: number;
  conversion: number;
  clients: number;
  /** Confirmed collections on this realtor's clients. */
  revenue: number;
  /** Commission is earned on confirmed money only. */
  commission: number;
}

const INSPECTED: Lead['stage'][] = ['inspection-done', 'negotiation', 'won'];

export function realtorStats(state: CrmState): RealtorStats[] {
  return state.staff
    .filter((s) => s.role === 'realtor')
    .map((member) => {
      const leads = state.leads.filter((l) => l.realtorId === member.id);
      const closed = leads.filter((l) => l.stage === 'won').length;
      const owned = state.clients.filter((c) => c.realtorId === member.id);
      const revenue = owned.reduce((sum, c) => sum + paidTotal(state.payments, c.id), 0);
      return {
        staff: member,
        leadsHandled: leads.length,
        inspections: leads.filter((l) => INSPECTED.includes(l.stage)).length,
        closed,
        conversion: leads.length ? (closed / leads.length) * 100 : 0,
        clients: owned.length,
        revenue,
        commission: Math.round((revenue * member.commissionRate) / 100),
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

export interface FinanceSummary {
  confirmed: number;
  awaiting: number;
  outstanding: number;
  penalties: number;
  defaulting: number;
  completed: number;
  active: number;
  defaultRate: number;
}

export function financeSummary(state: CrmState): FinanceSummary {
  let confirmed = 0;
  let owed = 0;
  let penalties = 0;
  const counts = { active: 0, defaulting: 0, completed: 0 };

  for (const client of state.clients) {
    confirmed += paidTotal(state.payments, client.id);
    owed += outstanding(client, state.payments);
    penalties += client.penalties;
    counts[clientStatus(client, state.payments)] += 1;
  }

  const awaiting = state.payments
    .filter((p) => p.status === 'pending')
    .reduce((s, p) => s + p.amount, 0);

  return {
    confirmed,
    awaiting,
    outstanding: owed,
    penalties,
    defaulting: counts.defaulting,
    completed: counts.completed,
    active: counts.active,
    defaultRate: state.clients.length ? (counts.defaulting / state.clients.length) * 100 : 0,
  };
}
