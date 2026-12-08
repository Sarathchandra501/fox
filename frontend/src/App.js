import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Common Components
import Navbar from './components/common/Navbar';
import Ambient3DBackground from './components/common/Ambient3DBackground';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import ServicesPage from './pages/public/ServicesPage';
import InternshipCatalogPage from './pages/public/InternshipCatalogPage';
import CertificateVerifyPage from './pages/public/CertificateVerifyPage';
import MOUAccreditationPage from './pages/public/MOUAccreditationPage';
import GrievanceRedressalPage from './pages/public/GrievanceRedressalPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import TermsOfServicePage from './pages/public/TermsOfServicePage';
import PrivacyPolicyPage from './pages/public/PrivacyPolicyPage';

// Role-Based Dashboards
import StudentDashboardPage from './pages/student/StudentDashboardPage';
import EvaluatorDashboardPage from './pages/evaluator/EvaluatorDashboardPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

// Protected / Utility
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
        const timer = setTimeout(attemptScroll, 150);
        return () => clearTimeout(timer);
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  return null;
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <ScrollManager />
        <div className="relative flex flex-col min-h-screen bg-[#041221] font-sans selection:bg-[#C68A2B] selection:text-white">`n          <Ambient3DBackground />
          <Navbar />
          <main className="flex-grow relative z-10">
            <Routes>
              {/* Public Corporate & Compliance Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/internships" element={<InternshipCatalogPage />} />
              <Route path="/verify" element={<CertificateVerifyPage />} />
              <Route path="/mous" element={<MOUAccreditationPage />} />
              <Route path="/grievance" element={<GrievanceRedressalPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/terms" element={<TermsOfServicePage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />

              {/* Protected Student Portal */}
              <Route
                path="/student/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['ROLE_STUDENT', 'ROLE_ADMIN']}>
                    <StudentDashboardPage />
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
          </main>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;

