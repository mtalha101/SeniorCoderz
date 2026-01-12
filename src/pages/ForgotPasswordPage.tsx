import { ArrowLeft, Mail } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import LocalThemeToggle from '../components/common/LocalThemeToggle';
import Logo from '../components/common/Logo';
import { useAuth } from '../contexts/AuthContext';
import { useLocalTheme } from '../contexts/LocalThemeContext';
import { getFirebaseErrorMessage } from '../utils/errorHandler';

const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const { resetPassword } = useAuth();
  const { isDarkMode } = useLocalTheme();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      await resetPassword(email);
      setMessage('Password reset email sent! Check your inbox.');
    } catch (err: any) {
      setError(getFirebaseErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 ${isDarkMode
      ? 'bg-gray-900'
      : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
      }`}>
      {/* Theme Toggle - Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <LocalThemeToggle size="md" />
      </div>

      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Logo size="lg" className="group" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent mb-2">Reset Password</h1>
          <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Enter your email to receive a password reset link</p>
        </div>

        {/* Reset Form */}
        <div className={`rounded-2xl p-8 ${isDarkMode
          ? 'glass border border-white/10'
          : 'bg-white/80 backdrop-blur-sm border border-gray-200/50 shadow-xl'
          }`}>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'
                }`}>
                Email Address
              </label>
              <div className="relative">
                <Mail className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                  }`} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent ${isDarkMode
                    ? 'glass border border-white/10 text-white placeholder-gray-400'
                    : 'bg-white/90 border border-gray-300 text-gray-900 placeholder-gray-500 shadow-sm'
                    }`}
                  placeholder="Enter your email"
                  required
                />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className={`rounded-lg p-3 ${isDarkMode
                ? 'glass border border-red-400/30'
                : 'bg-red-50 border border-red-200'
                }`}>
                <p className={`text-sm ${isDarkMode ? 'text-red-400' : 'text-red-600'
                  }`}>{error}</p>
              </div>
            )}

            {/* Success Message */}
            {message && (
              <div className={`rounded-lg p-3 ${isDarkMode
                ? 'glass border border-green-400/30'
                : 'bg-green-50 border border-green-200'
                }`}>
                <p className={`text-sm ${isDarkMode ? 'text-green-400' : 'text-green-600'
                  }`}>{message}</p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white py-3 rounded-lg font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Sending...' : 'Send Reset Email'}
            </button>
          </form>

          {/* Footer Links */}
          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="inline-flex items-center text-sm text-cyan-500 hover:text-cyan-400 font-medium"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;