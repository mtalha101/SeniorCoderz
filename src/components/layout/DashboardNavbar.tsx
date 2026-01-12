import { Briefcase, Code, LogOut, Menu, User } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Logo from '../common/Logo';

const DashboardNavbar: React.FC = () => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [lessonData, setLessonData] = useState<any>(null);
  const { currentUser, logout } = useAuth();
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  // Check if we're on a lesson page (route: /basics/:projectId/:language/:moduleId/:lessonId)
  const isLessonPage = location.pathname.match(/^\/basics\/[^\/]+\/[^\/]+\/[^\/]+\/[^\/]+$/);

  // Navigation items
  const navItems = [
    { id: 'basics', label: 'Basics', path: '/basics', icon: Code },
    { id: 'practice', label: 'Practice', path: '/practice', icon: Code },
    { id: 'job-prep', label: 'Job Prep', path: '/job-prep', icon: Briefcase },
  ];

  // Listen for changes in lesson data
  useEffect(() => {
    if (isLessonPage) {
      // Set initial data if available
      setLessonData((window as any).lessonData);

      // Listen for custom event when lesson data is updated
      const handleLessonDataUpdate = () => {
        setLessonData((window as any).lessonData);
      };

      window.addEventListener('lessonDataUpdated', handleLessonDataUpdate);

      return () => {
        window.removeEventListener('lessonDataUpdated', handleLessonDataUpdate);
      };
    } else {
      // Clear lesson data when not on lesson page
      setLessonData(null);
    }
  }, [isLessonPage]);

  const handleLogout = async () => {
    try {
      await logout();
      setShowUserMenu(false);
      navigate('/login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };


  return (
    <nav className={`fixed w-full top-0 z-[100] border-b h-16 ${isDarkMode
      ? 'bg-gray-900 border-white/10'
      : 'bg-white border-gray-200'
      }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Left side - Logo and Lesson info */}
          <div className="flex items-center space-x-4">
            {/* Logo - hidden on mobile only for lesson pages */}
            <div className={`${isLessonPage ? 'hidden sm:flex' : 'flex'} items-center cursor-pointer group`} onClick={() => navigate('/basics')}>
              <Logo size="sm" className="mr-3" />
              <span className="text-xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent">
                SeniorCoderz
              </span>
            </div>

            {/* Lesson info button - only show on lesson pages */}
            {isLessonPage && (
              <button
                data-lesson-info-button
                onClick={() => {
                  // Dispatch custom event to open sidebar
                  window.dispatchEvent(new CustomEvent('toggleLessonSidebar'));
                }}
                className={`flex items-center space-x-2 px-0 sm:px-3 py-2 rounded-lg transition-all duration-200 ${isDarkMode
                  ? 'hover:bg-white/10 text-white'
                  : 'hover:bg-gray-100 text-gray-900'
                  }`}
              >
                <Menu className="h-4 w-4" />
                <div className="text-left">
                  <div className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'
                    }`}>{lessonData?.lessonTitle || 'Loading...'}</div>
                  <div className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                    Module {lessonData?.moduleIndex + 1 || 1}: {lessonData?.moduleTitle || 'Loading...'}
                  </div>
                </div>
              </button>
            )}
          </div>

          {/* Center - Navigation items (hidden on lesson pages) */}
          {!isLessonPage && (
            <div className="hidden md:flex items-center space-x-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
                return (
                  <button
                    key={item.id}
                    onClick={() => navigate(item.path)}
                    className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${isActive
                      ? isDarkMode
                        ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-400'
                        : 'bg-gradient-to-r from-cyan-50 to-blue-50 text-blue-600'
                      : isDarkMode
                        ? 'text-gray-400 hover:text-white hover:bg-white/10'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}


          {/* User Menu */}
          <div className="flex items-center space-x-4">
            {/* Mobile menu button - only show when not on lesson page */}
            {!isLessonPage && (
              <button
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className={`md:hidden p-2 rounded-lg transition-all duration-300 ${isDarkMode
                  ? 'text-gray-300 hover:text-white hover:bg-white/10'
                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                  }`}
              >
                <Menu className="h-5 w-5" />
              </button>
            )}

            {/* User dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className={`flex items-center space-x-2 p-2 rounded-lg transition-all duration-300 ${isDarkMode
                  ? 'text-gray-300 hover:text-white hover:bg-white/10'
                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                  }`}
              >
                <div className="w-8 h-8 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full flex items-center justify-center">
                  <User className="h-4 w-4 text-white" />
                </div>
                <span className="text-sm font-medium hidden sm:block">
                  {currentUser?.displayName || 'User'}
                </span>
              </button>

              {/* User Menu Dropdown */}
              {showUserMenu && (
                <div className={`absolute right-0 mt-2 w-48 rounded-lg shadow-lg py-1 z-50 animate-fade-in-up ${isDarkMode
                  ? 'bg-gray-800 border border-white/10'
                  : 'bg-white border border-gray-200'
                  }`}>
                  <div className={`px-4 py-2 border-b ${isDarkMode ? 'border-white/10' : 'border-gray-200'
                    }`}>
                    <p className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'
                      }`}>
                      {currentUser?.displayName || 'User'}
                    </p>
                    <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                      }`}>{currentUser?.email}</p>
                  </div>
                  <button
                    onClick={() => {
                      navigate('/settings');
                      setShowUserMenu(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-sm flex items-center ${isDarkMode
                      ? 'text-gray-300 hover:bg-white/10 hover:text-white'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                      }`}
                  >
                    <User className="h-4 w-4 mr-3" />
                    Settings
                  </button>
                  <hr className={`my-1 ${isDarkMode ? 'border-white/10' : 'border-gray-200'
                    }`} />
                  <button
                    onClick={handleLogout}
                    className={`w-full text-left px-4 py-2 text-sm flex items-center ${isDarkMode
                      ? 'text-gray-300 hover:bg-white/10 hover:text-white'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                      }`}
                  >
                    <LogOut className="h-4 w-4 mr-3" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Mobile Navigation Menu */}
      {showMobileMenu && !isLessonPage && (
        <div className={`md:hidden border-t ${isDarkMode ? 'border-white/10 bg-gray-900' : 'border-gray-200 bg-white'
          }`}>
          <div className="px-4 py-3 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    navigate(item.path);
                    setShowMobileMenu(false);
                  }}
                  className={`w-full flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${isActive
                    ? isDarkMode
                      ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-400'
                      : 'bg-gradient-to-r from-cyan-50 to-blue-50 text-blue-600'
                    : isDarkMode
                      ? 'text-gray-400 hover:text-white hover:bg-white/10'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                >
                  <Icon className="h-4 w-4 mr-3" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </nav>
  );
};

export default DashboardNavbar;