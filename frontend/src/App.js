import React, { useEffect, lazy, Suspense, Component } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';

// Common Components
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';
import FoxIntroOverlay from './components/common/FoxIntroOverlay';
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
  const shouldPlayIntro = React.useMemo(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (new URLSearchParams(window.location.search).get('intro') === '1') return true;
    try {
      return window.sessionStorage.getItem('digifox_intro_seen') !== '1';
    } catch {
      return true;
    }
  }, []);
  const [introComplete, setIntroComplete] = React.useState(!shouldPlayIntro);
  const [revealShell, setRevealShell] = React.useState(!shouldPlayIntro);

  return (
    <div className="relative flex flex-col min-h-screen bg-[#041221] font-sans selection:bg-[#C68A2B] selection:text-white">
      {shouldPlayIntro && (
        <FoxIntroOverlay
          onRevealStart={() => setRevealShell(true)}
          onComplete={() => setIntroComplete(true)}
        />
      )}
      {introComplete && (
        <Suspense fallback={null}>
          <Ambient3DBackground />
        </Suspense>
      )}
      <div
        className={`flex flex-col min-h-screen transition-opacity duration-500 ${
          revealShell ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {!isIsolatedModule && <Navbar revealReady={revealShell} />}
        <main className="flex-grow relative z-10">
          <AnimatedRoutes />
        </main>
        {!isIsolatedModule && <Footer />}
        {!isIsolatedModule && <CookieConsentBanner />}
      </div>
    </div>
  );
}

class PortalErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#041221] text-slate-100 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#071c30] border border-white/15 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-white">Portal View Interrupted</h2>
            <p className="text-xs text-slate-300">{this.state.message}</p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold transition"
              >
                Reload Workspace
              </button>
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem('digifox_token');
                  localStorage.removeItem('digifox_user');
                  window.location.href = '/login';
                }}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
              >
                Sign In Again
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <PortalErrorBoundary>
        <AuthProvider>
          <Router>
            <ScrollManager />
            <ScrollProgressBar />
            <AppShell />
          </Router>
        </AuthProvider>
      </PortalErrorBoundary>
    </MotionConfig>
  );
}

export default App;
