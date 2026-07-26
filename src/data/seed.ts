import type {
  Approval,
  AuditEntry,
  Client,
  CrmState,
  Estate,
  Lead,
  LeadSource,
  LeadStage,
  LegalDocument,
  MessageLog,
  Payment,
  PaymentFrequency,
  Plot,
  Staff,
  Task,
  TaskType,
} from '../types';

/**
 * Static demo data. Everything the MVP shows comes from this file — there is no
 * backend. `TODAY` anchors every relative date so the demo reads the same on any
 * machine on any day.
 */
export const TODAY = new Date('2026-07-25T09:00:00');

/** Days offset from TODAY as an ISO date string. Negative = past. */
function day(offset: number): string {
  const d = new Date(TODAY);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

function hoursAgo(h: number): string {
  return new Date(TODAY.getTime() - h * 3_600_000).toISOString();
}

/** Default penalty on a missed instalment — the framework's 5%. */
export const PENALTY_RATE = 0.05;
/** Share of the plan that must be paid before a plot can be allocated. */
export const ALLOCATION_THRESHOLD = 0.7;

export const staff: Staff[] = [
  {
    id: 'st-1',
    name: 'Adaeze Nwosu',
    role: 'admin',
    title: 'Managing Director',
    team: 'Executive',
    estateIds: ['es-1', 'es-2', 'es-3', 'es-4', 'es-5'],
    phone: '0803 555 0100',
    email: 'adaeze@realest.ng',
    commissionRate: 0,
    attendance: { present: 28, late: 1, absent: 1 },
  },
  {
    id: 'st-2',
    name: 'Tunde Bakare',
    role: 'realtor',
    title: 'Team Lead, Sales',
    team: 'Alpha',
    estateIds: ['es-1', 'es-2'],
    phone: '0805 555 0121',
    email: 'tunde@realest.ng',
    commissionRate: 5,
    attendance: { present: 27, late: 2, absent: 1 },
  },
  {
    id: 'st-3',
    name: 'Halima Yusuf',
    role: 'realtor',
    title: 'Senior Realtor',
    team: 'Alpha',
    estateIds: ['es-1', 'es-4'],
    phone: '0806 555 0134',
    email: 'halima@realest.ng',
    commissionRate: 4.5,
    attendance: { present: 29, late: 1, absent: 0 },
  },
  {
    id: 'st-4',
    name: 'Chinedu Okafor',
    role: 'realtor',
    title: 'Realtor',
    team: 'Bravo',
    estateIds: ['es-2', 'es-3'],
    phone: '0703 555 0148',
    email: 'chinedu@realest.ng',
    commissionRate: 4,
    attendance: { present: 24, late: 4, absent: 2 },
  },
  {
    id: 'st-5',
    name: 'Ngozi Eze',
    role: 'realtor',
    title: 'Realtor',
    team: 'Bravo',
    estateIds: ['es-3', 'es-5'],
    phone: '0813 555 0159',
    email: 'ngozi@realest.ng',
    commissionRate: 4,
    attendance: { present: 26, late: 3, absent: 1 },
  },
  {
    id: 'st-6',
    name: 'Folake Adewale',
    role: 'accounts',
    title: 'Head of Accounts',
    team: 'Finance',
    estateIds: [],
    phone: '0802 555 0166',
    email: 'folake@realest.ng',
    commissionRate: 0,
    attendance: { present: 30, late: 0, absent: 0 },
  },
  {
    id: 'st-7',
    name: 'Ibrahim Sani',
    role: 'accounts',
    title: 'Accounts Officer',
    team: 'Finance',
    estateIds: [],
    phone: '0902 555 0173',
    email: 'ibrahim@realest.ng',
    commissionRate: 0,
    attendance: { present: 28, late: 2, absent: 0 },
  },
  {
    id: 'st-8',
    name: 'Emeka Obiora',
    role: 'legal',
    title: 'Legal Officer',
    team: 'Legal',
    estateIds: [],
    phone: '0810 555 0188',
    email: 'emeka@realest.ng',
    commissionRate: 0,
    attendance: { present: 29, late: 0, absent: 1 },
  },
];

export const estates: Estate[] = [
  {
    id: 'es-1',
    name: 'Emerald Court Estate',
    area: 'Sangotedo',
    lga: 'Eti-Osa',
    state: 'Lagos',
    plotSizeSqm: 500,
    pricePerPlot: 18_000_000,
    titleStatus: 'C of O',
    launchedAt: day(-300),
  },
  {
    id: 'es-2',
    name: 'Golden Heritage Estate',
    area: 'Eleko',
    lga: 'Ibeju-Lekki',
    state: 'Lagos',
    plotSizeSqm: 500,
    pricePerPlot: 12_500_000,
    titleStatus: 'Gazette',
    launchedAt: day(-210),
  },
  {
    id: 'es-3',
    name: 'Peace Haven Gardens',
    area: 'Mowe',
    lga: 'Obafemi Owode',
    state: 'Ogun',
    plotSizeSqm: 600,
    pricePerPlot: 6_500_000,
    titleStatus: 'Excision in view',
    launchedAt: day(-150),
  },
  {
    id: 'es-4',
    name: 'Royal Crest Estate',
    area: 'Kuje',
    lga: 'Kuje',
    state: 'FCT',
    plotSizeSqm: 500,
    pricePerPlot: 9_800_000,
    titleStatus: 'Governor consent',
    launchedAt: day(-90),
  },
  {
    id: 'es-5',
    name: 'Harmony Ridge Estate',
    area: 'Rumuodara',
    lga: 'Obio-Akpor',
    state: 'Rivers',
    plotSizeSqm: 465,
    pricePerPlot: 8_200_000,
    titleStatus: 'C of O',
    launchedAt: day(-120),
  },
];

/** Plots per estate, and how many beyond the sold ones are held as reserved. */
const PLOT_LAYOUT: Record<string, { count: number; prefix: string; reserved: number }> = {
  'es-1': { count: 40, prefix: 'EC', reserved: 4 },
  'es-2': { count: 48, prefix: 'GH', reserved: 5 },
  'es-3': { count: 36, prefix: 'PH', reserved: 3 },
  'es-4': { count: 30, prefix: 'RC', reserved: 3 },
  'es-5': { count: 24, prefix: 'HR', reserved: 2 },
};

type ClientTuple = [
  string, // name
  string, // phone
  string, // email
  string, // city
  boolean, // existing client
  string, // realtorId
  string, // estateId
  number, // plots bought
  PaymentFrequency,
  number, // instalments already paid
  number, // payments awaiting Accounts confirmation
  number, // next due date, days from today
  number, // penalties applied (count of 5% charges)
  number, // created, days ago
  boolean, // escalated to debt recovery
];

const clientRows: ClientTuple[] = [
  ['Amaka Bello', '0803 555 0142', 'amaka.bello@gmail.com', 'Lagos', true, 'st-2', 'es-1', 2, 'Monthly', 8, 0, 6, 0, 240, false],
  ['Emeka Nwachukwu', '0703 555 0177', 'emeka@nwachukwuandsons.ng', 'Lagos', false, 'st-2', 'es-1', 1, 'Monthly', 4, 1, 12, 0, 150, false],
  ['Danjuma Sule', '0816 555 0198', 'd.sule@harborpoint.ng', 'Abuja', true, 'st-3', 'es-4', 3, 'Monthly', 12, 0, 0, 0, 300, false],
  ['Funmilayo Ogunlesi', '0802 555 0176', 'funmi.o@keystone.ng', 'Lagos', false, 'st-3', 'es-1', 1, 'Monthly', 2, 0, -14, 1, 100, false],
  ['Tosin Ajayi', '0902 555 0192', 'tosin.ajayi@brightpath.ng', 'Lagos', false, 'st-4', 'es-2', 2, 'Monthly', 6, 0, 3, 0, 190, false],
  ['Chiamaka Duru', '0809 555 0128', 'chiamaka.d@lumen.ng', 'Lagos', true, 'st-4', 'es-2', 1, 'Monthly', 9, 1, 20, 0, 260, false],
  ['Yusuf Danladi', '0909 555 0117', 'yusuf.danladi@cedar.ng', 'Lagos', true, 'st-3', 'es-4', 5, 'Outright', 0, 0, 0, 0, 330, false],
  ['Gbenga Ogunbiyi', '0805 555 0103', 'g.ogunbiyi@rivermill.ng', 'Lagos', false, 'st-5', 'es-3', 1, 'Monthly', 1, 0, -45, 2, 80, true],
  ['Musa Ibrahim', '0807 555 0138', 'musa.ibrahim@sahelgroup.ng', 'Abuja', false, 'st-3', 'es-4', 2, 'Monthly', 5, 0, 9, 0, 170, false],
  ['Fiona Bassey', '0708 555 0146', 'fiona.bassey@claddagh.ng', 'Port Harcourt', true, 'st-5', 'es-5', 2, 'Monthly', 10, 0, 15, 0, 280, false],
  ['Ngozi Silva', '0814 555 0195', 'ngozi.silva@costeira.ng', 'Lagos', true, 'st-2', 'es-2', 4, 'Monthly', 12, 0, 0, 0, 340, false],
  ['Walter Pepple', '0816 555 0112', 'w.pepple@ironsmith.ng', 'Port Harcourt', false, 'st-5', 'es-5', 1, 'Monthly', 3, 0, -7, 1, 110, false],
];

const INSTALMENT_COUNT = 12;
const DEPOSIT_SHARE = 0.3;

/** Plots are handed out from each estate's pool in client order. */
const plotCursor: Record<string, number> = { 'es-1': 0, 'es-2': 0, 'es-3': 0, 'es-4': 0, 'es-5': 0 };

const allPlots: Plot[] = [];
for (const estate of estates) {
  const layout = PLOT_LAYOUT[estate.id];
  for (let i = 1; i <= layout.count; i += 1) {
    const plot: Plot = {
      id: `pl-${estate.id.slice(3)}-${String(i).padStart(2, '0')}`,
      estateId: estate.id,
      number: `${layout.prefix}-${String(i).padStart(3, '0')}`,
      status: 'available',
      clientId: null,
    };
    allPlots.push(plot);
  }
}

function takePlots(estateId: string, count: number, clientId: string): string[] {
  const pool = allPlots.filter((p) => p.estateId === estateId);
  const ids: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const plot = pool[plotCursor[estateId]];
    plotCursor[estateId] += 1;
    plot.status = 'sold';
    plot.clientId = clientId;
    ids.push(plot.id);
  }
  return ids;
}

