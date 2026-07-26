import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { Avatar, Badge } from './ui/Primitives';
import { clientStatus } from '../lib/finance';
import { ROLE_LABEL, seesOnlyOwn } from '../lib/permissions';
import type { Permission } from '../lib/permissions';
import { useCrm } from '../store/CrmContext';
import { useI18n } from '../store/i18n';
import { useTheme } from '../store/theme';

interface NavEntry {
  to: string;
  key: string;
  icon: IconName;
  count?: number;
  /** Hidden entirely when the signed-in role lacks this. */
  needs?: Permission;
}

interface NavGroup {
  key: string;
  items: NavEntry[];
}

export function Layout() {
  const { state, me, role, allowed } = useCrm();
  const { resolved, toggle } = useTheme();
  const { t } = useI18n();
  const location = useLocation();

  const ownOnly = seesOnlyOwn(role);
  const myLeads = state.leads.filter((l) => !ownOnly || l.realtorId === me.id);

  const openLeads = myLeads.filter((l) => l.stage !== 'won' && l.stage !== 'lost').length;
  const openTasks = state.tasks.filter(
    (task) => !task.done && (!ownOnly || task.assigneeId === me.id),
  ).length;
  const pendingPayments = state.payments.filter((p) => p.status === 'pending').length;
  const pendingApprovals = state.approvals.filter((a) => a.status === 'pending').length;
  const allocationQueue = state.clients.filter(
    (c) => c.allocationStatus === 'pending-approval' || c.allocationStatus === 'eligible',
  ).length;
  const defaulting = state.clients.filter(
    (c) => (!ownOnly || c.realtorId === me.id) && clientStatus(c, state.payments) === 'defaulting',
  ).length;

  const groups: NavGroup[] = [
    {
      key: 'nav.workspace',
      items: [
        { to: '/', key: 'nav.dashboard', icon: 'dashboard' },
        { to: '/leads', key: 'nav.leads', icon: 'leads', count: openLeads },
        { to: '/clients', key: 'nav.clients', icon: 'contacts', count: defaulting },
        { to: '/estates', key: 'nav.estates', icon: 'home' },
        { to: '/tasks', key: 'nav.tasks', icon: 'tasks', count: openTasks },
      ],
    },
    {
      key: 'nav.finance',
      items: [
        {
          to: '/accounts',
          key: 'nav.accounts',
          icon: 'pipeline',
          count: pendingPayments,
          needs: 'finance:view',
        },
        { to: '/allocations', key: 'nav.allocations', icon: 'building', count: allocationQueue },
      ],
    },
    {
      key: 'nav.governance',
      items: [
        { to: '/realtors', key: 'nav.realtors', icon: 'contacts', needs: 'team:view' },
        { to: '/legal', key: 'nav.legal', icon: 'tasks' },
        { to: '/governance', key: 'nav.approvals', icon: 'settings', count: pendingApprovals },
      ],
    },
  ];

  const visibleGroups = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.needs || allowed(i.needs)) }))
    .filter((g) => g.items.length > 0);

  const flat = visibleGroups.flatMap((g) => g.items);
  const titleKey =
    flat.find((n) => n.to === location.pathname)?.key ??
    (location.pathname === '/settings' ? 'nav.settings' : 'nav.dashboard');

  return (
    <div className="app">
      <nav className="sidebar" aria-label="Main">
        <div className="brand">
          <span className="brand-mark">
            <Icon name="home" size={17} />
          </span>
          <span className="stack">
            <span className="brand-name">Realest CRM</span>
            <span className="brand-sub">Lagos · Abuja · PH</span>
          </span>
        </div>

        {visibleGroups.map((group) => (
          <div key={group.key} className="nav-group">
            <span className="nav-label">{t(group.key)}</span>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              >
                <Icon name={item.icon} />
                {t(item.key)}
                {item.count ? <span className="nav-count">{item.count}</span> : null}
              </NavLink>
            ))}
          </div>
        ))}

        <div className="nav-group">
          <span className="nav-label">{t('nav.account')}</span>
          <NavLink
            to="/settings"
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <Icon name="settings" />
            {t('nav.settings')}
          </NavLink>
        </div>

        <div className="sidebar-footer">
          <Avatar name={me.name} />
          <span className="stack">
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>{me.name}</span>
            <span className="brand-sub">{ROLE_LABEL[role]}</span>
          </span>
        </div>
      </nav>

      <div className="main">
        <header className="topbar">
          <h1>{t(titleKey)}</h1>
          <Badge tone={role === 'accounts' ? 'info' : role === 'admin' ? 'good' : 'neutral'}>
            {ROLE_LABEL[role]}
          </Badge>
          <span className="topbar-spacer" />
          <button
            className="btn btn-ghost btn-icon"
            onClick={toggle}
            aria-label={`Switch to ${resolved === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${resolved === 'dark' ? 'light' : 'dark'} theme`}
          >
            <Icon name={resolved === 'dark' ? 'sun' : 'moon'} size={17} />
          </button>
          <Avatar name={me.name} />
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
