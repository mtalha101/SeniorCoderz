import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { userService } from '../services/firestoreService';
import { FirestoreUser } from '../types/firestore';
import { hasActiveSubscription } from '../utils/dateUtils';
import { useAuth } from './AuthContext';

interface SubscriptionContextType {
    hasActiveSubscription: boolean;
    isLoading: boolean;
    user: FirestoreUser | null;
    error: string | null;
    refreshSubscription: () => Promise<void>;
    forceRefresh: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export const useSubscription = () => {
    const context = useContext(SubscriptionContext);
    if (context === undefined) {
        throw new Error('useSubscription must be used within a SubscriptionProvider');
    }
    return context;
};

interface SubscriptionProviderProps {
    children: React.ReactNode;
}

export const SubscriptionProvider: React.FC<SubscriptionProviderProps> = ({ children }) => {
    const { currentUser } = useAuth();
    const [user, setUser] = useState<FirestoreUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Fetch user data once when component mounts or user changes
    const fetchUserData = useCallback(async () => {
        if (!currentUser) {
            setUser(null);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const userData = await userService.getUser(currentUser.uid, true); // Bypass cache
            setUser(userData);
        } catch (err) {
            console.error('Error fetching user data for subscription:', err);
            setError('Failed to load subscription status');
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, [currentUser]);

    // Refresh subscription status (useful after subscription changes)
    const refreshSubscription = useCallback(async () => {
        if (!currentUser) return;

        try {
            setLoading(true);
            setError(null);

            // Always bypass cache when refreshing
            const userData = await userService.getUser(currentUser.uid, true);
            setUser(userData);
        } catch (err) {
            console.error('Error refreshing subscription status:', err);
            setError('Failed to refresh subscription status');
        } finally {
            setLoading(false);
        }
    }, [currentUser]);

    // Force refresh - always fetches fresh data
    const forceRefresh = useCallback(async () => {
        if (!currentUser) return;

        try {
            console.log('Force refreshing subscription status...');
            setLoading(true);
            setError(null);

            // Always bypass cache and force fresh data
            const userData = await userService.getUser(currentUser.uid, true);
            console.log('Force refresh - user data:', userData);
            setUser(userData);
        } catch (err) {
            console.error('Error force refreshing subscription status:', err);
            setError('Failed to force refresh subscription status');
        } finally {
            setLoading(false);
        }
    }, [currentUser]);

    useEffect(() => {
        fetchUserData();
    }, [fetchUserData]);

    // Listen for focus events to refresh subscription status when user returns to the app
    useEffect(() => {
        const handleFocus = () => {
            if (currentUser) {
                console.log('Page focused - refreshing subscription status');
                refreshSubscription();
            }
        };

        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, [currentUser, refreshSubscription]);

    const value: SubscriptionContextType = {
        hasActiveSubscription: user ? hasActiveSubscription(user) : false,
        isLoading: loading,
        user,
        error,
        refreshSubscription,
        forceRefresh
    };

    return (
        <SubscriptionContext.Provider value={value}>
            {children}
        </SubscriptionContext.Provider>
    );
};
