import React, { useEffect, lazy, Suspense, Component } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';

// Common Layouts & Components
import CorporateLayout from './components/common/CorporateLayout';
import AcademyLayout from './components/common/AcademyLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
const FoxIntroOverlay = lazy(() => import('./components/common/FoxIntroOverlay'));
import PageSkeleton from './components/common/PageSkeleton';
import ErrorPageView from './components/common/ErrorPageView';
import { initSearchConsoleMeta, trackPageView } from './utils/seoAnalytics';
import { getServiceBySlug, getCourseBySlug } from './data/catalogData';
import { PageTransition, ScrollProgressBar } from './components/common/MotionPrimitives';
import {
  isAcademyPrimaryRoute,
  isCorporatePrimaryRoute,
  setLayoutOrigin,
  shouldUseAcademyLayout
} from './utils/academyContext';

const Ambient3DBackground = lazy(() => import('./components/common/Ambient3DBackground'));

// Public Pages (LandingPage eager for instant /, secondary routes lazy-loaded)
import LandingPage from './pages/public/LandingPage';
const AcademyPage = lazy(() => import('./pages/public/AcademyPage'));
const AboutPage = lazy(() => import('./pages/public/AboutPage'));
const PortfolioPage = lazy(() => import('./pages/public/PortfolioPage'));
const ServicesPage = lazy(() => import('./pages/public/ServicesPage'));
const ServiceDeliverablesPage = lazy(() => import('./pages/public/ServiceDeliverablesPage'));
const InternshipCatalogPage = lazy(() => import('./pages/public/InternshipCatalogPage'));
const CareersPage = lazy(() => import('./pages/public/CareersPage'));
const CareerApplyPage = lazy(() => import('./pages/public/CareerApplyPage'));
const MOUAccreditationPage = lazy(() => import('./pages/public/MOUAccreditationPage'));
const GrievanceRedressalPage = lazy(() => import('./pages/public/GrievanceRedressalPage'));
const LoginPage = lazy(() => import('./pages/public/LoginPage'));
const RegisterPage = lazy(() => import('./pages/public/RegisterPage'));
const TermsOfServicePage = lazy(() => import('./pages/public/TermsOfServicePage'));
const PrivacyPolicyPage = lazy(() => import('./pages/public/PrivacyPolicyPage'));
const CookiePolicyPage = lazy(() => import('./pages/public/CookiePolicyPage'));
const NotFoundPage = lazy(() => import('./pages/public/NotFoundPage'));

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
    return <PageSkeleton variant="public" />;
  }
  if (isAuthenticated) {
    return <Navigate to={getRoleDashboardPath(user)} replace />;
  }
  return children;
}

