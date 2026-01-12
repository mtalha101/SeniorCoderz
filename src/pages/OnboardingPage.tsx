import { ArrowRight, Calendar, ChevronDown, Globe, GraduationCap, User } from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CountrySelectModal from '../components/common/CountrySelectModal';
import Logo from '../components/common/Logo';
import ThemeToggle from '../components/common/ThemeToggle';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useFacebookPixel } from '../hooks/useFacebookPixel';
import { userService } from '../services/firestoreService';
import { COUNTRIES, Country } from '../utils/countries';
import { getFirebaseErrorMessage } from '../utils/errorHandler';

const OnboardingPage: React.FC = () => {
  const [formData, setFormData] = useState({
    displayName: '',
    dateOfBirth: '',
    country: '',
    educationLevel: '' as 'high-school' | 'bachelors' | 'masters' | 'mphil' | 'phd' | ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isCountryModalOpen, setIsCountryModalOpen] = useState(false);

  const { currentUser } = useAuth();
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  const { trackCompleteRegistration } = useFacebookPixel();

  // Remove the old countries array as we'll use the comprehensive list from utils

  const educationLevels = [
    { value: 'high-school', label: 'High School' },
    { value: 'bachelors', label: 'Bachelor\'s Degree' },
    { value: 'masters', label: 'Master\'s Degree' },
    { value: 'mphil', label: 'M.Phil' },
    { value: 'phd', label: 'Ph.D' }
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCountrySelect = (country: Country) => {
    setFormData(prev => ({
      ...prev,
      country: country
    }));
  };

  // Get the selected country's flag
  const getSelectedCountryFlag = () => {
    const selectedCountry = COUNTRIES.find(c => c.name === formData.country);
    return selectedCountry?.flag || '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      setError('User not authenticated');
      return;
    }

    if (!formData.displayName || !formData.dateOfBirth || !formData.country || !formData.educationLevel) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await userService.completeOnboarding(currentUser.uid, {
        displayName: formData.displayName,
        dateOfBirth: formData.dateOfBirth,
        country: formData.country,
        educationLevel: formData.educationLevel
      });

      // Track complete registration event
      trackCompleteRegistration();

      navigate('/subscribe?from=onboarding');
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
        <ThemeToggle size="md" />
      </div>

      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Logo size="lg" className="group" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent mb-2">Complete Your Profile</h1>
          <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Help us personalize your learning experience</p>
        </div>

        {/* Onboarding Form */}
        <div className={`rounded-2xl p-8 ${isDarkMode
          ? 'glass border border-white/10'
          : 'bg-white/80 backdrop-blur-sm border border-gray-200/50 shadow-xl'
          }`}>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Full Name */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'
                }`}>
                <User className="inline h-4 w-4 mr-2" />
                Full Name
              </label>
              <input
                type="text"
                name="displayName"
                value={formData.displayName}
                onChange={handleInputChange}
                className={`w-full px-4 py-3 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent ${isDarkMode
                  ? 'glass border border-white/10 text-white placeholder-gray-400'
                  : 'bg-white/90 border border-gray-300 text-gray-900 placeholder-gray-500 shadow-sm'
                  }`}
                placeholder="Enter your full name"
                required
              />
              <div className={`mt-2 p-3 rounded-lg border ${isDarkMode
                ? 'glass border-amber-400/30 bg-amber-500/10'
                : 'bg-amber-50 border-amber-200'
                }`}>
                <p className={`text-sm flex items-start ${isDarkMode ? 'text-amber-200' : 'text-amber-800'
                  }`}>
                  <svg className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  <span>
                    <strong>Important:</strong> Enter your name exactly as you want it to appear on your completion certificates.
                    Use proper capitalization (e.g., "John Smith" not "john smith" or "JOHN SMITH").
                  </span>
                </p>
              </div>
            </div>

            {/* Date of Birth */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'
                }`}>
                <Calendar className="inline h-4 w-4 mr-2" />
                Date of Birth
              </label>
              <input
                type="date"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleInputChange}
                className={`w-full px-4 py-3 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent ${isDarkMode
                  ? 'glass border border-white/10 text-white'
                  : 'bg-white/90 border border-gray-300 text-gray-900 shadow-sm'
                  }`}
                required
              />
            </div>

            {/* Country */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'
                }`}>
                <Globe className="inline h-4 w-4 mr-2" />
                Country
              </label>
              <button
                type="button"
                onClick={() => setIsCountryModalOpen(true)}
                className={`w-full px-4 py-3 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-left flex items-center justify-between ${isDarkMode
                  ? 'glass border border-white/10 text-white'
                  : 'bg-white/90 border border-gray-300 text-gray-900 shadow-sm'
                  } ${!formData.country ? (isDarkMode ? 'text-gray-400' : 'text-gray-500') : ''}`}
              >
                <div className="flex items-center">
                  {formData.country && (
                    <span className="text-lg mr-3">{getSelectedCountryFlag()}</span>
                  )}
                  <span>{formData.country || 'Select your country'}</span>
                </div>
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>

            {/* Education Level */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'
                }`}>
                <GraduationCap className="inline h-4 w-4 mr-2" />
                Education Level
              </label>
              <select
                name="educationLevel"
                value={formData.educationLevel}
                onChange={handleInputChange}
                className={`w-full px-4 py-3 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent ${isDarkMode
                  ? 'glass border border-white/10 text-white'
                  : 'bg-white/90 border border-gray-300 text-gray-900 shadow-sm'
                  }`}
                required
              >
                <option value="">Select your education level</option>
                {educationLevels.map((level) => (
                  <option key={level.value} value={level.value}>
                    {level.label}
                  </option>
                ))}
              </select>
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

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white py-3 rounded-lg font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                'Completing...'
              ) : (
                <>
                  Complete Setup
                  <ArrowRight className="h-5 w-5 ml-2" />
                </>
              )}
            </button>
          </form>

          {/* Privacy Note */}
          <div className={`mt-6 p-4 rounded-lg ${isDarkMode
            ? 'glass border border-white/10'
            : 'bg-gray-50 border border-gray-200'
            }`}>
            <p className={`text-xs text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>
              Your information is secure and will only be used to enhance your learning experience.
              You can update these details anytime in your profile settings.
            </p>
          </div>
        </div>
      </div>

      {/* Country Select Modal */}
      <CountrySelectModal
        isOpen={isCountryModalOpen}
        onClose={() => setIsCountryModalOpen(false)}
        onSelect={handleCountrySelect}
        selectedCountry={formData.country}
        isDarkMode={isDarkMode}
      />
    </div>
  );
};

export default OnboardingPage;