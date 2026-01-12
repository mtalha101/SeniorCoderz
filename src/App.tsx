import React, { Suspense } from 'react';
import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import AuthRedirect from './components/auth/AuthRedirect';
import ProtectedRoute from './components/auth/ProtectedRoute';
import EditorThemeProviderWrapper from './components/common/EditorThemeProviderWrapper';
import LoadingSpinner from './components/common/LoadingSpinner';
import ThemeProviderWrapper from './components/common/ThemeProviderWrapper';
import DashboardNavbar from './components/layout/DashboardNavbar';
import GlobalLayout from './components/layout/GlobalLayout';
import PageViewTracker from './components/PageViewTracker';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LocalThemeProvider } from './contexts/LocalThemeContext';
import { ReportIssueProvider } from './contexts/ReportIssueContext';
import { SubscriptionProvider } from './contexts/SubscriptionContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';

// Lazy load pages for better performance
const CertificateVerificationPage = React.lazy(() => import('./pages/CertificateVerificationPage'));
const CheckoutUrlPage = React.lazy(() => import('./pages/CheckoutUrlPage'));
const EmailVerificationPage = React.lazy(() => import('./pages/EmailVerificationPage'));
const ExercisePage = React.lazy(() => import('./pages/ExercisePage'));
const ForgotPasswordPage = React.lazy(() => import('./pages/ForgotPasswordPage'));
const JobPrepPage = React.lazy(() => import('./pages/JobPrepPage'));
const LessonPage = React.lazy(() => import('./pages/LessonPage'));
const LoginPage = React.lazy(() => import('./pages/LoginPage'));
const OnboardingPage = React.lazy(() => import('./pages/OnboardingPage'));
const PracticePage = React.lazy(() => import('./pages/PracticePage'));
const ProjectsPage = React.lazy(() => import('./pages/ProjectsPage'));
const RegisterPage = React.lazy(() => import('./pages/RegisterPage'));
const SettingsPage = React.lazy(() => import('./pages/SettingsPage'));
const SubscriptionPage = React.lazy(() => import('./pages/SubscriptionPage'));
const TransactionFailedPage = React.lazy(() => import('./pages/TransactionFailedPage'));
const TransactionSuccessPage = React.lazy(() => import('./pages/TransactionSuccessPage'));

// Loading component for Suspense fallback
const PageLoadingFallback: React.FC = () => (
  <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
    <LoadingSpinner size="md" text="Loading page..." />
  </div>
);

const AppContent: React.FC = () => {
  const { currentUser } = useAuth();

  return (
    <div className="min-h-screen bg-gray-900 text-white relative">
      {/* Background Pattern Overlay */}
      <div className="fixed inset-0 opacity-5 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          backgroundSize: '60px 60px'
        }} />
      </div>

      <Router>
        <ToastProvider>
          <ReportIssueProvider>
            <PageViewTracker>
              <GlobalLayout>
                {currentUser && <DashboardNavbar />}
                <Suspense fallback={<PageLoadingFallback />}>
                  <Routes>
                    <Route path="/" element={currentUser ? <Navigate to="/basics" replace /> : <Navigate to="/login" replace />} />
                    <Route path="/login" element={<AuthRedirect><LocalThemeProvider><LoginPage /></LocalThemeProvider></AuthRedirect>} />
                    <Route path="/register" element={<AuthRedirect><LocalThemeProvider><RegisterPage /></LocalThemeProvider></AuthRedirect>} />
                    <Route path="/forgot-password" element={<AuthRedirect><LocalThemeProvider><ForgotPasswordPage /></LocalThemeProvider></AuthRedirect>} />
                    <Route path="/email-verification" element={<EmailVerificationPage />} />
                    <Route path="/onboarding" element={<OnboardingPage />} />
                    <Route path="/subscription" element={<SubscriptionPage />} />
                    <Route
                      path="/subscribe"
                      element={
                        <ProtectedRoute>
                          <SubscriptionPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/basics"
                      element={
                        <ProtectedRoute>
                          <ProjectsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/basics/:projectId/:language/:moduleId/:lessonId"
                      element={
                        <ProtectedRoute>
                          <LessonPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/practice"
                      element={
                        <ProtectedRoute>
                          <PracticePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/practice/:exerciseId"
                      element={
                        <ProtectedRoute>
                          <ExercisePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/job-prep"
                      element={
                        <ProtectedRoute>
                          <JobPrepPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/settings"
                      element={
                        <ProtectedRoute>
                          <SettingsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/transaction-success" element={<TransactionSuccessPage />} />
                    <Route path="/transaction-failed" element={<TransactionFailedPage />} />
                    <Route path="/checkout-url" element={<CheckoutUrlPage />} />
                    <Route path="/verify/certificate" element={<CertificateVerificationPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </GlobalLayout>
            </PageViewTracker>
          </ReportIssueProvider>
        </ToastProvider>
      </Router>
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SubscriptionProvider>
          <ThemeProviderWrapper>
            <EditorThemeProviderWrapper>
              <AppContent />
            </EditorThemeProviderWrapper>
          </ThemeProviderWrapper>
        </SubscriptionProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;