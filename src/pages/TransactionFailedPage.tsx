import { ArrowLeft, RefreshCw, XCircle } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';

const TransactionFailedPage: React.FC = () => {
    const navigate = useNavigate();
    const { isDarkMode } = useTheme();

    const handleRetry = () => {
        navigate('/subscribe');
    };

    const handleGoBack = () => {
        navigate('/subscribe');
    };

    return (
        <div className={`min-h-screen flex items-center justify-center ${isDarkMode
            ? 'bg-gray-900'
            : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
            }`}>
            <div className="max-w-md mx-auto p-8 text-center">
                <div className={`w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-red-500/20' : 'bg-red-100'
                    }`}>
                    <XCircle className="w-12 h-12 text-red-500" />
                </div>

                <h1 className={`text-3xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                    Payment Failed
                </h1>

                <p className={`text-lg mb-8 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                    }`}>
                    We couldn't process your payment. Please try again or use the bank transfer method.
                </p>

                <div className="space-y-4">
                    <button
                        onClick={handleRetry}
                        className="w-full inline-flex items-center justify-center px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors"
                    >
                        <RefreshCw className="w-5 h-5 mr-2" />
                        Try Again
                    </button>

                    <button
                        onClick={handleGoBack}
                        className="w-full inline-flex items-center justify-center px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white font-semibold rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 mr-2" />
                        Back to Subscription
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TransactionFailedPage;
