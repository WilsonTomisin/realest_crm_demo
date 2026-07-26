import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BarList } from '../components/charts/BarList';
import { ChartCard } from '../components/charts/ChartCard';
import { ColumnChart } from '../components/charts/ColumnChart';
import { FunnelBars } from '../components/charts/FunnelBars';
import { StatTile } from '../components/charts/StatTile';
import { Icon } from '../components/Icon';
import { Avatar, Badge } from '../components/ui/Primitives';
import { monthlySales } from '../data/seed';
import { money, moneyCompact, percent, relativeDay, relativeTime } from '../lib/format';
import {
  clientStatus,
  daysOverdue,
  financeSummary,
  outstanding,
  paidShare,
  paidTotal,
  realtorStats,
} from '../lib/finance';
import { ROLE_LABEL, seesOnlyOwn } from '../lib/permissions';
import { STAGE_LABEL, STAGE_ORDER, todayIso, useCrm } from '../store/CrmContext';

export function Dashboard() {
  const { state, dispatch, me, role, allowed } = useCrm();
  const ownOnly = seesOnlyOwn(role);

  const myLeads = state.leads.filter((l) => !ownOnly || l.realtorId === me.id);
  const myClients = state.clients.filter((c) => !ownOnly || c.realtorId === me.id);

  const summary = useMemo(() => financeSummary(state), [state]);
  const stats = useMemo(() => realtorStats(state), [state]);
  const mine = stats.find((s) => s.staff.id === me.id);

  const openLeads = myLeads.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
  const pendingPayments = state.payments.filter((p) => p.status === 'pending');
  const availablePlots = state.plots.filter((p) => p.status === 'available').length;
  const soldPlots = state.plots.filter((p) => p.status === 'sold').length;

  const scopedConfirmed = ownOnly
    ? myClients.reduce((s, c) => s + paidTotal(state.payments, c.id), 0)
    : summary.confirmed;

  const stageData = STAGE_ORDER.map((stage) => {
    const inStage = myLeads.filter((l) => l.stage === stage);
    return {
      label: STAGE_LABEL[stage],
      count: inStage.length,
      value: moneyCompact(inStage.reduce((s, l) => s + l.budget, 0)),
    };
  });

  const sourceData = (['Website', 'Referral', 'Walk-in', 'Social media'] as const)
    .map((source) => {
      const rows = myLeads.filter((l) => l.source === source);
      const won = rows.filter((l) => l.stage === 'won').length;
      return {
        label: source,
        value: rows.length,
        detail: `${rows.length} leads · ${won} converted`,
      };
    })
    .sort((a, b) => b.value - a.value);

  const myTasks = state.tasks
    .filter((t) => !t.done && (!ownOnly || t.assigneeId === me.id))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 6);

  const dueFollowUps = openLeads.filter((l) => l.nextFollowUp <= todayIso());
  const defaulters = state.clients
    .filter((c) => (!ownOnly || c.realtorId === me.id) && clientStatus(c, state.payments) === 'defaulting')
    .sort((a, b) => daysOverdue(b, state.payments) - daysOverdue(a, state.payments));

  const staffName = (id: string) => state.staff.find((s) => s.id === id)?.name ?? id;

  return (
    <>
      <p className="page-intro">
        <Icon name="bolt" size={14} />
        <span>
          Signed in as <strong>{me.name}</strong> — {ROLE_LABEL[role]}.{' '}
          {ownOnly
            ? 'You see your own leads, clients and tasks only.'
            : 'You see the whole company.'}
        </span>
      </p>

      <div className="kpi-row">
        {ownOnly ? (
          <>
            <StatTile
              label="My collections"
              value={moneyCompact(scopedConfirmed)}
              delta={11}
              deltaLabel="vs last month"
              trend={[12, 13, 14, 15, 16, 18, 19, 21, 22, 24, 25, 27]}
            />
            <StatTile
              label="Commission earned"
              value={moneyCompact(mine?.commission ?? 0)}
              delta={9}
              deltaLabel="on confirmed payments"
              trend={[5, 5, 6, 6, 7, 7, 8, 8, 9, 10, 10, 11]}
            />
            <StatTile
              label="Open leads"
              value={String(openLeads.length)}
              delta={dueFollowUps.length}
              deltaLabel={`${dueFollowUps.length} follow-up${dueFollowUps.length === 1 ? '' : 's'} due`}
              upIsGood={false}
              trend={[6, 7, 7, 8, 9, 8, 9, 10, 9, 8, 9, openLeads.length || 1]}
            />
            <StatTile
              label="Conversion rate"
              value={percent(mine?.conversion ?? 0)}
              delta={4}
              deltaLabel="vs last quarter"
              trend={[18, 19, 20, 21, 21, 22, 23, 24, 24, 25, 26, 27]}
            />
          </>
        ) : (
          <>
            <StatTile
              label="Confirmed collections"
              value={moneyCompact(summary.confirmed)}
              delta={14}
              deltaLabel="vs last month"
              trend={[34, 36, 38, 41, 44, 46, 49, 53, 57, 60, 64, 68]}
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
              label="Plots sold"
              value={`${soldPlots} / ${soldPlots + availablePlots}`}
              delta={12}
              deltaLabel="vs last month"
              trend={[38, 41, 44, 47, 49, 53, 56, 59, 62, 65, 68, 71]}
            />
            <StatTile
              label="Default rate"
              value={percent(summary.defaultRate)}
              delta={-3}
              deltaLabel="vs last quarter"
              upIsGood={false}
              trend={[31, 30, 29, 29, 28, 27, 27, 26, 25, 25, 24, 24]}
            />
          </>
        )}
      </div>

      {pendingPayments.length > 0 && allowed('finance:view') && (
        <p className="page-intro notice">
          <Icon name="bolt" size={14} />
          <span>
            {pendingPayments.length} payment{pendingPayments.length === 1 ? '' : 's'} worth{' '}
            {money(summary.awaiting)} are uploaded but unconfirmed — excluded from every figure
            above.{' '}
            <Link to="/accounts">Open the confirmation queue</Link>.
          </span>
        </p>
      )}

      <div className="dash-grid">
        <div className="col-stack">
          <ChartCard
            title="Plots sold by month"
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
            title="Lead pipeline"
            subtitle={`${openLeads.length} open · ${moneyCompact(openLeads.reduce((s, l) => s + l.budget, 0))} in play`}
            action={
              <Link className="btn btn-sm btn-ghost" to="/leads">
                Open board
                <Icon name="chevronRight" size={13} />
              </Link>
            }
            chart={<FunnelBars data={stageData} />}
            table={
              <table className="data">
                <thead>
                  <tr>
                    <th>Stage</th>
                    <th className="num">Leads</th>
                    <th className="num">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {stageData.map((s) => (
                    <tr key={s.label}>
                      <td>{s.label}</td>
                      <td className="num">{s.count}</td>
                      <td className="num">{s.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          />

          <ChartCard
            title="Where leads come from"
            subtitle="All leads by capture channel"
            chart={<BarList data={sourceData} ariaLabel="Leads by source" />}
            table={
              <table className="data">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th className="num">Leads</th>
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {sourceData.map((s) => (
                    <tr key={s.label}>
                      <td>{s.label}</td>
                      <td className="num">{s.value}</td>
                      <td className="muted">{s.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          />

          {!ownOnly && (
            <section className="card">
              <header className="card-head">
                <span className="card-title">Highest-selling realtors</span>
                <span className="topbar-spacer" />
                <Link className="btn btn-sm btn-ghost" to="/realtors">
                  Full ranking
                </Link>
              </header>
              <div className="feed">
                {stats.slice(0, 4).map((r, i) => (
                  <div key={r.staff.id} className="feed-item">
                    <span className="rank">{i + 1}</span>
                    <Avatar name={r.staff.name} />
                    <div className="stack" style={{ flex: 1 }}>
                      <span style={{ fontWeight: 600 }}>{r.staff.name}</span>
                      <span className="task-meta">
                        {r.closed} closed · {r.inspections} inspections ·{' '}
                        {percent(r.conversion)} conversion
                      </span>
                    </div>
                    <span className="task-meta nowrap">{moneyCompact(r.revenue)}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="col-stack">
          <section className="card">
            <header className="card-head">
              <span className="card-title">Up next</span>
              <span className="topbar-spacer" />
              <Link className="btn btn-sm btn-ghost" to="/tasks">
                All tasks
              </Link>
            </header>
            {myTasks.map((task) => (
              <div key={task.id} className="task-row">
                <button
                  className="task-check"
                  onClick={() => dispatch({ type: 'task/toggle', id: task.id })}
                  aria-label={`Mark "${task.title}" done`}
                >
                  <Icon name="check" size={12} />
                </button>
                <div className="stack">
                  <span className="task-title">{task.title}</span>
                  <span className="task-meta">
                    <span>{relativeDay(task.dueDate)}</span>
                    <span>·</span>
                    <span>{task.relatedTo}</span>
                  </span>
                </div>
              </div>
            ))}
            {myTasks.length === 0 && (
              <div className="empty">
                <Icon name="check" size={20} />
                <p>Everything is done.</p>
              </div>
            )}
          </section>

          {defaulters.length > 0 && (
            <section className="card">
              <header className="card-head">
                <span className="card-title">Needs collection</span>
                <span className="topbar-spacer" />
                {allowed('finance:view') && (
                  <Link className="btn btn-sm btn-ghost" to="/accounts">
                    Defaults
                  </Link>
                )}
              </header>
              <div className="feed">
                {defaulters.slice(0, 4).map((c) => (
                  <div key={c.id} className="feed-item">
                    <div className="stack" style={{ flex: 1 }}>
                      <span style={{ fontWeight: 600 }}>{c.name}</span>
                      <span className="task-meta">
                        {moneyCompact(outstanding(c, state.payments))} outstanding ·{' '}
                        {percent(paidShare(c, state.payments) * 100)} paid
                      </span>
                    </div>
                    <Badge tone={c.escalated ? 'critical' : 'warning'}>
                      {daysOverdue(c, state.payments)}d overdue
                    </Badge>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="card">
            <header className="card-head">
              <span className="card-title">Recent activity</span>
              <span className="topbar-spacer" />
              {allowed('audit:view') && (
                <Link className="btn btn-sm btn-ghost" to="/governance">
                  Audit trail
                </Link>
              )}
            </header>
            <div className="feed">
              {state.audit.slice(0, 7).map((a) => (
                <div key={a.id} className="feed-item">
                  <Avatar name={staffName(a.actorId)} />
                  <div className="stack">
                    <span>
                      <strong>{staffName(a.actorId).split(' ')[0]}</strong> {a.action}{' '}
                      <strong>{a.target}</strong>
                    </span>
                    <span className="task-meta">{relativeTime(a.at)}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <p className="demo-note">
        <Icon name="bolt" size={15} />
        <span>
          Static MVP — all data is seeded in <code>src/data/seed.ts</code> and kept in the browser via
          localStorage. Every figure here is derived from <strong>confirmed</strong> payments, so an
          uploaded-but-unvalidated receipt moves nothing.
        </span>
      </p>
    </>
  );
}
