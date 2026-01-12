import { Crown, Lock, Star } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router-dom';

interface SubscriptionExpiredProps {
    title?: string;
    description?: string;
    showIcon?: boolean;
    className?: string;
}

const SubscriptionExpired: React.FC<SubscriptionExpiredProps> = ({
    title = "Subscription Expired",
    description = "Your subscription has expired. Please renew your subscription to continue accessing premium content and quizzes.",
    showIcon = true,
    className = ""
}) => {
    const navigate = useNavigate();

    const handleSubscribe = () => {
        navigate('/subscribe');
    };

    return (
        <div className={`flex flex-col items-center justify-center min-h-[400px] p-8 text-center ${className}`}>
            <div className="max-w-md mx-auto">
                {/* Icon */}
                {showIcon && (
                    <div className="mb-6 flex justify-center">
                        <div className="relative">
                            <div className="w-20 h-20 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center shadow-lg">
                                <Crown className="w-10 h-10 text-white" />
                            </div>
                            <div className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                                <Lock className="w-4 h-4 text-white" />
                            </div>
                        </div>
                    </div>
                )}

                {/* Title */}
                <h1 className="text-3xl font-bold text-white mb-4">
                    {title}
                </h1>

                {/* Description */}
                <p className="text-lg text-gray-300 dark:text-gray-300 mb-8 leading-relaxed">
                    {description}
                </p>

                {/* Features that require subscription */}
                <div className="mb-8 space-y-3">
                    <div className="flex items-center justify-center space-x-3 text-gray-400">
                        <Star className="w-5 h-5 text-amber-500" />
                        <span>Premium course content</span>
                    </div>
                    <div className="flex items-center justify-center space-x-3 text-gray-400">
                        <Star className="w-5 h-5 text-amber-500" />
                        <span>Live interactive sessions</span>
                    </div>
                    <div className="flex items-center justify-center space-x-3 text-gray-400">
                        <Star className="w-5 h-5 text-amber-500" />
                        <span>Advanced quizzes and assessments</span>
                    </div>
                </div>

                {/* CTA Button */}
                <button
                    onClick={handleSubscribe}
                    className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold text-lg rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                >
                    <Crown className="w-5 h-5 mr-2" />
                    Renew Subscription
                </button>

                {/* Additional info */}
                <p className="text-sm text-gray-500 mt-4">
                    Only PKR 5,000/month • Cancel anytime
                </p>
            </div>
        </div>
    );
};

export default SubscriptionExpired;
