import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

interface AuthRedirectProps {
    children: React.ReactNode;
}

const AuthRedirect: React.FC<AuthRedirectProps> = ({ children }) => {
    const { currentUser, loading } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (!loading && currentUser) {
            navigate('/dashboard');
        }
    }, [currentUser, loading, navigate]);

    // Show loading while checking auth state
    if (loading) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500"></div>
            </div>
        );
    }

    // If user is authenticated, don't render children (will redirect)
    if (currentUser) {
        return null;
    }

    // If user is not authenticated, render the auth page
    return <>{children}</>;
};

export default AuthRedirect;