const payments: Payment[] = [];
let receiptSeq = 1;
const nextReceipt = () => `RCP-2026-${String(receiptSeq++).padStart(4, '0')}`;

export const clients: Client[] = clientRows.map((r, i) => {
  const id = `cl-${String(i + 1).padStart(3, '0')}`;
  const estate = estates.find((e) => e.id === r[6])!;
  const total = estate.pricePerPlot * r[7];
  const outright = r[8] === 'Outright';
  const deposit = outright ? total : Math.round(total * DEPOSIT_SHARE);
  const instalmentCount = outright ? 0 : INSTALMENT_COUNT;
  const instalmentAmount = outright ? 0 : Math.round((total - deposit) / instalmentCount);
  const createdAt = day(-r[13]);
  const plotIds = takePlots(r[6], r[7], id);

  payments.push({
    id: `pm-${id}-d`,
    clientId: id,
    amount: deposit,
    method: 'Bank transfer',
    reference: `TRF/${id.toUpperCase()}/DEP`,
    paidAt: createdAt,
    loggedBy: r[5],
    status: 'confirmed',
    confirmedBy: 'st-6',
    confirmedAt: createdAt,
    receiptNo: nextReceipt(),
    kind: 'deposit',
    note: outright ? 'Outright purchase' : 'Initial deposit',
  });

  for (let n = 1; n <= r[9]; n += 1) {
    payments.push({
      id: `pm-${id}-i${n}`,
      clientId: id,
      amount: instalmentAmount,
      method: n % 3 === 0 ? 'POS' : 'Bank transfer',
      reference: `TRF/${id.toUpperCase()}/${String(n).padStart(2, '0')}`,
      paidAt: day(-r[13] + n * 30),
      loggedBy: r[5],
      status: 'confirmed',
      confirmedBy: n % 2 === 0 ? 'st-6' : 'st-7',
      confirmedAt: day(-r[13] + n * 30),
      receiptNo: nextReceipt(),
      kind: 'instalment',
      note: `Instalment ${n} of ${instalmentCount}`,
    });
  }

  for (let n = 1; n <= r[10]; n += 1) {
    payments.push({
      id: `pm-${id}-p${n}`,
      clientId: id,
      amount: instalmentAmount,
      method: 'Bank transfer',
      reference: `TRF/${id.toUpperCase()}/${String(r[9] + n).padStart(2, '0')}`,
      paidAt: day(-n),
      loggedBy: r[5],
      status: 'pending',
      confirmedBy: null,
      confirmedAt: null,
      receiptNo: null,
      kind: 'instalment',
      note: 'Receipt uploaded by realtor — awaiting Accounts confirmation',
    });
  }

  const paidShare = outright ? 1 : (deposit + r[9] * instalmentAmount) / total;
  let allocationStatus: Client['allocationStatus'] = 'not-eligible';
  if (paidShare >= 1) allocationStatus = 'allocated';
  else if (paidShare >= ALLOCATION_THRESHOLD) allocationStatus = 'eligible';
  // One eligible client is already sitting in the admin approval queue.
  if (id === 'cl-007') allocationStatus = 'pending-approval';

  return {
    id,
    name: r[0],
    phone: r[1],
    email: r[2],
    city: r[3],
    isExisting: r[4],
    realtorId: r[5],
    estateId: r[6],
    plotIds,
    plan: {
      total,
      deposit,
      instalmentAmount,
      instalmentCount,
      frequency: r[8],
      startDate: createdAt,
      nextDueDate: day(r[11]),
    },
    penalties: Math.round(instalmentAmount * PENALTY_RATE) * r[12],
    allocationStatus,
    allocationApprovedBy: allocationStatus === 'allocated' ? 'st-1' : null,
    allocatedAt: allocationStatus === 'allocated' ? day(-12) : null,
    portalCode: `RC-${String(4820 + i * 37).slice(0, 4)}`,
    createdAt,
    escalated: r[14],
  };
});

