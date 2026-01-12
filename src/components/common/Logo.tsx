import { Code2 } from 'lucide-react';
import React from 'react';

interface LogoProps {
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

const Logo: React.FC<LogoProps> = ({ size = 'md', className = '' }) => {
    const sizeClasses = {
        sm: 'h-4 w-4',
        md: 'h-5 w-5 md:h-6 md:w-6',
        lg: 'h-8 w-8 md:h-10 md:w-10'
    };

    const containerSizeClasses = {
        sm: 'p-1',
        md: 'p-1.5 md:p-2',
        lg: 'p-2 md:p-3'
    };

    return (
        <div className={`${containerSizeClasses[size]} rounded-lg bg-gradient-to-r from-[#161C41] to-[#2B1243] backdrop-blur-sm border border-white/10 group-hover:border-white/20 transition-all duration-300 ${className}`}>
            <Code2 className={`${sizeClasses[size]} text-white group-hover:text-gray-100 transition-colors duration-300`} />
        </div>
    );
};

export default Logo; 