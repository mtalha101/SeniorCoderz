import { Briefcase } from 'lucide-react';
import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

const JobPrepPage: React.FC = () => {
    const { isDarkMode } = useTheme();

    return (
        <div className={`min-h-screen pt-16 ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className={`text-center py-20 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                    <div className="flex justify-center mb-6">
                        <div className={`p-4 rounded-full ${isDarkMode ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
                            <Briefcase className={`h-16 w-16 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`} />
                        </div>
                    </div>
                    <h1 className={`text-4xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                        Job Prep
                    </h1>
                    <p className={`text-xl mb-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                        Coming Soon
                    </p>
                    <p className={`max-w-2xl mx-auto ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                        Master data structures and algorithms with unlimited practice exercises designed to prepare you for technical interviews. Sharpen your problem-solving skills and ace your coding interviews.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default JobPrepPage;

