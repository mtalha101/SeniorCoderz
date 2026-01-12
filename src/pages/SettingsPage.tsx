import { Bell, CreditCard, Eye, EyeOff, Loader2, Lock, Mail, Moon, Save, Shield, Sun, User } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { CLOUD_FUNCTIONS } from '../config/cloudFunctions';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { userService, userStatsService } from '../services/firestoreService';
import { FirestoreUser } from '../types/firestore';

const SettingsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoadingUser, setIsLoadingUser] = useState(true);

  const [formData, setFormData] = useState({
    name: '',
    email: currentUser?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [userData, setUserData] = useState<FirestoreUser | null>(null);

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    sessionReminders: true,
    quizResults: true,
    programUpdates: false
  });

  const [userStats, setUserStats] = useState({
    projectsStarted: 0,
    modulesCompleted: 0,
    lessonsCompleted: 0,
    certificatesIssued: 0
  });

  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [isLoadingSubscription, setIsLoadingSubscription] = useState(false);

  // Fetch Firestore user data on component mount
  useEffect(() => {
    const fetchFirestoreUser = async () => {
      if (currentUser?.uid) {
        try {
          setIsLoadingUser(true);
          const user = await userService.getUser(currentUser.uid);

          // Update form data with Firestore user data
          if (user) {
            setUserData(user);
            setFormData(prev => ({
              ...prev,
              name: user.displayName || user.name || '',
              email: user.email || currentUser.email || ''
            }));
          }
        } catch (error) {
          console.error('Error fetching Firestore user:', error);
        } finally {
          setIsLoadingUser(false);
        }
      }
    };

    fetchFirestoreUser();
  }, [currentUser?.uid, currentUser?.email]);

  // Fetch user statistics on component mount
  useEffect(() => {
    const fetchUserStats = async () => {
      if (currentUser?.uid) {
        try {
          setIsLoadingStats(true);
          const stats = await userStatsService.getUserStatistics(currentUser.uid);
          setUserStats(stats);
        } catch (error) {
          console.error('Error fetching user statistics:', error);
        } finally {
          setIsLoadingStats(false);
        }
      }
    };

    fetchUserStats();
  }, [currentUser?.uid]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleNotificationChange = (key: string) => {
    setNotifications(prev => ({
      ...prev,
      [key]: !prev[key as keyof typeof prev]
    }));
  };

  const handleSaveProfile = () => {
    // Handle profile update logic here
    console.log('Saving profile:', formData);
  };

  const handleChangePassword = () => {
    if (formData.newPassword !== formData.confirmPassword) {
      alert('New passwords do not match');
      return;
    }
    // Handle password change logic here
    console.log('Changing password');
  };

  const handleManageSubscription = async () => {
    if (!currentUser?.uid || !userData?.stripeCustomerId) {
      alert('User not authenticated or no Stripe customer ID found');
      return;
    }

    try {
      setIsLoadingSubscription(true);

      const response = await fetch(CLOUD_FUNCTIONS.CREATE_CUSTOMER_PORTAL_SESSION, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customer_id: userData.stripeCustomerId,
          return_url: `${window.location.origin}/settings`
        })
      });

      const data = await response.json();

      if (data.success && data.portal_url) {
        // Navigate to the portal URL
        window.location.href = data.portal_url;
      } else {
        // Handle error case
        alert(data.message || 'Failed to create customer portal session');
      }
    } catch (error) {
      console.error('Error creating customer portal session:', error);
      alert('An error occurred while creating the portal session. Please try again.');
    } finally {
      setIsLoadingSubscription(false);
    }
  };

  return (
    <div className={`min-h-screen pt-16 ${isDarkMode
      ? 'bg-gray-900'
      : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
      }`}>
      <div className="p-8 animate-fade-in-up">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent">Settings</h1>
          <p className={`mt-2 text-lg ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
            }`}>Manage your account preferences and security</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Settings */}
          <div className="lg:col-span-2 space-y-8">
            {/* Subscription Management */}
            {userData?.stripeCustomerId && (
              <div className={`rounded-xl border p-6 ${isDarkMode
                ? 'glass border-white/10'
                : 'bg-white/80 backdrop-blur-sm border-gray-200/50 shadow-sm'
                }`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center">
                    <CreditCard className="h-6 w-6 text-cyan-400 mr-3" />
                    <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'
                      }`}>Subscription Management</h2>
                  </div>
                  <button
                    onClick={handleManageSubscription}
                    disabled={isLoadingSubscription}
                    className={`px-4 py-2 rounded-lg font-semibold transition-all duration-300 flex items-center shadow-lg text-sm ${isLoadingSubscription
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white'
                      }`}
                  >
                    {isLoadingSubscription ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Loading...
                      </>
                    ) : (
                      <>
                        <CreditCard className="h-4 w-4 mr-2" />
                        Manage
                      </>
                    )}
                  </button>
                </div>

                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                  Manage your subscription, billing information, and payment methods through our secure portal.
                </p>
              </div>
            )}

            {/* Profile Information */}
            <div className={`rounded-xl border p-6 ${isDarkMode
              ? 'glass border-white/10'
              : 'bg-white/80 backdrop-blur-sm border-gray-200/50 shadow-sm'
              }`}>
              <div className="flex items-center mb-6">
                <User className="h-6 w-6 text-cyan-400 mr-3" />
                <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'
                  }`}>Profile Information</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={isLoadingUser ? '' : formData.name}
                    onChange={handleInputChange}
                    disabled={isLoadingUser}
                    className={`w-full px-4 py-3 rounded-lg focus:ring-2 focus:ring-cyan-400 focus:border-transparent ${isDarkMode
                      ? 'glass border border-white/20 text-white placeholder-gray-400'
                      : 'bg-white/90 border border-gray-300 text-gray-900 placeholder-gray-500 shadow-sm'
                      } ${isLoadingUser ? 'opacity-50 cursor-not-allowed' : ''}`}
                    placeholder={isLoadingUser ? 'Loading...' : 'Enter your full name as you want it on certificates'}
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
                        <strong>Note:</strong> This name will appear on your completion certificates.
                        Please use proper capitalization (e.g., "John Smith").
                      </span>
                    </p>
                  </div>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                      }`} />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={`w-full pl-10 pr-4 py-3 rounded-lg focus:ring-2 focus:ring-cyan-400 focus:border-transparent ${isDarkMode
                        ? 'glass border border-white/20 text-white placeholder-gray-400'
                        : 'bg-white/90 border border-gray-300 text-gray-900 placeholder-gray-500 shadow-sm'
                        }`}
                      placeholder="Enter your email"
                    />
                  </div>
                </div>

                <button
                  onClick={handleSaveProfile}
                  className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-6 py-3 rounded-lg font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all duration-300 flex items-center shadow-lg"
                >
                  <Save className="h-5 w-5 mr-2" />
                  Save Profile
                </button>
              </div>
            </div>

            {/* Password Change */}
            <div className={`rounded-xl border p-6 ${isDarkMode
              ? 'glass border-white/10'
              : 'bg-white/80 backdrop-blur-sm border-gray-200/50 shadow-sm'
              }`}>
              <div className="flex items-center mb-6">
                <Shield className="h-6 w-6 text-cyan-400 mr-3" />
                <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'
                  }`}>Change Password</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                    Current Password
                  </label>
                  <div className="relative">
                    <Lock className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                      }`} />
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      name="currentPassword"
                      value={formData.currentPassword}
                      onChange={handleInputChange}
                      className={`w-full pl-10 pr-12 py-3 rounded-lg focus:ring-2 focus:ring-cyan-400 focus:border-transparent ${isDarkMode
                        ? 'glass border border-white/20 text-white placeholder-gray-400'
                        : 'bg-white/90 border border-gray-300 text-gray-900 placeholder-gray-500 shadow-sm'
                        }`}
                      placeholder="Enter current password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${isDarkMode
                        ? 'text-gray-400 hover:text-white'
                        : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                      {showCurrentPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                      }`} />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      name="newPassword"
                      value={formData.newPassword}
                      onChange={handleInputChange}
                      className={`w-full pl-10 pr-12 py-3 rounded-lg focus:ring-2 focus:ring-cyan-400 focus:border-transparent ${isDarkMode
                        ? 'glass border border-white/20 text-white placeholder-gray-400'
                        : 'bg-white/90 border border-gray-300 text-gray-900 placeholder-gray-500 shadow-sm'
                        }`}
                      placeholder="Enter new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${isDarkMode
                        ? 'text-gray-400 hover:text-white'
                        : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                      {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                      }`} />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      className={`w-full pl-10 pr-12 py-3 rounded-lg focus:ring-2 focus:ring-cyan-400 focus:border-transparent ${isDarkMode
                        ? 'glass border border-white/20 text-white placeholder-gray-400'
                        : 'bg-white/90 border border-gray-300 text-gray-900 placeholder-gray-500 shadow-sm'
                        }`}
                      placeholder="Confirm new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${isDarkMode
                        ? 'text-gray-400 hover:text-white'
                        : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                      {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleChangePassword}
                  className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-6 py-3 rounded-lg font-semibold hover:from-red-600 hover:to-pink-600 transition-all duration-300 flex items-center shadow-lg"
                >
                  <Lock className="h-5 w-5 mr-2" />
                  Change Password
                </button>
              </div>
            </div>

            {/* Notification Preferences */}
            <div className={`rounded-xl border p-6 ${isDarkMode
              ? 'glass border-white/10'
              : 'bg-white/80 backdrop-blur-sm border-gray-200/50 shadow-sm'
              }`}>
              <div className="flex items-center mb-6">
                <Bell className="h-6 w-6 text-cyan-400 mr-3" />
                <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'
                  }`}>Notification Preferences</h2>
              </div>

              <div className="space-y-4">
                {Object.entries(notifications).map(([key, value]) => (
                  <div key={key} className={`flex items-center justify-between py-3 border-b last:border-b-0 ${isDarkMode ? 'border-white/10' : 'border-gray-200/50'
                    }`}>
                    <div>
                      <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'
                        }`}>
                        {key === 'emailNotifications' && 'Email Notifications'}
                        {key === 'sessionReminders' && 'Session Reminders'}
                        {key === 'quizResults' && 'Quiz Results'}
                        {key === 'programUpdates' && 'Program Updates'}
                      </h3>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                        {key === 'emailNotifications' && 'Receive notifications via email'}
                        {key === 'sessionReminders' && 'Get reminded about upcoming sessions'}
                        {key === 'quizResults' && 'Receive quiz results and feedback'}
                        {key === 'programUpdates' && 'Get updates about program changes'}
                      </p>
                    </div>
                    <button
                      onClick={() => handleNotificationChange(key)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${value
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-500'
                        : isDarkMode
                          ? 'bg-white/20'
                          : 'bg-gray-300'
                        }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${value ? 'translate-x-6' : 'translate-x-1'
                          }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar Settings */}
          <div className="space-y-8">
            {/* Theme Settings */}
            <div className={`rounded-xl border p-6 ${isDarkMode
              ? 'glass border-white/10'
              : 'bg-white/80 backdrop-blur-sm border-gray-200/50 shadow-sm'
              }`}>
              <h2 className={`text-xl font-semibold mb-6 ${isDarkMode ? 'text-white' : 'text-gray-900'
                }`}>Appearance</h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    {isDarkMode ? (
                      <Moon className="h-5 w-5 text-cyan-400 mr-3" />
                    ) : (
                      <Sun className="h-5 w-5 text-yellow-400 mr-3" />
                    )}
                    <div>
                      <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'
                        }`}>Dark Mode</h3>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                        }`}>Toggle dark theme</p>
                    </div>
                  </div>
                  <button
                    onClick={toggleTheme}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isDarkMode
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-500'
                      : 'bg-gray-300'
                      }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isDarkMode ? 'translate-x-6' : 'translate-x-1'
                        }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Account Stats */}
            <div className={`rounded-xl border p-6 ${isDarkMode
              ? 'glass border-white/10'
              : 'bg-white/80 backdrop-blur-sm border-gray-200/50 shadow-sm'
              }`}>
              <h2 className={`text-xl font-semibold mb-6 ${isDarkMode ? 'text-white' : 'text-gray-900'
                }`}>Account Overview</h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between py-2">
                  <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                    }`}>Member Since</span>
                  <span className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                    {currentUser?.metadata?.creationTime
                      ? new Date(currentUser.metadata.creationTime).toLocaleDateString('en-US', {
                        month: 'long',
                        year: 'numeric'
                      })
                      : 'N/A'
                    }
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                    }`}>Projects Started</span>
                  <span className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                    {isLoadingStats ? (
                      <div className="animate-pulse bg-gray-300 h-4 w-8 rounded"></div>
                    ) : (
                      userStats.projectsStarted
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                    }`}>Modules Completed</span>
                  <span className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                    {isLoadingStats ? (
                      <div className="animate-pulse bg-gray-300 h-4 w-8 rounded"></div>
                    ) : (
                      userStats.modulesCompleted
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                    }`}>Lessons Completed</span>
                  <span className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                    {isLoadingStats ? (
                      <div className="animate-pulse bg-gray-300 h-4 w-8 rounded"></div>
                    ) : (
                      userStats.lessonsCompleted
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                    }`}>Certificates Issued</span>
                  <span className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                    {isLoadingStats ? (
                      <div className="animate-pulse bg-gray-300 h-4 w-8 rounded"></div>
                    ) : (
                      userStats.certificatesIssued
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Danger Zone */}
            <div className={`rounded-xl border p-6 ${isDarkMode
              ? 'glass border-red-500/30'
              : 'bg-white/80 backdrop-blur-sm border-red-200/50 shadow-sm'
              }`}>
              <h2 className="text-xl font-semibold text-red-400 mb-4">Danger Zone</h2>
              <p className={`text-sm mb-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                }`}>
                Once you delete your account, there is no going back. Please be certain.
              </p>
              <button className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-4 py-2 rounded-lg font-semibold hover:from-red-600 hover:to-pink-600 transition-all duration-300 text-sm shadow-lg">
                Delete Account
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;