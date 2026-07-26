import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Avatar, Badge, Modal } from '../components/ui/Primitives';
import { ROLE_LABEL } from '../lib/permissions';
import { useCrm } from '../store/CrmContext';
import { LANGUAGES, useI18n } from '../store/i18n';
import { useTheme } from '../store/theme';
import type { ThemeChoice } from '../store/theme';

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Match system' },
];

export function Settings() {
  const { state, dispatch, me, role } = useCrm();
  const { choice, setChoice } = useTheme();
  const { lang, setLang } = useI18n();
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <section className="card">
        <header className="card-head">
          <div className="stack">
            <span className="card-title">Signed in as</span>
            <span className="card-sub">
              Switching profile changes what you can see and do — this is the demo's stand-in for
              logging in as someone else.
            </span>
          </div>
        </header>
        <div className="card-body stack" style={{ gap: 14 }}>
          <div className="row">
            <Avatar name={me.name} large />
            <div className="stack">
              <span style={{ fontWeight: 650 }}>{me.name}</span>
              <span className="task-meta">
                {me.title} · {ROLE_LABEL[role]} · {me.team}
              </span>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Staff</th>
                  <th>Role</th>
                  <th>Team</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {state.staff.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <span className="row">
                        <Avatar name={s.name} />
                        <span className="stack">
                          <span style={{ fontWeight: 600 }}>{s.name}</span>
                          <span className="task-meta">{s.title}</span>
                        </span>
                      </span>
                    </td>
                    <td>
                      <Badge tone={s.role === 'accounts' ? 'info' : 'neutral'}>
                        {ROLE_LABEL[s.role]}
                      </Badge>
                    </td>
                    <td className="secondary">{s.team}</td>
                    <td>
                      {s.id === me.id ? (
                        <span className="task-meta">Current</span>
                      ) : (
                        <button
                          className="btn btn-sm"
                          onClick={() => dispatch({ type: 'staff/switch', id: s.id })}
                        >
                          Sign in as
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="card">
        <header className="card-head">
          <div className="stack">
            <span className="card-title">Company</span>
            <span className="card-sub">Read-only in this demo.</span>
          </div>
        </header>
        <div className="card-body detail-grid">
          <div className="stack">
            <span className="detail-key">Company</span>
            <span className="detail-value">Realest Properties Limited</span>
          </div>
          <div className="stack">
            <span className="detail-key">Offices</span>
            <span className="detail-value">Lagos · Abuja · Port Harcourt</span>
          </div>
          <div className="stack">
            <span className="detail-key">Estates</span>
            <span className="detail-value">{state.estates.length}</span>
          </div>
          <div className="stack">
            <span className="detail-key">Plots under management</span>
            <span className="detail-value">{state.plots.length}</span>
          </div>
        </div>
      </section>

      <section className="card">
        <header className="card-head">
          <div className="stack">
            <span className="card-title">Language</span>
            <span className="card-sub">
              English, Igbo, Yoruba and Hausa. The navigation and shell vocabulary are translated;
              the non-English strings are a first pass and want a native speaker's review before
              anyone ships them.
            </span>
          </div>
        </header>
        <div className="card-body">
          <div className="chip-row">
            {LANGUAGES.map((l) => (
              <button
                key={l.value}
                className={`chip${lang === l.value ? ' active' : ''}`}
                onClick={() => setLang(l.value)}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="card">
        <header className="card-head">
          <div className="stack">
            <span className="card-title">Appearance</span>
            <span className="card-sub">
              Light and dark are separately tuned — dark is not an inverted copy of light.
            </span>
          </div>
        </header>
        <div className="card-body">
          <div className="chip-row">
            {THEMES.map((t) => (
              <button
                key={t.value}
                className={`chip${choice === t.value ? ' active' : ''}`}
                onClick={() => setChoice(t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="card">
        <header className="card-head">
          <div className="stack">
            <span className="card-title">Integrations</span>
            <span className="card-sub">
              Declared in the framework, out of scope for a front-end-only MVP — listed so the gap is
              explicit rather than implied.
            </span>
          </div>
        </header>
        <div className="feed">
          {[
            ['Google Workspace', 'Company domain email and calendar sync'],
            ['WhatsApp Business API', 'Department routing and client messaging'],
            ['Payment gateway', 'Bank feed for automatic reconciliation'],
            ['Website chatbot', 'Auto-response and lead capture'],
            ['Public API', 'Outbound integration for partner portals'],
          ].map(([name, detail]) => (
            <div key={name} className="feed-item">
              <Icon name="bolt" size={15} />
              <div className="stack" style={{ flex: 1 }}>
                <span style={{ fontWeight: 600 }}>{name}</span>
                <span className="task-meta">{detail}</span>
              </div>
              <Badge tone="neutral">Not connected</Badge>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <header className="card-head">
          <div className="stack">
            <span className="card-title">Demo data</span>
            <span className="card-sub">
              Everything lives in localStorage on this device. Nothing is sent anywhere.
            </span>
          </div>
        </header>
        <div className="card-body stack" style={{ gap: 12 }}>
          <span className="secondary">
            {state.leads.length} leads · {state.clients.length} clients · {state.estates.length}{' '}
            estates · {state.plots.length} plots · {state.payments.length} payments ·{' '}
            {state.documents.length} documents · {state.audit.length} audit entries
          </span>
          <div>
            <button className="btn btn-danger" onClick={() => setConfirming(true)}>
              <Icon name="refresh" size={14} />
              Reset to seeded data
            </button>
          </div>
        </div>
      </section>

      {confirming && (
        <Modal
          title="Reset demo data?"
          onClose={() => setConfirming(false)}
          footer={
            <>
              <button className="btn" onClick={() => setConfirming(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  dispatch({ type: 'reset' });
                  setConfirming(false);
                }}
              >
                Reset everything
              </button>
            </>
          }
        >
          <div className="modal-body">
            <p className="secondary">
              This discards every change you have made in this browser — confirmed payments,
              approvals, allocations, document moves and the audit trail — and restores the seeded
              demo data.
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}
