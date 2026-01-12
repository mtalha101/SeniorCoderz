import { CheckCircle, Copy, X } from 'lucide-react';
import React, { createContext, ReactNode, useContext, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { projectService } from '../services/firestoreService';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';

interface ReportIssueContextType {
    showReportIssueModal: boolean;
    openReportIssueModal: () => void;
    closeReportIssueModal: () => void;
    submitIssueReport: (issueData: {
        description: string;
        type: string;
        severity: string;
        userId?: string;
        route?: string;
    }) => Promise<void>;
    isSubmittingIssue: boolean;
    showSuccessModal: boolean;
    successDocumentId: string | null;
    closeSuccessModal: () => void;
}

const ReportIssueContext = createContext<ReportIssueContextType | undefined>(undefined);

export const useReportIssue = () => {
    const context = useContext(ReportIssueContext);
    if (context === undefined) {
        throw new Error('useReportIssue must be used within a ReportIssueProvider');
    }
    return context;
};

interface ReportIssueProviderProps {
    children: ReactNode;
}

export const ReportIssueProvider: React.FC<ReportIssueProviderProps> = ({ children }) => {
    const [showReportIssueModal, setShowReportIssueModal] = useState(false);
    const [isSubmittingIssue, setIsSubmittingIssue] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [successDocumentId, setSuccessDocumentId] = useState<string | null>(null);
    const { currentUser } = useAuth();
    const { isDarkMode } = useTheme();
    const location = useLocation();

    const openReportIssueModal = () => {
        setShowReportIssueModal(true);
    };

    const closeReportIssueModal = () => {
        setShowReportIssueModal(false);
    };

    const closeSuccessModal = () => {
        setShowSuccessModal(false);
        setSuccessDocumentId(null);
    };

    const copyReferenceId = async () => {
        if (successDocumentId) {
            try {
                await navigator.clipboard.writeText(successDocumentId);
                // You could add a toast notification here if you have one
            } catch (err) {
                console.error('Failed to copy reference ID:', err);
                // Fallback for older browsers
                const textArea = document.createElement('textarea');
                textArea.value = successDocumentId;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
            }
        }
    };

    const submitIssueReport = async (issueData: {
        description: string;
        type: string;
        severity: string;
        userId?: string;
        route?: string;
    }) => {
        try {
            setIsSubmittingIssue(true);

            // Add user ID and route information
            const enrichedIssueData = {
                ...issueData,
                userId: issueData.userId || currentUser?.uid || 'anonymous',
                route: issueData.route || location.pathname,
                timestamp: new Date().toISOString(),
                userAgent: navigator.userAgent,
                onLine: navigator.onLine
            };

            // Store the issue report in Firestore and get document ID
            const documentId = await projectService.reportIssue(enrichedIssueData);

            // Close the report modal and show success modal
            setShowReportIssueModal(false);
            setSuccessDocumentId(documentId);
            setShowSuccessModal(true);

            // Reset form
            const form = document.querySelector('form');
            if (form) {
                form.reset();
            }
        } catch (error) {
            console.error('Failed to submit issue report:', error);
            alert('Failed to submit issue report. Please try again.');
        } finally {
            setIsSubmittingIssue(false);
        }
    };

    const value: ReportIssueContextType = {
        showReportIssueModal,
        openReportIssueModal,
        closeReportIssueModal,
        submitIssueReport,
        isSubmittingIssue,
        showSuccessModal,
        successDocumentId,
        closeSuccessModal
    };

    return (
        <ReportIssueContext.Provider value={value}>
            {children}

            {/* Report Issue Modal */}
            {showReportIssueModal && (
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
                                    onClick={closeReportIssueModal}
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

                            <form onSubmit={(e) => {
                                e.preventDefault();
                                const formData = new FormData(e.currentTarget);
                                submitIssueReport({
                                    description: formData.get('description') as string,
                                    type: formData.get('type') as string,
                                    severity: formData.get('severity') as string
                                });
                            }}>
                                {/* Issue Type Selection */}
                                <div className="mb-4">
                                    <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                                        }`}>
                                        Issue Type
                                    </label>
                                    <select
                                        name="type"
                                        required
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
                                        name="severity"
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
                                        name="description"
                                        required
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
                                        type="button"
                                        onClick={closeReportIssueModal}
                                        className={`flex-1 px-4 py-2 rounded-lg transition-colors text-sm ${isDarkMode
                                            ? 'bg-gray-700 hover:bg-gray-600 text-white'
                                            : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                                            }`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmittingIssue}
                                        className={`flex-1 px-4 py-2 rounded-lg transition-colors text-sm flex items-center justify-center ${isDarkMode
                                            ? 'bg-red-500 hover:bg-red-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white'
                                            : 'bg-red-500 hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white'
                                            }`}
                                    >
                                        {isSubmittingIssue ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                                Submitting...
                                            </>
                                        ) : (
                                            'Submit Report'
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Success Modal */}
            {showSuccessModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className={`backdrop-blur-sm rounded-xl max-w-md w-full ${isDarkMode
                        ? 'bg-gray-800/95 border border-white/10'
                        : 'bg-white/95 border border-gray-200/50 shadow-2xl'
                        }`}>
                        <div className="p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-xl font-bold text-green-400 flex items-center">
                                    <CheckCircle className="h-6 w-6 mr-2" />
                                    Issue Reported Successfully
                                </h3>
                                <button
                                    onClick={closeSuccessModal}
                                    className={`transition-colors ${isDarkMode
                                        ? 'text-gray-400 hover:text-white'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                                    }`}>
                                    Thank you for reporting the issue! We will look into it and get back to you soon.
                                </p>

                                {successDocumentId && (
                                    <div className={`rounded-lg p-4 border border-green-400/20 ${isDarkMode
                                        ? 'bg-gray-700/50'
                                        : 'bg-green-50'
                                        }`}>
                                        <div className="flex items-center justify-between mb-1">
                                            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                                }`}>Reference ID:</p>
                                            <button
                                                onClick={copyReferenceId}
                                                className={`transition-colors p-1 rounded ${isDarkMode
                                                    ? 'text-gray-400 hover:text-green-400 hover:bg-gray-600/50'
                                                    : 'text-gray-500 hover:text-green-600 hover:bg-green-100'
                                                    }`}
                                                title="Copy reference ID"
                                            >
                                                <Copy className="h-4 w-4" />
                                            </button>
                                        </div>
                                        <p className="text-green-400 font-mono text-sm break-all">
                                            {successDocumentId}
                                        </p>
                                        <p className={`text-xs mt-2 ${isDarkMode ? 'text-gray-500' : 'text-gray-600'
                                            }`}>
                                            Please keep this ID for your records.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end mt-6">
                                <button
                                    onClick={closeSuccessModal}
                                    className="px-6 py-2 bg-green-500 hover:bg-green-600 rounded-lg transition-colors text-sm font-medium"
                                >
                                    Got it!
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </ReportIssueContext.Provider>
    );
};
