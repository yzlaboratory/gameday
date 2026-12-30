import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import ImpressumPage from "./pages/ImpressumPage";
import DatenschutzPage from "./pages/DatenschutzPage";
import NewsDetailPage from "./pages/NewsDetailPage";
import NewsPage from "./pages/NewsPage";
import SchedulePage from "./pages/SchedulePage";
import TrainingPage from "./pages/TrainingPage";
import { AuthProvider } from "./admin/AuthContext";
import RequireAuth from "./admin/RequireAuth";

const AdminLayout = lazy(() => import("./admin/AdminLayout"));
const LoginPage = lazy(() => import("./admin/pages/LoginPage"));
const ForgotPasswordPage = lazy(() => import("./admin/pages/ForgotPasswordPage"));
const ResetPage = lazy(() => import("./admin/pages/ResetPage"));
const DashboardPage = lazy(() => import("./admin/pages/DashboardPage"));
const NewsListPage = lazy(() => import("./admin/pages/NewsListPage"));
const NewsEditPage = lazy(() => import("./admin/pages/NewsEditPage"));
const MediaListPage = lazy(() => import("./admin/pages/MediaListPage"));
const SponsorListPage = lazy(() => import("./admin/pages/SponsorListPage"));
const SponsorEditPage = lazy(() => import("./admin/pages/SponsorEditPage"));
const VorstandPage = lazy(() => import("./admin/pages/VorstandPage"));
const AdminTrainingPage = lazy(() => import("./admin/pages/TrainingPage"));
const AdminsPage = lazy(() => import("./admin/pages/AdminsPage"));
const PublicPreviewPage = lazy(() => import("./admin/pages/PublicPreviewPage"));
const NotFoundPage = lazy(() => import("./admin/pages/NotFoundPage"));

function PageLoading() {
  return (
    <div
      className="flex min-h-screen items-center justify-center"
      style={{ color: "var(--ink-3)" }}
    >
      <span className="text-[13px]">Lade …</span>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/Impressum" element={<ImpressumPage />} />
            <Route path="/Datenschutzerklaerung" element={<DatenschutzPage />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/news/:path" element={<NewsDetailPage />} />
            <Route path="/training" element={<TrainingPage />} />
            <Route path="/spiele" element={<SchedulePage />} />
          </Route>

          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/admin/forgot" element={<ForgotPasswordPage />} />
          <Route path="/admin/reset" element={<ResetPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<DashboardPage />} />
              <Route path="/admin/news" element={<NewsListPage />} />
              <Route path="/admin/news/new" element={<NewsEditPage />} />
              <Route path="/admin/news/:id" element={<NewsEditPage />} />
              <Route path="/admin/media" element={<MediaListPage />} />
              <Route path="/admin/sponsors" element={<SponsorListPage />} />
              <Route path="/admin/sponsors/new" element={<SponsorEditPage />} />
              <Route path="/admin/sponsors/:id" element={<SponsorEditPage />} />
              <Route path="/admin/vorstand" element={<VorstandPage />} />
              <Route path="/admin/training" element={<AdminTrainingPage />} />
              <Route path="/admin/admins" element={<AdminsPage />} />
              <Route path="/admin/public" element={<PublicPreviewPage />} />
              <Route path="/admin/*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
