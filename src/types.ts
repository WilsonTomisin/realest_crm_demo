/**
 * Domain model for the CRM framework: an estate-sales company that sells plots
 * on instalment plans, where Sales raises payments but only Accounts may
 * confirm them, and allocation happens after a payment threshold plus an
 * admin approval.
 */

/** Separation of duties is enforced against this, not against a person. */
export type Role = 'realtor' | 'accounts' | 'legal' | 'admin';

export interface Staff {
  id: string;
  name: string;
  role: Role;
  title: string;
  team: string;
  /** Estates this person is assigned to sell. */
  estateIds: string[];
  phone: string;
  email: string;
  /** Percentage of confirmed payment value earned as commission. */
  commissionRate: number;
  /** Last 30 working days — the operations productivity view. */
  attendance: { present: number; late: number; absent: number };
}

export type LeadSource = 'Website' | 'Walk-in' | 'Referral' | 'Social media';

/** The framework's pipeline, verbatim. */
export type LeadStage =
  | 'new'
  | 'contacted'
  | 'inspection-scheduled'
  | 'inspection-done'
  | 'negotiation'
  | 'won'
  | 'lost';

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  source: LeadSource;
  stage: LeadStage;
  estateId: string | null;
  /** Plots the prospect is asking about. */
  plots: number;
  budget: number;
  realtorId: string;
  createdAt: string;
  lastTouch: string;
  nextFollowUp: string;
  notes: string;
}

export type TitleStatus = 'C of O' | 'Governor consent' | 'Gazette' | 'Excision in view';

export interface Estate {
  id: string;
  name: string;
  area: string;
  lga: string;
  state: string;
  plotSizeSqm: number;
  pricePerPlot: number;
  titleStatus: TitleStatus;
  launchedAt: string;
}

export type PlotStatus = 'available' | 'reserved' | 'sold';

export interface Plot {
  id: string;
  estateId: string;
  number: string;
  status: PlotStatus;
  clientId: string | null;
}

export type PaymentFrequency = 'Outright' | 'Monthly';

export interface PaymentPlan {
  total: number;
  deposit: number;
  instalmentAmount: number;
  instalmentCount: number;
  frequency: PaymentFrequency;
  startDate: string;
  nextDueDate: string;
}

export type AllocationStatus = 'not-eligible' | 'eligible' | 'pending-approval' | 'allocated';

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  /** New vs existing client — the framework's classification. */
  isExisting: boolean;
  realtorId: string;
  estateId: string;
  plotIds: string[];
  plan: PaymentPlan;
  /** Naira of default penalty already applied. */
  penalties: number;
  allocationStatus: AllocationStatus;
  allocationApprovedBy: string | null;
  allocatedAt: string | null;
  /** Login code for the client portal. */
  portalCode: string;
  createdAt: string;
  /** Handed to Debt Recovery. */
  escalated: boolean;
}

export type PaymentMethod = 'Bank transfer' | 'POS' | 'Cash' | 'Cheque';
export type PaymentStatus = 'pending' | 'confirmed' | 'rejected';
export type PaymentKind = 'deposit' | 'instalment' | 'penalty';

export interface Payment {
  id: string;
  clientId: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  paidAt: string;
  /** Who uploaded the receipt — never who validates it. */
  loggedBy: string;
  status: PaymentStatus;
  confirmedBy: string | null;
  confirmedAt: string | null;
  receiptNo: string | null;
  kind: PaymentKind;
  note: string;
}

export type ApprovalKind = 'Allocation' | 'Discount' | 'Special offer' | 'Transaction edit';
export type ApprovalStatus = 'pending' | 'approved' | 'declined';

export interface Approval {
  id: string;
  kind: ApprovalKind;
  subject: string;
  detail: string;
  amount: number | null;
  requestedBy: string;
  requestedAt: string;
  status: ApprovalStatus;
  decidedBy: string | null;
  decidedAt: string | null;
  /** Set for allocation requests so approval can complete the workflow. */
  clientId: string | null;
}

export type DocumentKind =
  | 'Contract of Sale'
  | 'Payment plan agreement'
  | 'Survey plan'
  | 'Allocation letter'
  | 'Deed of Assignment'
  | 'C of O';

export type DocumentStatus = 'awaiting-upload' | 'in-review' | 'signed' | 'expired';

export interface LegalDocument {
  id: string;
  clientId: string;
  kind: DocumentKind;
  status: DocumentStatus;
  uploadedAt: string | null;
  /** Drives the document-expiry alerts. */
  expiresAt: string | null;
}

export type TaskType = 'call' | 'email' | 'inspection' | 'followup' | 'paperwork' | 'collection';

export interface Task {
  id: string;
  title: string;
  type: TaskType;
  dueDate: string;
  done: boolean;
  relatedTo: string;
  assigneeId: string;
}

/** Every state change worth answering "who did what, when" about. */
export interface AuditEntry {
  id: string;
  actorId: string;
  action: string;
  target: string;
  at: string;
  detail: string;
}

export type MessageChannel = 'SMS' | 'Email' | 'WhatsApp';

export interface MessageLog {
  id: string;
  channel: MessageChannel;
  template: string;
  audience: string;
  recipients: number;
  sentAt: string;
  automated: boolean;
}

export interface CrmState {
  staff: Staff[];
  leads: Lead[];
  estates: Estate[];
  plots: Plot[];
  clients: Client[];
  payments: Payment[];
  approvals: Approval[];
  documents: LegalDocument[];
  tasks: Task[];
  audit: AuditEntry[];
  messages: MessageLog[];
  /** Who you are signed in as — drives every permission check. */
  currentStaffId: string;
}