// Hold a few extra plots per estate as reserved so the plot grid reads like a
// real allocation board rather than "sold then empty".
for (const estate of estates) {
  const layout = PLOT_LAYOUT[estate.id];
  const pool = allPlots.filter((p) => p.estateId === estate.id && p.status === 'available');
  for (let i = 0; i < layout.reserved && i < pool.length; i += 1) pool[i].status = 'reserved';
}

export const plots: Plot[] = allPlots;
export const seededPayments: Payment[] = payments;

type LeadTuple = [
  string, // name
  string, // phone
  string, // email
  LeadSource,
  LeadStage,
  string | null, // estateId
  number, // plots wanted
  number, // budget
  string, // realtorId
  number, // created, days ago
  number, // last touch, days ago
  number, // next follow-up, days from today
  string, // notes
];

const leadRows: LeadTuple[] = [
  ['Chidi Eze', '0803 555 0201', 'chidi.eze@gmail.com', 'Website', 'new', 'es-1', 1, 18_000_000, 'st-2', 0, 0, 1, 'Filled the enquiry form at 11pm. Not yet contacted.'],
  ['Aisha Mohammed', '0902 555 0192', 'aisha.mohammed@brightpath.ng', 'Referral', 'inspection-scheduled', 'es-4', 1, 9_800_000, 'st-3', 5, 1, 2, 'Cooperative society financing through her ministry. Inspection booked for Saturday.'],
  ['Rotimi Kalejaiye', '0812 555 0147', 'rotimi.k@grantham.ng', 'Walk-in', 'negotiation', 'es-2', 2, 25_000_000, 'st-4', 11, 1, 1, 'Asking for a 7% discount on two plots. Discount request is with the MD.'],
  ['Blessing Etim', '0814 555 0121', 'blessing.etim@studio.ng', 'Social media', 'contacted', 'es-3', 1, 6_500_000, 'st-5', 8, 2, 3, 'Instagram enquiry. Wants the Mowe payment plan breakdown on WhatsApp.'],
  ['Samuel Whyte', '0818 555 0183', 'sam.whyte@ridgeline.ng', 'Referral', 'inspection-done', 'es-2', 1, 12_500_000, 'st-4', 14, 3, 2, 'Inspected Golden Heritage on Saturday. Comparing our plan against a competitor.'],
  ['Zainab Aliyu', '0806 555 0119', 'zainab.aliyu@yahoo.com', 'Website', 'contacted', 'es-4', 1, 9_800_000, 'st-3', 6, 2, 4, 'First-time buyer. Weekend inspections only.'],
  ['Oluwaseun Adebayo', '0813 555 0155', 'seun.adebayo@zenith.ng', 'Social media', 'new', 'es-3', 2, 13_000_000, 'st-5', 1, 1, 1, 'Auto-assigned from the Facebook lead form.'],
  ['Kelechi Umeh', '0810 555 0109', 'kelechi.umeh@atelier.ng', 'Website', 'inspection-scheduled', 'es-1', 1, 18_000_000, 'st-2', 9, 0, 3, 'Coach booked for the Sangotedo inspection on the 1st.'],
  ['Patience Okoro', '0706 555 0133', 'p.okoro@mailbox.ng', 'Walk-in', 'inspection-done', 'es-4', 1, 9_800_000, 'st-3', 20, 4, 2, 'Walked into the Abuja office. Timeline is soft — 6 to 9 months.'],
  ['Julius Peters', '0704 555 0171', 'j.peters@meridian.ng', 'Referral', 'negotiation', 'es-1', 3, 54_000_000, 'st-2', 25, 1, 1, 'High-intent. Wants a bespoke 18-month plan — needs MD approval.'],
  ['Victor Nnamdi', '0903 555 0136', 'v.nnamdi@portside.ng', 'Social media', 'lost', 'es-3', 1, 4_000_000, 'st-5', 40, 22, 30, 'Budget well under the Mowe price. Parked for a nurture sequence.'],
  ['Maryam Sanusi', '0906 555 0154', 'maryam.sanusi@sahelgroup.ng', 'Website', 'contacted', 'es-4', 2, 19_600_000, 'st-3', 4, 1, 2, 'Relocating from Dubai in Q4. Wants a video walkthrough first.'],
  ['Peter Osagie', '0701 555 0166', 'p.osagie@backbay.ng', 'Walk-in', 'won', 'es-5', 1, 8_200_000, 'st-5', 35, 5, 14, 'Converted — onboarding forms signed, deposit logged.'],
  ['Ifeanyi Obi', '0805 555 0188', 'i.obi@northwind.ng', 'Referral', 'new', 'es-1', 2, 36_000_000, 'st-2', 1, 1, 1, 'Referred by the Bello closing. Relocating from Houston in October.'],
  // Every current client started as a lead. Keeping the originating rows is what
  // makes conversion rate per realtor a real number rather than a placeholder.
  ['Amaka Bello', '0803 555 0142', 'amaka.bello@gmail.com', 'Referral', 'won', 'es-1', 2, 36_000_000, 'st-2', 262, 240, 60, 'Converted — 2 plots at Emerald Court on a 12-month plan.'],
  ['Emeka Nwachukwu', '0703 555 0177', 'emeka@nwachukwuandsons.ng', 'Website', 'won', 'es-1', 1, 18_000_000, 'st-2', 168, 150, 60, 'Converted after a second inspection.'],
  ['Ngozi Silva', '0814 555 0195', 'ngozi.silva@costeira.ng', 'Referral', 'won', 'es-2', 4, 50_000_000, 'st-2', 360, 340, 60, 'Investor — four plots at Golden Heritage, plan completed.'],
  ['Danjuma Sule', '0816 555 0198', 'd.sule@harborpoint.ng', 'Referral', 'won', 'es-4', 3, 29_400_000, 'st-3', 322, 300, 60, 'Broker referral, plan completed and allocated.'],
  ['Funmilayo Ogunlesi', '0802 555 0176', 'funmi.o@keystone.ng', 'Website', 'won', 'es-1', 1, 18_000_000, 'st-3', 118, 100, 60, 'Converted, now behind on instalments.'],
  ['Yusuf Danladi', '0909 555 0117', 'yusuf.danladi@cedar.ng', 'Referral', 'won', 'es-4', 5, 49_000_000, 'st-3', 350, 330, 60, 'Outright purchase — five plots at Royal Crest.'],
  ['Musa Ibrahim', '0807 555 0138', 'musa.ibrahim@sahelgroup.ng', 'Walk-in', 'won', 'es-4', 2, 19_600_000, 'st-3', 190, 170, 60, 'Walked into the Abuja office and closed the same month.'],
  ['Tosin Ajayi', '0902 555 0192', 'tosin.ajayi@brightpath.ng', 'Social media', 'won', 'es-2', 2, 25_000_000, 'st-4', 210, 190, 60, 'Instagram lead that converted after one inspection.'],
  ['Chiamaka Duru', '0809 555 0128', 'chiamaka.d@lumen.ng', 'Walk-in', 'won', 'es-2', 1, 12_500_000, 'st-4', 280, 260, 60, 'Converted — nearly at the allocation threshold.'],
  ['Fiona Bassey', '0708 555 0146', 'fiona.bassey@claddagh.ng', 'Referral', 'won', 'es-5', 2, 16_400_000, 'st-5', 300, 280, 60, 'Port Harcourt referral, two plots at Harmony Ridge.'],
  ['Gbenga Ogunbiyi', '0805 555 0103', 'g.ogunbiyi@rivermill.ng', 'Social media', 'won', 'es-3', 1, 6_500_000, 'st-5', 98, 80, 60, 'Converted but defaulted early — now with Debt Recovery.'],
  ['Walter Pepple', '0816 555 0112', 'w.pepple@ironsmith.ng', 'Website', 'won', 'es-5', 1, 8_200_000, 'st-5', 128, 110, 60, 'Converted; disputes the current default notice.'],
];

