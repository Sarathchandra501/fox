import React from 'react';
import { useAuth } from '../../context/AuthContext';
import ErrorPageView from '../../components/common/ErrorPageView';

const NotFoundPage = ({ code = '404' }) => {
  const { isAuthenticated, isAdmin, isTeacher, isEvaluator } = useAuth();
  const homePath = isAuthenticated
    ? isAdmin
      ? '/admin/dashboard'
      : isTeacher
      ? '/teacher/dashboard'
      : isEvaluator
      ? '/evaluator/dashboard'
      : '/student/dashboard'
    : '/';

  const retryableCodes = ['408', '429', '500', '502', '503', '504'];

  return (
    <ErrorPageView
      code={code}
      homePath={homePath}
      homeLabel={isAuthenticated ? 'Return to My Workspace' : 'Back to Home'}
      showExplore={!isAuthenticated && code === '404'}
      showSignIn={!isAuthenticated && code === '401'}
      onRetry={retryableCodes.includes(String(code)) ? () => window.location.reload() : null}
    />
  );
};

export default NotFoundPage;
