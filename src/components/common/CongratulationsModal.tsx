import { Loader2, Trophy, X } from 'lucide-react';
import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import StarRating from './StarRating';

interface CongratulationsModalProps {
    isOpen: boolean;
    onClose: () => void;
    congratulationMessage: string;
    onViewCertificate: () => void;
    isGeneratingCertificate?: boolean;
    certificateData?: any;
    onRatingSubmit?: (rating: number, feedback?: string) => void;
    onStarRatingChange?: (rating: number) => void;
    isSubmittingRating?: boolean;
}

const CongratulationsModal: React.FC<CongratulationsModalProps> = ({
    isOpen,
    onClose,
    congratulationMessage,
    onViewCertificate,
    isGeneratingCertificate = false,
    certificateData,
    onRatingSubmit,
    onStarRatingChange,
    isSubmittingRating = false,
}) => {
    const [rating, setRating] = useState(0);
    const [feedback, setFeedback] = useState('');
    const [hasRated, setHasRated] = useState(false);

    if (!isOpen) return null;

    const handleRatingSubmit = () => {
        if (onRatingSubmit && rating > 0) {
            onRatingSubmit(rating, feedback.trim() || undefined);
            setHasRated(true);
        }
    };

    const handleRatingChange = (newRating: number) => {
        setRating(newRating);
        // Call the star rating change handler to update progress document immediately
        if (onStarRatingChange) {
            onStarRatingChange(newRating);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-gray-900 rounded-2xl border border-gray-700 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-700">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                            <Trophy className="h-6 w-6 text-white" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white">Congratulations! 🎉</h2>
                            <p className="text-gray-400">Project Completed Successfully</p>
                        </div>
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
                    {/* Congratulation Message */}
                    <div className="prose prose-invert max-w-none">
                        <ReactMarkdown
                            components={{
                                h1: ({ children }) => (
                                    <h1 className="text-2xl font-bold text-white mb-4">{children}</h1>
                                ),
                                h2: ({ children }) => (
                                    <h2 className="text-xl font-semibold text-white mb-3">{children}</h2>
                                ),
                                h3: ({ children }) => (
                                    <h3 className="text-lg font-semibold text-white mb-2">{children}</h3>
                                ),
                                p: ({ children }) => (
                                    <p className="text-gray-300 mb-4 leading-relaxed">{children}</p>
                                ),
                                ul: ({ children }) => (
                                    <ul className="list-disc list-inside text-gray-300 mb-4 space-y-1">{children}</ul>
                                ),
                                ol: ({ children }) => (
                                    <ol className="list-decimal list-inside text-gray-300 mb-4 space-y-1">{children}</ol>
                                ),
                                li: ({ children }) => (
                                    <li className="text-gray-300">{children}</li>
                                ),
                                strong: ({ children }) => (
                                    <strong className="font-semibold text-white">{children}</strong>
                                ),
                                em: ({ children }) => (
                                    <em className="italic text-gray-200">{children}</em>
                                ),
                                code: ({ children }) => (
                                    <code className="bg-gray-800 text-green-400 px-2 py-1 rounded text-sm font-mono">
                                        {children}
                                    </code>
                                ),
                                blockquote: ({ children }) => (
                                    <blockquote className="border-l-4 border-yellow-400 pl-4 italic text-gray-300 my-4">
                                        {children}
                                    </blockquote>
                                ),
                            }}
                        >
                            {congratulationMessage}
                        </ReactMarkdown>
                    </div>

                    {/* Rating Section */}
                    {onRatingSubmit && !hasRated && (
                        <div className="mt-8 pt-6 border-t border-gray-700">
                            <div className="text-center mb-6">
                                <h3 className="text-lg font-semibold text-white mb-2">
                                    How was this lesson?
                                </h3>
                                <p className="text-gray-400 text-sm">
                                    Your feedback helps us improve our content
                                </p>
                            </div>

                            {/* Star Rating */}
                            <div className="flex justify-center mb-6">
                                <StarRating
                                    rating={rating}
                                    onRatingChange={handleRatingChange}
                                    size="lg"
                                    interactive={true}
                                />
                            </div>

                            {/* Feedback Text Area - Show only for 3 stars or less */}
                            {rating > 0 && rating <= 3 && (
                                <div className="mb-6">
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        How can we improve this lesson?
                                    </label>
                                    <textarea
                                        value={feedback}
                                        onChange={(e) => setFeedback(e.target.value)}
                                        placeholder="Share your thoughts on how we can make this lesson better..."
                                        className="w-full p-3 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent resize-none"
                                        rows={3}
                                    />
                                </div>
                            )}

                            {/* Submit Rating Button */}
                            <button
                                onClick={handleRatingSubmit}
                                disabled={rating === 0 || isSubmittingRating}
                                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 disabled:from-gray-500 disabled:to-gray-600 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-all duration-300 transform hover:scale-105 disabled:hover:scale-100 flex items-center justify-center gap-3 shadow-lg hover:shadow-xl disabled:shadow-none"
                            >
                                {isSubmittingRating ? (
                                    <>
                                        <Loader2 className="h-5 w-5 animate-spin" />
                                        Submitting...
                                    </>
                                ) : (
                                    'Submit Rating'
                                )}
                            </button>
                        </div>
                    )}

                    {/* Thank you message after rating */}
                    {hasRated && (
                        <div className="mt-8 pt-6 border-t border-gray-700">
                            <div className="text-center">
                                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Trophy className="h-6 w-6 text-white" />
                                </div>
                                <h3 className="text-lg font-semibold text-white mb-2">
                                    Thank you for your feedback!
                                </h3>
                                <p className="text-gray-400 text-sm">
                                    Your rating helps us improve our lessons.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Certificate Button */}
                    <div className="mt-8 pt-6 border-t border-gray-700">
                        {isGeneratingCertificate ? (
                            <div className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-semibold py-4 px-6 rounded-xl flex items-center justify-center gap-3 shadow-lg">
                                <Loader2 className="h-6 w-6 animate-spin" />
                                Generating Certificate...
                            </div>
                        ) : (
                            <button
                                onClick={onViewCertificate}
                                disabled={!certificateData}
                                className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 disabled:from-gray-500 disabled:to-gray-600 disabled:cursor-not-allowed text-white font-semibold py-4 px-6 rounded-xl transition-all duration-300 transform hover:scale-105 disabled:hover:scale-100 flex items-center justify-center gap-3 shadow-lg hover:shadow-xl disabled:shadow-none"
                            >
                                <Trophy className="h-6 w-6" />
                                {certificateData ? 'View Certificate' : 'Certificate Not Available'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CongratulationsModal;