export const leads: Lead[] = leadRows.map((r, i) => ({
  id: `ld-${String(i + 1).padStart(3, '0')}`,
  name: r[0],
  phone: r[1],
  email: r[2],
  source: r[3],
  stage: r[4],
  estateId: r[5],
  plots: r[6],
  budget: r[7],
  realtorId: r[8],
  createdAt: day(-r[9]),
  lastTouch: day(-r[10]),
  nextFollowUp: day(r[11]),
  notes: r[12],
}));

export const approvals: Approval[] = [
  {
    id: 'ap-001',
    kind: 'Allocation',
    subject: 'Yusuf Danladi — Royal Crest Estate (5 plots)',
    detail: 'Paid in full on an outright purchase. Allocation letter ready for signature.',
    amount: null,
    requestedBy: 'st-3',
    requestedAt: hoursAgo(20),
    status: 'pending',
    decidedBy: null,
    decidedAt: null,
    clientId: 'cl-007',
  },
  {
    id: 'ap-002',
    kind: 'Discount',
    subject: 'Rotimi Kalejaiye — 7% on two Golden Heritage plots',
    detail: 'Prospect is comparing two competitors. Realtor requests ₦1,750,000 off the pair.',
    amount: 1_750_000,
    requestedBy: 'st-4',
    requestedAt: hoursAgo(31),
    status: 'pending',
    decidedBy: null,
    decidedAt: null,
    clientId: null,
  },
  {
    id: 'ap-003',
    kind: 'Special offer',
    subject: 'Peace Haven Gardens — Independence promo',
    detail: '₦500,000 off per plot for deposits received before 1 October.',
    amount: 500_000,
    requestedBy: 'st-5',
    requestedAt: hoursAgo(54),
    status: 'pending',
    decidedBy: null,
    decidedAt: null,
    clientId: null,
  },
  {
    id: 'ap-004',
    kind: 'Transaction edit',
    subject: 'Correct reference on RCP-2026-0018',
    detail: 'Bank reference captured with a transposed digit. Accounts requests a correction.',
    amount: null,
    requestedBy: 'st-7',
    requestedAt: hoursAgo(96),
    status: 'approved',
    decidedBy: 'st-1',
    decidedAt: hoursAgo(90),
    clientId: null,
  },
  {
    id: 'ap-005',
    kind: 'Discount',
    subject: 'Walter Pepple — waive one penalty charge',
    detail: 'Client disputes the default notice; realtor asks for a one-off waiver.',
    amount: null,
    requestedBy: 'st-5',
    requestedAt: hoursAgo(140),
    status: 'declined',
    decidedBy: 'st-1',
    decidedAt: hoursAgo(132),
    clientId: 'cl-012',
  },
];

