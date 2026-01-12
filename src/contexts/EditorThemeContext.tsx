import React, { createContext, useContext, useEffect, useState } from 'react';
import { userService } from '../services/firestoreService';

type EditorThemeMode = 'light' | 'dark';

interface EditorThemeContextType {
    editorTheme: EditorThemeMode;
    isEditorDarkMode: boolean;
    toggleEditorTheme: () => void;
}

const EditorThemeContext = createContext<EditorThemeContextType | undefined>(undefined);

export const useEditorTheme = () => {
    const context = useContext(EditorThemeContext);
    if (context === undefined) {
        throw new Error('useEditorTheme must be used within an EditorThemeProvider');
    }
    return context;
};

// Separate provider that handles auth dependency
export const EditorThemeProviderWithAuth: React.FC<{
    children: React.ReactNode;
    currentUser?: any;
}> = ({ children, currentUser }) => {
    const [editorTheme, setEditorTheme] = useState<EditorThemeMode>(() => {
        const savedTheme = localStorage.getItem('editorThemePreference');
        if (savedTheme && (savedTheme === 'light' || savedTheme === 'dark')) {
            return savedTheme;
        }
        // Default to dark theme if no editor preference is set
        return 'dark';
    });

    const isEditorDarkMode = editorTheme === 'dark';

    useEffect(() => {
        console.log('editorTheme 1', editorTheme);
        localStorage.setItem('editorThemePreference', editorTheme);
    }, [editorTheme]);

    // Initial sync with Firestore when user logs in (only runs once per user)
    useEffect(() => {
        const initialSyncWithFirestore = async () => {
            if (currentUser) {
                try {
                    const userData = await userService.getUser(currentUser.uid);
                    if (userData?.editorThemePreference) {
                        console.log('Syncing editor theme from Firestore:', userData.editorThemePreference);
                        setEditorTheme(userData.editorThemePreference);
                    } else {
                        // If user doesn't have editor theme preference, default to dark and save it
                        console.log('No editor theme preference found, defaulting to dark and saving to Firestore');
                        setEditorTheme('dark');
                        await userService.updateUser(currentUser.uid, { editorThemePreference: 'dark' });
                    }
                } catch (error) {
                    console.error('Error syncing editor theme preference with Firestore:', error);
                }
            }
        };
        initialSyncWithFirestore();
    }, [currentUser]); // Only depend on currentUser, not editorTheme

    const toggleEditorTheme = async () => {
        const newTheme: EditorThemeMode = editorTheme === 'light' ? 'dark' : 'light';
        console.log('newTheme 1', newTheme);
        setEditorTheme(newTheme);
        if (currentUser) {
            try {
                await userService.updateUser(currentUser.uid, { editorThemePreference: newTheme });
            } catch (error) {
                console.error('Error updating editor theme preference in Firestore:', error);
            }
        }
    };

    return (
        <EditorThemeContext.Provider value={{ editorTheme, isEditorDarkMode, toggleEditorTheme }}>
            {children}
        </EditorThemeContext.Provider>
    );
};

// Simple provider without auth dependency for initial setup
export const EditorThemeProvider: React.FC<{
    children: React.ReactNode;
}> = ({ children }) => {
    const [editorTheme, setEditorTheme] = useState<EditorThemeMode>(() => {
        const savedTheme = localStorage.getItem('editorThemePreference');
        if (savedTheme && (savedTheme === 'light' || savedTheme === 'dark')) {
            return savedTheme;
        }
        // Default to dark theme if no editor preference is set
        return 'dark';
    });

    const isEditorDarkMode = editorTheme === 'dark';

    useEffect(() => {
        localStorage.setItem('editorThemePreference', editorTheme);
    }, [editorTheme]);

    const toggleEditorTheme = () => {
        const newTheme: EditorThemeMode = editorTheme === 'light' ? 'dark' : 'light';
        console.log('newTheme 2', newTheme);
        setEditorTheme(newTheme);
    };

    return (
        <EditorThemeContext.Provider value={{ editorTheme, isEditorDarkMode, toggleEditorTheme }}>
            {children}
        </EditorThemeContext.Provider>
    );
};
