import { X } from 'lucide-react';
import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

interface ReportIssueModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (issueData: {
        description: string;
        type: string;
        severity: string;
    }) => void;
}

const ReportIssueModal: React.FC<ReportIssueModalProps> = ({ isOpen, onClose, onSubmit }) => {
    const { isDarkMode } = useTheme();
    const [issueDescription, setIssueDescription] = useState('');
    const [issueType, setIssueType] = useState('');
    const [issueSeverity, setIssueSeverity] = useState('');

    const handleSubmit = () => {
        if (issueDescription.trim()) {
            onSubmit({
                description: issueDescription,
                type: issueType,
                severity: issueSeverity
            });
            // Reset form
            setIssueDescription('');
            setIssueType('');
            setIssueSeverity('');
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className={`backdrop-blur-sm rounded-xl max-w-lg w-full ${isDarkMode
                ? 'bg-gray-800/95 border border-white/10'
                : 'bg-white/95 border border-gray-200/50 shadow-2xl'
                }`}>
                <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-bold text-red-400">
                            Report Issue
                        </h3>
                        <button
                            onClick={onClose}
                            className={`transition-colors ${isDarkMode
                                ? 'text-gray-400 hover:text-white'
                                : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                    <p className={`mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                        }`}>
                        Please help us improve by reporting the issue you encountered.
                    </p>

                    {/* Issue Type Selection */}
                    <div className="mb-4">
                        <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                            }`}>
                            Issue Type
                        </label>
                        <select
                            value={issueType}
                            onChange={(e) => setIssueType(e.target.value)}
                            className={`w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 ${isDarkMode
                                ? 'bg-gray-700 border border-gray-600 text-white'
                                : 'bg-white border border-gray-300 text-gray-900 shadow-sm'
                                }`}
                        >
                            <option value="">Select issue type</option>
                            <option value="bug">Bug</option>
                            <option value="feature-request">Feature Request</option>
                            <option value="ui-issue">UI/UX Issue</option>
                            <option value="performance">Performance Issue</option>
                            <option value="other">Other</option>
                        </select>
                    </div>

                    {/* Issue Severity */}
                    <div className="mb-4">
                        <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                            }`}>
                            Severity
                        </label>
                        <select
                            value={issueSeverity}
                            onChange={(e) => setIssueSeverity(e.target.value)}
                            className={`w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 ${isDarkMode
                                ? 'bg-gray-700 border border-gray-600 text-white'
                                : 'bg-white border border-gray-300 text-gray-900 shadow-sm'
                                }`}
                        >
                            <option value="">Select severity</option>
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="critical">Critical</option>
                        </select>
                    </div>

                    {/* Issue Description */}
                    <div className="mb-6">
                        <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                            }`}>
                            Description
                        </label>
                        <textarea
                            value={issueDescription}
                            onChange={(e) => setIssueDescription(e.target.value)}
                            placeholder="Please describe the issue in detail..."
                            rows={4}
                            className={`w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 resize-none ${isDarkMode
                                ? 'bg-gray-700 border border-gray-600 text-white placeholder-gray-400'
                                : 'bg-white border border-gray-300 text-gray-900 placeholder-gray-500 shadow-sm'
                                }`}
                        />
                    </div>

                    <div className="flex space-x-3">
                        <button
                            onClick={onClose}
                            className={`flex-1 px-4 py-2 rounded-lg transition-colors text-sm ${isDarkMode
                                ? 'bg-gray-700 hover:bg-gray-600 text-white'
                                : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                                }`}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSubmit}
                            disabled={!issueDescription.trim()}
                            className={`flex-1 px-4 py-2 rounded-lg transition-colors text-sm ${isDarkMode
                                ? 'bg-red-500 hover:bg-red-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white'
                                : 'bg-red-500 hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white'
                                }`}
                        >
                            Submit Report
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReportIssueModal;
