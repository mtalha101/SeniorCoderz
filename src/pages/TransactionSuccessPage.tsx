import { ArrowRight, CheckCircle, Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { userService } from '../services/firestoreService';

const TransactionSuccessPage: React.FC = () => {
    const navigate = useNavigate();
    const { isDarkMode } = useTheme();
    const { currentUser } = useAuth();
    const [isValidating, setIsValidating] = useState(true);
    const [validationMessage, setValidationMessage] = useState('Validating your purchase...');

    const checkSubscriptionStatus = async () => {
        if (!currentUser) return;

        try {
            console.log('Checking subscription status for user:', currentUser.uid);
            const userData = await userService.getUser(currentUser.uid, true); // Bypass cache
            console.log('User data received (fresh from Firestore):', userData);

            if (userData) {
                // Check if subscription is active and valid
                const isSubscriptionActive = userData.hasActiveSubscription === true;

                // Convert Firestore Timestamp to JavaScript Date
                let subscriptionEndDate: Date | null = null;
                if (userData.subscriptionEndDate) {
                    if (userData.subscriptionEndDate.seconds) {
                        // Firestore Timestamp object
                        subscriptionEndDate = new Date(userData.subscriptionEndDate.seconds * 1000);
                    } else if (typeof userData.subscriptionEndDate === 'string') {
                        // String date
                        subscriptionEndDate = new Date(userData.subscriptionEndDate);
                    } else if (userData.subscriptionEndDate instanceof Date) {
                        // Already a Date object
                        subscriptionEndDate = userData.subscriptionEndDate;
                    }
                }

                const hasValidEndDate = subscriptionEndDate && subscriptionEndDate > new Date();

                console.log('Subscription validation:', {
                    isSubscriptionActive,
                    hasValidEndDate,
                    hasActiveSubscription: userData.hasActiveSubscription,
                    subscriptionEndDate: subscriptionEndDate,
                    subscriptionEndDateISO: subscriptionEndDate?.toISOString(),
                    currentDate: new Date().toISOString()
                });

                if (isSubscriptionActive && hasValidEndDate) {
                    console.log('Subscription is active! Setting success state.');
                    setIsValidating(false);
                    setValidationMessage('Subscription activated successfully!');
                    return true; // Subscription is active
                } else {
                    console.log('Subscription not yet active. Continuing to wait...');
                }
            } else {
                console.log('No user data received');
            }
        } catch (error) {
            console.error('Error checking subscription status:', error);
        }

        return false; // Subscription not yet active
    };

    useEffect(() => {
        if (!currentUser) {
            navigate('/login');
            return;
        }

        console.log('Setting up subscription validation timeouts');
        const timeouts: NodeJS.Timeout[] = [];

        // First attempt: 1 second after page loads
        const firstTimeout = setTimeout(async () => {
            console.log('First check (1s) - Checking subscription status...');
            setValidationMessage('Checking subscription status...');
            const isActive = await checkSubscriptionStatus();

            if (!isActive) {
                // Second attempt: 3 seconds after first attempt (4 seconds total)
                const secondTimeout = setTimeout(async () => {
                    console.log('Second check (4s) - Processing your subscription...');
                    setValidationMessage('Processing your subscription...');
                    const isActive = await checkSubscriptionStatus();

                    if (!isActive) {
                        // Third attempt: 5 seconds after second attempt (9 seconds total)
                        const thirdTimeout = setTimeout(async () => {
                            console.log('Third check (9s) - Finalizing your subscription...');
                            setValidationMessage('Finalizing your subscription...');
                            const isActive = await checkSubscriptionStatus();

                            if (!isActive) {
                                console.log('All checks failed - showing error message');
                                setValidationMessage('This is taking longer than expected. Please contact support if the issue persists.');
                            }
                        }, 5000);

                        timeouts.push(thirdTimeout);
                    }
                }, 3000);

                timeouts.push(secondTimeout);
            }
        }, 1000);

        timeouts.push(firstTimeout);

        // Cleanup all timeouts
        return () => {
            console.log('Cleaning up timeouts');
            timeouts.forEach(timeout => clearTimeout(timeout));
        };
    }, [currentUser, navigate]);

    const handleContinue = () => {
        navigate('/basics');
    };

    return (
        <div className={`min-h-screen flex items-center justify-center ${isDarkMode
            ? 'bg-gray-900'
            : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
            }`}>
            <div className="max-w-md mx-auto p-8 text-center">
                {isValidating ? (
                    <>
                        <div className={`w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-blue-500/20' : 'bg-blue-100'
                            }`}>
                            <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
                        </div>

                        <h1 className={`text-3xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'
                            }`}>
                            Payment Received!
                        </h1>

                        <p className={`text-lg mb-8 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                            }`}>
                            {validationMessage}
                        </p>

                        <div className={`p-4 rounded-lg ${isDarkMode ? 'bg-blue-500/20 border border-blue-500/30' : 'bg-blue-50 border border-blue-200'
                            }`}>
                            <p className={`text-sm ${isDarkMode ? 'text-blue-300' : 'text-blue-700'
                                }`}>
                                Please don't close this page while we process your subscription.
                            </p>
                        </div>

                        <div className="mt-4">
                            <button
                                onClick={async () => {
                                    console.log('Manual check triggered - bypassing cache');
                                    await checkSubscriptionStatus();
                                }}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isDarkMode
                                    ? 'bg-gray-700 hover:bg-gray-600 text-white'
                                    : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                                    }`}
                            >
                                Check Status Again
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        <div className={`w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-green-500/20' : 'bg-green-100'
                            }`}>
                            <CheckCircle className="w-12 h-12 text-green-500" />
                        </div>

                        <h1 className={`text-3xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'
                            }`}>
                            Subscription Successful!
                        </h1>

                        <p className={`text-lg mb-8 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                            }`}>
                            Your subscription has been successfully activated and verified. You now have access to all premium content.
                        </p>

                        <button
                            onClick={handleContinue}
                            className="inline-flex items-center px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg transition-colors"
                        >
                            Continue to Dashboard
                            <ArrowRight className="w-5 h-5 ml-2" />
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default TransactionSuccessPage;
