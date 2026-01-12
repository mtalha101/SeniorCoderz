import { Moon, Sun } from 'lucide-react';
import React from 'react';
import { useLocalTheme } from '../../contexts/LocalThemeContext';

interface LocalThemeToggleProps {
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

const LocalThemeToggle: React.FC<LocalThemeToggleProps> = ({ size = 'md', className = '' }) => {
    const { isDarkMode, toggleTheme } = useLocalTheme();

    const sizeClasses = {
        sm: 'w-8 h-8',
        md: 'w-10 h-10',
        lg: 'w-12 h-12'
    };

    const iconSizes = {
        sm: 'h-4 w-4',
        md: 'h-5 w-5',
        lg: 'h-6 w-6'
    };

    const handleToggle = () => {
        toggleTheme();
    };

    return (
        <button
            onClick={handleToggle}
            className={`
        ${sizeClasses[size]}
        ${className}
        relative overflow-hidden rounded-full
        flex items-center justify-center
        transition-all duration-300 ease-in-out
        backdrop-blur-sm
        group
        ${isDarkMode
                    ? 'bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/30'
                    : 'bg-gray-100 hover:bg-gray-200 border border-gray-300 hover:border-gray-400 shadow-md'
                }
      `}
            aria-label={`Switch to ${isDarkMode ? 'light' : 'dark'} theme`}
        >
            <div className="relative">
                {/* Sun Icon */}
                <Sun
                    className={`
            ${iconSizes[size]}
            ${isDarkMode ? 'text-yellow-400' : 'text-amber-600'}
            transition-all duration-500 ease-in-out
            ${isDarkMode
                            ? 'opacity-0 rotate-180 scale-0'
                            : 'opacity-100 rotate-0 scale-100'
                        }
          `}
                />

                {/* Moon Icon */}
                <Moon
                    className={`
            ${iconSizes[size]}
            ${isDarkMode ? 'text-cyan-400' : 'text-slate-600'}
            absolute top-0 left-0
            transition-all duration-500 ease-in-out
            ${isDarkMode
                            ? 'opacity-100 rotate-0 scale-100'
                            : 'opacity-0 -rotate-180 scale-0'
                        }
          `}
                />
            </div>

            {/* Hover effect */}
            <div className={`absolute inset-0 rounded-full transition-opacity duration-300 opacity-0 group-hover:opacity-100 ${isDarkMode
                ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20'
                : 'bg-gradient-to-r from-amber-400/20 to-orange-400/20'
                }`} />
        </button>
    );
};

export default LocalThemeToggle;