const ROUTE_SEO_META = {
  '/': {
    title: 'DIGIFOX NEO TECHNOLOGIES | Enterprise Engineering & Training Center',
    description: 'Enterprise software engineering, digital growth, automation solutions, and mentor-led technical training cohorts.',
    robots: 'index, follow'
  },
  '/services': {
    title: 'Our Services | DIGIFOX NEO TECHNOLOGIES',
    description: 'Web & software engineering, digital marketing, SEO, branding, and enterprise automation solutions.',
    robots: 'index, follow'
  },
  '/about': {
    title: 'About Us | DIGIFOX NEO TECHNOLOGIES',
    description: 'Learn about DIGIFOX NEO TECHNOLOGIES — software engineering, application development, business automation, and technical education in Visakhapatnam.',
    robots: 'index, follow'
  },
  '/portfolio': {
    title: 'Engineering Portfolio | DIGIFOX NEO TECHNOLOGIES',
    description: 'Explore the in-house platform modules engineered by DIGIFOX NEO TECHNOLOGIES across LMS, assessments, academic monitoring, and recruitment.',
    robots: 'index, follow'
  },
  '/academy': {
    title: 'DIGIFOX Academy | Technical Training, Internships & Institutions',
    description: 'Centralized access to DIGIFOX Academy training programs, internship enrollment, college MOUs, academic monitoring, and portal sign-in.',
    robots: 'index, follow'
  },
  '/internships': {
    title: 'Technical Training & Cohort Catalog | DIGIFOX NEO TECHNOLOGIES',
    description: 'Hands-on technical training tracks across Full Stack Java, Python AI/ML, MERN Stack, Cloud DevOps, and FDE.',
    robots: 'index, follow'
  },
  '/careers': {
    title: 'Careers & Internships | DIGIFOX NEO TECHNOLOGIES',
    description: 'Open job roles and internship opportunities at DIGIFOX NEO TECHNOLOGIES with clear eligibility, duration, stipend, and deadlines.',
    robots: 'index, follow'
  },
  '/careers/apply': {
    title: 'Apply for a Position | DIGIFOX NEO TECHNOLOGIES',
    description: 'Submit a job or internship application to DIGIFOX NEO TECHNOLOGIES. Auto-fill with your resume or enter details manually.',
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
  },
  '/error/400': {
    title: '400 Bad Request | DIGIFOX NEO TECHNOLOGIES',
    description: 'The submitted request was invalid.',
    robots: 'noindex, nofollow'
  },
  '/error/401': {
    title: '401 Authentication Required | DIGIFOX NEO TECHNOLOGIES',
    description: 'Sign in required to access this workspace.',
    robots: 'noindex, nofollow'
  },
  '/error/403': {
    title: '403 Access Restricted | DIGIFOX NEO TECHNOLOGIES',
    description: 'Access restricted for the current session.',
    robots: 'noindex, nofollow'
  },
  '/error/404': {
    title: '404 Page Not Found | DIGIFOX NEO TECHNOLOGIES',
    description: 'The requested page could not be found on DIGIFOX NEO TECHNOLOGIES.',
    robots: 'noindex, nofollow'
  },
  '/error/405': {
    title: '405 Method Not Allowed | DIGIFOX NEO TECHNOLOGIES',
    description: 'The requested method is not permitted.',
    robots: 'noindex, nofollow'
  },
  '/error/408': {
    title: '408 Request Timeout | DIGIFOX NEO TECHNOLOGIES',
    description: 'The request timed out.',
    robots: 'noindex, nofollow'
  },
  '/error/413': {
    title: '413 Payload Too Large | DIGIFOX NEO TECHNOLOGIES',
    description: 'The uploaded payload exceeds the maximum limit.',
    robots: 'noindex, nofollow'
  },
  '/error/429': {
    title: '429 Rate Limit Reached | DIGIFOX NEO TECHNOLOGIES',
    description: 'Too many requests sent in a short window.',
    robots: 'noindex, nofollow'
  },
  '/error/500': {
    title: '500 Application Fault | DIGIFOX NEO TECHNOLOGIES',
    description: 'An unexpected application error occurred.',
    robots: 'noindex, nofollow'
  },
  '/error/502': {
    title: '502 Bad Gateway | DIGIFOX NEO TECHNOLOGIES',
    description: 'Upstream service temporarily unavailable.',
    robots: 'noindex, nofollow'
  },
  '/error/503': {
    title: '503 Service Unavailable | DIGIFOX NEO TECHNOLOGIES',
    description: 'The service is temporarily unavailable.',
    robots: 'noindex, nofollow'
  },
  '/error/504': {
    title: '504 Gateway Timeout | DIGIFOX NEO TECHNOLOGIES',
    description: 'Upstream service response timed out.',
    robots: 'noindex, nofollow'
  }
};

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    initSearchConsoleMeta();
  }, []);

  useEffect(() => {
    const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '') || '/';
    let seo = ROUTE_SEO_META[normalizedPath];
    if (!seo && normalizedPath.startsWith('/services/')) {
      const sub = normalizedPath.replace('/services/', '');
      if (sub.endsWith('/deliverables')) {
        const slug = sub.replace(/\/deliverables$/, '');
        const svc = getServiceBySlug(slug);
        if (svc) {
          seo = {
            title: `${svc.title} Deliverables | DIGIFOX NEO TECHNOLOGIES`,
            description: `What you receive, ownership, handover and support details for ${svc.title} at DIGIFOX NEO TECHNOLOGIES.`,
            robots: 'index, follow'
          };
        }
      } else {
        const svc = getServiceBySlug(sub);
        if (svc) {
          seo = {
            title: `${svc.title} | DIGIFOX NEO TECHNOLOGIES`,
            description: svc.tagline,
            robots: 'index, follow'
          };
        }
      }
    } else if (!seo && normalizedPath.startsWith('/internships/')) {
      const crs = getCourseBySlug(normalizedPath.replace('/internships/', ''));
      if (crs) {
        seo = {
          title: `${crs.title} (${crs.duration}) | DIGIFOX NEO TECHNOLOGIES`,
          description: crs.description,
          robots: 'index, follow'
        };
      }
    }
    if (!seo) {
      seo = {
        title: '404 Page Not Found | DIGIFOX NEO TECHNOLOGIES',
        description: 'The requested page could not be found on DIGIFOX NEO TECHNOLOGIES.',
        robots: 'noindex, nofollow'
      };
    }
    document.title = seo.title;

    const cleanPath = normalizedPath;
    const canonicalHref = `https://www.digifoxneotech.online${cleanPath}`;

    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) descTag.setAttribute('content', seo.description);

    const robotsTag = document.querySelector('meta[name="robots"]');
    if (robotsTag) robotsTag.setAttribute('content', seo.robots);

    const canonicalTag = document.querySelector('link[rel="canonical"]');
    if (canonicalTag) canonicalTag.setAttribute('href', canonicalHref);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', seo.title);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', seo.description);

    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', canonicalHref);

    trackPageView(cleanPath, seo.title);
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
        <Suspense fallback={<PageSkeleton variant="workspace" />}>
          <Routes location={location}>
          {/* Public Routes (landing/auth pages redirect to dedicated dashboard while signed in) */}
          <Route path="/" element={<PublicOnlyRoute><LandingPage /></PublicOnlyRoute>} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/academy" element={<AcademyPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/:slug/deliverables" element={<ServiceDeliverablesPage />} />
          <Route path="/services/:slug" element={<ServicesPage />} />
          <Route path="/internships" element={<InternshipCatalogPage />} />
          <Route path="/internships/:slug" element={<InternshipCatalogPage />} />
          <Route path="/careers" element={<CareersPage />} />
          <Route path="/careers/apply" element={<CareerApplyPage />} />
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

          {/* Error Routes & 404 Not Found */}
          <Route path="/error/400" element={<NotFoundPage code="400" />} />
          <Route path="/error/401" element={<NotFoundPage code="401" />} />
          <Route path="/error/403" element={<NotFoundPage code="403" />} />
          <Route path="/error/404" element={<NotFoundPage code="404" />} />
          <Route path="/error/405" element={<NotFoundPage code="405" />} />
          <Route path="/error/408" element={<NotFoundPage code="408" />} />
          <Route path="/error/413" element={<NotFoundPage code="413" />} />
          <Route path="/error/429" element={<NotFoundPage code="429" />} />
          <Route path="/error/500" element={<NotFoundPage code="500" />} />
          <Route path="/error/502" element={<NotFoundPage code="502" />} />
          <Route path="/error/503" element={<NotFoundPage code="503" />} />
          <Route path="/error/504" element={<NotFoundPage code="504" />} />
          <Route path="*" element={<NotFoundPage code="404" />} />
          </Routes>
        </Suspense>
      </PageTransition>
    </AnimatePresence>
  );
}

