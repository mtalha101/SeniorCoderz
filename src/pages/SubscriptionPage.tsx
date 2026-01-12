import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { BookOpen, Check, CreditCard, Globe, Lock, Shield, Star, Users, X, Zap } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CLOUD_FUNCTIONS } from '../config/cloudFunctions';
import { BUTTON_NAMES } from '../config/pixelTracking';
import { stripePromise } from '../config/stripe';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { useTheme } from '../contexts/ThemeContext';
import { useFacebookPixel } from '../hooks/useFacebookPixel';
import { getUserPricing, PricingInfo } from '../services/pricingService';

// Embedded Checkout Form Component
const EmbeddedCheckoutForm: React.FC<{ onSuccess: () => void; pricingInfo: PricingInfo | null }> = ({ onSuccess, pricingInfo }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { trackSubscribe, trackInitiateCheckout } = useFacebookPixel();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    // Track checkout initiation
    trackInitiateCheckout();

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/transaction-success`,
      },
    });

    if (error) {
      setErrorMessage(error.message || 'An error occurred during payment');
    } else {
      // Track successful subscription
      if (pricingInfo) {
        trackSubscribe(pricingInfo.amount || 0, pricingInfo.currency, pricingInfo.amount || 0);
      }
      onSuccess();
    }

    setIsLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />

      {errorMessage && (
        <div className="p-3 bg-red-500/20 border border-red-500/30 rounded-lg">
          <p className="text-sm text-red-300">{errorMessage}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || isLoading}
        className={`w-full py-3 px-6 rounded-lg font-semibold transition-all duration-200 ${!stripe || isLoading
          ? 'bg-gray-500 cursor-not-allowed'
          : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600'
          } text-white`}
      >
        {isLoading ? (
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
            Processing Payment...
          </div>
        ) : (
          <div className="flex items-center justify-center">
            <CreditCard className="h-5 w-5 mr-2" />
            Subscribe Now - {pricingInfo ? `${pricingInfo.currency} ${pricingInfo.formattedAmount}/month` : 'Loading...'}
          </div>
        )}
      </button>
    </form>
  );
};


const SubscriptionPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();
  const { refreshSubscription } = useSubscription();
  const { trackButtonClick } = useFacebookPixel();
  const { isDarkMode } = useTheme();
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [pricingInfo, setPricingInfo] = useState<PricingInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userData, setUserData] = useState<any>(null);

  // Check if user came from onboarding
  const isFromOnboarding = new URLSearchParams(location.search).get('from') === 'onboarding';

  // Fetch pricing information when component mounts
  useEffect(() => {
    const loadPricing = async () => {
      if (!currentUser) return;

      try {
        setIsLoading(true);

        // Get user data from Firestore to access country
        const { userService } = await import('../services/firestoreService');
        const fetchedUserData = await userService.getUser(currentUser.uid);
        setUserData(fetchedUserData);

        if (fetchedUserData?.country) {
          const pricing = await getUserPricing(fetchedUserData.country);
          setPricingInfo(pricing);
        } else {
          // Fallback to default pricing if no country is set
          const pricing = await getUserPricing('Default');
          setPricingInfo(pricing);
        }
      } catch (error) {
        console.error('Error loading pricing:', error);
        // Fallback to default pricing on error
        try {
          const pricing = await getUserPricing('Default');
          setPricingInfo(pricing);
        } catch (fallbackError) {
          console.error('Error loading fallback pricing:', fallbackError);
        }
      }
    };

    loadPricing();
  }, [currentUser]);

  // Fetch client secret when pricing is loaded
  useEffect(() => {
    if (pricingInfo) {
      fetchClientSecret()
        .then(setClientSecret)
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
  }, [pricingInfo]);

  const handleBackToDashboard = () => {
    trackButtonClick(BUTTON_NAMES.DASHBOARD_HOME);
    navigate('/basics');
  };

  const handleSkip = () => {
    trackButtonClick(BUTTON_NAMES.DASHBOARD_HOME);
    navigate('/basics');
  };

  const handlePaymentSuccess = async () => {
    setPaymentSuccess(true);
    await refreshSubscription();
    // Redirect to transaction success page immediately
    navigate('/transaction-success');
  };

  const fetchClientSecret = () => {
    if (!pricingInfo) {
      throw new Error('Pricing information not available');
    }

    return fetch(CLOUD_FUNCTIONS.CREATE_PAYMENT_INTENT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_email: currentUser?.email || userData?.email || '',
        customer_name: userData?.displayName || userData?.name || '',
        user_id: currentUser?.uid || '',
        price_id: pricingInfo.priceId,
        amount: pricingInfo.amount,
        currency: pricingInfo.currency.toLowerCase()
      })
    })
      .then((response) => response.json())
      .then((json) => json.paymentIntentClientSecret)
  };

  const features = [
    {
      icon: BookOpen,
      title: 'Hands on Python practice with lessons created by Experts',
      description: 'Learn Python through expert-crafted lessons and hands-on practice sessions'
    },
    {
      icon: Zap,
      title: 'Unlimited AI analysis of your code',
      description: 'Get instant feedback and analysis on your Python code with our advanced AI'
    },
    {
      icon: Users,
      title: 'Unlimited AI chats and hints',
      description: 'Get help anytime with unlimited AI-powered hints and coding assistance'
    },
    {
      icon: Star,
      title: 'Industry recognized Certificate of Completion',
      description: 'Earn professional certificates that are recognized by industry leaders'
    },
    {
      icon: Shield,
      title: 'Priority support and community access',
      description: 'Get priority support and join our exclusive community of Python learners'
    }
  ];

  // Dynamic pricing will be loaded from pricingInfo state

  return (
    <div className={`min-h-screen pt-16 ${isDarkMode
      ? 'bg-gray-900 text-white'
      : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900'
      }`}>
      {/* Background Pattern Overlay */}
      <div className="fixed inset-0 opacity-5 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          backgroundSize: '60px 60px'
        }} />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <div className="text-center pt-8 pb-8 px-4">
          <div className="absolute top-4 left-4 flex items-center space-x-4">
            {isFromOnboarding ? (
              <button
                onClick={handleSkip}
                className={`${isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'} transition-colors duration-200 flex items-center text-sm`}
              >
                <X className="h-4 w-4 mr-2" />
                Skip for now
              </button>
            ) : (
              <button
                onClick={handleBackToDashboard}
                className={`${isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'} transition-colors duration-200 text-sm`}
              >
                ← Back to Dashboard
              </button>
            )}
          </div>

          <h1 className="text-3xl md:text-5xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent mb-2 mt-5 lg:mt-2">
            Unlock The Potential
          </h1>
          <p className={`text-lg md:text-xl max-w-2xl mx-auto ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            Unlock unlimited access to our comprehensive programming lessons with AI-powered hints and chats
          </p>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">

            {/* Pricing Card */}
            <div className={`${isDarkMode
              ? 'glass border border-cyan-400/30 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 shadow-2xl shadow-black/50'
              : 'bg-white/80 backdrop-blur-sm border border-gray-200/50 shadow-xl shadow-gray-200/50'
              } rounded-2xl p-4 md:p-8`}>
              <div className="text-center mb-8">
                <h2 className={`text-3xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Premium Plan</h2>
                <p className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Perfect for serious learners</p>
              </div>

              {/* Price */}
              <div className="text-center mb-8">
                {isLoading ? (
                  <>
                    {/* Price shimmer */}
                    <div className="flex items-center justify-center mb-4">
                      <div className={`h-12 w-16 rounded shimmer ${isDarkMode ? 'shimmer-dark' : 'shimmer'}`}></div>
                      <div className={`h-16 w-32 rounded ml-2 shimmer-cyan`}></div>
                      <div className={`h-8 w-12 rounded ml-2 shimmer ${isDarkMode ? 'shimmer-dark' : 'shimmer'}`}></div>
                    </div>

                    {/* Country indicator shimmer */}
                    <div className="mb-4 flex justify-center">
                      <div className={`h-8 w-24 rounded-full shimmer ${isDarkMode ? 'shimmer-dark' : 'shimmer'}`}></div>
                    </div>

                    {/* Text shimmer */}
                    <div className="flex justify-center">
                      <div className={`h-4 w-48 rounded shimmer ${isDarkMode ? 'shimmer-dark' : 'shimmer'}`}></div>
                    </div>
                  </>
                ) : pricingInfo ? (
                  <>
                    <div className="flex items-center justify-center mb-4 flex-wrap">
                      <span className={`text-2xl md:text-4xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{pricingInfo.currency}</span>
                      <span className="text-4xl md:text-6xl font-bold text-cyan-400 ml-2">{pricingInfo.formattedAmount}</span>
                      <span className={`text-lg md:text-2xl ml-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>/month</span>
                    </div>

                    {/* Country indicator */}
                    <div className="mb-4">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${isDarkMode
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                        : 'bg-cyan-100 text-cyan-700 border border-cyan-200'
                        }`}>
                        <Globe className="h-4 w-4 mr-2" />
                        {pricingInfo.country}
                      </span>
                    </div>

                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      Cancel anytime • No hidden fees
                    </p>
                  </>
                ) : (
                  <div className={`text-lg ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    Unable to load pricing information
                  </div>
                )}
              </div>

              {/* Stripe Payment Section */}
              <div className="mb-6">
                <h3 className={`text-lg font-semibold mb-4 text-center ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  Secure Payment
                </h3>

                <p className={`text-sm mb-6 text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  Complete your subscription with our secure payment system. Your payment information is encrypted and secure.
                </p>

                {/* Payment Success Message */}
                {paymentSuccess && (
                  <div className="mb-6 p-4 bg-green-500/20 border border-green-500/30 rounded-lg">
                    <div className="flex items-center">
                      <Check className="h-5 w-5 text-green-400 mr-2" />
                      <p className="text-green-300 font-medium">
                        Payment successful! Redirecting to your dashboard...
                      </p>
                    </div>
                  </div>
                )}

                {/* Stripe Elements */}
                {isLoading ? (
                  <div className="space-y-4">
                    {/* Payment form shimmer */}
                    <div className={`h-16 rounded-lg shimmer ${isDarkMode ? 'shimmer-dark' : 'shimmer'}`}></div>
                    <div className={`h-16 rounded-lg shimmer ${isDarkMode ? 'shimmer-dark' : 'shimmer'}`}></div>
                    <div className={`h-16 rounded-lg shimmer ${isDarkMode ? 'shimmer-dark' : 'shimmer'}`}></div>

                    {/* Button shimmer */}
                    <div className={`h-12 w-full rounded-lg shimmer-cyan`}></div>
                  </div>
                ) : clientSecret ? (
                  <Elements
                    stripe={stripePromise}
                    options={{
                      clientSecret,
                      appearance: {
                        theme: isDarkMode ? 'night' : 'stripe',
                        variables: {
                          colorPrimary: '#06b6d4', // cyan-500
                          colorBackground: isDarkMode ? '#1f2937' : '#ffffff', // gray-800 or white
                          colorText: isDarkMode ? '#ffffff' : '#1f2937', // white or gray-900
                          colorDanger: '#ef4444', // red-500
                          fontFamily: 'Inter, system-ui, sans-serif',
                          spacingUnit: '4px',
                          borderRadius: '8px',
                          colorTextSecondary: isDarkMode ? '#d1d5db' : '#6b7280', // gray-300 or gray-500
                          colorTextPlaceholder: isDarkMode ? '#9ca3af' : '#9ca3af', // gray-400
                          colorIcon: '#06b6d4', // cyan-500
                          colorIconHover: '#0891b2', // cyan-600
                        },
                        rules: {
                          '.Input': {
                            backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                            border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(0, 0, 0, 0.2)',
                            borderRadius: '8px',
                            padding: '12px 16px',
                            fontSize: '16px',
                            color: isDarkMode ? '#ffffff' : '#1f2937',
                            transition: 'all 0.2s ease',
                          },
                          '.Input:focus': {
                            borderColor: '#06b6d4',
                            boxShadow: '0 0 0 3px rgba(6, 182, 212, 0.1)',
                            outline: 'none',
                          },
                          '.Input:hover': {
                            borderColor: '#06b6d4',
                          },
                          '.Input--invalid': {
                            borderColor: '#ef4444',
                            boxShadow: '0 0 0 3px rgba(239, 68, 68, 0.1)',
                          },
                          '.Label': {
                            color: isDarkMode ? '#d1d5db' : '#6b7280',
                            fontSize: '14px',
                            fontWeight: '500',
                            marginBottom: '8px',
                            display: 'block',
                          },
                          '.Error': {
                            color: '#ef4444',
                            fontSize: '14px',
                            marginTop: '8px',
                          },
                          '.Tab': {
                            backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                            border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(0, 0, 0, 0.2)',
                            borderRadius: '8px',
                            padding: '12px 16px',
                            margin: '0 4px',
                            color: isDarkMode ? '#d1d5db' : '#6b7280',
                            transition: 'all 0.2s ease',
                          },
                          '.Tab:hover': {
                            backgroundColor: 'rgba(6, 182, 212, 0.1)',
                            borderColor: '#06b6d4',
                            color: isDarkMode ? '#ffffff' : '#1f2937',
                          },
                          '.Tab--selected': {
                            backgroundColor: '#06b6d4',
                            borderColor: '#06b6d4',
                            color: '#ffffff',
                          },
                          '.TabIcon': {
                            color: '#06b6d4',
                          },
                          '.TabIcon--selected': {
                            color: '#ffffff',
                          },
                          '.Block': {
                            backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                            border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(0, 0, 0, 0.2)',
                            borderRadius: '8px',
                            padding: '16px',
                            marginBottom: '16px',
                          },
                          '.Divider': {
                            backgroundColor: isDarkMode ? '#374151' : '#e5e7eb',
                            height: '1px',
                            margin: '16px 0',
                          },
                          '.Text': {
                            color: isDarkMode ? '#d1d5db' : '#6b7280',
                            fontSize: '14px',
                          },
                          '.Text--small': {
                            fontSize: '12px',
                            color: isDarkMode ? '#9ca3af' : '#9ca3af',
                          },
                          '.Text--bold': {
                            fontWeight: '600',
                          },
                          '.Icon': {
                            color: '#06b6d4',
                          },
                          '.Icon--error': {
                            color: '#ef4444',
                          },
                          '.Icon--success': {
                            color: '#10b981',
                          },
                          '.Icon--warning': {
                            color: '#f59e0b',
                          },
                        }
                      }
                    }}
                  >
                    <EmbeddedCheckoutForm onSuccess={handlePaymentSuccess} pricingInfo={pricingInfo} />
                  </Elements>
                ) : null}

                {/* Security Badges */}
                <div className={`mt-6 flex items-center justify-center space-x-6 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  <div className="flex items-center">
                    <Lock className="h-4 w-4 mr-2" />
                    <span>SSL Encrypted</span>
                  </div>
                  <div className="flex items-center">
                    <Shield className="h-4 w-4 mr-2" />
                    <span>PCI Compliant</span>
                  </div>
                </div>
              </div>

              {/* Trust Indicators */}
              <div className="mt-6 text-center">
                <div className={`flex items-center justify-center space-x-6 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  <div className="flex items-center">
                    <Shield className="h-4 w-4 mr-2" />
                    <span>Secure Transfer</span>
                  </div>
                  <div className="flex items-center">
                    <Check className="h-4 w-4 mr-2" />
                    <span>30-Day Guarantee</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Features List */}
            <div className="space-y-6">
              <h3 className={`text-xl md:text-2xl font-bold mb-6 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                What's Included in Your Subscription
              </h3>

              <div className="space-y-4">
                {isLoading ? (
                  // Features shimmer
                  Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="flex items-start space-x-4">
                      <div className="flex-shrink-0">
                        <div className={`h-6 w-6 rounded-full shimmer-yellow`}></div>
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className={`h-5 w-3/4 rounded shimmer ${isDarkMode ? 'shimmer-dark' : 'shimmer'}`}></div>
                        <div className={`h-4 w-full rounded shimmer ${isDarkMode ? 'shimmer-dark' : 'shimmer'}`}></div>
                      </div>
                    </div>
                  ))
                ) : (
                  features.map((feature, index) => {
                    const Icon = feature.icon;
                    return (
                      <div key={index} className="flex items-start space-x-4">
                        <div className="flex-shrink-0 mt-1">
                          <div className="w-6 h-6 bg-gradient-to-r from-yellow-500 to-amber-500 rounded-full flex items-center justify-center">
                            <Icon className="h-3 w-3 text-white" />
                          </div>
                        </div>
                        <div>
                          <h4 className={`text-base font-semibold mb-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            {feature.title}
                          </h4>
                          <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                            {feature.description}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Additional Benefits */}
              <div className={`${isDarkMode
                ? 'glass border border-emerald-400/30 bg-gradient-to-r from-emerald-500/20 to-green-500/20'
                : 'bg-emerald-50 border border-emerald-200/50 shadow-sm'
                } rounded-xl p-6 mt-8`}>
                <h4 className={`text-xl font-semibold mb-4 flex items-center ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  <Star className="h-5 w-5 text-emerald-400 mr-2" />
                  Bonus Benefits
                </h4>
                <ul className={`space-y-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-emerald-400 mr-3" />
                    Priority support from our expert team
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-emerald-400 mr-3" />
                    Access to exclusive workshops and events
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-emerald-400 mr-3" />
                    Early access to new course releases
                  </li>
                  <li className="flex items-center">
                    <Check className="h-4 w-4 text-emerald-400 mr-3" />
                    Community access with fellow learners
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* FAQ Section */}
          <div className="mt-16 md:mt-20">
            <h3 className={`text-2xl md:text-3xl font-bold text-center mb-8 md:mb-12 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              Frequently Asked Questions
            </h3>

            <div className="space-y-6 md:space-y-8">
              <div>
                <h4 className={`text-base md:text-lg font-semibold mb-2 md:mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Can I cancel anytime?</h4>
                <p className={`text-sm md:text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Yes, you can cancel your subscription at any time from your account settings. No long-term commitments required.</p>
              </div>

              <div>
                <h4 className={`text-base md:text-lg font-semibold mb-2 md:mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>What payment methods do you accept?</h4>
                <p className={`text-sm md:text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>We accept all major credit cards, debit cards, and digital wallets through our secure Stripe payment system.</p>
              </div>

              <div>
                <h4 className={`text-base md:text-lg font-semibold mb-2 md:mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>When will my subscription be activated?</h4>
                <p className={`text-sm md:text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Your subscription is activated immediately upon successful payment confirmation. You'll have instant access to all features.</p>
              </div>

              <div>
                <h4 className={`text-base md:text-lg font-semibold mb-2 md:mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Is my payment information secure?</h4>
                <p className={`text-sm md:text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Absolutely! We use Stripe's industry-leading security with SSL encryption and PCI compliance to protect your payment data.</p>
              </div>

              <div>
                <h4 className={`text-base md:text-lg font-semibold mb-2 md:mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Do you offer refunds?</h4>
                <p className={`text-sm md:text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>We offer a 30-day money-back guarantee if you're not satisfied with our service. Contact support for assistance.</p>
              </div>

              <div>
                <h4 className={`text-base md:text-lg font-semibold mb-2 md:mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Can I change my plan later?</h4>
                <p className={`text-sm md:text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Yes, you can upgrade or downgrade your plan at any time. Changes will be reflected in your next billing cycle.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default SubscriptionPage;