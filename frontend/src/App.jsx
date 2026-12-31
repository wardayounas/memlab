import { Navigate, Route, Routes } from 'react-router-dom';
import Backdrop from './components/Backdrop.jsx';
import Shell from './components/Shell.jsx';
import AllocationPage from './pages/AllocationPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ReplacementPage from './pages/ReplacementPage.jsx';
import TranslationPage from './pages/TranslationPage.jsx';
import { useAuth } from './utils/auth.jsx';
import { ScenarioProvider } from './utils/scenarios.jsx';

export default function App() {
  const { user, loading } = useAuth();

  return (
    <>
      <Backdrop />
      {loading && <p className="page-loading" role="status">Loading MemLab…</p>}
      {!loading && !user && <LoginPage />}
      {user && (
        <ScenarioProvider>
          <Routes>
            <Route element={<Shell />}>
              <Route index element={<DashboardPage />} />
              <Route path="allocation" element={<AllocationPage />} />
              <Route path="paging" element={<TranslationPage />} />
              <Route path="paging/replacement" element={<ReplacementPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </ScenarioProvider>
      )}
    </>
  );
}