const INTRO_SESSION_KEY = 'dfx_intro_seen';

function hasSeenIntroInSession() {
  try {
    return typeof window !== 'undefined' && window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroSeenInSession() {
  try {
    if (typeof window !== 'undefined') window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch {}
}

function AppShell() {
  const { featureLock } = useAuth();
  const location = useLocation();
  const { pathname, search, state } = location;
  const isIsolatedModule = Boolean(featureLock);
  const useAcademy = shouldUseAcademyLayout(location);
  const Layout = useAcademy ? AcademyLayout : CorporateLayout;

  React.useEffect(() => {
    const params = new URLSearchParams(search || '');
    const fromParam = params.get('from');
    if (isAcademyPrimaryRoute(pathname) || fromParam === 'academy' || state?.fromAcademy === true) {
      setLayoutOrigin('academy');
    } else if (isCorporatePrimaryRoute(pathname) || fromParam === 'corporate' || state?.fromAcademy === false) {
      setLayoutOrigin('corporate');
    }
  }, [pathname, search, state]);
  const [introSkipped] = React.useState(() => {
    const skipped = hasSeenIntroInSession();
    if (typeof window !== 'undefined') {
      window.__DIGIFOX_INTRO_ACTIVE__ = !skipped;
    }
    return skipped;
  });
  const [introComplete, setIntroComplete] = React.useState(introSkipped);
  const [revealShell, setRevealShell] = React.useState(true);

  const handleIntroComplete = React.useCallback(() => {
    markIntroSeenInSession();
    setIntroComplete(true);
  }, []);

  React.useLayoutEffect(() => {
    if (introSkipped || introComplete) {
      document.documentElement.classList.remove('dfx-js-boot');
      const prebootEl = document.getElementById('dfx-preboot-studio');
      if (prebootEl && prebootEl.parentNode) {
        prebootEl.parentNode.removeChild(prebootEl);
      }
      if (window.__dfxBootTimer) {
        clearTimeout(window.__dfxBootTimer);
        window.__dfxBootTimer = null;
      }
    }
  }, [introSkipped, introComplete]);

  const [ambientReady, setAmbientReady] = React.useState(false);

  React.useEffect(() => {
    if (!introComplete || ambientReady) return undefined;
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => setAmbientReady(true), { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(() => setAmbientReady(true), 800);
    return () => clearTimeout(timer);
  }, [introComplete, ambientReady]);

  return (
    <div className="relative flex flex-col min-h-screen bg-[#041221] font-sans selection:bg-[#C68A2B] selection:text-white">
      {!introSkipped && !introComplete && (
        <Suspense fallback={null}>
          <FoxIntroOverlay
            onRevealStart={() => setRevealShell(true)}
            onComplete={handleIntroComplete}
          />
        </Suspense>
      )}
      <Suspense fallback={null}>
        <Ambient3DBackground />
      </Suspense>
      <div
        className={`flex flex-col min-h-screen transition-opacity duration-500 ${
          revealShell ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <Layout isIsolatedModule={isIsolatedModule}>
          <AnimatedRoutes />
        </Layout>
      </div>
    </div>
  );
}

class PortalErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#041221] text-slate-100 flex items-center justify-center">
          <ErrorPageView
            code="500"
            homePath="/"
            homeLabel="Back to Home"
            useRouterLinks={false}
            onRetry={() => {
              this.setState({ hasError: false });
              window.location.reload();
            }}
            onSwitchAccount={() => {
              localStorage.removeItem('digifox_token');
              localStorage.removeItem('digifox_user');
              window.location.href = '/login';
            }}
          />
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
