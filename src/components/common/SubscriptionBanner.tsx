import { Crown } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';

interface SubscriptionBannerProps {
    className?: string;
    title?: string;
    description?: string;
}

const SubscriptionBanner: React.FC<SubscriptionBannerProps> = ({
    className = '',
    title = 'Unlock All Modules',
    description = 'Subscribe now to unlock all programming modules, access premium content, and help us continue to improve and expand this platform.'
}) => {
    const navigate = useNavigate();
    const { isDarkMode } = useTheme();

    const handleSubscribe = () => {
        navigate('/subscribe');
    };

    return (
        <div className={`w-full ${className}`}>
            <div className={`relative overflow-hidden rounded-lg shadow-lg ${isDarkMode
                ? 'bg-gradient-to-r from-amber-500/20 to-orange-600/20 border border-amber-500/30'
                : 'bg-gradient-to-r from-amber-500 to-orange-600'
                }`}>
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute inset-0" style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='20' cy='20' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                        backgroundSize: '40px 40px'
                    }} />
                </div>
                <div className="relative px-4 sm:px-6 py-4 sm:py-5">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        {/* Left side - Content */}
                        <div className="flex items-start sm:items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                            <div className={`flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center ${isDarkMode
                                ? 'bg-amber-500/20 border border-amber-500/30'
                                : 'bg-white/20'
                                }`}>
                                <Crown className={`w-5 h-5 sm:w-6 sm:h-6 ${isDarkMode ? 'text-amber-400' : 'text-white'}`} />
                            </div>

                            <div className="flex-1 min-w-0">
                                <h3 className={`text-base sm:text-lg font-semibold ${isDarkMode ? 'text-amber-100' : 'text-white'
                                    }`}>
                                    {title}
                                </h3>
                                <p className={`text-xs sm:text-sm ${isDarkMode ? 'text-amber-200/80' : 'text-white/90'
                                    }`}>
                                    {description}
                                </p>
                            </div>
                        </div>

                        {/* Right side - Actions */}
                        <div className="flex items-center w-full sm:w-auto">
                            <button
                                onClick={handleSubscribe}
                                className={`flex-1 sm:flex-none px-4 sm:px-6 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-all duration-200 hover:scale-105 ${isDarkMode
                                    ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-lg'
                                    : 'bg-white hover:bg-gray-100 text-amber-600 shadow-lg'
                                    }`}
                            >
                                Subscribe Now
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SubscriptionBanner;
