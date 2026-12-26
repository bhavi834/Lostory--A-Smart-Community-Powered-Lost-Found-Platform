import { Suspense, lazy, useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { createQueryClient } from './api/queryClient.js';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { ProtectedRoute } from './components/layout/ProtectedRoute.jsx';
import { LoadingState } from './components/ui/StateNotice.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { LandingPage } from './pages/LandingPage.jsx';

const LoginPage = lazy(() =>
  import('./pages/LoginPage.jsx').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage.jsx').then((m) => ({ default: m.RegisterPage })),
);
const ReportsPage = lazy(() =>
  import('./pages/ReportsPage.jsx').then((m) => ({ default: m.ReportsPage })),
);
const ReportDetailPage = lazy(() =>
  import('./pages/ReportDetailPage.jsx').then((m) => ({ default: m.ReportDetailPage })),
);
const CreateReportPage = lazy(() =>
  import('./pages/CreateReportPage.jsx').then((m) => ({ default: m.CreateReportPage })),
);
const EditReportPage = lazy(() =>
  import('./pages/EditReportPage.jsx').then((m) => ({ default: m.EditReportPage })),
);
const ReportClaimsPage = lazy(() =>
  import('./pages/ReportClaimsPage.jsx').then((m) => ({ default: m.ReportClaimsPage })),
);
const ClaimsPage = lazy(() =>
  import('./pages/ClaimsPage.jsx').then((m) => ({ default: m.ClaimsPage })),
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage.jsx').then((m) => ({ default: m.NotificationsPage })),
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage.jsx').then((m) => ({ default: m.DashboardPage })),
);
const MyReportsPage = lazy(() =>
  import('./pages/MyReportsPage.jsx').then((m) => ({ default: m.MyReportsPage })),
);
const UserProfilePage = lazy(() =>
  import('./pages/UserProfilePage.jsx').then((m) => ({ default: m.UserProfilePage })),
);
const SavedPage = lazy(() =>
  import('./pages/SavedPage.jsx').then((m) => ({ default: m.SavedPage })),
);
const FeedPage = lazy(() => import('./pages/FeedPage.jsx').then((m) => ({ default: m.FeedPage })));
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage.jsx').then((m) => ({ default: m.NotFoundPage })),
);

function PageFallback() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <LoadingState label="Loading view…" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/users/:id" element={<UserProfilePage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/my-reports" element={<MyReportsPage />} />
            <Route path="/saved" element={<SavedPage />} />
            <Route path="/feed" element={<FeedPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/reports/new" element={<CreateReportPage />} />
            <Route path="/reports/:id/edit" element={<EditReportPage />} />
            <Route path="/reports/:id/claims" element={<ReportClaimsPage />} />
            <Route path="/claims" element={<ClaimsPage />} />
          </Route>

          <Route path="/reports/:id" element={<ReportDetailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default function App() {
  const [queryClient] = useState(() => createQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
