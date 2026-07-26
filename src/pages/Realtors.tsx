import { useMemo, useState } from 'react';
import { BarList } from '../components/charts/BarList';
import { ChartCard } from '../components/charts/ChartCard';
import { Avatar, Badge } from '../components/ui/Primitives';
import { money, moneyCompact, percent } from '../lib/format';
import { paidTotal, realtorStats } from '../lib/finance';
import { ROLE_LABEL } from '../lib/permissions';
import { useCrm } from '../store/CrmContext';

type Scope = 'company' | string;

export function Realtors() {
  const { state } = useCrm();
  const [scope, setScope] = useState<Scope>('company');

  const stats = useMemo(() => realtorStats(state), [state]);

  const scoped = useMemo(() => {
    if (scope === 'company') return stats;
    return stats
      .map((s) => {
        const clients = state.clients.filter(
          (c) => c.realtorId === s.staff.id && c.estateId === scope,
        );
        const leads = state.leads.filter((l) => l.realtorId === s.staff.id && l.estateId === scope);
        const closed = leads.filter((l) => l.stage === 'won').length;
        const revenue = clients.reduce((sum, c) => sum + paidTotal(state.payments, c.id), 0);
        return {
          ...s,
          leadsHandled: leads.length,
          inspections: leads.filter((l) =>
            ['inspection-done', 'negotiation', 'won'].includes(l.stage),
          ).length,
          closed,
          conversion: leads.length ? (closed / leads.length) * 100 : 0,
          clients: clients.length,
          revenue,
          commission: Math.round((revenue * s.staff.commissionRate) / 100),
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }, [stats, scope, state]);

  const totalCommission = scoped.reduce((s, r) => s + r.commission, 0);
  const nonSales = state.staff.filter((s) => s.role !== 'realtor');

  return (
    <>
      <div className="toolbar">
        <select
          className="select"
          value={scope}
          aria-label="Scope the ranking"
          onChange={(e) => setScope(e.target.value)}
        >
          <option value="company">Company-wide</option>
          {state.estates.map((e) => (
            <option key={e.id} value={e.id}>
              Per estate — {e.name}
            </option>
          ))}
        </select>
        <span className="topbar-spacer" />
        <span className="secondary nowrap">
          <strong>{money(totalCommission)}</strong> commission earned on confirmed payments
        </span>
      </div>

      <section className="card">
        <header className="card-head">
          <div className="stack">
            <span className="card-title">Productivity ranking</span>
            <span className="card-sub">
              Commission accrues on confirmed payments only — an uploaded receipt earns nobody
              anything until Accounts validates it.
            </span>
          </div>
        </header>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>Realtor</th>
                <th>Team</th>
                <th className="num">Leads</th>
                <th className="num">Inspections</th>
                <th className="num">Closed</th>
                <th className="num">Conversion</th>
                <th className="num">Collections</th>
                <th className="num">Commission</th>
              </tr>
            </thead>
            <tbody>
              {scoped.map((r, i) => (
                <tr key={r.staff.id}>
                  <td className="num">{i + 1}</td>
                  <td>
                    <span className="row">
                      <Avatar name={r.staff.name} />
                      <span className="stack">
                        <span style={{ fontWeight: 600 }}>{r.staff.name}</span>
                        <span className="task-meta">{r.staff.title}</span>
                      </span>
                    </span>
                  </td>
                  <td className="secondary">{r.staff.team}</td>
                  <td className="num">{r.leadsHandled}</td>
                  <td className="num">{r.inspections}</td>
                  <td className="num">{r.closed}</td>
                  <td className="num">{percent(r.conversion)}</td>
                  <td className="num">{moneyCompact(r.revenue)}</td>
                  <td className="num">
                    <span className="stack">
                      <span>{moneyCompact(r.commission)}</span>
                      <span className="task-meta">{r.staff.commissionRate}%</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="dash-grid">
        <div className="col-stack">
          <ChartCard
            title="Collections by realtor"
            subtitle="Confirmed payments, in millions of naira"
            chart={
              <BarList
                data={scoped.map((r) => ({
                  label: r.staff.name,
                  value: Math.round(r.revenue / 1_000_000),
                  detail: `${r.clients} client${r.clients === 1 ? '' : 's'} · ${r.closed} closed`,
                }))}
                ariaLabel="Collections by realtor"
              />
            }
            table={
              <table className="data">
                <thead>
                  <tr>
                    <th>Realtor</th>
                    <th className="num">Collections</th>
                    <th className="num">Clients</th>
                  </tr>
                </thead>
                <tbody>
                  {scoped.map((r) => (
                    <tr key={r.staff.id}>
                      <td>{r.staff.name}</td>
                      <td className="num">{money(r.revenue)}</td>
                      <td className="num">{r.clients}</td>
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
              <div className="stack">
                <span className="card-title">Attendance</span>
                <span className="card-sub">Last 30 working days.</span>
              </div>
            </header>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th className="num">Present</th>
                    <th className="num">Late</th>
                    <th className="num">Absent</th>
                  </tr>
                </thead>
                <tbody>
                  {state.staff.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <span className="stack">
                          <span>{s.name}</span>
                          <span className="task-meta">{ROLE_LABEL[s.role]}</span>
                        </span>
                      </td>
                      <td className="num">{s.attendance.present}</td>
                      <td className="num">
                        {s.attendance.late > 2 ? (
                          <Badge tone="warning">{s.attendance.late}</Badge>
                        ) : (
                          s.attendance.late
                        )}
                      </td>
                      <td className="num">
                        {s.attendance.absent > 1 ? (
                          <Badge tone="critical">{s.attendance.absent}</Badge>
                        ) : (
                          s.attendance.absent
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <header className="card-head">
              <div className="stack">
                <span className="card-title">Support functions</span>
                <span className="card-sub">Outside the commission scheme by design.</span>
              </div>
            </header>
            <div className="feed">
              {nonSales.map((s) => (
                <div key={s.id} className="feed-item">
                  <Avatar name={s.name} />
                  <div className="stack" style={{ flex: 1 }}>
                    <span style={{ fontWeight: 600 }}>{s.name}</span>
                    <span className="task-meta">
                      {s.title} · {ROLE_LABEL[s.role]}
                    </span>
                  </div>
                  <span className="task-meta nowrap">{s.team}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