type DocTuple = [string, LegalDocument['kind'], LegalDocument['status'], number | null, number | null];

const docRows: DocTuple[] = [
  ['cl-001', 'Contract of Sale', 'signed', -238, null],
  ['cl-001', 'Payment plan agreement', 'signed', -238, null],
  ['cl-002', 'Contract of Sale', 'in-review', -12, null],
  ['cl-003', 'Contract of Sale', 'signed', -298, null],
  ['cl-003', 'Allocation letter', 'signed', -12, null],
  ['cl-003', 'Deed of Assignment', 'in-review', -6, null],
  ['cl-004', 'Contract of Sale', 'signed', -98, null],
  ['cl-005', 'Contract of Sale', 'signed', -188, null],
  ['cl-006', 'Contract of Sale', 'signed', -258, null],
  ['cl-006', 'Survey plan', 'awaiting-upload', null, null],
  ['cl-007', 'Contract of Sale', 'signed', -328, null],
  ['cl-007', 'Allocation letter', 'awaiting-upload', null, null],
  ['cl-008', 'Contract of Sale', 'signed', -78, null],
  ['cl-009', 'Contract of Sale', 'signed', -168, null],
  ['cl-010', 'Contract of Sale', 'signed', -278, null],
  ['cl-010', 'Survey plan', 'signed', -40, 21],
  ['cl-011', 'Contract of Sale', 'signed', -338, null],
  ['cl-011', 'Allocation letter', 'signed', -12, null],
  ['cl-011', 'C of O', 'signed', -30, 9],
  ['cl-012', 'Contract of Sale', 'in-review', -20, null],
  ['cl-012', 'Payment plan agreement', 'expired', -108, -4],
];

