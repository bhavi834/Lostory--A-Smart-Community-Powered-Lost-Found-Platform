import { useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { createQueryClient } from './api/queryClient.js';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { ProtectedRoute } from './components/layout/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ClaimsPage } from './pages/ClaimsPage.jsx';
import { CreateReportPage } from './pages/CreateReportPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { EditReportPage } from './pages/EditReportPage.jsx';
import { FeedPage } from './pages/FeedPage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { MyReportsPage } from './pages/MyReportsPage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { ReportClaimsPage } from './pages/ReportClaimsPage.jsx';
import { ReportDetailPage } from './pages/ReportDetailPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { UserProfilePage } from './pages/UserProfilePage.jsx';

export function AppRoutes() {
  return (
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
