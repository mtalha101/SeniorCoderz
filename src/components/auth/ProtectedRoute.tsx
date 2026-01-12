import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { userService } from '../../services/firestoreService';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUserStatus = async () => {
      if (!currentUser) {
        navigate('/login');
        return;
      }

      try {
        // Check if email is verified
        if (!currentUser.emailVerified) {
          navigate('/email-verification');
          return;
        }

        // Check if user has completed onboarding
        const userData = await userService.getUser(currentUser.uid);
        if (!userData?.hasCompletedOnboarding) {
          navigate('/onboarding');
          return;
        }

        setLoading(false);
      } catch (error) {
        console.error('Error checking user status:', error);
        navigate('/login');
      }
    };

    checkUserStatus();
  }, [currentUser, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;