export const documents: LegalDocument[] = docRows.map((r, i) => ({
  id: `dc-${String(i + 1).padStart(3, '0')}`,
  clientId: r[0],
  kind: r[1],
  status: r[2],
  uploadedAt: r[3] === null ? null : day(r[3]),
  expiresAt: r[4] === null ? null : day(r[4]),
}));

type TaskTuple = [string, TaskType, number, boolean, string, string];

const taskRows: TaskTuple[] = [
  ['Call Chidi Eze — website enquiry from last night', 'call', 0, false, 'Chidi Eze', 'st-2'],
  ['Confirm Saturday inspection bus for Aisha Mohammed', 'inspection', 1, false, 'Aisha Mohammed', 'st-3'],
  ['Chase Funmilayo Ogunlesi — instalment 14 days overdue', 'collection', 0, false, 'Funmilayo Ogunlesi', 'st-3'],
  ['Send Golden Heritage payment plan to Blessing Etim', 'email', 1, false, 'Blessing Etim', 'st-5'],
  ['Prepare allocation letter for Yusuf Danladi', 'paperwork', 2, false, 'Yusuf Danladi', 'st-8'],
  ['Follow up Samuel Whyte after Saturday inspection', 'followup', 2, false, 'Samuel Whyte', 'st-4'],
  ['Renew the Harmony Ridge survey plan (expires in 21 days)', 'paperwork', 5, false, 'Fiona Bassey', 'st-8'],
  ['Weekly productivity review with team leads', 'followup', 4, false, 'Team', 'st-1'],
  ['Reconcile 2 payments awaiting confirmation', 'paperwork', 0, false, 'Accounts queue', 'st-6'],
  ['Escalate Gbenga Ogunbiyi to Debt Recovery', 'collection', -2, true, 'Gbenga Ogunbiyi', 'st-6'],
  ['Send default notice to Walter Pepple', 'email', -1, true, 'Walter Pepple', 'st-7'],
  ['Book inspection coach for the 1st — Sangotedo', 'inspection', 6, false, 'Kelechi Umeh', 'st-2'],
];

