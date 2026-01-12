import { Download, ExternalLink, Loader2, X } from 'lucide-react';
import React, { useState } from 'react';
import { certificateService } from '../../services/certificateService';

interface CertificateModalProps {
    isOpen: boolean;
    onClose: () => void;
    certificateData: {
        certificateId: string;
        courseName: string;
        createdAt: string;
        isExisting: boolean;
        language: string;
        pdfDownloadUrl: string;
        pngDownloadUrl: string;
        studentName: string;
        verificationUrl: string;
    };
}

const CertificateModal: React.FC<CertificateModalProps> = ({
    isOpen,
    onClose,
    certificateData,
}) => {
    const [isDownloading, setIsDownloading] = useState<'pdf' | 'png' | null>(null);

    if (!isOpen) return null;

    const handleDownloadPDF = async () => {
        try {
            setIsDownloading('pdf');
            await certificateService.downloadCertificatePDF(
                certificateData.pdfDownloadUrl,
                certificateData.courseName
            );
        } catch (error) {
            console.error('Error downloading PDF:', error);
            // You might want to show a toast notification here
        } finally {
            setIsDownloading(null);
        }
    };

    const handleDownloadPNG = async () => {
        try {
            setIsDownloading('png');
            await certificateService.downloadCertificatePNG(
                certificateData.pngDownloadUrl,
                certificateData.courseName
            );
        } catch (error) {
            console.error('Error downloading PNG:', error);
            // You might want to show a toast notification here
        } finally {
            setIsDownloading(null);
        }
    };

    const handleVerificationClick = () => {
        window.open(certificateData.verificationUrl, '_blank');
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-gray-900 rounded-2xl border border-gray-700 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-700">
                    <div>
                        <h2 className="text-2xl font-bold text-white">Your Certificate</h2>
                        <p className="text-gray-400">{certificateData.courseName}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-gray-800 rounded-lg"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6">
                    {/* Certificate Preview */}
                    <div className="mb-6">
                        <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                            <img
                                src={certificateData.pngDownloadUrl}
                                alt={`Certificate for ${certificateData.courseName}`}
                                className="w-full h-auto rounded-lg shadow-lg"
                                onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.src = '/placeholder-certificate.png'; // Fallback image
                                }}
                            />
                        </div>
                    </div>

                    {/* Certificate Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        <div className="bg-gray-800 rounded-lg p-4">
                            <h3 className="text-sm font-semibold text-gray-400 mb-2">Student Name</h3>
                            <p className="text-white font-medium">{certificateData.studentName}</p>
                        </div>
                        <div className="bg-gray-800 rounded-lg p-4">
                            <h3 className="text-sm font-semibold text-gray-400 mb-2">Course</h3>
                            <p className="text-white font-medium">{certificateData.courseName}</p>
                        </div>
                        <div className="bg-gray-800 rounded-lg p-4">
                            <h3 className="text-sm font-semibold text-gray-400 mb-2">Language</h3>
                            <p className="text-white font-medium capitalize">{certificateData.language}</p>
                        </div>
                        <div className="bg-gray-800 rounded-lg p-4">
                            <h3 className="text-sm font-semibold text-gray-400 mb-2">Issued Date</h3>
                            <p className="text-white font-medium">
                                {(() => {
                                    console.log('Certificate createdAt value:', certificateData.createdAt);
                                    console.log('Certificate createdAt type:', typeof certificateData.createdAt);
                                    const date = new Date(certificateData.createdAt);
                                    console.log('Parsed date:', date);
                                    console.log('Date is valid:', !isNaN(date.getTime()));
                                    return isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString();
                                })()}
                            </p>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row gap-3">
                        {/* Download PDF */}
                        <button
                            onClick={handleDownloadPDF}
                            disabled={isDownloading === 'pdf'}
                            className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-red-600/50 text-white font-semibold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                            {isDownloading === 'pdf' ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Download className="h-4 w-4" />
                            )}
                            Download PDF
                        </button>

                        {/* Download PNG */}
                        <button
                            onClick={handleDownloadPNG}
                            disabled={isDownloading === 'png'}
                            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white font-semibold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                            {isDownloading === 'png' ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Download className="h-4 w-4" />
                            )}
                            Download PNG
                        </button>

                        {/* Verify Certificate */}
                        <button
                            onClick={handleVerificationClick}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                            <ExternalLink className="h-4 w-4" />
                            Verify Certificate
                        </button>
                    </div>

                    {/* Certificate ID */}
                    <div className="mt-4 text-center">
                        <p className="text-xs text-gray-500">
                            Certificate ID: <span className="font-mono text-gray-400">{certificateData.certificateId}</span>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CertificateModal;
