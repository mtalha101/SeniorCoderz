import React from 'react';
import { useFirestoreData } from '../../hooks/useFirestoreData';
import SubscriptionExpired from './SubscriptionExpired';

interface WithSubscriptionCheckProps {
    children: React.ReactNode;
    fallbackTitle?: string;
    fallbackDescription?: string;
    allowFirstLecture?: boolean; // Allow access to first lecture content
}

const withSubscriptionCheck = <P extends object>(
    WrappedComponent: React.ComponentType<P>
) => {
    return React.forwardRef<any, P & WithSubscriptionCheckProps>((props, ref) => {
        const { user } = useFirestoreData();
        const { fallbackTitle, fallbackDescription, allowFirstLecture, ...restProps } = props;

        // Check if user has active subscription
        const hasActiveSubscription = user?.hasActiveSubscription || false;

        // If user has active subscription, render the wrapped component
        if (hasActiveSubscription) {
            return <WrappedComponent {...(restProps as P)} ref={ref} />;
        }

        // If user doesn't have active subscription, show subscription expired message
        return (
            <SubscriptionExpired
                title={fallbackTitle || "Subscription Required"}
                description={fallbackDescription || "You need an active subscription to access this content. Please subscribe to continue learning."}
            />
        );
    });
};

export default withSubscriptionCheck;
