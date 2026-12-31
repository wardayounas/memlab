import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import AllocationPage from './pages/AllocationPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ReplacementPage from './pages/ReplacementPage.jsx';
import TranslationPage from './pages/TranslationPage.jsx';
import { useAuth } from './utils/auth.jsx';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <p className="page-loading" role="status">Loading MemLab…</p>;
  if (!user) return <LoginPage />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="allocation" element={<AllocationPage />} />
        <Route path="paging" element={<TranslationPage />} />
        <Route path="paging/replacement" element={<ReplacementPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
