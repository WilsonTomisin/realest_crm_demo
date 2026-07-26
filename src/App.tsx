import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { CrmProvider } from './store/CrmContext';
import { I18nProvider } from './store/i18n';
import { Accounts } from './pages/Accounts';
import { Allocations } from './pages/Allocations';
import { Clients } from './pages/Clients';
import { Dashboard } from './pages/Dashboard';
import { Estates } from './pages/Estates';
import { Governance } from './pages/Governance';
import { Leads } from './pages/Leads';
import { Legal } from './pages/Legal';
import { Realtors } from './pages/Realtors';
import { Settings } from './pages/Settings';
import { Tasks } from './pages/Tasks';

export default function App() {
  return (
    <I18nProvider>
      <CrmProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/leads" element={<Leads />} />
              <Route path="/clients" element={<Clients />} />
              <Route path="/estates" element={<Estates />} />
              <Route path="/tasks" element={<Tasks />} />
              <Route path="/accounts" element={<Accounts />} />
              <Route path="/allocations" element={<Allocations />} />
              <Route path="/realtors" element={<Realtors />} />
              <Route path="/legal" element={<Legal />} />
              <Route path="/governance" element={<Governance />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </CrmProvider>
    </I18nProvider>
  );
}
