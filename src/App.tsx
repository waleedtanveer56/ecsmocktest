import React, { useCallback, useEffect, useState } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicLayout } from './components/Layout';
import { AboutPrivacyPage } from './pages/AboutPrivacyPage';
import { ExamPage } from './pages/ExamPage';
import { HomePage } from './pages/HomePage';
import { ResultsPage } from './pages/ResultsPage';
import { SolutionsPage } from './pages/SolutionsPage';

export default function App() {
  const [path, setPath] = useState(() => window.location.pathname || '/');

  useEffect(() => {
    const onPopState = () => {
      setPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    const clean = nextPath.split('#')[0] || '/';
    window.history.pushState({}, '', nextPath);
    setPath(clean);
    if (nextPath.includes('#')) {
      const id = nextPath.split('#')[1];
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const renderContent = () => {
    if (path === '/exam') {
      return <ExamPage onNavigate={navigate} />;
    }

    let inner: React.ReactNode;
    if (path.startsWith('/results/')) {
      const attemptId = path.slice('/results/'.length);
      inner = <ResultsPage attemptId={attemptId} onNavigate={navigate} />;
    } else if (path.startsWith('/solutions/')) {
      const attemptId = path.slice('/solutions/'.length);
      inner = <SolutionsPage attemptId={attemptId} onNavigate={navigate} />;
    } else if (path === '/about') {
      inner = <AboutPrivacyPage />;
    } else {
      inner = <HomePage onNavigate={navigate} />;
    }

    return (
      <PublicLayout currentPath={path} onNavigate={navigate}>
        {inner}
      </PublicLayout>
    );
  };

  return (
    <ErrorBoundary>
      {renderContent()}
      <SpeedInsights />
    </ErrorBoundary>
  );
}
