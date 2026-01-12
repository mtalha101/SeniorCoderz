import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { EditorThemeProviderWithAuth } from '../../contexts/EditorThemeContext';

interface EditorThemeProviderWrapperProps {
    children: React.ReactNode;
}

const EditorThemeProviderWrapper: React.FC<EditorThemeProviderWrapperProps> = ({ children }) => {
    const { currentUser } = useAuth();

    return (
        <EditorThemeProviderWithAuth currentUser={currentUser}>
            {children}
        </EditorThemeProviderWithAuth>
    );
};

export default EditorThemeProviderWrapper;
