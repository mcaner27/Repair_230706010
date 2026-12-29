import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { tr } from '@/i18n/tr';
import { CustomerOverviewPage } from '@/pages/CustomerOverviewPage';
import { CustomerRequestsPage } from '@/pages/CustomerRequestsPage';
import { NewRequestPage } from '@/pages/NewRequestPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DeliveriesPage } from '@/pages/DeliveriesPage';
import { LoginPage } from '@/pages/LoginPage';
import { NewRequestsQueuePage } from '@/pages/NewRequestsQueuePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { RequestDetailPage } from '@/pages/RequestDetailPage';
import { AllRequestsPage } from '@/pages/AllRequestsPage';
import { TechnicianJobsPage } from '@/pages/TechnicianJobsPage';
import { TrackPage } from '@/pages/TrackPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 15_000,
    },
  },
});

function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster theme={theme} position="top-right" richColors closeButton />;
}

function getDocumentTitle(pathname: string): string {
  const base = tr.brand.fullName;
  if (pathname === '/') return `${tr.nav.track} | ${base}`;
  if (pathname === '/login') return `${tr.nav.login} | ${base}`;
  if (pathname === '/customer') return `${tr.customer.overviewTitle} | ${base}`;
  if (pathname === '/customer/new') return `${tr.customer.wizard.pageTitle} | ${base}`;
  if (pathname === '/customer/requests') return `${tr.customer.myRequestsTitle} | ${base}`;
  if (pathname === '/service/new-requests') return `${tr.service.newRequestsTitle} | ${base}`;
  if (pathname === '/service/deliveries') return `${tr.service.deliveriesTitle} | ${base}`;
  if (pathname === '/service/requests') return `${tr.service.allRequestsTitle} | ${base}`;
  if (pathname === '/technician/requests') return `${tr.technician.jobsTitle} | ${base}`;
  if (pathname === '/dashboard') return `${tr.dashboard.pageTitle} | ${base}`;
  if (pathname === '/reports') return `${tr.reports.pageTitle} | ${base}`;
  if (pathname.startsWith('/requests/')) return `${tr.requestDetail.timelineTitle} | ${base}`;
  return `${tr.notFound.title} | ${base}`;
}

function AnimatedRoutes() {
  const location = useLocation();

  useEffect(() => {
    document.title = getDocumentTitle(location.pathname);
  }, [location.pathname]);

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<TrackPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Customer routes */}
        <Route
          path="/customer"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <CustomerOverviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/customer/new"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <NewRequestPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/customer/requests"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <CustomerRequestsPage />
            </ProtectedRoute>
          }
        />

        {/* Service Employee routes */}
        <Route
          path="/service/new-requests"
          element={
            <ProtectedRoute allowedRoles={['SERVICE_EMPLOYEE']}>
              <NewRequestsQueuePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/service/deliveries"
          element={
            <ProtectedRoute allowedRoles={['SERVICE_EMPLOYEE']}>
              <DeliveriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/service/requests"
          element={
            <ProtectedRoute allowedRoles={['SERVICE_EMPLOYEE']}>
              <AllRequestsPage />
            </ProtectedRoute>
          }
        />

        {/* Technician routes */}
        <Route
          path="/technician/requests"
          element={
            <ProtectedRoute allowedRoles={['TECHNICIAN']}>
              <TechnicianJobsPage />
            </ProtectedRoute>
          }
        />

        {/* Shared staff dashboard & reports */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['SERVICE_EMPLOYEE', 'TECHNICIAN']}>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute allowedRoles={['SERVICE_EMPLOYEE', 'TECHNICIAN']}>
              <ReportsPage />
            </ProtectedRoute>
          }
        />

        {/* Shared request detail (role-aware) */}
        <Route
          path="/requests/:id"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER', 'SERVICE_EMPLOYEE', 'TECHNICIAN']}>
              <RequestDetailPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AnimatePresence>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <MotionConfig reducedMotion="user">
              <BrowserRouter>
                <AnimatedRoutes />
                <ThemedToaster />
              </BrowserRouter>
            </MotionConfig>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
