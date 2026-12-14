import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const saved = localStorage.getItem('digifox_user');
    return saved ? JSON.parse(saved) : null;
  } catch (e) {
    localStorage.removeItem('digifox_user');
    return null;
  }
};

const buildUserProfile = (profile = {}) => ({
  id: profile.id,
  name: profile.name,
  email: profile.email || profile.username,
  role: profile.role,
  status: profile.status || 'ACTIVE',
  roleTitle: profile.roleTitle,
  department: profile.department,
  responsibilities: profile.responsibilities || [],
  permissions: profile.permissions || [],
  organizationOrCollege: profile.organizationOrCollege,
  assignedCollege: profile.assignedCollege || profile.organizationOrCollege || '',
  mustChangePassword: Boolean(profile.mustChangePassword),
  enrollmentNumber: profile.enrollmentNumber,
  designation: profile.designation,
  qualification: profile.qualification,
  departmentName: profile.departmentName,
  experienceYears: profile.experienceYears,
  bio: profile.bio,
  assignedCourseIds: profile.assignedCourseIds || []
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem('digifox_token') || null);
  const [loading, setLoading] = useState(true);
  const [featureLock, setFeatureLock] = useState(null);

  const logout = useCallback((options = {}) => {
    const activeToken = localStorage.getItem('digifox_token');
    if (activeToken && !options.skipServer) {
      api.post(
        '/auth/logout',
        { revokeDevice: Boolean(options.revokeDevice) },
        { headers: { Authorization: `Bearer ${activeToken}` } }
      ).catch(() => {});
    }
    setUser(null);
    setToken(null);
    setFeatureLock(null);
    localStorage.removeItem('digifox_token');
    localStorage.removeItem('digifox_user');
    delete api.defaults.headers.common['Authorization'];
  }, []);

  useEffect(() => {
    const handleAuthExpired = () => {
      logout({ skipServer: true });
    };
    window.addEventListener('digifox:auth-expired', handleAuthExpired);
    return () => window.removeEventListener('digifox:auth-expired', handleAuthExpired);
  }, [logout]);

  useEffect(() => {
    let active = true;

    const syncSession = async () => {
      if (token) {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        try {
          const res = await api.get('/auth/me');
          const profile = res.data?.data;
          if (active && profile && profile.email) {
            const refreshedUser = buildUserProfile(profile);
            setUser((prev) => ({ ...(prev || {}), ...refreshedUser }));
            localStorage.setItem('digifox_user', JSON.stringify({ ...(readStoredUser() || {}), ...refreshedUser }));
          }
        } catch (err) {
          if (active && err.response?.status === 401) {
            logout();
          }
        }
      } else {
        delete api.defaults.headers.common['Authorization'];
      }

      if (active) {
        setLoading(false);
      }
    };

    syncSession();
    return () => {
      active = false;
    };
  }, [token, logout]);

  const completeSession = useCallback((authData) => {
    if (!authData || !authData.token) {
      return { success: false, message: 'Unexpected authentication response from server.' };
    }
    const userProfile = buildUserProfile(authData);
    api.defaults.headers.common['Authorization'] = `Bearer ${authData.token}`;
    localStorage.setItem('digifox_token', authData.token);
    localStorage.setItem('digifox_user', JSON.stringify(userProfile));
    setToken(authData.token);
    setUser(userProfile);
    return { success: true, role: authData.role };
  }, []);

  const login = async (email, password, expectedRole = '', trustDevice = true) => {
    try {
      const payload = expectedRole
        ? { email, password, expectedRole, trustDevice }
        : { email, password, trustDevice };
      const response = await api.post('/auth/login', payload);
      return completeSession(response.data?.data);
    } catch (error) {
      if (!error.response) {
        return {
          success: false,
          message: 'Unable to reach the authentication server on port 8080. Ensure the backend service is running.'
        };
      }
      const message = error.response?.data?.message || 'Login failed. Please verify credentials.';
      const errData = error.response?.data?.data || {};
      return {
        success: false,
        message,
        requiresVerification: Boolean(errData.requiresOtpVerification || errData.requiresVerification),
        otpPurpose: errData.otpPurpose || 'ACCOUNT_VERIFY',
        reason: errData.reason || '',
        challengeToken: errData.challengeToken || '',
        requiresPasswordChangeAfterOtp: Boolean(errData.requiresPasswordChangeAfterOtp),
        resendAfterSeconds: errData.resendAfterSeconds || 30,
        email: errData.email,
        role: errData.role
      };
    }
  };

  const updateUserProfile = useCallback((updatedFields) => {
    if (!updatedFields) return;
    setUser((prev) => {
      const next = { ...(prev || {}), ...updatedFields };
      localStorage.setItem('digifox_user', JSON.stringify(next));
      return next;
    });
  }, []);

  const value = {
    user,
    token,
    loading,
    login,
    completeSession,
    logout,
    updateUserProfile,
    featureLock,
    setFeatureLock,
    isAuthenticated: Boolean(token && user),
    mustChangePassword: Boolean(user?.mustChangePassword),
    isAdmin: user?.role === 'ROLE_ADMIN',
    isTeacher: user?.role === 'ROLE_TEACHER',
    isStudent: user?.role === 'ROLE_STUDENT',
    isEvaluator: user?.role === 'ROLE_EVALUATOR',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
