import { sendEmailVerification } from 'firebase/auth';
import { CheckCircle, Mail, RefreshCw } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/common/Logo';
import ThemeToggle from '../components/common/ThemeToggle';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { getFirebaseErrorMessage } from '../utils/errorHandler';

const EmailVerificationPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isVerified, setIsVerified] = useState(false);

  const { currentUser } = useAuth();
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUser?.emailVerified) {
      setIsVerified(true);
      setTimeout(() => {
        navigate('/onboarding');
      }, 2000);
    } else if (currentUser) {
      handleSendVerification();
    }
  }, [currentUser]);

  const handleSendVerification = async () => {
    if (!currentUser) return;

    setLoading(true);
    setError('');
    setMessage('');

    try {
      await sendEmailVerification(currentUser);
      setMessage('Verification email sent! Check your inbox.');
    } catch (err: any) {
      setError(getFirebaseErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!currentUser) return;

    setLoading(true);
    try {
      await currentUser.reload();
      if (currentUser.emailVerified) {
        setIsVerified(true);
        setTimeout(() => {
          navigate('/onboarding');
        }, 2000);
      } else {
        setError('Email not verified yet. Please check your inbox.');
      }
    } catch (err: any) {
      setError('Failed to check verification status');
    } finally {
      setLoading(false);
    }
  };

  if (isVerified) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${isDarkMode
        ? 'bg-gray-900'
        : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
        }`}>
        {/* Theme Toggle - Top Right */}
        <div className="fixed top-4 right-4 z-50">
          <ThemeToggle size="md" />
        </div>

        <div className="max-w-md w-full text-center">
          <div className={`rounded-2xl p-8 ${isDarkMode
            ? 'glass border border-white/10'
            : 'bg-white/80 backdrop-blur-sm border border-gray-200/50 shadow-xl'
            }`}>
            <div className="flex items-center justify-center mb-6">
              <CheckCircle className="h-16 w-16 text-green-400" />
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent mb-4">Email Verified!</h1>
            <p className={`mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>
              Your email has been successfully verified. Redirecting to onboarding...
            </p>
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400 mx-auto"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 ${isDarkMode
      ? 'bg-gray-900'
      : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
      }`}>
      {/* Theme Toggle - Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle size="md" />
      </div>

      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Logo size="lg" className="group" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent mb-2">Verify Your Email</h1>
          <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>We've sent a verification link to your email address</p>
        </div>

        {/* Verification Content */}
        <div className={`rounded-2xl p-8 ${isDarkMode
          ? 'glass border border-white/10'
          : 'bg-white/80 backdrop-blur-sm border border-gray-200/50 shadow-xl'
          }`}>
          <div className="text-center mb-6">
            <div className="flex items-center justify-center mb-4">
              <Mail className="h-16 w-16 text-cyan-400" />
            </div>
            <h2 className={`text-xl font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'
              }`}>Check Your Inbox</h2>
            <p className={`mb-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>
              We've sent a verification email to:
            </p>
            <p className="text-cyan-400 font-medium">{currentUser?.email}</p>
          </div>

          {/* Messages */}
          {error && (
            <div className={`rounded-lg p-3 mb-4 ${isDarkMode
              ? 'glass border border-red-400/30'
              : 'bg-red-50 border border-red-200'
              }`}>
              <p className={`text-sm ${isDarkMode ? 'text-red-400' : 'text-red-600'
                }`}>{error}</p>
            </div>
          )}

          {message && (
            <div className={`rounded-lg p-3 mb-4 ${isDarkMode
              ? 'glass border border-green-400/30'
              : 'bg-green-50 border border-green-200'
              }`}>
              <p className={`text-sm ${isDarkMode ? 'text-green-400' : 'text-green-600'
                }`}>{message}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-4">
            <button
              onClick={handleCheckVerification}
              disabled={loading}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white py-3 rounded-lg font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
              ) : (
                <CheckCircle className="h-5 w-5 mr-2" />
              )}
              I've Verified My Email
            </button>

            <button
              onClick={handleSendVerification}
              disabled={loading}
              className={`w-full py-3 rounded-lg font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center ${isDarkMode
                ? 'glass border border-white/10 text-gray-300 hover:bg-white/10'
                : 'border border-gray-300 text-gray-700 hover:bg-gray-50 bg-white'
                }`}
            >
              <RefreshCw className="h-5 w-5 mr-2" />
              Resend Verification Email
            </button>
          </div>

          {/* Instructions */}
          <div className={`mt-6 p-4 rounded-lg ${isDarkMode
            ? 'glass border border-white/10'
            : 'bg-gray-50 border border-gray-200'
            }`}>
            <h3 className={`text-sm font-medium mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'
              }`}>Didn't receive the email?</h3>
            <ul className={`text-sm space-y-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>
              <li>• Check your spam/junk folder</li>
              <li>• Make sure the email address is correct</li>
              <li>• Try resending the verification email</li>
              <li>• Contact support if you continue having issues</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailVerificationPage;