import React, { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';

// Common Components
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';
import { PageTransition, ScrollProgressBar } from './components/common/MotionPrimitives';

const Ambient3DBackground = lazy(() => import('./components/common/Ambient3DBackground'));

// Public Pages
import LandingPage from './pages/public/LandingPage';
import ServicesPage from './pages/public/ServicesPage';
import InternshipCatalogPage from './pages/public/InternshipCatalogPage';
import MOUAccreditationPage from './pages/public/MOUAccreditationPage';
import GrievanceRedressalPage from './pages/public/GrievanceRedressalPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import TermsOfServicePage from './pages/public/TermsOfServicePage';
import PrivacyPolicyPage from './pages/public/PrivacyPolicyPage';
import CookiePolicyPage from './pages/public/CookiePolicyPage';
import CookieConsentBanner from './components/common/CookieConsentBanner';

// Role-Based Dashboards (lazy-loaded)
const StudentDashboardPage = lazy(() => import('./pages/student/StudentDashboardPage'));
const TeacherDashboardPage = lazy(() => import('./pages/teacher/TeacherDashboardPage'));
const EvaluatorDashboardPage = lazy(() => import('./pages/evaluator/EvaluatorDashboardPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));

function getRoleDashboardPath(user) {
  switch (user?.role) {
    case 'ROLE_ADMIN':
      return '/admin/dashboard';
    case 'ROLE_TEACHER':
      return '/teacher/dashboard';
    case 'ROLE_EVALUATOR':
      return '/evaluator/dashboard';
    default:
      return '/student/dashboard';
  }
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-transparent">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#C68A2B]"></div>
      </div>
    );
  }
  if (isAuthenticated) {
    return <Navigate to={getRoleDashboardPath(user)} replace />;
  }
  return children;
}

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.replace('#', '');
      const attemptScroll = () => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return true;
        }
        return false;
      };

      if (!attemptScroll()) {
        const timer = setTimeout(attemptScroll, 180);
        return () => clearTimeout(timer);
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  return null;
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <PageTransition key={location.pathname}>
        <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center text-slate-300 text-sm">Loading workspace...</div>}>
          <Routes location={location}>
          {/* Public Routes (landing/auth pages redirect to dedicated dashboard while signed in) */}
          <Route path="/" element={<PublicOnlyRoute><LandingPage /></PublicOnlyRoute>} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/internships" element={<InternshipCatalogPage />} />
          <Route path="/mous" element={<MOUAccreditationPage />} />
          <Route path="/grievance" element={<GrievanceRedressalPage />} />
          <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
          <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
          <Route path="/terms" element={<TermsOfServicePage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/cookies" element={<CookiePolicyPage />} />

          {/* Protected Student Portal */}
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ROLE_STUDENT', 'ROLE_ADMIN']}>
                <StudentDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Teacher & Faculty Console */}
          <Route
            path="/teacher/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ROLE_TEACHER', 'ROLE_ADMIN']}>
                <TeacherDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Evaluator Inspection Portal */}
          <Route
            path="/evaluator/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ROLE_EVALUATOR', 'ROLE_ADMIN']}>
                <EvaluatorDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Admin Console */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </PageTransition>
    </AnimatePresence>
  );
}

function AppShell() {
  const { featureLock } = useAuth();
  const isIsolatedModule = Boolean(featureLock);

  return (
    <div className="relative flex flex-col min-h-screen bg-[#041221] font-sans selection:bg-[#C68A2B] selection:text-white">
      <Suspense fallback={null}>
        <Ambient3DBackground />
      </Suspense>
      {!isIsolatedModule && <Navbar />}
      <main className="flex-grow relative z-10">
        <AnimatedRoutes />
      </main>
      {!isIsolatedModule && <Footer />}
      {!isIsolatedModule && <CookieConsentBanner />}
    </div>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <Router>
          <ScrollManager />
          <ScrollProgressBar />
          <AppShell />
        </Router>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
