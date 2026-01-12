import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { certificateService as certService } from '../services/certificateService';
import { certificateService, projectService } from '../services/firestoreService';
import { Certificate, Project, ProjectModule, UserProgress } from '../types/firestore';

interface VerificationData {
    certificate: Certificate;
    project: Project;
    userProgress: UserProgress[];
    modules: ProjectModule[];
}

const CertificateVerificationPage: React.FC = () => {
    const [searchParams] = useSearchParams();
    const [verificationData, setVerificationData] = useState<VerificationData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const verifyCertificate = async () => {
            try {
                const certificateId = searchParams.get('id');

                if (!certificateId) {
                    setError('Certificate ID is required');
                    setLoading(false);
                    return;
                }

                // Fetch certificate data
                const certificate = await certificateService.getCertificateById(certificateId);
                if (!certificate) {
                    setError('Certificate not found or invalid');
                    setLoading(false);
                    return;
                }

                // Fetch project data
                const project = await certificateService.getProject(certificate.projectId);
                if (!project) {
                    setError('Project not found');
                    setLoading(false);
                    return;
                }

                // Fetch user progress for the project
                const userProgress = await certificateService.getUserProgressForProject(
                    certificate.userId,
                    certificate.projectId
                );

                // Fetch project modules for progress display
                const modules = await projectService.getProjectModules(certificate.projectId, certificate.language);

                setVerificationData({
                    certificate,
                    project,
                    userProgress,
                    modules
                });
            } catch (err) {
                console.error('Error verifying certificate:', err);
                setError('Failed to verify certificate. Please try again.');
            } finally {
                setLoading(false);
            }
        };

        verifyCertificate();
    }, [searchParams]);

    const calculateModuleProgress = (moduleId: string) => {
        if (!verificationData) return { completed: 0, total: 0, percentage: 0 };

        const module = verificationData.modules.find(m => m.id === moduleId);
        if (!module) return { completed: 0, total: 0, percentage: 0 };

        const moduleProgress = verificationData.userProgress.filter(
            progress => progress.moduleRef.id === moduleId && progress.status === 'completed'
        );

        const total = module.lessons.length;
        const completed = moduleProgress.length;
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

        return { completed, total, percentage };
    };

    const calculateOverallProgress = () => {
        if (!verificationData) return { completed: 0, total: 0, percentage: 0 };

        const totalLessons = verificationData.modules.reduce((acc, module) => acc + module.lessons.length, 0);
        const completedLessons = verificationData.userProgress.filter(p => p.status === 'completed').length;
        const percentage = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

        return { completed: completedLessons, total: totalLessons, percentage };
    };

    const handleDownloadPDF = async () => {
        if (!verificationData?.certificate.pdfDownloadUrl) return;

        try {
            await certService.downloadCertificatePDF(
                verificationData.certificate.pdfDownloadUrl,
                verificationData.certificate.courseName
            );
        } catch (error) {
            console.error('Error downloading PDF:', error);
        }
    };

    const handleDownloadPNG = async () => {
        if (!verificationData?.certificate.pngDownloadUrl) return;

        try {
            await certService.downloadCertificatePNG(
                verificationData.certificate.pngDownloadUrl,
                verificationData.certificate.courseName
            );
        } catch (error) {
            console.error('Error downloading PNG:', error);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center">
                <div className="text-center">
                    <div className="relative">
                        <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-6"></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-8 h-8 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                        </div>
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Validating Certificate</h2>
                    <p className="text-gray-400">Please wait while we verify the certificate...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center">
                <div className="text-center max-w-md mx-auto px-6">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-4">Verification Failed</h2>
                    <p className="text-gray-400 mb-6">{error}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    if (!verificationData) {
        return null;
    }

    const { certificate, modules } = verificationData;
    const overallProgress = calculateOverallProgress();

    return (
        <div className="min-h-screen bg-gray-900 py-8 px-4">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">Certificate Verified</h1>
                    <p className="text-gray-400">This certificate is authentic and valid</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left Column: Certificate Preview + Download */}
                    <div className="space-y-6">
                        {/* Certificate Preview */}
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                            <h2 className="text-xl font-semibold text-white mb-4">Certificate Preview</h2>
                            {certificate.pngDownloadUrl ? (
                                <div className="relative">
                                    <img
                                        src={certificate.pngDownloadUrl}
                                        alt={`Certificate for ${certificate.courseName}`}
                                        className="w-full rounded-lg shadow-lg"
                                        onError={(e) => {
                                            const target = e.target as HTMLImageElement;
                                            target.src = '/placeholder-certificate.png';
                                        }}
                                    />
                                    <div className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded text-sm font-medium">
                                        ✓ Verified
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-gray-700 rounded-lg p-8 text-center">
                                    <p className="text-gray-400">Certificate image not available</p>
                                </div>
                            )}
                        </div>

                        {/* Download Options */}
                        {(certificate.pdfDownloadUrl || certificate.pngDownloadUrl) && (
                            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                                <h3 className="text-lg font-semibold text-white mb-4">Download Certificate</h3>
                                <div className="space-y-3">
                                    {certificate.pdfDownloadUrl && (
                                        <button
                                            onClick={handleDownloadPDF}
                                            className="flex items-center justify-center w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                                        >
                                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                            Download PDF
                                        </button>
                                    )}
                                    {certificate.pngDownloadUrl && (
                                        <button
                                            onClick={handleDownloadPNG}
                                            className="flex items-center justify-center w-full bg-gray-600 hover:bg-gray-700 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                                        >
                                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                            Download PNG
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Column: Certificate Details + Progress */}
                    <div className="space-y-6">
                        {/* Certificate Details */}
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                            <h2 className="text-xl font-semibold text-white mb-4">Certificate Details</h2>
                            <div className="space-y-3">
                                <div className="flex justify-between">
                                    <span className="text-gray-400">Student:</span>
                                    <span className="text-white font-medium">{certificate.studentName}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-400">Course:</span>
                                    <span className="text-white font-medium">{certificate.courseName}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-400">Language:</span>
                                    <span className="text-white font-medium capitalize">{certificate.language}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-400">Issued:</span>
                                    <span className="text-white font-medium">
                                        {certificate.createdAt.toLocaleDateString()}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-400">Certificate ID:</span>
                                    <span className="text-white font-mono text-sm">{certificate.id}</span>
                                </div>
                            </div>
                        </div>

                        {/* Overall Progress */}
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                            <h3 className="text-lg font-semibold text-white mb-4">Learning Progress</h3>
                            <div className="mb-4">
                                <div className="flex justify-between text-sm mb-2">
                                    <span className="text-gray-400">Overall Progress</span>
                                    <span className="text-white font-medium">{overallProgress.percentage}%</span>
                                </div>
                                <div className="w-full bg-gray-700 rounded-full h-2">
                                    <div
                                        className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-500"
                                        style={{ width: `${overallProgress.percentage}%` }}
                                    ></div>
                                </div>
                                <div className="flex justify-between text-xs mt-2">
                                    <span className="text-gray-400">{overallProgress.completed} lessons completed</span>
                                    <span className="text-gray-400">{overallProgress.total} total lessons</span>
                                </div>
                            </div>
                        </div>

                        {/* Module-by-Module Progress */}
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                            <h3 className="text-lg font-semibold text-white mb-4">Module Progress</h3>
                            <div className="space-y-4">
                                {modules.map((module) => {
                                    const progress = calculateModuleProgress(module.id);
                                    return (
                                        <div key={module.id} className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <h4 className="text-white font-medium">{module.title}</h4>
                                                <span className="text-gray-400 text-sm">{progress.percentage}%</span>
                                            </div>
                                            <div className="w-full bg-gray-700 rounded-full h-1.5">
                                                <div
                                                    className="bg-gradient-to-r from-blue-500 to-green-500 h-1.5 rounded-full transition-all duration-500"
                                                    style={{ width: `${progress.percentage}%` }}
                                                ></div>
                                            </div>
                                            <div className="flex justify-between text-xs text-gray-400">
                                                <span>{progress.completed} of {progress.total} lessons</span>
                                                <span>{module.lessons.length} total lessons</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="text-center mt-8">
                    <p className="text-gray-400 text-sm">
                        This certificate was issued by SeniorCoderz and can be verified at any time using this URL.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default CertificateVerificationPage;
