import { Crown, Lock } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';

interface SubscriptionOverlayProps {
    className?: string;
    title?: string;
    description?: string;
    showIcon?: boolean;
}

const SubscriptionOverlay: React.FC<SubscriptionOverlayProps> = ({
    className = '',
    title = "Subscription Required",
    description = "This module requires an active subscription to access. Subscribe now to unlock all content.",
    showIcon = true
}) => {
    const navigate = useNavigate();
    const { isDarkMode } = useTheme();

    const handleSubscribe = () => {
        navigate('/subscribe');
    };

    return (
        <div className={`absolute inset-0 z-10 flex items-center justify-center ${className}`}>
            {/* Backdrop */}
            <div className={`absolute inset-0 ${isDarkMode
                ? 'bg-gray-900/80 backdrop-blur-sm'
                : 'bg-white/80 backdrop-blur-sm'
                }`} />

            {/* Content */}
            <div className={`relative z-20 max-w-md mx-auto p-8 rounded-2xl shadow-2xl ${isDarkMode
                ? 'bg-gray-800 border border-gray-700'
                : 'bg-white border border-gray-200'
                }`}>
                {/* Icon */}
                {showIcon && (
                    <div className="mb-6 flex justify-center">
                        <div className="relative">
                            <div className={`w-16 h-16 rounded-full flex items-center justify-center shadow-lg ${isDarkMode
                                ? 'bg-gradient-to-br from-amber-500 to-orange-600'
                                : 'bg-gradient-to-br from-amber-500 to-orange-600'
                                }`}>
                                <Crown className="w-8 h-8 text-white" />
                            </div>
                            <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                <Lock className="w-3 h-3 text-white" />
                            </div>
                        </div>
                    </div>
                )}

                {/* Title */}
                <h3 className={`text-2xl font-bold text-center mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                    {title}
                </h3>

                {/* Description */}
                <p className={`text-center mb-6 leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                    }`}>
                    {description}
                </p>

                {/* Features */}
                <div className="mb-6 space-y-3">
                    <div className={`flex items-center space-x-3 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                        }`}>
                        <div className="w-2 h-2 bg-amber-500 rounded-full" />
                        <span className="text-sm">Access to all programming modules</span>
                    </div>
                    <div className={`flex items-center space-x-3 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                        }`}>
                        <div className="w-2 h-2 bg-amber-500 rounded-full" />
                        <span className="text-sm">Live interactive sessions</span>
                    </div>
                    <div className={`flex items-center space-x-3 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                        }`}>
                        <div className="w-2 h-2 bg-amber-500 rounded-full" />
                        <span className="text-sm">Premium learning content</span>
                    </div>
                </div>

                {/* CTA Button */}
                <button
                    onClick={handleSubscribe}
                    className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 flex items-center justify-center space-x-2"
                >
                    <Crown className="w-5 h-5" />
                    <span>Subscribe Now</span>
                </button>

                {/* Price info */}
                <p className={`text-center text-sm mt-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                    Only PKR 5,000/month • Cancel anytime
                </p>
            </div>
        </div>
    );
};

export default SubscriptionOverlay;
