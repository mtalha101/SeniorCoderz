import { PaymentElement } from '@stripe/react-stripe-js/checkout';
import { CreditCard } from 'lucide-react';
import React, { useState } from 'react';
import { useFacebookPixel } from '../../hooks/useFacebookPixel';

interface CheckoutFormProps {
    onSuccess: () => void;
}

const CheckoutForm: React.FC<CheckoutFormProps> = ({ onSuccess }) => {
    const { trackSubscribe, trackInitiateCheckout } = useFacebookPixel();
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        setIsLoading(true);
        setErrorMessage('');

        // Track checkout initiation
        trackInitiateCheckout();

        try {
            // Here you would typically call your backend to confirm the payment
            // For now, we'll simulate a successful payment
            await new Promise(resolve => setTimeout(resolve, 2000));

            // Track successful subscription
            trackSubscribe(4997, 'PKR', 4997);
            onSuccess();
        } catch (error: any) {
            setErrorMessage(error.message || 'An error occurred during payment');
        } finally {
            setIsLoading(false);
        }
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
                disabled={isLoading}
                className={`w-full py-3 px-6 rounded-lg font-semibold transition-all duration-200 ${isLoading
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
                        Subscribe Now - PKR 4,997/month
                    </div>
                )}
            </button>
        </form>
    );
};

export default CheckoutForm;