export const tasks: Task[] = taskRows.map((r, i) => ({
  id: `tk-${String(i + 1).padStart(3, '0')}`,
  title: r[0],
  type: r[1],
  dueDate: day(r[2]),
  done: r[3],
  relatedTo: r[4],
  assigneeId: r[5],
}));

type AuditTuple = [string, string, string, number, string];

const auditRows: AuditTuple[] = [
  ['st-6', 'confirmed payment', 'Amaka Bello — ₦1,050,000', 3, 'Receipt RCP-2026-0009 generated automatically.'],
  ['st-3', 'requested allocation approval', 'Yusuf Danladi', 20, 'Plan fully paid — sent to MD for approval.'],
  ['st-4', 'moved lead to Negotiation', 'Rotimi Kalejaiye', 26, 'Discount request raised in the same action.'],
  ['st-7', 'applied default penalty', 'Walter Pepple — ₦36,458', 30, '5% of the missed instalment, applied automatically on day 7.'],
  ['st-1', 'declined discount request', 'Walter Pepple penalty waiver', 132, 'Penalty stands; client already on a second notice.'],
  ['st-8', 'marked document in review', 'Danjuma Sule — Deed of Assignment', 44, 'Received from the client’s solicitor.'],
  ['st-6', 'escalated client', 'Gbenga Ogunbiyi', 52, '45 days past due — handed to Debt Recovery.'],
  ['st-2', 'logged a payment', 'Emeka Nwachukwu — ₦1,050,000', 8, 'Uploaded receipt; awaiting Accounts confirmation.'],
  ['st-1', 'approved transaction edit', 'RCP-2026-0018 reference correction', 90, 'Original value retained in the audit record.'],
  ['st-5', 'added a new lead', 'Oluwaseun Adebayo', 28, 'Auto-assigned from the Facebook lead form.'],
];

