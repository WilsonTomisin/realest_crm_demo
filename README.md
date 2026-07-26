# Realest CRM — static MVP

A front-end-only CRM for a Nigerian estate-sales company: plots sold on instalment plans across
Lagos, Ogun, FCT and Rivers, with Accounts-controlled payment validation, an allocation approval
workflow and a full audit trail. Built with React + TypeScript + Vite.

There is no backend: all data is seeded in `src/data/seed.ts` and your changes are kept in
`localStorage`, so the demo is fully interactive and can be hosted as static files anywhere.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static bundle in dist/
npm run preview  # serve the built bundle
```

Routing is `BrowserRouter` with real paths (`/clients`, `/accounts`, …), so serving the built
`dist/` needs an SPA fallback that rewrites unknown paths to `index.html` — `try_files $uri /index.html`
on nginx, a `/* /index.html 200` rule on Netlify, or the equivalent on your host. `npm run dev` and
`npm run preview` both do this for you.

## The control that shapes everything else

Sales uploads a payment receipt. **Only Accounts can confirm it.** Until they do, that money does
not exist anywhere in the system — not in the client's balance, not in the realtor's commission,
not in allocation eligibility, not in the default calculation. Every figure in the app is derived
from confirmed payments in `src/lib/finance.ts`, so the separation of duties is arithmetic rather
than a policy document.

Admin is deliberately excluded from `payment:confirm` in `src/lib/permissions.ts`. A control the MD
can override is not a control. The demo opens signed in as the MD, so the first thing you see on
the Accounts page is that you cannot work the queue — switch profile in Settings.

## What's in it

| Page | What works |
|---|---|
| **Dashboard** | Role-aware. Realtors see their own collections, commission, open leads and conversion; everyone else sees company collections, outstanding, plots sold and default rate. Pipeline funnel, lead sources, plots-by-month, realtor ranking, collection watchlist, activity feed. Every chart has a table view. |
| **Leads** | The framework's pipeline — New → Contacted → Inspection scheduled → Inspection done → Negotiation → Closed won/lost — as a drag-and-drop board with follow-up dates, per-stage totals and a new-lead form. Converting a lead creates the client, takes plots off the estate pool and queues the Contract of Sale with Legal. |
| **Clients** | Segmented by Active / Defaulting / Completed and New / Existing. Drawer shows the payment plan, progress against it, full payment history with receipt numbers, penalties, portal code, and the allocation state. Realtors can log a payment (pending only). Bulk messaging with an engagement log. |
| **Estates** | Five estates with a live plot board — available / reserved / sold, per-plot ownership, sell-through, confirmed collections and the client list per estate. |
| **Accounts** | Confirmation queue (confirm generates a sequential receipt; reject records a reason), confirmed ledger, defaults with one-click 5% penalty and Debt Recovery escalation, plus revenue reporting by month and by estate. Read-only for every non-Accounts role. |
| **Allocations** | Eligibility at 70% of the plan paid, Sales requests, Admin approves, allocation letter is issued. Includes a letter preview and a "working towards the threshold" list. |
| **Realtors** | Ranking company-wide or per estate: leads handled, inspections conducted, deals closed, conversion rate, collections and commission — commission accruing on confirmed payments only. Attendance for all staff. |
| **Legal** | Document register with Contract of Sale tracking, status workflow, document-expiry alerts, and a list of clients with no signed contract. |
| **Approvals & audit** | Approvals inbox (allocations, discounts, special offers, transaction edits), the append-only audit trail, and the governance policy rendered as the *live* permission matrix — the same table the reducer enforces. |
| **Tasks** | Mine / open / today / overdue / done, per-assignee, including a `collection` type for chasing defaults. |
| **Settings** | Profile switcher (the demo's stand-in for logging in as another role), language, theme, integration status, and a reset. |

## Design notes

- **Permissions.** One matrix in `src/lib/permissions.ts` is enforced twice: the reducer refuses
  disallowed actions outright, and the UI hides or disables what your role cannot do and says why.
  Realtors are additionally scoped to their own book everywhere.
- **Audit.** Every mutating reducer case ends in `log()`. Nothing changes without a row saying who
  did what, when, and why.
- **Money.** Naira via `Intl.NumberFormat('en-NG', …)`, with a compact form stepping ₦K → ₦M → ₦B.
  Plot sizes are in square metres; addresses carry an area, an LGA and a state.
- **Data visualization.** Charts are hand-rolled inline SVG — no chart library. The palette is
  validated for colorblind separation and surface contrast in both themes: the pipeline funnel uses
  a single-hue ordinal ramp (the stages are ordered), and the count charts use one hue for every bar
  rather than a value ramp, which would double-encode bar length as color. Every chart pairs a
  hover/focus tooltip with a table view so no value is tooltip-gated.
- **Theming.** Light and dark are separately stepped token sets, not an inversion. The toggle stamps
  `data-theme` on `<html>`; "system" removes it and defers to `prefers-color-scheme`.
- **Dates.** `TODAY` in `src/data/seed.ts` is fixed, so "3d ago" and "in 2d" read the same on any
  machine on any day. Change that one constant to move the whole dataset.

## Layout

```
src/
  components/
    charts/      ColumnChart, FunnelBars, BarList, StatTile, ChartCard, geometry helpers
    ui/          Modal, Drawer, Badge, Avatar, SearchInput, form primitives
    Icon.tsx     inline SVG icon set
    Layout.tsx   role-aware sidebar + topbar shell
  data/seed.ts   all demo records
  lib/
    finance.ts   balances, penalties, defaults, allocation eligibility, commission, ranking
    format.ts    naira, date and relative-time formatting
    permissions.ts  the permission matrix and denial messages
  pages/         Dashboard, Leads, Clients, Estates, Accounts, Allocations,
                 Realtors, Legal, Governance, Tasks, Settings
  store/
    CrmContext.tsx  role-gated reducer + audit logging
    i18n.tsx        English / Igbo / Yoruba / Hausa
    theme.ts        theme hook
  styles.css     design tokens and component styles
```

## Known limits (it's an MVP)

- No auth, no server, no persistence beyond this browser's `localStorage`. The profile switcher is
  not a login.
- **The Igbo, Yoruba and Hausa strings are a first pass and need a native speaker's review before
  this ships.** The mechanism is real — adding a language is one object literal in
  `src/store/i18n.tsx` — but only the navigation and shell vocabulary are translated so far; page
  bodies are still English.
- Integrations named in the framework are listed in Settings as *not connected*: Google Workspace,
  WhatsApp Business API, a payment gateway for automatic bank reconciliation, the website chatbot,
  and the outbound API. Automated reminders, due alerts and default notices are modelled as message
  log entries rather than actually sent.
- The client portal is represented by a portal code and the data a client would see, not a separate
  authenticated surface.
- Allocation letters render as an on-screen preview rather than a downloadable PDF.
- Deltas on the KPI tiles and the monthly series are static demo figures; the tile *values* are
  computed from live state.
