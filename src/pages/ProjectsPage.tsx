import { doc } from 'firebase/firestore';
import { Award, BookOpen, CheckCircle, Clock, Code, Crown, Loader2, Lock, Play, Star, Trophy, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SubscriptionBanner from '../components/common/SubscriptionBanner';
import { db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { useSubscription } from '../hooks/useSubscription';
import { feedbackService, projectService } from '../services/firestoreService';
import { Project, ProjectModule } from '../types/firestore';

const ProjectsPage: React.FC = () => {
    const [project, setProject] = useState<Project | null>(null);
    const [modules, setModules] = useState<ProjectModule[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
    const [attemptedLessons, setAttemptedLessons] = useState<Set<string>>(new Set());
    const [currentModuleIndex, setCurrentModuleIndex] = useState(0);
    const [feedback, setFeedback] = useState('');
    const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const { isDarkMode } = useTheme();
    const { showToast } = useToast();
    const { hasActiveSubscription, isLoading: subscriptionLoading, forceRefresh } = useSubscription();

    // Load user progress for the project (without attempts - only need completion status)
    const loadUserProgress = async (projectId: string) => {
        if (!currentUser) return { completedSet: new Set(), attemptedSet: new Set(), currentModule: 0, currentLesson: 0 };

        try {
            const projectRef = doc(db, 'projects', projectId);
            const progressData = await projectService.getUserProgressForProject(currentUser.uid, projectRef);

            // Create maps for easy lookup
            const completedSet = new Set<string>();
            const attemptedSet = new Set<string>();
            let currentModule = 0;
            let currentLesson = 0;

            // Process progress data without loading attempts
            for (const progress of progressData) {
                const lessonKey = `${progress.moduleRef.id}_${progress.lessonRef.id}`;

                // Mark as attempted if there's any progress data
                attemptedSet.add(lessonKey);

                // Mark as completed if status is 'completed'
                if (progress.status === 'completed') {
                    completedSet.add(lessonKey);
                }
            }

            // Find current module based on progress
            for (let moduleIndex = 0; moduleIndex < modules.length; moduleIndex++) {
                const module = modules[moduleIndex];
                const firstLessonKey = `${module.id}_${module.lessons[0].id}`;

                if (!completedSet.has(firstLessonKey)) {
                    currentModule = moduleIndex;
                    break;
                }
            }

            setCompletedLessons(completedSet);
            setAttemptedLessons(attemptedSet);
            setCurrentModuleIndex(currentModule);

            return { completedSet, attemptedSet, currentModule, currentLesson };
        } catch (error) {
            console.error('Failed to load user progress:', error);
            return { completedSet: new Set(), attemptedSet: new Set(), currentModule: 0, currentLesson: 0 };
        }
    };

    useEffect(() => {
        const fetchProjectData = async () => {
            try {
                setLoading(true);

                // Force refresh subscription status first
                console.log('Projects page - force refreshing subscription status');
                await forceRefresh();

                // Get the first (and only) project
                const projectsData = await projectService.getAllProjects();
                if (projectsData.length > 0) {
                    const projectData = projectsData[0];
                    setProject(projectData);

                    // Get modules for the project (already sorted by number field)
                    const language = projectData.languages[0] || 'python';
                    const modulesData = await projectService.getProjectModules(projectData.id, language);

                    setModules(modulesData);

                    // Load user progress after modules are set
                    await loadUserProgress(projectData.id);
                } else {
                    setError('No project found');
                }
            } catch (err) {
                console.error('Error fetching project data:', err);
                setError('Failed to load project. Please try again later.');
            } finally {
                setLoading(false);
            }
        };

        fetchProjectData();
    }, [forceRefresh]);

    const handleStartProject = async () => {
        if (!project || modules.length === 0) return;

        try {
            const language = project.languages[0] || 'python';
            const firstModule = modules[0];
            const firstLesson = firstModule.lessons[0];
            navigate(`/projects/${project.id}/${language}/${firstModule.slug}/${firstLesson.slug}`);
        } catch (error) {
            console.error('Error starting project:', error);
        }
    };

    const handleFeedbackSubmit = async () => {
        if (!feedback.trim() || !currentUser || isSubmittingFeedback) return;

        setIsSubmittingFeedback(true);

        try {
            // Gather browser and user metadata
            const metadata = {
                userAgent: navigator.userAgent,
                platform: navigator.platform,
                language: navigator.language,
                screenResolution: `${window.screen.width}x${window.screen.height}`,
                viewport: `${window.innerWidth}x${window.innerHeight}`,
                currentPath: window.location.pathname,
                currentUrl: window.location.href,
                projectId: project?.id || null,
                projectTitle: project?.title || null,
                completedLessonsCount: completedLessons.size,
                totalLessons,
                progressPercentage: totalLessons > 0 ? Math.round((completedLessons.size / totalLessons) * 100) : 0,
                hasActiveSubscription,
            };

            // Submit feedback using feedbackService
            await feedbackService.submitFeedback(
                currentUser.uid,
                currentUser.email,
                currentUser.displayName,
                feedback.trim(),
                metadata
            );

            // Clear textarea
            setFeedback('');

            // Show success toast notification
            showToast('Feedback submitted successfully! Thank you for your input.', 'success');

            console.log('Feedback submitted successfully');
        } catch (error) {
            console.error('Error submitting feedback:', error);
            showToast('Failed to submit feedback. Please try again.', 'error');
        } finally {
            setIsSubmittingFeedback(false);
        }
    };

    // Get the next lesson to continue or start
    const getNextLesson = () => {
        if (!modules.length) return null;

        // If user has attempted lessons, find the next incomplete lesson
        if (attemptedLessons.size > 0) {
            for (let moduleIndex = 0; moduleIndex < modules.length; moduleIndex++) {
                const module = modules[moduleIndex];
                for (let lessonIndex = 0; lessonIndex < module.lessons.length; lessonIndex++) {
                    const lesson = module.lessons[lessonIndex];
                    const lessonKey = `${module.id}_${lesson.id}`;

                    if (!completedLessons.has(lessonKey)) {
                        return {
                            moduleIndex,
                            lessonIndex,
                            module,
                            lesson
                        };
                    }
                }
            }
        }

        // If no attempts, return the first lesson
        return {
            moduleIndex: 0,
            lessonIndex: 0,
            module: modules[0],
            lesson: modules[0].lessons[0]
        };
    };

    // Handle continuing to next lesson
    const handleContinueLesson = async () => {
        const nextLesson = getNextLesson();
        if (!nextLesson || !project) return;

        try {
            const language = project.languages[0] || 'python';
            navigate(`/projects/${project.id}/${language}/${nextLesson.module.id}/${nextLesson.lesson.id}`);
        } catch (error) {
            console.error('Error continuing lesson:', error);
        }
    };

    // Check if user has attempted any lessons
    const hasAttemptedLessons = attemptedLessons.size > 0;

    // Check if a module is locked (previous module must be completed OR subscription required)
    const isModuleLocked = (moduleIndex: number): boolean => {
        // First module is never locked
        if (moduleIndex === 0) {
            return false;
        }

        // If user doesn't have active subscription, lock all modules except the first one
        if (!hasActiveSubscription) {
            return true;
        }

        // Check if all lessons in the previous module are completed
        const previousModule = modules[moduleIndex - 1];
        if (!previousModule) return false;

        for (const lesson of previousModule.lessons) {
            const lessonKey = `${previousModule.id}_${lesson.id}`;
            if (!completedLessons.has(lessonKey)) {
                return true; // Module is locked if any lesson in previous module is not completed
            }
        }

        return false; // Module is unlocked if all previous lessons are completed
    };

    // Check if a module is fully completed
    const isModuleCompleted = (moduleIndex: number): boolean => {
        const module = modules[moduleIndex];
        if (!module) return false;

        for (const lesson of module.lessons) {
            const lessonKey = `${module.id}_${lesson.id}`;
            if (!completedLessons.has(lessonKey)) {
                return false; // Module is not completed if any lesson is not completed
            }
        }

        return true; // Module is completed if all lessons are completed
    };

    // Check if a lesson is completed
    const isLessonCompleted = (moduleIndex: number, lessonIndex: number): boolean => {
        const module = modules[moduleIndex];
        if (!module || !module.lessons[lessonIndex]) return false;

        const lesson = module.lessons[lessonIndex];
        const lessonKey = `${module.id}_${lesson.id}`;
        return completedLessons.has(lessonKey);
    };

    // Calculate total stats
    const totalLessons = modules.reduce((total, module) => total + module.lessons.length, 0);
    // const estimatedDuration = Math.ceil(totalLessons * 0.5); // 30 minutes per lesson
    const estimatedDuration = 12;

    // Loading State
    if (loading) {
        return (
            <div className={`min-h-screen flex items-center justify-center ${isDarkMode
                ? 'bg-gray-900 text-white'
                : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900'
                }`}>
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400 mx-auto mb-4"></div>
                    <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Loading your learning journey...</p>
                </div>
            </div>
        );
    }

    // Error State
    if (error || !project) {
        return (
            <div className={`min-h-screen flex items-center justify-center ${isDarkMode
                ? 'bg-gray-900 text-white'
                : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900'
                }`}>
                <div className="text-center max-w-md mx-auto p-6">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${isDarkMode ? 'bg-red-500/20' : 'bg-red-100'
                        }`}>
                        <Code className={`h-8 w-8 ${isDarkMode ? 'text-red-400' : 'text-red-600'}`} />
                    </div>
                    <h2 className={`text-2xl font-bold mb-4 ${isDarkMode ? 'text-red-400' : 'text-red-600'}`}>Error Loading Project</h2>
                    <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{error}</p>
                </div>
            </div>
        );
    }

    // Calculate progress stats
    const totalModules = modules.length;
    const completedModules = modules.filter((_, index) => isModuleCompleted(index)).length;
    const progressPercentage = totalLessons > 0 ? Math.round((completedLessons.size / totalLessons) * 100) : 0;

    return (
        <div className={`min-h-screen pt-16 ${isDarkMode
            ? 'bg-gray-900 text-white'
            : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900'
            }`}>
            {/* Subscription Banner */}
            {!hasActiveSubscription && !subscriptionLoading && (
                <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-6">
                    <SubscriptionBanner />
                </div>
            )}

            {/* Main Container with Sidebar */}
            <div className="flex flex-col lg:flex-row gap-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Main Content - Left */}
                <div className="flex-1 lg:order-1">
                    {/* Hero Section */}
                    <div className="relative overflow-hidden">
                        {/* Background Pattern */}
                        <div className="absolute inset-0 opacity-5">
                            <div className="absolute inset-0" style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                                backgroundSize: '60px 60px'
                            }} />
                        </div>

                        <div className="relative px-1 sm:px-2 py-8">
                            <div className="mb-6 sm:mb-8">
                                {/* Project Title */}
                                <div className="flex flex-col sm:flex-row items-start mb-4">
                                    <Code className="h-8 w-8 sm:h-12 sm:w-12 text-cyan-400 mb-2 sm:mb-0 sm:mr-3" />
                                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent">
                                        {project.title}
                                    </h1>
                                </div>

                                {/* Project Description */}
                                <p className={`text-base sm:text-lg mb-4 sm:mb-6 leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                                    }`}>
                                    {project.description}
                                </p>

                                {/* Project Stats */}
                                <div className="grid grid-cols-2 lg:flex lg:flex-wrap gap-3 sm:gap-6 mb-4 sm:mb-6">
                                    <div className={`flex items-center rounded-lg px-3 sm:px-6 py-2 sm:py-3 ${isDarkMode
                                        ? 'bg-gray-800/50 backdrop-blur-sm border border-white/10'
                                        : 'bg-white/80 backdrop-blur-sm border border-gray-200/50 shadow-sm'
                                        }`}>
                                        <Users className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-400 mr-2" />
                                        <span className={`text-sm sm:text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>1,247 students</span>
                                    </div>
                                    <div className={`flex items-center rounded-lg px-3 sm:px-6 py-2 sm:py-3 ${isDarkMode
                                        ? 'bg-gray-800/50 backdrop-blur-sm border border-white/10'
                                        : 'bg-white/80 backdrop-blur-sm border border-gray-200/50 shadow-sm'
                                        }`}>
                                        <BookOpen className="h-4 w-4 sm:h-5 sm:w-5 text-blue-400 mr-2" />
                                        <span className={`text-sm sm:text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{totalLessons} lessons</span>
                                    </div>
                                    <div className={`flex items-center rounded-lg px-3 sm:px-6 py-2 sm:py-3 ${isDarkMode
                                        ? 'bg-gray-800/50 backdrop-blur-sm border border-white/10'
                                        : 'bg-white/80 backdrop-blur-sm border border-gray-200/50 shadow-sm'
                                        }`}>
                                        <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-purple-400 mr-2" />
                                        <span className={`text-sm sm:text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{estimatedDuration} hours</span>
                                    </div>
                                    <div className={`flex items-center rounded-lg px-3 sm:px-6 py-2 sm:py-3 ${isDarkMode
                                        ? 'bg-gray-800/50 backdrop-blur-sm border border-white/10'
                                        : 'bg-white/80 backdrop-blur-sm border border-gray-200/50 shadow-sm'
                                        }`}>
                                        <Star className={`h-4 w-4 sm:h-5 sm:w-5 mr-2 ${isDarkMode ? 'text-yellow-400' : 'text-yellow-600'}`} />
                                        <span className={`text-sm sm:text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Beginner Friendly</span>
                                    </div>
                                </div>

                                {/* What You'll Learn */}
                                <div className={`backdrop-blur-sm rounded-xl p-4 sm:p-6 ${isDarkMode
                                    ? 'bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-400/20'
                                    : 'bg-gradient-to-r from-cyan-50 to-blue-50 border border-cyan-200/50'
                                    }`}>
                                    <h3 className={`text-lg sm:text-xl font-bold mb-3 sm:mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'
                                        }`}>What You'll Learn</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 text-left">
                                        <div className="flex items-start">
                                            <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-1 flex-shrink-0" />
                                            <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Variables and data types</span>
                                        </div>
                                        <div className="flex items-start">
                                            <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-1 flex-shrink-0" />
                                            <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Control flow (if/else statements)</span>
                                        </div>
                                        <div className="flex items-start">
                                            <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-1 flex-shrink-0" />
                                            <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Loops and iteration (for/while)</span>
                                        </div>
                                        <div className="flex items-start">
                                            <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-1 flex-shrink-0" />
                                            <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Functions and parameters</span>
                                        </div>
                                        <div className="flex items-start">
                                            <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-1 flex-shrink-0" />
                                            <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Lists and basic data structures</span>
                                        </div>
                                        <div className="flex items-start">
                                            <CheckCircle className="h-5 w-5 text-green-400 mr-3 mt-1 flex-shrink-0" />
                                            <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Printing and formatting</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Action Button - Conditional based on user progress */}
                                <div className="mt-6 sm:mt-8">
                                    {hasAttemptedLessons ? (
                                        <div className={`backdrop-blur-sm rounded-xl p-4 sm:p-8 max-w-4xl mx-auto ${isDarkMode
                                            ? 'bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-400/20'
                                            : 'bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200/50'
                                            }`}>
                                            <div className="flex flex-col sm:flex-row items-center justify-between">
                                                <div className="flex-1 w-full sm:w-auto">
                                                    <div className="flex flex-col sm:flex-row items-center mb-4">
                                                        <div className="bg-green-500/20 rounded-full p-3 mb-3 sm:mb-0 sm:mr-4">
                                                            <Trophy className="h-6 w-6 sm:h-8 sm:w-8 text-green-400" />
                                                        </div>
                                                        <div className='text-center sm:text-left'>
                                                            <h3 className="text-xl sm:text-2xl font-bold text-green-400 mb-1">
                                                                {hasActiveSubscription ? "Continue Learning" : "Subscribe to Continue"}
                                                            </h3>
                                                            <p className={`text-sm sm:text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                                                {hasActiveSubscription ? (() => {
                                                                    const nextLesson = getNextLesson();
                                                                    if (nextLesson) {
                                                                        const lessonKey = `${nextLesson.module.id}_${nextLesson.lesson.id}`;
                                                                        const isCompleted = completedLessons.has(lessonKey);
                                                                        return isCompleted
                                                                            ? `Ready for: ${nextLesson.module.title} - ${nextLesson.lesson.title}`
                                                                            : `Continue with: ${nextLesson.module.title} - ${nextLesson.lesson.title}`;
                                                                    }
                                                                    return "Continue your learning journey";
                                                                })() : "Subscribe now to unlock all programming modules and premium content."}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className={`flex flex-col sm:flex-row items-center text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                                        <div className="flex items-center mb-2 sm:mb-0 sm:mr-6">
                                                            <CheckCircle className="h-4 w-4 text-green-400 mr-2" />
                                                            <span>{completedLessons.size} lessons completed</span>
                                                        </div>
                                                        <div className="flex items-center">
                                                            <Clock className="h-4 w-4 text-blue-400 mr-2" />
                                                            <span>{attemptedLessons.size - completedLessons.size} in progress</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="mt-4 sm:mt-0 sm:ml-8 w-full sm:w-auto">
                                                    <button
                                                        onClick={hasActiveSubscription ? handleContinueLesson : () => navigate('/subscribe')}
                                                        className="w-full sm:w-auto bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-bold py-3 sm:py-4 px-6 sm:px-8 rounded-xl transition-all duration-300 flex items-center justify-center group/btn shadow-lg hover:shadow-green-500/25"
                                                    >
                                                        <Play className="h-5 w-5 sm:h-6 sm:w-6 mr-3 group-hover/btn:scale-110 transition-transform" />
                                                        {hasActiveSubscription ? (() => {
                                                            const nextLesson = getNextLesson();
                                                            if (nextLesson) {
                                                                const lessonKey = `${nextLesson.module.id}_${nextLesson.lesson.id}`;
                                                                const isCompleted = completedLessons.has(lessonKey);
                                                                return isCompleted ? "Next Lesson" : "Continue Lesson";
                                                            }
                                                            return "Continue Learning";
                                                        })() : "Subscribe Now"}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={handleStartProject}
                                            className="w-full sm:w-auto bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white font-bold py-3 sm:py-4 px-6 sm:px-8 rounded-xl transition-all duration-300 flex items-center justify-center mx-auto group/btn shadow-lg hover:shadow-cyan-500/25"
                                        >
                                            <Play className="h-5 w-5 sm:h-6 sm:w-6 mr-3 group-hover/btn:scale-110 transition-transform" />
                                            Start Your Journey
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Learning Roadmap */}
                    <div className="pb-8 sm:py-12">
                        <div className="mb-6 sm:mb-8">
                            <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent mb-3">
                                Your Learning Roadmap
                            </h2>
                            <p className={`text-base sm:text-lg ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                                }`}>
                                Follow this structured path from beginner to expert. Each module builds upon the previous one,
                                creating a solid foundation for your programming journey.
                            </p>
                        </div>

                        {/* Roadmap Container */}
                        <div className="relative">
                            {/* Modules */}
                            <div className="space-y-0">
                                {modules.map((module, index) => {
                                    const isLast = index === modules.length - 1;
                                    const moduleNumber = module.number;
                                    const isLocked = isModuleLocked(index);
                                    const isCompleted = isModuleCompleted(index);
                                    const isCurrent = (index + 1) === currentModuleIndex;

                                    return (
                                        <div key={module.id} className="relative">
                                            {/* Module Container */}
                                            <div className={`grid grid-cols-1 lg:grid-cols-3 gap-6 py-8 ${!isLast ? (isDarkMode ? 'border-b border-gray-800/50' : 'border-b border-gray-200/50') : ''}`}>
                                                {/* Left Side: Module Info */}
                                                <div className="lg:col-span-1 lg:pr-8">
                                                    <div className="flex items-start mb-4">
                                                        {/* Module Number Badge */}
                                                        <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold mr-4 ${isLocked
                                                            ? 'bg-gray-600 text-gray-400'
                                                            : isCompleted
                                                                ? 'bg-gradient-to-r from-green-400 to-green-500 text-white'
                                                                : isCurrent
                                                                    ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-white'
                                                                    : isLast
                                                                        ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white'
                                                                        : 'bg-gradient-to-r from-cyan-400 to-blue-500 text-white'
                                                            }`}>
                                                            {isLocked ? (
                                                                <Lock className="h-6 w-6" />
                                                            ) : isCompleted ? (
                                                                <CheckCircle className="h-6 w-6" />
                                                            ) : isLast ? (
                                                                <Crown className="h-6 w-6" />
                                                            ) : (
                                                                moduleNumber
                                                            )}
                                                        </div>

                                                        {/* Module Title and Status */}
                                                        <div className="flex-1">
                                                            <h3 className={`text-xl font-bold mb-2 ${isLocked
                                                                ? 'text-gray-400'
                                                                : isCompleted
                                                                    ? 'text-green-400'
                                                                    : isCurrent
                                                                        ? 'text-cyan-400'
                                                                        : isLast
                                                                            ? 'text-green-600'
                                                                            : isDarkMode
                                                                                ? 'text-white'
                                                                                : 'text-gray-900'
                                                                }`}>
                                                                {module.title}
                                                            </h3>
                                                            <div className="flex items-center gap-2 mb-3">
                                                                {isLocked ? (
                                                                    <span className={`text-xs px-2 py-1 rounded-full ${isDarkMode ? 'bg-gray-700 text-gray-400' : 'bg-gray-200 text-gray-600'}`}>
                                                                        Locked
                                                                    </span>
                                                                ) : isCompleted ? (
                                                                    <span className="text-xs px-2 py-1 rounded-full bg-green-500/20 text-green-400">
                                                                        Completed
                                                                    </span>
                                                                ) : isCurrent ? (
                                                                    <span className="text-xs px-2 py-1 rounded-full bg-cyan-500/20 text-cyan-400">
                                                                        In Progress
                                                                    </span>
                                                                ) : isLast ? (
                                                                    <span className={`text-xs px-2 py-1 rounded-full ${isDarkMode ? 'bg-yellow-500/20 text-yellow-400' : 'bg-yellow-500/20 text-yellow-600'}`}>
                                                                        Final Module
                                                                    </span>
                                                                ) : null}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Module Description */}
                                                    <p className={`text-sm leading-relaxed mb-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                                        {module.description ||
                                                            (module.title === 'Module 1' ?
                                                                'Start your journey with the fundamentals. Learn about variables, data types, and basic Python syntax.' :
                                                                module.title === 'Module 2' ?
                                                                    'Build upon your foundation with functions, loops, and conditional statements.' :
                                                                    module.title === 'Module 3' ?
                                                                        'Dive deeper into data structures and learn how to work with lists, dictionaries, and files.' :
                                                                        'Master advanced concepts and complete your final project with confidence.'
                                                            )
                                                        }
                                                    </p>

                                                    {/* Module Outcome */}
                                                    <div className={`rounded-lg p-3 ${isLocked
                                                        ? isDarkMode ? 'bg-gray-700/20' : 'bg-gray-100/30'
                                                        : isCompleted
                                                            ? 'bg-green-500/10'
                                                            : isDarkMode
                                                                ? 'bg-gray-700/30'
                                                                : 'bg-gray-100/50'
                                                        }`}>
                                                        <h5 className={`text-xs font-semibold mb-1 ${isLocked
                                                            ? 'text-gray-500'
                                                            : isCompleted
                                                                ? 'text-green-400'
                                                                : isLast
                                                                    ? 'text-green-600'
                                                                    : 'text-cyan-400'
                                                            }`}>
                                                            {isCompleted ? 'Achieved:' : 'What you\'ll achieve:'}
                                                        </h5>
                                                        <p className={`text-xs ${isLocked
                                                            ? 'text-gray-500'
                                                            : isDarkMode
                                                                ? 'text-gray-300'
                                                                : 'text-gray-600'
                                                            }`}>
                                                            {module.outcome ||
                                                                (module.title === 'Module 1' ?
                                                                    'Understand Python basics and write your first programs.' :
                                                                    module.title === 'Module 2' ?
                                                                        'Create reusable code with functions and control program flow.' :
                                                                        module.title === 'Module 3' ?
                                                                            'Handle complex data and build interactive applications.' :
                                                                            'Complete a full-featured expense tracker application.'
                                                                )
                                                            }
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Right Side: Lessons Timeline */}
                                                <div className="lg:col-span-2 relative">
                                                    <div className="space-y-0">
                                                        {module.lessons.map((lesson, lessonIndex) => {
                                                            const lessonCompleted = isLessonCompleted(index, lessonIndex);
                                                            const isLessonLocked = (index === 0 && lessonIndex >= 3 && !hasActiveSubscription) || (index > 0 && !hasActiveSubscription);
                                                            const isSubscriptionRequired = (index === 0 && lessonIndex >= 3) || index > 0;
                                                            const isLastLessonInModule = lessonIndex === module.lessons.length - 1;

                                                            return (
                                                                <div key={lesson.id} className="relative flex items-start group">
                                                                    {/* Timeline vertical line */}
                                                                    {!isLastLessonInModule && (
                                                                        <div className={`absolute left-[11px] top-6 w-0.5 h-full ${isDarkMode ? 'bg-gray-700' : 'bg-gray-300'}`}></div>
                                                                    )}

                                                                    {/* Lesson circle/dot */}
                                                                    <div className={`relative flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center z-10 mt-1 ${isLessonLocked
                                                                        ? isDarkMode ? 'bg-gray-800 border-gray-600' : 'bg-gray-100 border-gray-400'
                                                                        : lessonCompleted
                                                                            ? 'bg-green-500 border-green-400'
                                                                            : isDarkMode
                                                                                ? 'bg-gray-800 border-cyan-400'
                                                                                : 'bg-white border-cyan-500'
                                                                        }`}>
                                                                        {lessonCompleted ? (
                                                                            <CheckCircle className="h-3 w-3 text-white" />
                                                                        ) : isLessonLocked ? (
                                                                            <Lock className="h-3 w-3 text-gray-500" />
                                                                        ) : (
                                                                            <div className={`w-2 h-2 rounded-full ${isDarkMode ? 'bg-cyan-400' : 'bg-cyan-500'}`}></div>
                                                                        )}
                                                                    </div>

                                                                    {/* Lesson content */}
                                                                    <div
                                                                        className={`flex-1 ml-4 pb-6 cursor-pointer transition-all ${isLessonLocked ? 'opacity-60' : 'hover:opacity-80'}`}
                                                                        onClick={() => {
                                                                            if (!isLessonLocked && !isLocked) {
                                                                                const language = project.languages[0] || 'python';
                                                                                navigate(`/basics/${project.id}/${language}/${module.slug}/${lesson.slug}`);
                                                                            } else if (isLessonLocked && isSubscriptionRequired) {
                                                                                navigate('/subscribe');
                                                                            }
                                                                        }}
                                                                    >
                                                                        <div className={`text-sm font-medium ${isLessonLocked
                                                                            ? 'text-gray-500'
                                                                            : lessonCompleted
                                                                                ? 'text-green-400'
                                                                                : isDarkMode
                                                                                    ? 'text-white'
                                                                                    : 'text-gray-900'
                                                                            }`}>
                                                                            {lesson.number}. {lesson.title}
                                                                            {isLessonLocked && isSubscriptionRequired && (
                                                                                <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400">Premium</span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}

                                {/* Completion Treasure */}
                                <div className="py-12 text-center max-w-2xl mx-auto">
                                    {/* Treasure Icon Badge */}
                                    <div className={`relative w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center border-4 mx-auto mb-3 sm:mb-4 ${isDarkMode ? 'border-gray-900' : 'border-white'
                                        }`}>
                                        <Award className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                                    </div>

                                    {/* Treasure Content */}
                                    <h3 className={`text-xl sm:text-2xl font-bold mb-2 sm:mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'
                                        }`}>
                                        🏆 The Treasure Awaits!
                                    </h3>

                                    <p className={`text-base sm:text-lg mb-4 sm:mb-6 leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                                        }`}>
                                        Complete all modules successfully and unlock your <strong className={`${isDarkMode ? 'text-yellow-400' : 'text-yellow-600'
                                            }`}>certificate of completion</strong>!
                                        This certificate validates your skills and can be shared on LinkedIn, your resume, or portfolio.
                                    </p>

                                    <div className={`rounded-lg p-3 sm:p-4 mb-4 sm:mb-6 ${isDarkMode ? 'bg-gray-800/50' : 'bg-white/80'
                                        }`}>
                                        <h4 className={`text-sm sm:text-base font-semibold mb-2 sm:mb-3 ${isDarkMode ? 'text-yellow-400' : 'text-yellow-600'
                                            }`}>Certificate Includes:</h4>
                                        <div className="grid grid-cols-1 gap-2 sm:gap-3 text-left">
                                            <div className="flex items-center">
                                                <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 mr-2 sm:mr-3" />
                                                <span className={`text-xs sm:text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Official completion certificate</span>
                                            </div>
                                            <div className="flex items-center">
                                                <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 mr-2 sm:mr-3" />
                                                <span className={`text-xs sm:text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Skills verification badge</span>
                                            </div>
                                            <div className="flex items-center">
                                                <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 mr-2 sm:mr-3" />
                                                <span className={`text-xs sm:text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>LinkedIn-ready format</span>
                                            </div>
                                            <div className="flex items-center">
                                                <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 mr-2 sm:mr-3" />
                                                <span className={`text-xs sm:text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Portfolio showcase ready</span>
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        onClick={hasAttemptedLessons ? handleContinueLesson : handleStartProject}
                                        className="w-full sm:w-auto bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white font-bold py-3 sm:py-4 px-6 sm:px-8 rounded-xl transition-all duration-300 flex items-center justify-center mx-auto group/btn shadow-lg hover:shadow-yellow-500/25"
                                    >
                                        <Play className="h-5 w-5 sm:h-6 sm:w-6 mr-3 group-hover/btn:scale-110 transition-transform" />
                                        {hasAttemptedLessons ? "Continue Your Quest" : "Begin Your Quest"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Progress Sidebar - Right */}
                <aside className={`lg:w-80 lg:sticky lg:top-20 lg:self-start lg:order-2 transition-all duration-300 ${isDarkMode
                    ? 'bg-gray-800/50 backdrop-blur-sm border border-white/10'
                    : 'bg-white/80 backdrop-blur-sm border border-gray-200/50 shadow-lg'
                    } rounded-2xl p-6`}>
                    <div className="space-y-6">
                        {/* Progress Title */}
                        <div className="text-center">
                            <Trophy className="h-10 w-10 text-cyan-400 mx-auto mb-3" />
                            <h2 className={`text-xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                Your Progress
                            </h2>
                            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                Track your certification journey
                            </p>
                        </div>

                        {/* Circular Progress */}
                        <div className="relative">
                            <div className="flex items-center justify-center">
                                <div className="relative w-32 h-32">
                                    {/* Background circle */}
                                    <svg className="transform -rotate-90 w-32 h-32">
                                        <circle
                                            cx="64"
                                            cy="64"
                                            r="56"
                                            stroke={isDarkMode ? '#374151' : '#E5E7EB'}
                                            strokeWidth="8"
                                            fill="none"
                                        />
                                        {/* Progress circle */}
                                        <circle
                                            cx="64"
                                            cy="64"
                                            r="56"
                                            stroke="url(#progressGradient)"
                                            strokeWidth="8"
                                            fill="none"
                                            strokeLinecap="round"
                                            strokeDasharray={`${2 * Math.PI * 56}`}
                                            strokeDashoffset={`${2 * Math.PI * 56 * (1 - progressPercentage / 100)}`}
                                            className="transition-all duration-1000"
                                        />
                                        <defs>
                                            <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                                <stop offset="0%" stopColor="#06B6D4" />
                                                <stop offset="100%" stopColor="#3B82F6" />
                                            </linearGradient>
                                        </defs>
                                    </svg>
                                    {/* Percentage text */}
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <div className="text-center">
                                            <div className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                                                {progressPercentage}%
                                            </div>
                                            <div className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                                Complete
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Stats Grid */}
                        <div className="space-y-3">
                            {/* Modules Progress */}
                            <div className={`rounded-lg p-4 ${isDarkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center">
                                        <BookOpen className="h-5 w-5 text-blue-400 mr-2" />
                                        <span className={`text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            Modules
                                        </span>
                                    </div>
                                    <span className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {completedModules}/{totalModules}
                                    </span>
                                </div>
                                <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-gray-600' : 'bg-gray-200'}`}>
                                    <div
                                        className="h-full bg-gradient-to-r from-blue-400 to-blue-500 transition-all duration-500"
                                        style={{ width: `${totalModules > 0 ? (completedModules / totalModules) * 100 : 0}%` }}
                                    />
                                </div>
                            </div>

                            {/* Lessons Progress */}
                            <div className={`rounded-lg p-4 ${isDarkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center">
                                        <CheckCircle className="h-5 w-5 text-green-400 mr-2" />
                                        <span className={`text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            Lessons
                                        </span>
                                    </div>
                                    <span className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {completedLessons.size}/{totalLessons}
                                    </span>
                                </div>
                                <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-gray-600' : 'bg-gray-200'}`}>
                                    <div
                                        className="h-full bg-gradient-to-r from-green-400 to-green-500 transition-all duration-500"
                                        style={{ width: `${progressPercentage}%` }}
                                    />
                                </div>
                            </div>

                            {/* In Progress */}
                            <div className={`rounded-lg p-4 ${isDarkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center">
                                        <Play className="h-5 w-5 text-cyan-400 mr-2" />
                                        <span className={`text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            In Progress
                                        </span>
                                    </div>
                                    <span className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {attemptedLessons.size - completedLessons.size}
                                    </span>
                                </div>
                            </div>

                            {/* Estimated Time */}
                            <div className={`rounded-lg p-4 ${isDarkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center">
                                        <Clock className="h-5 w-5 text-purple-400 mr-2" />
                                        <span className={`text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            Total Time
                                        </span>
                                    </div>
                                    <span className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {estimatedDuration} hours
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Current Module Badge */}
                        {currentModuleIndex < modules.length && (
                            <div className={`rounded-lg p-4 border-2 ${isDarkMode
                                ? 'bg-cyan-500/10 border-cyan-400/30'
                                : 'bg-cyan-50 border-cyan-200'
                                }`}>
                                <div className="flex items-start">
                                    <Star className="h-5 w-5 text-cyan-400 mr-2 mt-0.5 flex-shrink-0" />
                                    <div>
                                        <div className={`text-xs font-semibold mb-1 ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}`}>
                                            CURRENT MODULE
                                        </div>
                                        <div className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                            {modules[currentModuleIndex]?.title || 'Module ' + (currentModuleIndex + 1)}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Action Button */}
                        <button
                            onClick={hasAttemptedLessons ? handleContinueLesson : handleStartProject}
                            className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white font-bold py-3 px-4 rounded-xl transition-all duration-300 flex items-center justify-center group shadow-lg hover:shadow-cyan-500/25"
                        >
                            <Play className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
                            {hasAttemptedLessons ? "Continue Learning" : "Start Learning"}
                        </button>

                        {/* Feedback Section */}
                        <div className={`pt-6 border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                            <h3 className={`text-sm font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                Send us your feedback
                            </h3>
                            <textarea
                                value={feedback}
                                onChange={(e) => setFeedback(e.target.value)}
                                placeholder="Share your thoughts, suggestions, or report issues..."
                                className={`w-full px-3 py-2 rounded-lg text-sm resize-none transition-colors ${isDarkMode
                                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-cyan-400'
                                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 focus:border-cyan-500'
                                    } border focus:outline-none focus:ring-2 focus:ring-cyan-400/20`}
                                rows={3}
                            />
                            <button
                                onClick={handleFeedbackSubmit}
                                disabled={!feedback.trim() || isSubmittingFeedback}
                                className={`mt-3 w-full py-2 px-4 rounded-lg text-sm font-medium transition-all duration-300 flex items-center justify-center ${feedback.trim() && !isSubmittingFeedback
                                    ? isDarkMode
                                        ? 'bg-cyan-500 hover:bg-cyan-600 text-white'
                                        : 'bg-cyan-500 hover:bg-cyan-600 text-white'
                                    : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                    }`}
                            >
                                {isSubmittingFeedback ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Submitting...
                                    </>
                                ) : (
                                    'Submit Feedback'
                                )}
                            </button>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
};

export default ProjectsPage;