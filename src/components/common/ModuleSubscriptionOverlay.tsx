import { Crown, Lock } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';

interface ModuleSubscriptionOverlayProps {
    className?: string;
}

const ModuleSubscriptionOverlay: React.FC<ModuleSubscriptionOverlayProps> = ({
    className = ''
}) => {
    const navigate = useNavigate();
    const { isDarkMode } = useTheme();

    const handleSubscribe = () => {
        navigate('/subscribe');
    };

    return (
        <div className={`absolute inset-0 z-10 flex items-center justify-center ${className}`}>
            {/* Backdrop */}
            <div className={`absolute inset-0 rounded-2xl ${isDarkMode
                ? 'bg-gray-900/95 backdrop-blur-sm'
                : 'bg-white/95 backdrop-blur-sm'
                }`} />

            {/* Content */}
            <div className={`relative z-20 max-w-xs mx-auto p-4 rounded-2xl shadow-2xl ${isDarkMode
                ? 'bg-gray-800 border border-gray-700'
                : 'bg-white border border-gray-200'
                }`}>
                {/* Icon */}
                <div className="mb-4 flex justify-center">
                    <div className="relative">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg ${isDarkMode
                            ? 'bg-gradient-to-br from-amber-500 to-orange-600'
                            : 'bg-gradient-to-br from-amber-500 to-orange-600'
                            }`}>
                            <Crown className="w-6 h-6 text-white" />
                        </div>
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                            <Lock className="w-3 h-3 text-white" />
                        </div>
                    </div>
                </div>

                {/* Title */}
                <h3 className={`text-lg font-bold text-center mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                    Subscription Required
                </h3>

                {/* Description */}
                <p className={`text-center mb-4 text-sm leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                    }`}>
                    Subscribe to unlock this module and access all premium content.
                </p>

                {/* CTA Button */}
                <button
                    onClick={handleSubscribe}
                    className="w-full py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 flex items-center justify-center space-x-2 text-sm"
                >
                    <Crown className="w-4 h-4" />
                    <span>Subscribe</span>
                </button>

                {/* Price info */}
                <p className={`text-center text-xs mt-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                    PKR 5,000/month
                </p>
            </div>
        </div>
    );
};

export default ModuleSubscriptionOverlay;
