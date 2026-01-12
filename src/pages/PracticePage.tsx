import { DocumentSnapshot } from 'firebase/firestore';
import { Code, Search, Sparkles, X } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../components/common/LoadingSpinner';
import SubscriptionBanner from '../components/common/SubscriptionBanner';
import { CLOUD_FUNCTIONS } from '../config/cloudFunctions';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useSubscription } from '../hooks/useSubscription';
import { exerciseService } from '../services/firestoreService';
import { Exercise } from '../types/firestore';

const PracticePage: React.FC = () => {
    const { isDarkMode } = useTheme();
    const { currentUser } = useAuth();
    const navigate = useNavigate();
    const { hasActiveSubscription, isLoading: subscriptionLoading } = useSubscription();
    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [filteredExercises, setFilteredExercises] = useState<Exercise[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [showGenerateModal, setShowGenerateModal] = useState(false);
    const [selectedTopic, setSelectedTopic] = useState('');
    const [selectedDifficulty, setSelectedDifficulty] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
    const observerTarget = useRef<HTMLDivElement>(null);

    // Creative loading messages
    const loadingMessages = [
        "Assessing the topic...",
        "Creating a realistic and exciting scenario...",
        "Adding problems to the scenario...",
        "Crafting mission objectives...",
        "Designing test cases...",
        "Polishing the exercise...",
        "Almost there..."
    ];

    // Load initial exercises
    const loadExercises = async (isInitial = true) => {
        try {
            if (isInitial) {
                setLoading(true);
            } else {
                setLoadingMore(true);
            }

            const { exercises: newExercises, lastDoc: newLastDoc } = await exerciseService.getExercises(
                24,
                isInitial ? undefined : lastDoc || undefined
            );

            if (newExercises.length < 24) {
                setHasMore(false);
            }

            setExercises((prev) => isInitial ? newExercises : [...prev, ...newExercises]);
            setLastDoc(newLastDoc);
        } catch (error) {
            console.error('Error loading exercises:', error);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    useEffect(() => {
        loadExercises(true);
    }, []);

    // Filter exercises based on search term
    useEffect(() => {
        if (!searchTerm.trim()) {
            setFilteredExercises(exercises);
            return;
        }

        const searchLower = searchTerm.toLowerCase();
        const filtered = exercises.filter(
            (exercise) =>
                exercise.title.toLowerCase().includes(searchLower) ||
                exercise.language.toLowerCase().includes(searchLower) ||
                exercise.difficulty.toLowerCase().includes(searchLower) ||
                exercise.topic.toLowerCase().includes(searchLower)
        );
        setFilteredExercises(filtered);
    }, [searchTerm, exercises]);

    // Infinite scroll observer
    const handleObserver = useCallback(
        (entries: IntersectionObserverEntry[]) => {
            const [target] = entries;
            if (target.isIntersecting && hasMore && !loadingMore && !loading) {
                loadExercises(false);
            }
        },
        [hasMore, loadingMore, loading, lastDoc]
    );

    useEffect(() => {
        const element = observerTarget.current;
        const option = { threshold: 0 };

        const observer = new IntersectionObserver(handleObserver, option);
        if (element) observer.observe(element);

        return () => {
            if (element) observer.unobserve(element);
        };
    }, [handleObserver]);

    // Rotate loading messages every 3 seconds
    useEffect(() => {
        if (!isGenerating) {
            setLoadingMessageIndex(0);
            return;
        }

        const interval = setInterval(() => {
            setLoadingMessageIndex((prevIndex) => {
                if (prevIndex < loadingMessages.length - 1) {
                    return prevIndex + 1;
                }
                return prevIndex;
            });
        }, 4000);

        return () => clearInterval(interval);
    }, [isGenerating, loadingMessages.length]);

    // Handle generate exercise
    const handleGenerateExercise = async () => {
        if (!selectedTopic || !selectedDifficulty) {
            alert('Please select both topic and difficulty level');
            return;
        }

        if (!currentUser) {
            alert('Please sign in to generate exercises');
            return;
        }

        setIsGenerating(true);
        setLoadingMessageIndex(0);

        try {
            const payload = {
                topic: selectedTopic,
                difficulty: selectedDifficulty,
                language: 'python',
                userId: currentUser.uid
            };

            const response = await fetch(CLOUD_FUNCTIONS.GENERATE_SCENARIO_EXERCISE, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (result.success && result.data && result.data.exerciseId) {
                // Navigate to the generated exercise page
                navigate(`/practice/${result.data.exerciseId}`);
            } else {
                throw new Error(result.message || 'Failed to generate exercise');
            }
        } catch (error) {
            console.error('Error generating exercise:', error);
            alert('Failed to generate exercise. Please try again.');
            setIsGenerating(false);
        }
    };

    const getDifficultyColor = (difficulty: string) => {
        switch (difficulty.toLowerCase()) {
            case 'easy':
                return isDarkMode ? 'text-green-400 bg-green-500/10' : 'text-green-600 bg-green-50';
            case 'medium':
                return isDarkMode ? 'text-yellow-400 bg-yellow-500/10' : 'text-yellow-600 bg-yellow-50';
            case 'hard':
                return isDarkMode ? 'text-red-400 bg-red-500/10' : 'text-red-600 bg-red-50';
            default:
                return isDarkMode ? 'text-gray-400 bg-gray-500/10' : 'text-gray-600 bg-gray-50';
        }
    };

    if (loading) {
        return (
            <div className={`min-h-screen pt-16 flex items-center justify-center ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <LoadingSpinner size="lg" text="Loading exercises..." />
            </div>
        );
    }

    return (
        <div className={`min-h-screen pt-16 ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Subscription Banner */}
                {!hasActiveSubscription && !subscriptionLoading && (
                    <SubscriptionBanner
                        className="mb-16"
                        title="Unlock Unlimited Practice"
                        description="Subscribe now to access unlimited practice exercises, custom exercise generation, and premium learning features."
                    />
                )}

                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center space-x-3 mb-2">
                        <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-cyan-500/20' : 'bg-cyan-100'}`}>
                            <Code className={`h-6 w-6 ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}`} />
                        </div>
                        <h1 className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            Practice
                        </h1>
                    </div>
                    <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                        Practice unlimited exercises based on the basic concepts you've learned
                    </p>
                </div>

                {/* Generate Exercise Section - Prominent */}
                <div className={`mb-8 rounded-2xl p-8 relative overflow-hidden ${isDarkMode
                    ? 'bg-gradient-to-br from-cyan-900/30 via-blue-900/30 to-purple-900/30 border border-cyan-500/20'
                    : 'bg-gradient-to-br from-cyan-50 via-blue-50 to-purple-50 border border-cyan-200'
                    }`}>
                    {/* Decorative background elements */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-cyan-500/10 to-transparent rounded-full blur-3xl"></div>
                    <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-purple-500/10 to-transparent rounded-full blur-3xl"></div>

                    <div className="relative z-10 text-center max-w-3xl mx-auto">
                        <div className="flex justify-center mb-4">
                            <div className={`p-4 rounded-2xl ${isDarkMode
                                ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/20'
                                : 'bg-gradient-to-br from-cyan-100 to-blue-100'
                                }`}>
                                <Sparkles className={`h-10 w-10 ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'
                                    }`} />
                            </div>
                        </div>

                        <h2 className={`text-3xl font-bold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'
                            }`}>
                            Generate Custom Exercise
                        </h2>

                        <p className={`text-lg mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                            }`}>
                            Create personalized coding exercises tailored to your learning needs. Choose your topic and difficulty to get started!
                        </p>

                        <button
                            onClick={() => setShowGenerateModal(true)}
                            className={`inline-flex items-center px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl ${isDarkMode
                                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white'
                                : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white'
                                }`}
                        >
                            <Sparkles className="h-5 w-5 mr-2" />
                            Generate New Exercise
                        </button>

                        <p className={`text-sm mt-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                            }`}>
                            ✨ AI-powered • 🎯 Customizable • ⚡ Instant
                        </p>
                    </div>
                </div>

                {/* Divider with text */}
                <div className="relative mb-8">
                    <div className="absolute inset-0 flex items-center">
                        <div className={`w-full border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-300'}`}></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className={`px-4 ${isDarkMode ? 'bg-gray-900 text-gray-400' : 'bg-gray-50 text-gray-600'}`}>
                            Or practice from existing exercises
                        </span>
                    </div>
                </div>

                {/* Search Bar */}
                <div className="mb-6">
                    <div className="relative">
                        <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                            }`} />
                        <input
                            type="text"
                            placeholder="Search by title, language, difficulty, or topic..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className={`w-full pl-10 pr-10 py-3 rounded-lg border transition-colors ${isDarkMode
                                ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-400 focus:border-cyan-500'
                                : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 focus:border-blue-500'
                                } focus:outline-none focus:ring-2 ${isDarkMode ? 'focus:ring-cyan-500/20' : 'focus:ring-blue-500/20'
                                }`}
                        />
                        {searchTerm && (
                            <button
                                onClick={() => setSearchTerm('')}
                                className={`absolute right-3 top-1/2 transform -translate-y-1/2 p-1 rounded-full transition-colors ${isDarkMode
                                    ? 'hover:bg-gray-700 text-gray-400 hover:text-white'
                                    : 'hover:bg-gray-100 text-gray-500 hover:text-gray-900'
                                    }`}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Results count */}
                {searchTerm && (
                    <div className={`mb-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                        Found {filteredExercises.length} exercise{filteredExercises.length !== 1 ? 's' : ''}
                    </div>
                )}

                {/* Exercise Cards Grid */}
                {filteredExercises.length === 0 ? (
                    <div className={`text-center py-20 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                        <Code className={`h-16 w-16 mx-auto mb-4 ${isDarkMode ? 'text-gray-600' : 'text-gray-400'}`} />
                        <p className="text-xl">No exercises found</p>
                        <p className="text-sm mt-2">Try adjusting your search terms</p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            {filteredExercises.map((exercise) => (
                                <ExerciseCard
                                    key={exercise.id}
                                    exercise={exercise}
                                    isDarkMode={isDarkMode}
                                    getDifficultyColor={getDifficultyColor}
                                />
                            ))}
                        </div>

                        {/* Loading more indicator */}
                        {loadingMore && (
                            <div className="flex justify-center mt-8">
                                <LoadingSpinner size="md" text="Loading more exercises..." />
                            </div>
                        )}

                        {/* Infinite scroll trigger */}
                        {hasMore && !loadingMore && <div ref={observerTarget} className="h-10" />}

                        {/* End of results */}
                        {!hasMore && filteredExercises.length > 0 && !searchTerm && (
                            <div className={`text-center py-8 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                                <p>You've reached the end of the list</p>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Generate Exercise Modal */}
            {showGenerateModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className={`backdrop-blur-sm rounded-xl border max-w-md w-full ${isDarkMode
                        ? 'bg-gray-800/95 border-white/10'
                        : 'bg-white/95 border-gray-200'
                        }`}>
                        {isGenerating ? (
                            // Loading State
                            <div className="p-12">
                                <div className="text-center">
                                    {/* Animated Icon */}
                                    <div className="flex justify-center mb-6">
                                        <div className="relative">
                                            <div className={`p-6 rounded-full ${isDarkMode
                                                ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/20'
                                                : 'bg-gradient-to-br from-cyan-100 to-blue-100'
                                                }`}>
                                                <Sparkles className={`h-12 w-12 ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'
                                                    } animate-pulse`} />
                                            </div>
                                            <div className="absolute inset-0 animate-ping opacity-20">
                                                <div className={`p-6 rounded-full ${isDarkMode
                                                    ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/20'
                                                    : 'bg-gradient-to-br from-cyan-100 to-blue-100'
                                                    }`}>
                                                    <Sparkles className="h-12 w-12" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Loading Message */}
                                    <h3 className={`text-2xl font-bold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'
                                        }`}>
                                        Generating Your Exercise
                                    </h3>

                                    <p className={`text-lg mb-6 min-h-[2rem] transition-all duration-500 ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'
                                        }`}>
                                        {loadingMessages[loadingMessageIndex]}
                                    </p>

                                    {/* Progress Dots */}
                                    <div className="flex justify-center space-x-2">
                                        {[0, 1, 2].map((i) => (
                                            <div
                                                key={i}
                                                className={`w-2 h-2 rounded-full ${isDarkMode ? 'bg-cyan-400' : 'bg-cyan-600'
                                                    }`}
                                                style={{
                                                    animation: `bounce 1.4s ease-in-out ${i * 0.2}s infinite`
                                                }}
                                            />
                                        ))}
                                    </div>

                                    <p className={`text-sm mt-6 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                                        }`}>
                                        This may take a moment...
                                    </p>
                                </div>
                            </div>
                        ) : (
                            // Form State
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center space-x-3">
                                        <div className={`p-2 rounded-lg ${isDarkMode
                                            ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/20'
                                            : 'bg-gradient-to-br from-cyan-100 to-blue-100'
                                            }`}>
                                            <Sparkles className={`h-5 w-5 ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'
                                                }`} />
                                        </div>
                                        <h3 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'
                                            }`}>
                                            Generate Exercise
                                        </h3>
                                    </div>
                                    <button
                                        onClick={() => {
                                            setShowGenerateModal(false);
                                            setSelectedTopic('');
                                            setSelectedDifficulty('');
                                        }}
                                        className={`transition-colors ${isDarkMode
                                            ? 'text-gray-400 hover:text-white'
                                            : 'text-gray-500 hover:text-gray-700'
                                            }`}
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                <p className={`mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                    Select a topic and difficulty level to generate a personalized coding exercise
                                </p>

                                {/* Topic Selection */}
                                <div className="mb-4">
                                    <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                                        }`}>
                                        Topic <span className="text-red-400">*</span>
                                    </label>
                                    <select
                                        value={selectedTopic}
                                        onChange={(e) => setSelectedTopic(e.target.value)}
                                        className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 ${isDarkMode
                                            ? 'bg-gray-700 border-gray-600 text-white focus:ring-cyan-500'
                                            : 'bg-white border-gray-300 text-gray-900 focus:ring-blue-500'
                                            }`}
                                    >
                                        <option value="">Select a topic...</option>
                                        <option value="Random">🎲 Random (Surprise me!)</option>
                                        <option value="Printing Values">Printing Values</option>
                                        <option value="Variables & Data Types">Variables & Data Types</option>
                                        <option value="Lists & Dictionaries">Lists & Dictionaries</option>
                                        <option value="Conditions (Control Flow)">Conditions (Control Flow)</option>
                                        <option value="Loops">Loops</option>
                                        <option value="Functions">Functions</option>
                                    </select>
                                </div>

                                {/* Difficulty Selection */}
                                <div className="mb-6">
                                    <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                                        }`}>
                                        Difficulty Level <span className="text-red-400">*</span>
                                    </label>
                                    <div className="grid grid-cols-3 gap-3">
                                        {['Easy', 'Medium', 'Hard'].map((level) => (
                                            <button
                                                key={level}
                                                onClick={() => setSelectedDifficulty(level)}
                                                className={`p-3 rounded-lg border-2 transition-all duration-200 font-medium ${selectedDifficulty === level
                                                    ? level === 'Easy'
                                                        ? 'border-green-500 bg-green-500/20 text-green-400'
                                                        : level === 'Medium'
                                                            ? 'border-yellow-500 bg-yellow-500/20 text-yellow-400'
                                                            : 'border-red-500 bg-red-500/20 text-red-400'
                                                    : isDarkMode
                                                        ? 'border-gray-600 bg-gray-700/50 text-gray-300 hover:border-gray-500'
                                                        : 'border-gray-300 bg-gray-50 text-gray-700 hover:border-gray-400'
                                                    }`}
                                            >
                                                {level}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex space-x-3">
                                    <button
                                        onClick={() => {
                                            setShowGenerateModal(false);
                                            setSelectedTopic('');
                                            setSelectedDifficulty('');
                                        }}
                                        className={`flex-1 px-4 py-3 rounded-lg transition-colors font-medium ${isDarkMode
                                            ? 'bg-gray-700 hover:bg-gray-600 text-white'
                                            : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                                            }`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleGenerateExercise}
                                        disabled={!selectedTopic || !selectedDifficulty}
                                        className={`flex-1 px-4 py-3 rounded-lg transition-all duration-200 font-medium flex items-center justify-center ${isDarkMode
                                            ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 disabled:from-gray-600 disabled:to-gray-700'
                                            : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500'
                                            } text-white disabled:cursor-not-allowed disabled:opacity-50`}
                                    >
                                        <Sparkles className="h-4 w-4 mr-2" />
                                        Generate
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

// Exercise Card Component
interface ExerciseCardProps {
    exercise: Exercise;
    isDarkMode: boolean;
    getDifficultyColor: (difficulty: string) => string;
}

const ExerciseCard: React.FC<ExerciseCardProps> = ({ exercise, isDarkMode, getDifficultyColor }) => {
    const navigate = useNavigate();

    const handlePractice = () => {
        navigate(`/practice/${exercise.id}`);
    };

    return (
        <div
            className={`rounded-lg border transition-all duration-200 hover:shadow-lg flex flex-col ${isDarkMode
                ? 'bg-gray-800 border-gray-700 hover:border-cyan-500/50'
                : 'bg-white border-gray-200 hover:border-blue-500/50'
                }`}
        >
            {/* Card Header */}
            <div className="p-4 flex-grow">
                <h3 className={`font-semibold mb-2 line-clamp-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                    {exercise.title}
                </h3>
                <p className={`text-sm mb-3 line-clamp-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                    {exercise.description}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-2 mb-3">
                    <span
                        className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getDifficultyColor(
                            exercise.difficulty
                        )}`}
                    >
                        {exercise.difficulty}
                    </span>
                    <span
                        className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${isDarkMode
                            ? 'text-blue-400 bg-blue-500/10'
                            : 'text-blue-600 bg-blue-50'
                            }`}
                    >
                        {exercise.language}
                    </span>
                </div>

                {/* Topic */}
                <div className={`text-xs ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                    Topic: {exercise.topic}
                </div>
            </div>

            {/* Card Footer */}
            <div className="p-4 pt-0">
                <button
                    onClick={handlePractice}
                    className={`w-full py-2 px-4 rounded-lg font-medium text-sm transition-all duration-200 ${isDarkMode
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white'
                        : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white'
                        }`}
                >
                    Practice
                </button>
            </div>
        </div>
    );
};

export default PracticePage;
