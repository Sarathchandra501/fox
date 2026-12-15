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
import NotFoundPage from './pages/public/NotFoundPage';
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

const ROUTE_SEO_META = {
  '/': {
    title: 'DIGIFOX NEO TECHNOLOGIES | Enterprise Engineering & Training Centre',
    description: 'Enterprise software engineering, digital growth, automation solutions, and mentor-led technical training cohorts.',
    robots: 'index, follow'
  },
  '/services': {
    title: 'Our Services | DIGIFOX NEO TECHNOLOGIES',
    description: 'Web & software engineering, digital marketing, SEO, branding, and enterprise automation solutions.',
    robots: 'index, follow'
  },
  '/internships': {
    title: 'Technical Training & Cohort Catalog | DIGIFOX NEO TECHNOLOGIES',
    description: 'Hands-on technical training tracks across Full Stack Java, Python AI/ML, MERN Stack, Cloud DevOps, and FDE.',
    robots: 'index, follow'
  },
  '/mous': {
    title: 'College MOUs & Institutional Partnerships | DIGIFOX NEO TECHNOLOGIES',
    description: 'Academic partnerships, college MOUs, and institutional training collaborations with DIGIFOX NEO TECHNOLOGIES.',
    robots: 'index, follow'
  },
  '/grievance': {
    title: 'Grievance Redressal Desk | DIGIFOX NEO TECHNOLOGIES',
    description: 'Authenticated grievance redressal and support ticket tracking for DIGIFOX NEO portal members.',
    robots: 'index, follow'
  },
  '/privacy': {
    title: 'Privacy Policy | DIGIFOX NEO TECHNOLOGIES',
    description: 'DPDP Act 2023 aligned privacy notice for DIGIFOX NEO TECHNOLOGIES consulting and training portals.',
    robots: 'index, follow'
  },
  '/terms': {
    title: 'Terms of Service | DIGIFOX NEO TECHNOLOGIES',
    description: 'Commercial and portal terms of service for DIGIFOX NEO TECHNOLOGIES.',
    robots: 'index, follow'
  },
  '/cookies': {
    title: 'Cookie Policy | DIGIFOX NEO TECHNOLOGIES',
    description: 'Cookie and browser storage policy for DIGIFOX NEO TECHNOLOGIES.',
    robots: 'index, follow'
  },
  '/login': {
    title: 'Portal Sign In | DIGIFOX NEO TECHNOLOGIES',
    description: 'Secure role-based sign-in for Student, Teacher, Evaluator, and Admin portals.',
    robots: 'noindex, nofollow'
  },
  '/register': {
    title: 'Student Registration | DIGIFOX NEO TECHNOLOGIES',
    description: 'Register for a DIGIFOX NEO TECHNOLOGIES student training account.',
    robots: 'noindex, nofollow'
  },
  '/student/dashboard': {
    title: 'Student Portal | DIGIFOX NEO TECHNOLOGIES',
    description: 'Student learning workspace, attendance ledger, exams, notes, and certificates.',
    robots: 'noindex, nofollow'
  },
  '/teacher/dashboard': {
    title: 'Teacher & Faculty Console | DIGIFOX NEO TECHNOLOGIES',
    description: 'Faculty course, video, syllabus, exam, and student attendance workspace.',
    robots: 'noindex, nofollow'
  },
  '/evaluator/dashboard': {
    title: 'Evaluator Audit Console | DIGIFOX NEO TECHNOLOGIES',
    description: 'College evaluator student audit, attendance, and evaluation remarks console.',
    robots: 'noindex, nofollow'
  },
  '/admin/dashboard': {
    title: 'Admin Operations Console | DIGIFOX NEO TECHNOLOGIES',
    description: 'Administrative user, course, certificate, CRM, and audit console.',
    robots: 'noindex, nofollow'
  }
};

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const seo = ROUTE_SEO_META[pathname] || {
      title: '404 Page Not Found | DIGIFOX NEO TECHNOLOGIES',
      description: 'The requested page could not be found on DIGIFOX NEO TECHNOLOGIES.',
      robots: 'noindex, nofollow'
    };
    document.title = seo.title;

    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) descTag.setAttribute('content', seo.description);

    const robotsTag = document.querySelector('meta[name="robots"]');
    if (robotsTag) robotsTag.setAttribute('content', seo.robots);

    const canonicalTag = document.querySelector('link[rel="canonical"]');
    if (canonicalTag) {
      const cleanPath = pathname === '/' ? '/' : pathname;
      canonicalTag.setAttribute('href', `https://digifoxneotech.online${cleanPath}`);
    }
  }, [pathname]);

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

          {/* 404 Not Found */}
          <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </PageTransition>
    </AnimatePresence>
  );
}

function AppShell() {
  const { featureLock } = useAuth();
  const isIsolatedModule = Boolean(featureLock);
  const [introComplete, setIntroComplete] = React.useState(false);
  const [revealShell, setRevealShell] = React.useState(false);

  return (
    <div className="relative flex flex-col min-h-screen bg-[#041221] font-sans selection:bg-[#C68A2B] selection:text-white">
      <FoxIntroOverlay
        onRevealStart={() => setRevealShell(true)}
        onComplete={() => setIntroComplete(true)}
      />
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
        {!isIsolatedModule && (
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#C68A2B] focus:text-slate-950 focus:text-xs focus:font-bold focus:shadow-lg"
          >
            Skip to main content
          </a>
        )}
        {!isIsolatedModule && <Navbar />}
        <main id="main-content" tabIndex={-1} className="flex-grow relative z-10 outline-none">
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
