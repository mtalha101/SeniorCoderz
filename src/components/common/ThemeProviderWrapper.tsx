import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { ThemeProviderWithAuth } from '../../contexts/ThemeContext';

interface ThemeProviderWrapperProps {
    children: React.ReactNode;
}

const ThemeProviderWrapper: React.FC<ThemeProviderWrapperProps> = ({ children }) => {
    const { currentUser } = useAuth();

    return (
        <ThemeProviderWithAuth currentUser={currentUser}>
            {children}
        </ThemeProviderWithAuth>
    );
};

export default ThemeProviderWrapper;
