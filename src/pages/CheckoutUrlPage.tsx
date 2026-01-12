import { Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';

const CheckoutUrlPage: React.FC = () => {
    const [searchParams] = useSearchParams();
    const { isDarkMode } = useTheme();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // This page handles the checkout URL from the payment gateway
        // You can add any specific logic here for handling the checkout process
        const timer = setTimeout(() => {
            setLoading(false);
        }, 2000);

        return () => clearTimeout(timer);
    }, []);

    if (loading) {
        return (
            <div className={`min-h-screen flex items-center justify-center ${isDarkMode
                ? 'bg-gray-900'
                : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
                }`}>
                <div className="text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-cyan-500" />
                    <p className={`text-lg ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                        }`}>
                        Processing payment...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className={`min-h-screen flex items-center justify-center ${isDarkMode
            ? 'bg-gray-900'
            : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
            }`}>
            <div className="max-w-md mx-auto p-8 text-center">
                <h1 className={`text-2xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                    Checkout Complete
                </h1>
                <p className={`text-lg ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                    }`}>
                    Your payment is being processed. You will be redirected shortly.
                </p>
            </div>
        </div>
    );
};

export default CheckoutUrlPage;