export const audit: AuditEntry[] = auditRows.map((r, i) => ({
  id: `au-${String(i + 1).padStart(3, '0')}`,
  actorId: r[0],
  action: r[1],
  target: r[2],
  at: hoursAgo(r[3]),
  detail: r[4],
}));

export const messages: MessageLog[] = [
  { id: 'ms-001', channel: 'SMS', template: 'Payment reminder (30-day cycle)', audience: 'Active plans due in 7 days', recipients: 6, sentAt: hoursAgo(9), automated: true },
  { id: 'ms-002', channel: 'Email', template: 'Default notice — 5% penalty applied', audience: 'Defaulting clients', recipients: 3, sentAt: hoursAgo(30), automated: true },
  { id: 'ms-003', channel: 'WhatsApp', template: 'Inspection reminder', audience: 'Inspection scheduled this weekend', recipients: 4, sentAt: hoursAgo(20), automated: true },
  { id: 'ms-004', channel: 'Email', template: 'Independence promo — Peace Haven Gardens', audience: 'All leads and clients', recipients: 26, sentAt: hoursAgo(72), automated: false },
  { id: 'ms-005', channel: 'SMS', template: 'Birthday greeting', audience: 'Birthdays today', recipients: 1, sentAt: hoursAgo(4), automated: true },
];

/** Monthly sales vs collections, for the dashboard column chart. */
export const monthlySales: { month: string; sold: number; collected: number }[] = [
  { month: 'Dec', sold: 6, collected: 41_200_000 },
  { month: 'Jan', sold: 4, collected: 33_800_000 },
  { month: 'Feb', sold: 7, collected: 52_600_000 },
  { month: 'Mar', sold: 9, collected: 68_400_000 },
  { month: 'Apr', sold: 8, collected: 61_100_000 },
  { month: 'May', sold: 12, collected: 88_900_000 },
  { month: 'Jun', sold: 10, collected: 74_500_000 },
  { month: 'Jul', sold: 13, collected: 96_300_000 },
];

export function initialState(): CrmState {
  return {
    staff,
    leads,
    estates,
    plots,
    clients,
    payments: seededPayments,
    approvals,
    documents,
    tasks,
    audit,
    messages,
    currentStaffId: 'st-1',
  };
}
