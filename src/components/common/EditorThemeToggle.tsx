import { Moon, Sun } from 'lucide-react';
import React from 'react';
import { useEditorTheme } from '../../contexts/EditorThemeContext';
import { useTheme } from '../../contexts/ThemeContext';

interface EditorThemeToggleProps {
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

const EditorThemeToggle: React.FC<EditorThemeToggleProps> = ({ size = 'md', className = '' }) => {
    const { isEditorDarkMode, toggleEditorTheme } = useEditorTheme();
    const { isDarkMode } = useTheme();

    const sizeClasses = {
        sm: 'px-2 py-1 h-6',
        md: 'px-3 py-2 h-8',
        lg: 'px-4 py-3 h-10'
    };

    const iconSizes = {
        sm: 'h-3 w-3',
        md: 'h-4 w-4',
        lg: 'h-5 w-5'
    };

    return (
        <button
            onClick={toggleEditorTheme}
            className={`
        ${sizeClasses[size]}
        ${className}
        relative overflow-hidden
        flex items-center space-x-1
        transition-all duration-300 ease-in-out
        text-xs font-medium
        ${isDarkMode
                    ? 'text-white hover:text-gray-400'
                    : 'text-gray-700 hover:text-gray-500'
                }
      `}
            aria-label={`Switch editor to ${isEditorDarkMode ? 'light' : 'dark'} theme`}
            title={`Switch editor to ${isEditorDarkMode ? 'light' : 'dark'} theme`}
        >
            <div className="relative flex-shrink-0">
                <Sun
                    className={`
            ${iconSizes[size]}
            ${isEditorDarkMode ? 'text-yellow-400' : 'text-amber-600'}
            transition-all duration-500 ease-in-out
            ${isEditorDarkMode ? 'opacity-0 rotate-180 scale-0' : 'opacity-100 rotate-0 scale-100'}
          `}
                />
                <Moon
                    className={`
            ${iconSizes[size]}
            ${isEditorDarkMode ? 'text-cyan-400' : 'text-slate-600'}
            absolute top-0 left-0
            transition-all duration-500 ease-in-out
            ${isEditorDarkMode ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-180 scale-0'}
          `}
                />
            </div>
            <span className="transition-all duration-300">
                {isEditorDarkMode ? 'Dark' : 'Light'}
            </span>
        </button>
    );
};

export default EditorThemeToggle;
