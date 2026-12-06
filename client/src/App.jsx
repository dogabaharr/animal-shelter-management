// All page addresses (routes) of the app live here
import { Routes, Route } from 'react-router-dom';
import PanelLayout from './layouts/PanelLayout.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import AnimalsPage from './pages/AnimalsPage.jsx';
import AddAnimalPage from './pages/AddAnimalPage.jsx';
import QuickCountPage from './pages/QuickCountPage.jsx';
import HealthPage from './pages/HealthPage.jsx';
import DonationsPage from './pages/DonationsPage.jsx';
import SuppliesPage from './pages/SuppliesPage.jsx';
import VolunteersPage from './pages/VolunteersPage.jsx';
import ExpensesPage from './pages/ExpensesPage.jsx';
import AdoptionPage from './pages/AdoptionPage.jsx';
import RescuePage from './pages/RescuePage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import AnimalDetailPage from './pages/AnimalDetailPage.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import HomePage from './pages/public/HomePage.jsx';
import AnimalPublicPage from './pages/public/AnimalPublicPage.jsx';
import PrivacyPage from './pages/public/PrivacyPage.jsx';
import RescueReportPage from './pages/public/RescueReportPage.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import { AnimalsProvider } from './context/AnimalsContext.jsx';

export default function App() {
  return (
    <Routes>
      {/* Staff panel: every page inside shares the sidebar and top bar */}
      {/* Only logged-in staff get in. Animal data is loaded after login. */}
      <Route path="/panel" element={<RequireAuth><AnimalsProvider><PanelLayout /></AnimalsProvider></RequireAuth>}>
        <Route index element={<DashboardPage />} />
        <Route path="hayvanlar" element={<AnimalsPage />} />
        <Route path="hayvanlar/yeni" element={<AddAnimalPage />} />
        <Route path="hayvanlar/:id" element={<AnimalDetailPage />} />
        <Route path="sayim" element={<QuickCountPage />} />
        <Route path="saglik" element={<HealthPage />} />
        <Route path="sahiplendirme" element={<AdoptionPage />} />
        <Route path="ihbar" element={<RescuePage />} />
        <Route path="bagislar" element={<DonationsPage />} />
        <Route path="giderler" element={<ExpensesPage />} />
        <Route path="stok" element={<SuppliesPage />} />
        <Route path="gonulluler" element={<VolunteersPage />} />
        <Route path="ayarlar" element={<SettingsPage />} />
      </Route>

      <Route path="/giris" element={<LoginPage />} />

      {/* Public website: anyone can see it */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/hayvan/:id" element={<AnimalPublicPage />} />
        <Route path="/ihbar" element={<RescueReportPage />} />
        <Route path="/aydinlatma-metni" element={<PrivacyPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
