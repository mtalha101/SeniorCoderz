import React, { createContext, useContext, useEffect, useState } from 'react';

type ThemeMode = 'light' | 'dark';

interface LocalThemeContextType {
    theme: ThemeMode;
    isDarkMode: boolean;
    toggleTheme: () => void;
}

const LocalThemeContext = createContext<LocalThemeContextType | undefined>(undefined);

export const useLocalTheme = () => {
    const context = useContext(LocalThemeContext);
    if (context === undefined) {
        throw new Error('useLocalTheme must be used within a LocalThemeProvider');
    }
    return context;
};

export const LocalThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [theme, setTheme] = useState<ThemeMode>(() => {
        // Check localStorage first
        const savedTheme = localStorage.getItem('themePreference');
        if (savedTheme && (savedTheme === 'light' || savedTheme === 'dark')) {
            return savedTheme;
        }

        // Fallback to system preference
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            return 'dark';
        }

        // Default to light
        return 'light';
    });

    const isDarkMode = theme === 'dark';

    // Apply theme to document
    useEffect(() => {
        localStorage.setItem('themePreference', theme);

        if (isDarkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [theme, isDarkMode]);

    const toggleTheme = () => {
        const newTheme: ThemeMode = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
    };

    return (
        <LocalThemeContext.Provider value={{ theme, isDarkMode, toggleTheme }}>
            {children}
        </LocalThemeContext.Provider>
    );
};
