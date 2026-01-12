import React, { createContext, useContext, useEffect, useState } from 'react';
import { userService } from '../services/firestoreService';

type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeMode;
  isDarkMode: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Separate provider that handles auth dependency
export const ThemeProviderWithAuth: React.FC<{
  children: React.ReactNode;
  currentUser?: any;
}> = ({ children, currentUser }) => {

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

  // Initial sync with Firestore when user logs in (only runs once per user)
  useEffect(() => {
    const initialSyncWithFirestore = async () => {
      if (currentUser) {
        try {
          // Get current user data to check if theme preference exists
          const userData = await userService.getUser(currentUser.uid);

          // If user has a theme preference in Firestore, use it
          if (userData?.themePreference) {
            console.log('Syncing theme from Firestore:', userData.themePreference);
            setTheme(userData.themePreference);
          } else {
            // If user doesn't have a theme preference, save current theme to Firestore
            console.log('Saving current theme to Firestore:', theme);
            await userService.updateUser(currentUser.uid, { themePreference: theme });
          }
        } catch (error) {
          console.error('Error syncing theme preference with Firestore:', error);
        }
      }
    };

    initialSyncWithFirestore();
  }, [currentUser]); // Only depend on currentUser, not theme

  const toggleTheme = async () => {
    const newTheme: ThemeMode = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);

    // Update Firestore if user is logged in
    if (currentUser) {
      try {
        await userService.updateUser(currentUser.uid, { themePreference: newTheme });
      } catch (error) {
        console.error('Error updating theme preference in Firestore:', error);
      }
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, isDarkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

// Simple provider without auth dependency for initial setup
export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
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
    <ThemeContext.Provider value={{ theme, isDarkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};