import Editor from '@monaco-editor/react';
import { doc } from 'firebase/firestore';
import { AlertTriangle, ArrowUp, BookOpen, Check, ChevronDown, ChevronRight, Circle, Code, Copy, Eye, Lightbulb, Lock, MessageCircle, Play, X } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useNavigate, useParams } from 'react-router-dom';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vs, vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkGfm from 'remark-gfm';
import CertificateModal from '../components/common/CertificateModal';
import CongratulationsModal from '../components/common/CongratulationsModal';
import EditorThemeToggle from '../components/common/EditorThemeToggle';
import StarRating from '../components/common/StarRating';
import { db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useEditorTheme } from '../contexts/EditorThemeContext';
import { useTheme } from '../contexts/ThemeContext';
import { useSubscription } from '../hooks/useSubscription';
import { certificateService } from '../services/certificateService';
import { chatbotStreamService } from '../services/chatbotStreamService';
import { CodeAnalysisResponse, codeAnalysisService } from '../services/codeAnalysisService';
import { chatService, projectService, ratingService, userService } from '../services/firestoreService';
import { pythonApiService } from '../services/pythonApiService';
import { Project, ProjectLessonDetail, ProjectModule } from '../types/firestore';

// Shimmer effect component for loading state
const ShimmerEffect: React.FC<{ isDarkMode?: boolean }> = ({ isDarkMode = true }) => (
    <div className="animate-pulse">
        <div className="space-y-3">
            <div className={`h-4 rounded w-3/4 ${isDarkMode ? 'bg-gray-700/50' : 'bg-gray-300/50'
                }`}></div>
            <div className={`h-4 rounded w-1/2 ${isDarkMode ? 'bg-gray-700/50' : 'bg-gray-300/50'
                }`}></div>
            <div className={`h-4 rounded w-5/6 ${isDarkMode ? 'bg-gray-700/50' : 'bg-gray-300/50'
                }`}></div>
            <div className={`h-4 rounded w-2/3 ${isDarkMode ? 'bg-gray-700/50' : 'bg-gray-300/50'
                }`}></div>
            <div className={`h-4 rounded w-4/5 ${isDarkMode ? 'bg-gray-700/50' : 'bg-gray-300/50'
                }`}></div>
        </div>
    </div>
);

const LessonPage: React.FC = () => {
    const { projectId, language, moduleId, lessonId } = useParams<{
        projectId: string;
        language: string;
        moduleId: string;
        lessonId: string;
    }>();
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const { isDarkMode } = useTheme();
    const { isEditorDarkMode } = useEditorTheme();
    const { hasActiveSubscription, isLoading: subscriptionLoading } = useSubscription();
    const [project, setProject] = useState<Project | null>(null);
    const [isLessonAccessible, setIsLessonAccessible] = useState(true);
    const [lockedLessonInfo, setLockedLessonInfo] = useState<{
        reason: 'sequential_required' | 'subscription_required' | null;
        nextAvailableLesson: any;
    } | null>(null);
    const [modules, setModules] = useState<ProjectModule[]>([]);
    const [currentModuleIndex, setCurrentModuleIndex] = useState(0);
    const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
    const [currentLesson, setCurrentLesson] = useState<ProjectLessonDetail | null>(null);


    // Check if current lesson is the last lesson of the last module
    const isLastLessonOfLastModule = (): boolean => {
        if (!modules || modules.length === 0 || !currentLesson) {
            return false;
        }

        // Get the last module (highest number)
        const lastModule = modules[modules.length - 1];
        if (!lastModule || lastModule.id !== currentModule?.id) {
            return false;
        }

        // Check if this is the last lesson in the last module
        const lastLesson = lastModule.lessons[lastModule.lessons.length - 1];
        return lastLesson ? lastLesson.id === currentLesson.id : false;
    };
    const [code, setCode] = useState('');
    const [isRunning, setIsRunning] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [showSolution, setShowSolution] = useState(false);
    const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set([0])); // Only first module expanded by default
    const [output, setOutput] = useState('');
    const [activeTab, setActiveTab] = useState<'analysis' | 'output'>('analysis');
    const [loading, setLoading] = useState(true);
    const [editorLoading, setEditorLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isCorrect, setIsCorrect] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [userProgress, setUserProgress] = useState<Map<string, any>>(new Map());
    const [copiedCode, setCopiedCode] = useState<Set<string>>(new Set());
    const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
    const [showReportIssueModal, setShowReportIssueModal] = useState(false);
    const [issueDescription, setIssueDescription] = useState('');
    const [issueType, setIssueType] = useState('');
    const [issueSeverity, setIssueSeverity] = useState('');
    const [runButtonCooldown, setRunButtonCooldown] = useState(false);
    const [aiAnalysis, setAiAnalysis] = useState<CodeAnalysisResponse | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const [loadingQuote, setLoadingQuote] = useState<{ text: string; author: string } | null>(null);
    const [currentLessonAttempts, setCurrentLessonAttempts] = useState(0);
    const [showOutputModal, setShowOutputModal] = useState(false);
    const [showAttemptNotification, setShowAttemptNotification] = useState(false);
    const [showCongratulationsModal, setShowCongratulationsModal] = useState(false);
    const [congratulationMessage, setCongratulationMessage] = useState('');
    const [showCertificateModal, setShowCertificateModal] = useState(false);
    const [certificateData, setCertificateData] = useState<any>(null);
    const [isGeneratingCertificate, setIsGeneratingCertificate] = useState(false);
    const [firestoreUser, setFirestoreUser] = useState<any>(null);
    const [isPreparingCongratulations, setIsPreparingCongratulations] = useState(false);
    const [isSubmittingRating, setIsSubmittingRating] = useState(false);
    const [successModalRating, setSuccessModalRating] = useState(0);
    const [successModalFeedback, setSuccessModalFeedback] = useState('');
    const [hasRatedSuccessModal, setHasRatedSuccessModal] = useState(false);
    const [currentProgressDocId, setCurrentProgressDocId] = useState<string>('');

    // Mobile tab state
    const [activeMobileTab, setActiveMobileTab] = useState<'lesson' | 'editor'>('lesson');

    // Chat sidebar state
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [isChatbotLoading, setIsChatbotLoading] = useState(false);
    const [isLoadingChatHistory, setIsLoadingChatHistory] = useState(false);
    const [chatMessages, setChatMessages] = useState<Array<{ id: string; text: string; isUser: boolean; timestamp: Date }>>([]);
    const [chatInput, setChatInput] = useState('');
    const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
    const [hasReceivedFirstChunk, setHasReceivedFirstChunk] = useState(false);
    const chatMessagesEndRef = useRef<HTMLDivElement>(null);

    // Resize functionality
    const [leftPanelWidth, setLeftPanelWidth] = useState(50); // percentage
    const [isResizing, setIsResizing] = useState(false);
    const resizeRef = useRef<HTMLDivElement>(null);

    // Function to scroll chat to bottom
    const scrollToBottom = () => {
        if (chatMessagesEndRef.current) {
            chatMessagesEndRef.current.scrollIntoView({
                behavior: 'smooth',
                block: 'end',
                inline: 'nearest'
            });
        }
    };

    // Resize functionality
    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault();
        setIsResizing(true);
    };

    const handleMouseMove = useCallback((e: MouseEvent) => {
        if (!isResizing) return;

        const container = document.querySelector('.lesson-container');
        if (!container) return;

        const containerRect = container.getBoundingClientRect();
        const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;

        // Constrain between 20% and 80%
        const constrainedWidth = Math.min(Math.max(newWidth, 20), 80);
        setLeftPanelWidth(constrainedWidth);
    }, [isResizing]);

    const handleMouseUp = useCallback(() => {
        setIsResizing(false);
    }, []);

    // Add global mouse event listeners for resizing
    useEffect(() => {
        if (isResizing) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);

            return () => {
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);
            };
        }
    }, [isResizing, handleMouseMove, handleMouseUp]);

    // Function to scroll lesson section to bottom
    const scrollToAssignment = () => {
        const lessonContent = document.querySelector('.lesson-content');
        if (lessonContent) {
            lessonContent.scrollTo({
                top: lessonContent.scrollHeight,
                behavior: 'smooth'
            });
        }
    };

    // Scroll to bottom when messages change
    useEffect(() => {
        if (chatMessages.length > 0) {
            // Use requestAnimationFrame for better timing
            requestAnimationFrame(() => {
                setTimeout(() => {
                    scrollToBottom();
                }, 50);
            });
        }
    }, [chatMessages, isChatbotLoading]);

    // Scroll to bottom when chat opens
    useEffect(() => {
        if (isChatOpen && chatMessages.length > 0) {
            requestAnimationFrame(() => {
                setTimeout(() => {
                    scrollToBottom();
                }, 100);
            });
        }
    }, [isChatOpen, chatMessages.length]);

    // Add class to body when chat is open to hide floating report button
    useEffect(() => {
        if (isChatOpen) {
            document.body.classList.add('chat-open');
        } else {
            document.body.classList.remove('chat-open');
        }

        // Cleanup on unmount
        return () => {
            document.body.classList.remove('chat-open');
        };
    }, [isChatOpen]);

    // Load chat messages when lesson changes
    useEffect(() => {
        const loadChatMessages = async () => {
            if (!currentUser || !projectId || !language || !moduleId || !lessonId) return;

            setIsLoadingChatHistory(true);

            try {
                const lessonRef = doc(db, 'projects', projectId, language, moduleId, 'lessons', lessonId);
                const messages = await chatService.getChatMessages(currentUser.uid, lessonRef);

                // Convert Firestore messages to chat format
                const chatMessages = messages
                    .map(msg => ({
                        id: msg.id,
                        text: msg.content,
                        isUser: msg.role === 'user',
                        timestamp: msg.timestamp
                    }))
                    .sort((a, b) => {
                        const timeDiff = a.timestamp.getTime() - b.timestamp.getTime();
                        // If timestamps are the same, user messages come before assistant messages
                        if (timeDiff === 0) {
                            return a.isUser ? -1 : 1;
                        }
                        return timeDiff;
                    });

                setChatMessages(chatMessages);

                // Scroll to bottom after loading chat history
                if (chatMessages.length > 0) {
                    requestAnimationFrame(() => {
                        setTimeout(() => {
                            scrollToBottom();
                        }, 100);
                    });
                }
            } catch (error) {
                console.error('Error loading chat history:', error);
                setChatMessages([]);
            } finally {
                setIsLoadingChatHistory(false);
            }
        };

        loadChatMessages();
    }, [currentUser, projectId, language, moduleId, lessonId]);

    // Listen for navbar button click to toggle sidebar
    useEffect(() => {
        const handleToggleSidebar = () => {
            setIsMenuOpen(prev => !prev);
        };

        window.addEventListener('toggleLessonSidebar', handleToggleSidebar);

        return () => {
            window.removeEventListener('toggleLessonSidebar', handleToggleSidebar);
        };
    }, []);

    // Close sidebar when clicking outside of it
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const sidebar = document.querySelector('.lesson-sidebar');
            const navbarButton = document.querySelector('[data-lesson-info-button]');

            // Don't close if clicking on the sidebar itself or the navbar button
            if (sidebar && sidebar.contains(event.target as Node)) {
                return;
            }
            if (navbarButton && navbarButton.contains(event.target as Node)) {
                return;
            }

            // Close sidebar if it's open and click is outside
            if (isMenuOpen) {
                setIsMenuOpen(false);
            }
        };

        if (isMenuOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isMenuOpen]);

    // Function to send message to chatbot API
    const sendChatMessage = async (message: string) => {
        if (!currentUser || !currentLesson) return;

        // Add user message to chat immediately
        const userMessage = {
            id: `user_${Date.now()}`,
            text: message,
            isUser: true,
            timestamp: new Date()
        };
        setChatMessages(prev => [...prev, userMessage]);

        setIsChatbotLoading(true);
        setHasReceivedFirstChunk(false);

        // Create a placeholder for the streaming response with a different ID
        const streamingMessageId = `agent_${Date.now() + 1}`;
        setStreamingMessageId(streamingMessageId);

        const streamingMessage = {
            id: streamingMessageId,
            text: '',
            isUser: false,
            timestamp: new Date()
        };
        setChatMessages(prev => [...prev, streamingMessage]);

        try {
            const lessonRef = `/projects/${projectId}/${language}/${moduleId}/lessons/${lessonId}`;
            const userCode = currentLesson.starterCode || '';

            await chatbotStreamService.sendMessageStream(
                {
                    progressDocId: currentProgressDocId || '',
                    userId: currentUser.uid,
                    userCode: userCode,
                    lessonRef: lessonRef,
                    message: message
                },
                (chunk) => {
                    if (chunk.type === 'chunk' && chunk.content) {
                        // Mark that we've received the first chunk
                        if (!hasReceivedFirstChunk) {
                            setHasReceivedFirstChunk(true);
                        }

                        console.log('Streaming chunk received:', chunk.content);
                        console.log('Looking for message with ID:', streamingMessageId);

                        // Update the streaming message in chat
                        setChatMessages(prevMessages => {
                            console.log('Current messages:', prevMessages.map(m => ({ id: m.id, isUser: m.isUser, textLength: m.text.length })));

                            return prevMessages.map(msg => {
                                if (msg.id === streamingMessageId) {
                                    console.log('Updating streaming message:', msg.id);
                                    return { ...msg, text: msg.text + chunk.content };
                                }
                                return msg;
                            });
                        });
                    }
                },
                () => {
                    // Stream completed
                    setStreamingMessageId(null);
                    setIsChatbotLoading(false);
                    setHasReceivedFirstChunk(false);
                },
                (error) => {
                    console.error('Streaming error:', error);
                    setStreamingMessageId(null);
                    setIsChatbotLoading(false);
                    setHasReceivedFirstChunk(false);

                    // Replace streaming message with error message
                    setChatMessages(prev => prev.map(msg =>
                        msg.id === streamingMessageId
                            ? {
                                ...msg,
                                text: 'Sorry, I encountered an error. Please try again.'
                            }
                            : msg
                    ));
                }
            );
        } catch (error) {
            console.error('Error sending chat message:', error);
            setStreamingMessageId(null);
            setIsChatbotLoading(false);
            setHasReceivedFirstChunk(false);

            // Replace streaming message with error message
            setChatMessages(prev => prev.map(msg =>
                msg.id === streamingMessageId
                    ? {
                        ...msg,
                        text: 'Sorry, I encountered an error. Please try again.'
                    }
                    : msg
            ));
        }
    };

    // Check if a lesson should be locked
    const isLessonLocked = (moduleIndex: number, lessonIndex: number): boolean => {
        // First lesson in first module is never locked
        if (moduleIndex === 0 && lessonIndex === 0) return false;

        // If it's the current lesson, it's not locked
        if (moduleIndex === currentModuleIndex && lessonIndex === currentLessonIndex) return false;

        // If it's completed, it's not locked
        const lessonKey = `${modules[moduleIndex]?.id}_${modules[moduleIndex]?.lessons[lessonIndex]?.id}`;
        if (completedLessons.has(lessonKey)) return false;

        // Check subscription requirements first
        if (moduleIndex === 0) {
            // For first module: only first 3 lessons are free
            if (lessonIndex >= 3 && !hasActiveSubscription) {
                return true; // Lessons 4+ in first module require subscription
            }
        } else {
            // All other modules require subscription
            if (!hasActiveSubscription) return true;
        }

        // If subscription requirements are met, check sequential learning requirements
        // Check if previous lesson in same module is completed
        if (lessonIndex > 0) {
            const prevLessonKey = `${modules[moduleIndex]?.id}_${modules[moduleIndex]?.lessons[lessonIndex - 1]?.id}`;
            if (!completedLessons.has(prevLessonKey)) return true;
        }

        // Check if previous module is completed (for first lesson of subsequent modules)
        if (lessonIndex === 0 && moduleIndex > 0) {
            const prevModule = modules[moduleIndex - 1];
            if (prevModule) {
                // Check if all lessons in previous module are completed
                const prevModuleCompleted = prevModule.lessons.every(lesson => {
                    const prevLessonKey = `${prevModule.id}_${lesson.id}`;
                    return completedLessons.has(prevLessonKey);
                });
                if (!prevModuleCompleted) return true;
            }
        }

        return false;
    };

    // Next lesson functionality
    const getNextLesson = () => {
        if (!modules.length || !currentModule) return null;

        // Check if there's a next lesson in the current module
        if (currentLessonIndex < currentModule.lessons.length - 1) {
            return {
                moduleIndex: currentModuleIndex,
                lessonIndex: currentLessonIndex + 1,
                lesson: currentModule.lessons[currentLessonIndex + 1]
            };
        }

        // Check if there's a next module
        if (currentModuleIndex < modules.length - 1) {
            const nextModule = modules[currentModuleIndex + 1];
            if (nextModule && nextModule.lessons.length > 0) {
                return {
                    moduleIndex: currentModuleIndex + 1,
                    lessonIndex: 0,
                    lesson: nextModule.lessons[0]
                };
            }
        }

        return null; // No next lesson available
    };


    const goToNextLesson = () => {
        const nextLesson = getNextLesson();
        if (nextLesson) {
            goToLesson(nextLesson.moduleIndex, nextLesson.lessonIndex);
            handleSuccessModalClose();
        }
    };

    const codeBlockCounter = useRef(0);
    const assignmentCodeBlockCounter = useRef(0);
    const editorRef = useRef<any>(null);

    // Load user progress for the project
    const loadUserProgress = async (projectId: string) => {
        if (!currentUser) return { progressMap: new Map(), completedSet: new Set() };

        try {
            const projectRef = doc(db, 'projects', projectId);
            const progressData = await projectService.getUserProgressForProject(currentUser.uid, projectRef);

            console.log('progressData', progressData);

            // Create maps for easy lookup
            const progressMap = new Map();
            const completedSet = new Set<string>();

            // Batch all attempt queries to run in parallel
            const attemptPromises = progressData.map(async (progress) => {
                const lessonKey = `${progress.moduleRef.id}_${progress.lessonRef.id}`;

                try {
                    const attempts = await projectService.getUserAttemptsForLesson(
                        currentUser.uid,
                        progress.projectRef,
                        progress.moduleRef,
                        progress.lessonRef
                    );

                    return {
                        lessonKey,
                        progress,
                        attempts: attempts.length > 0 ? attempts[0] : null // Latest attempt
                    };
                } catch (error) {
                    console.error(`Failed to load attempts for lesson ${lessonKey}:`, error);
                    return {
                        lessonKey,
                        progress,
                        attempts: null
                    };
                }
            });

            // Wait for all attempt queries to complete
            const attemptResults = await Promise.all(attemptPromises);

            // Process the results
            for (const { lessonKey, progress, attempts } of attemptResults) {
                if (attempts) {
                    // Use the latest attempt, but preserve latestAnalysis from progress if it exists
                    const mergedData = {
                        ...progress,
                        ...attempts,
                        // If progress has latestAnalysis, use it; otherwise use aiAnalysis from attempt
                        latestAnalysis: progress.latestAnalysis || attempts.aiAnalysis
                    };
                    progressMap.set(lessonKey, mergedData);
                } else {
                    // No attempts yet, just store the progress info
                    progressMap.set(lessonKey, progress);
                }

                // Mark as completed if status is 'completed'
                if (progress.status === 'completed') {
                    completedSet.add(lessonKey);
                }
            }

            setUserProgress(progressMap);
            setCompletedLessons(completedSet);
            return { progressMap, completedSet };
        } catch (error) {
            console.error('Failed to load user progress:', error);
            return { progressMap: new Map(), completedSet: new Set() };
        }
    };

    // Check if user should have access to the current lesson based on their latest attempt
    const validateLessonAccess = async (
        targetModuleIndex: number,
        targetLessonIndex: number,
        modules: ProjectModule[],
        progressMap: Map<string, any>,
        completedSet: Set<string>
    ) => {
        const targetModule = modules[targetModuleIndex];
        const targetLesson = targetModule?.lessons[targetLessonIndex];

        if (!targetModule || !targetLesson) {
            return { hasAccess: false, reason: 'invalid_lesson', redirectTo: null };
        }

        // First lesson in first module is always accessible
        if (targetModuleIndex === 0 && targetLessonIndex === 0) {
            return { hasAccess: true, reason: null, redirectTo: null };
        }

        // Check subscription requirements first
        if (targetModuleIndex === 0) {
            // For first module: only first 3 lessons are free
            if (targetLessonIndex >= 3 && !hasActiveSubscription) {
                return {
                    hasAccess: false,
                    reason: 'subscription_required',
                    redirectTo: null
                };
            }
        } else {
            // All other modules require subscription
            if (!hasActiveSubscription) {
                return {
                    hasAccess: false,
                    reason: 'subscription_required',
                    redirectTo: null
                };
            }
        }

        // Find the user's latest attempt across all lessons
        let latestAttemptLesson = null;
        let latestAttemptDate = null;

        // Check all lessons to find the latest attempt
        for (let moduleIdx = 0; moduleIdx < modules.length; moduleIdx++) {
            const module = modules[moduleIdx];
            for (let lessonIdx = 0; lessonIdx < module.lessons.length; lessonIdx++) {
                const lesson = module.lessons[lessonIdx];
                const lessonKey = `${module.id}_${lesson.id}`;
                const progressData = progressMap.get(lessonKey);

                if (progressData && progressData.createdAt) {
                    const attemptDate = new Date(progressData.createdAt);
                    if (!latestAttemptDate || attemptDate > latestAttemptDate) {
                        latestAttemptDate = attemptDate;
                        latestAttemptLesson = {
                            moduleIndex: moduleIdx,
                            lessonIndex: lessonIdx,
                            module: module,
                            lesson: lesson,
                            progressData: progressData
                        };
                    }
                }
            }
        }

        // If no attempts found, user should start from the first lesson
        if (!latestAttemptLesson) {
            return {
                hasAccess: false,
                reason: 'sequential_required',
                nextAvailableLesson: {
                    moduleIndex: 0,
                    lessonIndex: 0,
                    module: modules[0],
                    lesson: modules[0].lessons[0]
                }
            };
        }

        // Check if the latest attempt was successful
        const latestAttemptPassed = latestAttemptLesson.progressData.passed || latestAttemptLesson.progressData.status === 'completed';

        // If latest attempt was successful, check if we can proceed to the next lesson
        if (latestAttemptPassed) {
            // Check if all previous lessons are completed
            for (let moduleIdx = 0; moduleIdx < targetModuleIndex; moduleIdx++) {
                const module = modules[moduleIdx];
                for (const lesson of module.lessons) {
                    const lessonKey = `${module.id}_${lesson.id}`;
                    if (!completedSet.has(lessonKey)) {
                        // Find the first incomplete lesson
                        const incompleteLessonIndex = module.lessons.findIndex(l => l.id === lesson.id);
                        return {
                            hasAccess: false,
                            reason: 'sequential_required',
                            nextAvailableLesson: {
                                moduleIndex: moduleIdx,
                                lessonIndex: incompleteLessonIndex,
                                module: module,
                                lesson: lesson
                            }
                        };
                    }
                }
            }

            // Check if all previous lessons in current module are completed
            for (let lessonIdx = 0; lessonIdx < targetLessonIndex; lessonIdx++) {
                const lesson = targetModule.lessons[lessonIdx];
                const lessonKey = `${targetModule.id}_${lesson.id}`;
                if (!completedSet.has(lessonKey)) {
                    return {
                        hasAccess: false,
                        reason: 'sequential_required',
                        nextAvailableLesson: {
                            moduleIndex: targetModuleIndex,
                            lessonIndex: lessonIdx,
                            module: targetModule,
                            lesson: lesson
                        }
                    };
                }
            }

            return { hasAccess: true, reason: null, nextAvailableLesson: null };
        } else {
            // Latest attempt was not successful, show locked lesson with CTA to that lesson
            return {
                hasAccess: false,
                reason: 'sequential_required',
                nextAvailableLesson: latestAttemptLesson
            };
        }
    };

    // Navigate to the next available lesson
    const handleGoToNextLesson = () => {
        if (lockedLessonInfo?.nextAvailableLesson) {
            const { module: nextModule, lesson: nextLesson } = lockedLessonInfo.nextAvailableLesson;
            navigate(`/basics/${projectId}/${language}/${nextModule.slug}/${nextLesson.slug}`, { replace: true });
        }
    };

    // Get the appropriate code for a lesson (user's code if available, otherwise previous lesson's successful code if enabled, otherwise starter code)
    const getLessonCode = (lessonDetail: ProjectLessonDetail, moduleId: string, lessonId: string, progressMap?: Map<string, any>, currentModuleIndex?: number, modules?: ProjectModule[]): string => {
        const lessonKey = `${moduleId}_${lessonId}`;
        const progressData = progressMap || userProgress;
        const userProgressData = progressData.get(lessonKey);

        // If user has already worked on this lesson, return their code
        if (userProgressData && userProgressData.code) {
            return userProgressData.code;
        }

        // Only try to get previous lesson's code if the flag is enabled
        if (lessonDetail.usePreviousLessonCode && currentModuleIndex !== undefined && modules) {
            const prevLessonSuccessfulCode = getPreviousLessonSuccessfulCode(currentModuleIndex, modules, progressMap);
            if (prevLessonSuccessfulCode) {
                return prevLessonSuccessfulCode;
            }
        }

        // Fall back to the lesson's starter code
        return lessonDetail.starterCode;
    };

    // Save user's code to progress
    const saveCodeToProgress = (code: string) => {
        if (!currentModule || !currentLesson) return;

        const lessonKey = `${currentModule.id}_${currentLesson.id}`;
        setUserProgress(prev => {
            const newMap = new Map(prev);
            const existingData = newMap.get(lessonKey) || {};
            const updatedData = {
                ...existingData,
                code: code
            };
            newMap.set(lessonKey, updatedData);
            return newMap;
        });
    };

    // Get successful attempt from previous lesson
    const getPreviousLessonSuccessfulCode = (currentModuleIndex: number, modules: ProjectModule[], progressMap?: Map<string, any>): string | null => {
        // Find the current lesson's position
        const currentModule = modules[currentModuleIndex];
        if (!currentModule) return null;

        // Check if there's a previous lesson in the current module
        let prevModuleIndex = currentModuleIndex;
        let prevLessonIndex = -1;

        // Find current lesson index
        const currentLessonId = window.location.pathname.split('/').pop();
        const currentLessonIndex = currentModule.lessons.findIndex(lesson => lesson.id === currentLessonId);

        if (currentLessonIndex > 0) {
            // Previous lesson is in the same module
            prevLessonIndex = currentLessonIndex - 1;
        } else if (currentModuleIndex > 0) {
            // Previous lesson is in the previous module
            prevModuleIndex = currentModuleIndex - 1;
            const prevModule = modules[prevModuleIndex];
            if (prevModule && prevModule.lessons.length > 0) {
                prevLessonIndex = prevModule.lessons.length - 1;
            }
        }

        if (prevLessonIndex === -1) return null;

        const prevModule = modules[prevModuleIndex];
        const prevLesson = prevModule.lessons[prevLessonIndex];
        const prevLessonKey = `${prevModule.id}_${prevLesson.id}`;
        const progressData = progressMap || userProgress;
        const prevLessonProgress = progressData.get(prevLessonKey);

        // Return the code if the previous lesson was completed successfully
        if (prevLessonProgress && prevLessonProgress.passed && prevLessonProgress.code) {
            return prevLessonProgress.code;
        }

        return null;
    };


    // Update URL when navigating between lessons
    const updateURL = (newProjectId: string, newLanguage: string, newModuleId: string, newLessonId: string) => {
        const newURL = `/basics/${newProjectId}/${newLanguage}/${newModuleId}/${newLessonId}`;
        navigate(newURL);
    };

    // Handle report issue
    const handleReportIssue = () => {
        setShowReportIssueModal(true);
    };

    // Submit issue report
    const submitIssueReport = async () => {
        if (!issueType.trim()) {
            alert('Please select an issue type.');
            return;
        }

        try {
            // Store the issue report in Firestore
            const issueData = {
                userId: currentUser?.uid || 'anonymous',
                projectId,
                language,
                moduleId,
                lessonId,
                issueType: issueType.trim(),
                issueSeverity: issueSeverity || 'medium',
                description: issueDescription.trim(),
                status: 'open',
                createdAt: new Date(),
                updatedAt: new Date(),
                userAgent: navigator.userAgent,
                url: window.location.href,
                browserInfo: {
                    userAgent: navigator.userAgent,
                    language: navigator.language,
                    platform: navigator.platform,
                    cookieEnabled: navigator.cookieEnabled,
                    onLine: navigator.onLine
                }
            };

            // Add to reported_issues collection
            await projectService.reportIssue(issueData);

            // Show success message
            alert('Issue reported successfully! Thank you for your feedback. We will review it shortly.');

            // Reset form and close modal
            setShowReportIssueModal(false);
            setIssueDescription('');
            setIssueType('');
            setIssueSeverity('');
        } catch (error) {
            console.error('Error reporting issue:', error);
            alert('Failed to report issue. Please try again later.');
        }
    };

    // Reset counters and copied state when lesson changes
    useEffect(() => {
        codeBlockCounter.current = 0;
        assignmentCodeBlockCounter.current = 0;
        setCopiedCode(new Set());
        setIsCorrect(false);
        handleSuccessModalClose();
        setCurrentLessonAttempts(0);
        setShowAttemptNotification(false);
    }, [lessonId]);

    // Select a random quote once when component mounts
    useEffect(() => {
        const quotes = [
            {
                text: "Programs must be written for people to read, and only incidentally for machines to execute.",
                author: "Harold Abelson"
            },
            {
                text: "Learning to write programs stretches your mind and helps you think better — creates a way of thinking about things that I think is helpful in all domains.",
                author: "Bill Gates"
            },
            {
                text: "AI is not just a technology. It's the new electricity.",
                author: "Andrew Ng"
            },
            {
                text: "Any fool can write code that a computer can understand. Good programmers write code that humans can understand.",
                author: "Martin Fowler"
            },
            {
                text: "The only way to learn a new programming language is by writing programs in it.",
                author: "Dennis Ritchie"
            }
        ];

        const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
        setLoadingQuote(randomQuote);
    }, []);

    // Python API service is always ready, no initialization needed

    // Fetch project data
    useEffect(() => {
        const fetchProjectData = async () => {
            if (!projectId || !language || !moduleId || !lessonId) return;

            try {
                setLoading(true);
                setEditorLoading(true);
                setError(null);

                // Parallel loading: Fetch project details, user progress, modules, and user data simultaneously
                const [projectData, progressResult, modulesData, userData] = await Promise.all([
                    projectService.getProject(projectId),
                    loadUserProgress(projectId), // Pass projectId directly instead of waiting for projectData
                    projectService.getProjectModules(projectId, language),
                    currentUser ? userService.getUser(currentUser.uid) : Promise.resolve(null)
                ]);

                if (!projectData) {
                    setError('Project not found');
                    return;
                }

                setProject(projectData);
                setModules(modulesData);
                setFirestoreUser(userData);

                const { progressMap } = progressResult;
                console.log('progressMap', progressMap);

                // Find the current module and lesson indices from URL parameters using slug
                const currentModuleIndex = modulesData.findIndex(module => module.slug === moduleId);
                const currentModule = modulesData[currentModuleIndex];

                if (currentModule) {
                    const currentLessonIndex = currentModule.lessons.findIndex(lesson => lesson.slug === lessonId);
                    const currentLesson = currentModule.lessons[currentLessonIndex];

                    console.log('currentModuleIndex', currentModuleIndex);
                    console.log('currentLessonIndex', currentLessonIndex);

                    if (currentLesson) {
                        // Validate lesson access based on user's latest attempt
                        const validation = await validateLessonAccess(
                            currentModuleIndex,
                            currentLessonIndex,
                            modulesData,
                            progressResult.progressMap,
                            progressResult.completedSet as Set<string>
                        );

                        console.log('Access validation result:', validation);

                        // If access is denied, show locked lesson UI
                        if (!validation.hasAccess) {
                            setLockedLessonInfo({
                                reason: validation.reason as 'sequential_required' | 'subscription_required' | null,
                                nextAvailableLesson: validation.nextAvailableLesson
                            });
                            setIsLessonAccessible(false);
                            setLoading(false);
                            setEditorLoading(false);
                            return;
                        }

                        // User has access, continue with lesson loading
                        setIsLessonAccessible(true);
                        setCurrentModuleIndex(currentModuleIndex);
                        setCurrentLessonIndex(currentLessonIndex);

                        // Load lesson detail in parallel with any remaining setup
                        const lessonDetail = await projectService.getProjectLessonBySlug(
                            projectId,
                            language,
                            moduleId,
                            lessonId
                        );

                        if (lessonDetail) {
                            setCurrentLesson(lessonDetail);

                            const lessonCode = getLessonCode(lessonDetail, moduleId, lessonId, progressMap, currentModuleIndex, modulesData);
                            console.log('lessonCode', lessonCode);
                            setCode(lessonCode);
                            setEditorLoading(false); // Code is loaded, hide editor loading

                            // Restore analysis from progressMap if available
                            const lessonKey = `${moduleId}_${lessonId}`;
                            const userProgressData = progressMap.get(lessonKey);
                            setOutput(userProgressData?.output || '');

                            // Restore attempt count
                            setCurrentLessonAttempts(userProgressData?.attempts || 0);

                            // Restore isCorrect state if lesson was previously completed
                            if (userProgressData && userProgressData.passed) {
                                setIsCorrect(true);
                            }

                            console.log('User Progress Data:', userProgressData);
                            console.log('AI Analysis in progress data:', userProgressData?.latestAnalysis);
                            console.log('AI Analysis in attempt data:', userProgressData?.aiAnalysis);

                            // Check for analysis in both latestAnalysis (progress) and aiAnalysis (attempt)
                            const analysisData = userProgressData?.latestAnalysis || userProgressData?.aiAnalysis;

                            if (userProgressData && analysisData) {
                                console.log('Setting AI Analysis:', analysisData);
                                // Reconstruct CodeAnalysisResponse format
                                const reconstructedResponse: CodeAnalysisResponse = {
                                    success: true,
                                    data: {
                                        progressDocId: userProgressData.id || '',
                                        attemptId: userProgressData.id || '',
                                        aiAnalysis: analysisData,
                                        passed: userProgressData.passed || false
                                    },
                                    message: 'Analysis restored from progress'
                                };
                                setAiAnalysis(reconstructedResponse);
                            } else {
                                console.log('No AI Analysis found for lesson:', lessonKey);
                            }
                        }
                    } else {
                        setError('Lesson not found');
                    }
                } else {
                    setError('Module not found');
                }
            } catch (err) {
                console.error('Error fetching project data:', err);
                setError('Failed to load project data');
            } finally {
                setLoading(false);
                setEditorLoading(false);
            }
        };

        fetchProjectData();
    }, [projectId, language, moduleId, lessonId, currentUser]);

    const currentModule = modules[currentModuleIndex];

    // Update global lesson data for navbar
    useEffect(() => {
        if (project && currentModule && currentLesson) {
            const lessonData = {
                lessonTitle: currentLesson.title,
                moduleTitle: currentModule.title,
                moduleIndex: currentModuleIndex
            };
            (window as any).lessonData = lessonData;
            // Dispatch custom event to notify navbar of data update
            window.dispatchEvent(new CustomEvent('lessonDataUpdated'));
        }
    }, [project, currentModule, currentLesson, currentModuleIndex]);

    const handleEditorDidMount = (editor: any) => {
        editorRef.current = editor;
        if (code) {
            setCode(code);
        } else if (currentLesson) {
            setCode(currentLesson.starterCode);
        }
    };


    const runCode = async () => {
        if (!currentLesson || runButtonCooldown) return;

        // Set cooldown immediately
        setRunButtonCooldown(true);

        // Reset cooldown after 3 seconds
        setTimeout(() => {
            setRunButtonCooldown(false);
        }, 3000);

        setIsRunning(true);
        setHasError(false);
        setOutput('');
        // Don't reset isCorrect if lesson is already completed
        if (!isCorrect) {
            setIsCorrect(false);
        }
        handleSuccessModalClose();

        // Increment attempt count
        const newAttemptCount = currentLessonAttempts + 1;
        setCurrentLessonAttempts(newAttemptCount);

        try {
            // Execute Python code using Python API service
            const language = project?.languages[0] || 'python';
            const executeRequest = {
                code: code,
                language: language,
                timeout: 10,
                userId: currentUser?.uid || '',
                assignment: currentLesson?.assignment || '',
                expectedOutput: currentLesson?.expectedOutput || '',
                solutionCode: currentLesson?.solutionCode || '',
                projectRef: `/projects/${project?.id}`,
                moduleRef: `/projects/${project?.id}/modules/${currentModule?.id}`,
                lessonRef: `/projects/${project?.id}/modules/${currentModule?.id}/lessons/${currentLesson?.id}`
            };

            const result = await pythonApiService.executeLessonCode(executeRequest);

            if (result.error) {
                setHasError(true);
                setOutput(`Error: ${result.error}`);
            } else {
                setHasError(false);
                // Combine result and output
                let combinedOutput = result.output + (result.result ? `\n${result.result}` : '');

                // Replace tabs with 4 spaces, replace line break escape characters with actual line breaks, and strip whitespace
                combinedOutput = combinedOutput.replace(/\t/g, '    ').replace(/\\r\\n/g, '\n').replace(/\\n/g, '\n').replace(/\\r/g, '\n').trim();

                setOutput(combinedOutput || 'Code executed successfully (no output)');

                // Check if output is empty or only whitespace
                const hasOutput = combinedOutput && combinedOutput.trim().length > 0;

                // Log the progress and attempt IDs from the API response
                if (result.progressDocId && result.attemptId) {
                    console.log('Code execution completed:', {
                        progressDocId: result.progressDocId,
                        attemptId: result.attemptId
                    });
                    // Store the progress document ID for later use (e.g., star rating updates)
                    setCurrentProgressDocId(result.progressDocId);
                }

                // Only analyze code using API if there's actual output and we have progressDocId
                if (hasOutput && result.progressDocId) {
                    setIsAnalyzing(true);
                    setAiAnalysis(null);
                    setShowHint(false);

                    try {
                        const analysisRequest = {
                            progressDocId: result.progressDocId,
                            type: 'lesson' as const
                        };

                        const analysisResponse = await codeAnalysisService.analyzeLessonCode(analysisRequest);
                        setAiAnalysis(analysisResponse);

                        // Update use with analysis data and user's code
                        const lessonKey = `${currentModule.id}_${currentLesson.id}`;
                        console.log('Storing AI Analysis for lesson:', lessonKey, 'Analysis:', analysisResponse);
                        setUserProgress(prev => {
                            const newMap = new Map(prev);
                            const existingData = newMap.get(lessonKey) || {};
                            const updatedData = {
                                ...existingData,
                                latestAnalysis: analysisResponse.data?.aiAnalysis || null,
                                code: code, // Save the user's code
                                output: combinedOutput, // Save the output
                                passed: analysisResponse.data?.passed || false,
                                attempts: newAttemptCount // Save the attempt count
                            };
                            console.log('Updated progress data:', updatedData);
                            newMap.set(lessonKey, updatedData);
                            return newMap;
                        });

                        // Set isCorrect based on API response
                        if (analysisResponse.success && analysisResponse.data) {
                            setIsCorrect(analysisResponse.data.passed);

                            // If the analysis was successful and code passed
                            if (analysisResponse.data.passed) {
                                setCompletedLessons(prev => new Set([...prev, lessonKey]));

                                // Check if this is the last lesson of the last module
                                if (isLastLessonOfLastModule()) {
                                    // Don't show success modal for last lesson, show loader instead
                                    setIsPreparingCongratulations(true);
                                    // Fetch the congratulation message from the project document
                                    try {
                                        const projectDoc = await projectService.getProject(project?.id || '');
                                        if (projectDoc && projectDoc.congratulationMessage) {
                                            setCongratulationMessage(projectDoc.congratulationMessage);
                                        } else {
                                            // Fallback message if no congratulation message is set
                                            setCongratulationMessage(`# 🎉 Congratulations!\n\nYou have successfully completed the **${project?.title || 'Project'}** project!\n\nYour dedication and hard work have paid off. You've mastered all the concepts and built something amazing.\n\n## What's Next?\n- Continue practicing with more projects\n- Share your achievement with others\n- Explore advanced topics in your field\n\nKeep coding and keep learning! 🚀`);
                                        }

                                        // Generate certificate immediately
                                        if (currentUser) {
                                            setIsGeneratingCertificate(true);
                                            try {
                                                const certificateRequest = {
                                                    userId: currentUser.uid,
                                                    studentName: firestoreUser?.displayName || firestoreUser?.name || currentUser.displayName || 'Student',
                                                    courseName: project?.title || 'Project',
                                                    projectId: project?.id || '',
                                                    language: project?.languages[0] || 'python'
                                                };

                                                const certificateResponse = await certificateService.generateCertificate(certificateRequest);

                                                if (certificateResponse.success && certificateResponse.data) {
                                                    setCertificateData(certificateResponse.data);
                                                } else {
                                                    console.error('Failed to generate certificate:', certificateResponse.error);
                                                }
                                            } catch (certError) {
                                                console.error('Error generating certificate:', certError);
                                            } finally {
                                                setIsGeneratingCertificate(false);
                                                setIsPreparingCongratulations(false);
                                            }
                                        }

                                        setShowCongratulationsModal(true);
                                    } catch (error) {
                                        console.error('Error fetching congratulation message:', error);
                                        // Fallback message on error
                                        setCongratulationMessage(`# 🎉 Congratulations!\n\nYou have successfully completed the **${project?.title || 'Project'}** project!\n\nYour dedication and hard work have paid off. You've mastered all the concepts and built something amazing.\n\n## What's Next?\n- Continue practicing with more projects\n- Share your achievement with others\n- Explore advanced topics in your field\n\nKeep coding and keep learning! 🚀`);

                                        // Still try to generate certificate even on error
                                        if (currentUser) {
                                            setIsGeneratingCertificate(true);
                                            try {
                                                const certificateRequest = {
                                                    userId: currentUser.uid,
                                                    studentName: firestoreUser?.displayName || firestoreUser?.name || currentUser.displayName || 'Student',
                                                    courseName: project?.title || 'Project',
                                                    projectId: project?.id || '',
                                                    language: project?.languages[0] || 'python'
                                                };

                                                const certificateResponse = await certificateService.generateCertificate(certificateRequest);

                                                if (certificateResponse.success && certificateResponse.data) {
                                                    setCertificateData(certificateResponse.data);
                                                } else {
                                                    console.error('Failed to generate certificate:', certificateResponse.error);
                                                }
                                            } catch (certError) {
                                                console.error('Error generating certificate:', certError);
                                            } finally {
                                                setIsGeneratingCertificate(false);
                                                setIsPreparingCongratulations(false);
                                            }
                                        }

                                        setShowCongratulationsModal(true);
                                    }
                                } else {
                                    // Show regular success modal for non-last lessons
                                    setShowSuccessModal(true);
                                }
                            }
                        }
                    } catch (error) {
                        console.error('Failed to analyze code:', error);
                        setAiAnalysis({
                            success: false,
                            error: error instanceof Error ? error.message : 'Unknown error',
                            message: 'Failed to analyze code. Please try again.'
                        });
                    } finally {
                        setIsAnalyzing(false);
                    }
                } else if (!hasOutput) {
                    // Handle case when code produces no output
                    setAiAnalysis({
                        success: true,
                        data: {
                            progressDocId: '',
                            attemptId: '',
                            aiAnalysis: {
                                passed: false,
                                feedback: "",
                                strengths: [],
                                weaknesses: ["Your code doesn't produce any output. Add print statements to see results."],
                                hints: [],
                                recommendation: ""
                            },
                            passed: false
                        },
                        message: 'Code executed but no output detected'
                    });
                    setIsAnalyzing(false);
                }
            }
        } catch (error) {
            setHasError(true);
            setOutput('Error: ' + (error as Error).message);
        } finally {
            setIsRunning(false);
        }
    };

    // Handle congratulations modal close
    const handleCongratulationsClose = () => {
        setShowCongratulationsModal(false);
    };

    // Handle view certificate button click
    const handleViewCertificate = () => {
        if (certificateData) {
            setShowCongratulationsModal(false);
            setShowCertificateModal(true);
        } else {
            console.error('Certificate data not available');
            // You might want to show an error message to the user here
        }
    };

    // Handle immediate star rating update when user clicks on a star
    const handleStarRatingChange = async (rating: number) => {
        if (!currentProgressDocId) {
            console.error('No progress document ID available for star rating update');
            return;
        }

        try {
            // Update lesson progress with star rating immediately using the progress document ID
            await projectService.updateLessonProgressWithRatingById(
                currentProgressDocId,
                rating
            );
        } catch (error) {
            console.error('Error updating star rating:', error);
        }
    };

    // Handle rating submission
    const handleRatingSubmit = async (rating: number, feedback?: string) => {
        if (!currentUser || !project || !currentLesson || !currentModule) {
            console.error('Missing required data for rating submission');
            return;
        }

        setIsSubmittingRating(true);
        try {
            const projectRef = doc(db, 'projects', project?.id || '');
            const lessonRef = doc(db, 'projects', project?.id || '', 'modules', currentModule.id, 'lessons', currentLesson.id);
            const moduleRef = doc(db, 'projects', project?.id || '', 'modules', currentModule.id);

            // Submit rating and feedback (existing functionality)
            await ratingService.submitLessonRating(
                projectRef,
                lessonRef,
                moduleRef,
                currentUser.uid,
                rating,
                feedback
            );

            console.log('Rating submitted successfully');
        } catch (error) {
            console.error('Error submitting rating:', error);
            // You might want to show an error message to the user here
        } finally {
            setIsSubmittingRating(false);
        }
    };

    // Handle success modal rating submission
    const handleSuccessModalRatingSubmit = async () => {
        if (successModalRating === 0) return;

        if (!currentUser || !project || !currentLesson || !currentModule) {
            console.error('Missing required data for rating submission');
            return;
        }

        setIsSubmittingRating(true);
        try {
            const projectRef = doc(db, 'projects', project?.id || '');
            const lessonRef = doc(db, 'projects', project?.id || '', 'modules', currentModule.id, 'lessons', currentLesson.id);
            const moduleRef = doc(db, 'projects', project?.id || '', 'modules', currentModule.id);

            await ratingService.submitLessonRating(
                projectRef,
                lessonRef,
                moduleRef,
                currentUser.uid,
                successModalRating,
                successModalFeedback.trim() || undefined
            );

            setHasRatedSuccessModal(true);
            console.log('Rating submitted successfully');
        } catch (error) {
            console.error('Error submitting rating:', error);
            // You might want to show an error message to the user here
        } finally {
            setIsSubmittingRating(false);
        }
    };

    // Handle certificate modal close
    const handleCertificateClose = () => {
        setShowCertificateModal(false);
        setCertificateData(null);
    };

    // Handle success modal close
    const handleSuccessModalClose = () => {
        setShowSuccessModal(false);
        // Reset rating state
        setSuccessModalRating(0);
        setSuccessModalFeedback('');
        setHasRatedSuccessModal(false);
    };

    // Handle subscribe button click
    const handleSubscribeClick = () => {
        navigate('/subscribe');
    };

    const toggleModule = (moduleIndex: number) => {
        setExpandedModules(prev => {
            const newSet = new Set(prev);
            if (newSet.has(moduleIndex)) {
                newSet.delete(moduleIndex);
            } else {
                newSet.add(moduleIndex);
            }
            return newSet;
        });
    };

    const goToLesson = async (moduleIndex: number, lessonIndex: number) => {
        if (!project) return;

        const language = project?.languages[0] || 'python';
        const module = modules[moduleIndex];
        const lesson = module.lessons[lessonIndex];

        // Navigate first
        updateURL(project?.id || '', language, module.slug, lesson.slug);

        // Update state immediately for UI responsiveness
        setCurrentModuleIndex(moduleIndex);
        setCurrentLessonIndex(lessonIndex);
        setOutput('');
        setHasError(false);
        setIsMenuOpen(false);
        setError(null); // Clear any previous errors
        setLoading(true); // Show loading state
        setEditorLoading(true); // Show editor loading state
        setAiAnalysis(null); // Clear previous analysis
        setShowHint(false); // Reset hint state

        // Automatically expand the target module
        setExpandedModules(prev => new Set([...prev, moduleIndex]));

        // Fetch lesson data and prepare lesson code in parallel
        try {
            const lessonDetail = await projectService.getProjectLessonBySlug(
                project?.id || '',
                language,
                module.slug,
                lesson.slug
            );

            if (lessonDetail) {
                setCurrentLesson(lessonDetail);
                const lessonCode = getLessonCode(lessonDetail, module.id, lesson.id, undefined, moduleIndex, modules);
                setCode(lessonCode);
                setEditorLoading(false); // Code is loaded, hide editor loading

                // Restore analysis from userProgress if available
                const lessonKey = `${module.id}_${lesson.id}`;
                const userProgressData = userProgress.get(lessonKey);

                // Restore output if available
                setOutput(userProgressData?.output || '');

                // Restore attempt count
                setCurrentLessonAttempts(userProgressData?.attempts || 0);

                // Restore isCorrect state if lesson was previously completed
                if (userProgressData && userProgressData.passed) {
                    setIsCorrect(true);
                } else {
                    setIsCorrect(false);
                }

                console.log('goToLesson - User Progress Data:', userProgressData);
                console.log('goToLesson - Analysis in progress data:', userProgressData?.latestAnalysis);
                console.log('goToLesson - Analysis in attempt data:', userProgressData?.aiAnalysis);

                // Check for analysis in both latestAnalysis (progress) and aiAnalysis (attempt)
                const analysisData = userProgressData?.latestAnalysis || userProgressData?.aiAnalysis;

                if (userProgressData && analysisData) {
                    console.log('goToLesson - Setting AI Analysis:', analysisData);
                    // Reconstruct CodeAnalysisResponse format
                    const reconstructedResponse: CodeAnalysisResponse = {
                        success: true,
                        data: {
                            progressDocId: userProgressData.id || '',
                            attemptId: userProgressData.id || '',
                            aiAnalysis: analysisData,
                            passed: userProgressData.passed || false
                        },
                        message: 'Analysis restored from progress'
                    };
                    setAiAnalysis(reconstructedResponse);
                }
            } else {
                throw new Error('Lesson not found');
            }
        } catch (error) {
            console.error('Error loading lesson:', error);
            setError(`Failed to load lesson: ${lesson.title}. Please try again or report this issue.`);
            setCurrentLesson(null);
        } finally {
            setLoading(false); // Always hide loading state
            setEditorLoading(false); // Always hide editor loading state
        }
    };

    const copyToClipboard = useCallback(async (text: string, buttonId: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedCode(prev => new Set([...prev, buttonId]));
            setTimeout(() => {
                setCopiedCode(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(buttonId);
                    return newSet;
                });
            }, 2000);
        } catch (err) {
            console.error('Failed to copy text: ', err);
        }
    }, []);

    // Create markdown components
    const markdownComponents = {
        h1: ({ children }: any) => (
            <h1 className={`text-3xl font-semibold mb-4 mt-4 first:mt-0 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {children}
            </h1>
        ),
        h2: ({ children }: any) => (
            <h2 className={`text-2xl font-semibold mb-3 mt-4 first:mt-0 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {children}
            </h2>
        ),
        h3: ({ children }: any) => (
            <h3 className={`text-xl font-medium mb-2 mt-6 first:mt-0 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {children}
            </h3>
        ),
        h4: ({ children }: any) => (
            <h4 className={`text-lg font-medium mb-2 mt-2 first:mt-0 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {children}
            </h4>
        ),
        p: ({ children }: any) => (
            <p className={`leading-relaxed mb-3 text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                }`}>
                {children}
            </p>
        ),
        ul: ({ children }: any) => (
            <ul className={`mb-3 space-y-1 pl-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                }`}>
                {children}
            </ul>
        ),
        ol: ({ children }: any) => (
            <ol className={`mb-3 space-y-1 pl-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                }`}>
                {children}
            </ol>
        ),
        li: ({ children }: any) => (
            <li className={`leading-relaxed relative pl-6 before:absolute before:left-0 before:top-2 before:w-2 before:h-2 before:rounded-full before:content-[''] ${isDarkMode ? 'before:bg-gray-300' : 'before:bg-gray-700'}`}>
                {children}
            </li>
        ),
        code: ({ children, className }: any) => {
            const isInline = !className;
            return isInline ? (
                <code className={`px-2 py-0 rounded text-sm font-mono border ${isDarkMode
                    ? 'bg-gray-700/50 text-gray-300 border-gray-600/50'
                    : 'bg-gray-100 text-gray-700 border-gray-300/50'
                    }`}>
                    {children}
                </code>
            ) : (
                <code className={className}>
                    {children}
                </code>
            );
        },
        pre: ({ children, className }: any) => {
            // Better text extraction from React children
            const extractText = (node: any): string => {
                if (typeof node === 'string') {
                    return node;
                }
                if (typeof node === 'number') {
                    return String(node);
                }
                if (Array.isArray(node)) {
                    return node.map(extractText).join('');
                }
                if (node && typeof node === 'object' && node.props && node.props.children) {
                    return extractText(node.props.children);
                }
                return '';
            };

            const codeText = extractText(children);

            // Extract language from className (e.g., "language-python" -> "python")
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1] : 'python';


            return (
                <div className="mb-4">
                    <div className={`rounded-lg overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
                        <div className="code-block-scrollbar">
                            <SyntaxHighlighter
                                language={language}
                                style={isDarkMode ? vscDarkPlus : vs}
                                customStyle={{
                                    margin: 0,
                                    padding: '16px',
                                    background: 'transparent',
                                    fontSize: '14px',
                                    lineHeight: '1.6',
                                    overflow: 'auto',
                                }}
                                showLineNumbers={false}
                                wrapLines={true}
                                wrapLongLines={true}
                            >
                                {codeText}
                            </SyntaxHighlighter>
                        </div>
                    </div>
                </div>
            );
        },
        blockquote: ({ children }: any) => (
            <blockquote className="border-l-4 border-cyan-400 pl-4 py-2 mb-3 bg-gradient-to-r from-cyan-500/5 to-blue-500/5 rounded-r-lg relative">
                <div className={`italic leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                    {children}
                </div>
                <div className="absolute top-2 left-1 text-cyan-400 text-xl opacity-30">"</div>
            </blockquote>
        ),
        strong: ({ children }: any) => (
            <strong className={`font-bold ${isDarkMode
                ? 'text-white bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent'
                : 'text-gray-900 bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent'
                }`}>
                {children}
            </strong>
        ),
        em: ({ children }: any) => (
            <em className={`italic font-medium ${isDarkMode ? 'text-cyan-300' : 'text-cyan-600'
                }`}>
                {children}
            </em>
        ),
        hr: () => null,
        table: ({ children }: any) => (
            <div className="overflow-x-auto mb-3">
                <table className="min-w-full border border-gray-700 rounded-lg overflow-hidden">
                    {children}
                </table>
            </div>
        ),
        thead: ({ children }: any) => (
            <thead className="bg-gray-800">
                {children}
            </thead>
        ),
        tbody: ({ children }: any) => (
            <tbody className="bg-gray-900">
                {children}
            </tbody>
        ),
        tr: ({ children }: any) => (
            <tr className="border-b border-gray-700">
                {children}
            </tr>
        ),
        th: ({ children }: any) => (
            <th className="px-4 py-3 text-left text-sm font-semibold text-cyan-400">
                {children}
            </th>
        ),
        td: ({ children }: any) => (
            <td className={`px-4 py-3 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                }`}>
                {children}
            </td>
        ),
        text: ({ children }: any) => {
            if (typeof children === 'string') {
                // Handle emojis and special characters
                const processedText = children
                    .replace(/⚠️/g, '⚠️')
                    .replace(/✅/g, '✅')
                    .replace(/❌/g, '❌')
                    .replace(/✏️/g, '✏️')
                    .replace(/→/g, '→');

                return <span className="whitespace-pre-wrap">{processedText}</span>;
            }
            return children;
        },
    };

    // Create assignment markdown components
    const assignmentMarkdownComponents = {
        h1: ({ children }: any) => (
            <h1 className={`text-xl font-semibold mb-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {children}
            </h1>
        ),
        h2: ({ children }: any) => (
            <h2 className={`text-lg font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {children}
            </h2>
        ),
        h3: ({ children }: any) => (
            <h3 className={`text-base font-medium mb-2 mt-6 first:mt-0 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {children}
            </h3>
        ),
        h4: ({ children }: any) => (
            <h4 className={`text-base font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {children}
            </h4>
        ),
        p: ({ children }: any) => (
            <p className={`leading-relaxed mb-4 ${isDarkMode ? 'text-blue-100' : 'text-gray-700'
                }`}>
                {children}
            </p>
        ),
        ul: ({ children }: any) => (
            <ul className={`mb-4 space-y-2 pl-4 ${isDarkMode ? 'text-blue-100' : 'text-gray-700'
                }`}>
                {children}
            </ul>
        ),
        ol: ({ children }: any) => (
            <ol className={`mb-4 space-y-2 pl-4 ${isDarkMode ? 'text-blue-100' : 'text-gray-700'
                }`}>
                {children}
            </ol>
        ),
        li: ({ children }: any) => (
            <li className={`leading-relaxed relative pl-4 before:absolute before:left-0 before:top-2 before:w-1.5 before:h-1.5 before:rounded-full before:content-[''] ${isDarkMode ? 'before:bg-gray-300' : 'before:bg-gray-700'}`}>
                {children}
            </li>
        ),
        code: ({ children, className }: any) => {
            const isInline = !className;
            return isInline ? (
                <code className={`px-2 py-0 rounded text-sm font-mono border ${isDarkMode
                    ? 'bg-gray-700/50 text-gray-300 border-gray-600/50'
                    : 'bg-gray-100 text-gray-700 border-gray-300/50'
                    }`}>
                    {children}
                </code>
            ) : (
                <code className={className}>
                    {children}
                </code>
            );
        },
        pre: ({ children, className }: any) => {
            // Better text extraction from React children
            const extractText = (node: any): string => {
                if (typeof node === 'string') {
                    return node;
                }
                if (typeof node === 'number') {
                    return String(node);
                }
                if (Array.isArray(node)) {
                    return node.map(extractText).join('');
                }
                if (node && typeof node === 'object' && node.props && node.props.children) {
                    return extractText(node.props.children);
                }
                return '';
            };

            const codeText = extractText(children);

            // Extract language from className (e.g., "language-python" -> "python")
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1] : 'python';


            return (
                <div className="mb-4">
                    <div className={`rounded-lg overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
                        <div className="code-block-scrollbar">
                            <SyntaxHighlighter
                                language={language}
                                style={isDarkMode ? vscDarkPlus : vs}
                                customStyle={{
                                    margin: 0,
                                    padding: '16px',
                                    background: 'transparent',
                                    fontSize: '14px',
                                    lineHeight: '1.6',
                                    overflow: 'auto',
                                }}
                                showLineNumbers={false}
                                wrapLines={true}
                                wrapLongLines={true}
                            >
                                {codeText}
                            </SyntaxHighlighter>
                        </div>
                    </div>
                </div>
            );
        },
        blockquote: ({ children }: any) => (
            <blockquote className={`border-l-4 border-blue-400 pl-4 py-2 mb-4 rounded-r ${isDarkMode ? 'bg-blue-500/5' : 'bg-blue-50'
                }`}>
                <div className={`italic ${isDarkMode ? 'text-blue-200' : 'text-gray-700'
                    }`}>
                    {children}
                </div>
            </blockquote>
        ),
        strong: ({ children }: any) => (
            <strong className={`font-bold ${isDarkMode ? 'text-blue-100' : 'text-gray-900'
                }`}>
                {children}
            </strong>
        ),
        em: ({ children }: any) => (
            <em className={`italic ${isDarkMode ? 'text-blue-200' : 'text-gray-700'
                }`}>
                {children}
            </em>
        ),
        hr: () => null,
    };

    // Loading state
    if (loading) {
        return (
            <div className={`min-h-screen text-white flex items-center justify-center ${isDarkMode
                ? 'bg-gray-900'
                : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900'
                }`}>
                <div className="text-center max-w-2xl mx-auto px-6">
                    <div className="relative mb-8">
                        {/* Animated background elements */}
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="animate-pulse">
                                <div className={`w-32 h-32 rounded-full blur-xl ${isDarkMode
                                    ? 'bg-gradient-to-r from-cyan-400/20 to-blue-500/20'
                                    : 'bg-gradient-to-r from-cyan-400/10 to-blue-500/10'
                                    }`}></div>
                            </div>
                        </div>

                        {/* Main spinner */}
                        <div className="relative z-10">
                            <div className="animate-spin rounded-full h-16 w-16 border-4 border-transparent bg-gradient-to-r from-cyan-400 to-blue-500 mx-auto mb-6"></div>
                            <div className="animate-bounce">
                                <div className="text-4xl">🚀</div>
                            </div>
                        </div>
                    </div>

                    {/* Loading text */}
                    <div className="mt-8">
                        <div className="flex items-center justify-center space-x-2">
                            <div className="animate-pulse text-cyan-400 text-lg font-semibold">
                                Loading your coding adventure
                            </div>
                            <div className="flex space-x-1">
                                <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"></div>
                                <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                            </div>
                        </div>
                    </div>

                    {/* Quote display */}
                    {loadingQuote && (
                        <div className="mt-4 text-center">
                            <div className={`text-sm leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                {loadingQuote.text}
                            </div>
                            <div className={`text-xs mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                — {loadingQuote.author}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className={`min-h-screen text-white flex items-center justify-center ${isDarkMode
                ? 'bg-gray-900'
                : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900'
                }`}>
                <div className="text-center max-w-md mx-auto p-6">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${isDarkMode ? 'bg-red-500/20' : 'bg-red-100'
                        }`}>
                        <X className={`h-8 w-8 ${isDarkMode ? 'text-red-400' : 'text-red-600'}`} />
                    </div>
                    <h2 className={`text-2xl font-bold mb-4 ${isDarkMode ? 'text-red-400' : 'text-red-600'}`}>Error</h2>
                    <p className={`mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{error}</p>
                    <div className="flex space-x-3 justify-center">
                        <button
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                        >
                            Try Again
                        </button>
                        <button
                            onClick={handleReportIssue}
                            className="px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg transition-colors"
                        >
                            Report Issue
                        </button>
                    </div>
                </div>

                {/* Report Issue Modal - Include in error state */}
                {showReportIssueModal && (
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-gray-800/95 backdrop-blur-sm rounded-xl border border-white/10 max-w-lg w-full">
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-xl font-bold text-red-400">
                                        Report Issue
                                    </h3>
                                    <button
                                        onClick={() => setShowReportIssueModal(false)}
                                        className="text-gray-400 hover:text-white transition-colors"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>
                                <p className="text-gray-300 mb-6">
                                    Please help us improve by reporting the issue you encountered.
                                </p>

                                {/* Issue Type Selection */}
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Issue Type <span className="text-red-400">*</span>
                                    </label>
                                    <select
                                        value={issueType}
                                        onChange={(e) => setIssueType(e.target.value)}
                                        className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                                    >
                                        <option value="">Select issue type...</option>
                                        <option value="lesson-loading">Lesson not loading</option>
                                        <option value="code-execution">Code execution error</option>
                                        <option value="navigation">Navigation issue</option>
                                        <option value="ui-bug">UI/Interface bug</option>
                                        <option value="content-error">Content error</option>
                                        <option value="performance">Performance issue</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>

                                {/* Issue Severity Selection */}
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Severity
                                    </label>
                                    <select
                                        value={issueSeverity}
                                        onChange={(e) => setIssueSeverity(e.target.value)}
                                        className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                                    >
                                        <option value="low">Low - Minor inconvenience</option>
                                        <option value="medium">Medium - Affects functionality</option>
                                        <option value="high">High - Blocks progress</option>
                                        <option value="critical">Critical - System unusable</option>
                                    </select>
                                </div>

                                {/* Description Field */}
                                <div className="mb-6">
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Description (Optional)
                                    </label>
                                    <textarea
                                        value={issueDescription}
                                        onChange={(e) => setIssueDescription(e.target.value)}
                                        placeholder="Please provide additional details about the issue..."
                                        className="w-full h-32 p-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                                    />
                                </div>

                                <div className="flex space-x-3">
                                    <button
                                        onClick={() => setShowReportIssueModal(false)}
                                        className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors text-sm"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={submitIssueReport}
                                        disabled={!issueType.trim()}
                                        className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg transition-colors text-sm"
                                    >
                                        Submit Report
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // No data state (only show if lesson is not locked)
    if ((!project || !currentLesson) && !(!isLessonAccessible && !subscriptionLoading && lockedLessonInfo)) {
        return (
            <div className={`min-h-screen text-white flex items-center justify-center ${isDarkMode
                ? 'bg-gray-900'
                : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900'
                }`}>
                <div className="text-center max-w-md mx-auto p-6">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${isDarkMode ? 'bg-gray-500/20' : 'bg-gray-200'
                        }`}>
                        <X className={`h-8 w-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                    </div>
                    <h2 className={`text-2xl font-bold mb-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>No Data</h2>
                    <p className={`mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Project or lesson not found.</p>
                    <div className="flex space-x-3 justify-center">
                        <button
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                        >
                            Try Again
                        </button>
                        <button
                            onClick={handleReportIssue}
                            className="px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg transition-colors"
                        >
                            Report Issue
                        </button>
                    </div>
                </div>

                {/* Report Issue Modal - Include in no data state */}
                {showReportIssueModal && (
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-gray-800/95 backdrop-blur-sm rounded-xl border border-white/10 max-w-lg w-full">
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-xl font-bold text-red-400">
                                        Report Issue
                                    </h3>
                                    <button
                                        onClick={() => setShowReportIssueModal(false)}
                                        className="text-gray-400 hover:text-white transition-colors"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>
                                <p className="text-gray-300 mb-6">
                                    Please help us improve by reporting the issue you encountered.
                                </p>

                                {/* Issue Type Selection */}
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Issue Type <span className="text-red-400">*</span>
                                    </label>
                                    <select
                                        value={issueType}
                                        onChange={(e) => setIssueType(e.target.value)}
                                        className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                                    >
                                        <option value="">Select issue type...</option>
                                        <option value="lesson-loading">Lesson not loading</option>
                                        <option value="code-execution">Code execution error</option>
                                        <option value="navigation">Navigation issue</option>
                                        <option value="ui-bug">UI/Interface bug</option>
                                        <option value="content-error">Content error</option>
                                        <option value="performance">Performance issue</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>

                                {/* Issue Severity Selection */}
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Severity
                                    </label>
                                    <select
                                        value={issueSeverity}
                                        onChange={(e) => setIssueSeverity(e.target.value)}
                                        className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                                    >
                                        <option value="low">Low - Minor inconvenience</option>
                                        <option value="medium">Medium - Affects functionality</option>
                                        <option value="high">High - Blocks progress</option>
                                        <option value="critical">Critical - System unusable</option>
                                    </select>
                                </div>

                                {/* Description Field */}
                                <div className="mb-6">
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Description (Optional)
                                    </label>
                                    <textarea
                                        value={issueDescription}
                                        onChange={(e) => setIssueDescription(e.target.value)}
                                        placeholder="Please provide additional details about the issue..."
                                        className="w-full h-32 p-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                                    />
                                </div>

                                <div className="flex space-x-3">
                                    <button
                                        onClick={() => setShowReportIssueModal(false)}
                                        className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors text-sm"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={submitIssueReport}
                                        disabled={!issueType.trim()}
                                        className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg transition-colors text-sm"
                                    >
                                        Submit Report
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className={`text-white ${isDarkMode
            ? 'bg-gray-900'
            : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900'
            }`}>
            {/* Collapsible Menu */}
            <div className={`lesson-sidebar fixed left-0 top-0 h-full z-50 transition-transform duration-300 ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'
                } ${isDarkMode
                    ? 'bg-gray-900 border-r border-white/10'
                    : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 border-r border-gray-200'
                }`}>
                <div className="w-full sm:w-80 lg:w-80 h-full flex flex-col">
                    <div className={`p-4 border-b flex items-center justify-between ${isDarkMode ? 'border-white/10' : 'border-gray-200'
                        }`}>
                        <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'
                            }`}>Course Modules</h3>
                        <button
                            onClick={() => setIsMenuOpen(false)}
                            className={`p-1 rounded transition-colors ${isDarkMode
                                ? 'hover:bg-white/10 text-white'
                                : 'hover:bg-gray-100 text-gray-700'
                                }`}
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Back to Basics Button */}
                    <div className="px-4 py-2 border-b border-gray-200/50 dark:border-white/10">
                        <button
                            onClick={() => navigate('/basics')}
                            className={`flex items-center space-x-2 text-sm font-medium transition-colors ${isDarkMode
                                ? 'text-gray-300 hover:text-white'
                                : 'text-gray-600 hover:text-gray-900'
                                }`}
                        >
                            <ArrowUp className="h-4 w-4 rotate-[-90deg]" />
                            <span>Back to Basics</span>
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4">
                        <div className="space-y-2">
                            {modules.map((module, moduleIndex) => {
                                const isExpanded = expandedModules.has(moduleIndex);
                                const isCurrentModule = moduleIndex === currentModuleIndex;

                                // Check if module is completed (all lessons in the module are completed)
                                const isModuleCompleted = module.lessons.every(lesson => {
                                    const lessonKey = `${module.id}_${lesson.id}`;
                                    return completedLessons.has(lessonKey);
                                });

                                return (
                                    <div key={module.id} className="space-y-1">
                                        {/* Module Header - Clickable to toggle */}
                                        <button
                                            onClick={() => toggleModule(moduleIndex)}
                                            className={`w-full text-left rounded-lg p-3 transition-all duration-200 ${isCurrentModule
                                                ? isDarkMode
                                                    ? 'bg-gray-700/30 ring-2 ring-cyan-400/50 hover:bg-gray-700/50'
                                                    : 'bg-blue-50 ring-2 ring-blue-400/50 hover:bg-blue-100'
                                                : isDarkMode
                                                    ? 'bg-gray-700/30 hover:bg-gray-700/50'
                                                    : 'bg-gray-100/50 hover:bg-gray-200/50'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex-1 flex items-center">
                                                    {isModuleCompleted && (
                                                        <Check className="h-4 w-4 text-green-400 mr-2 flex-shrink-0" />
                                                    )}
                                                    <div>
                                                        <h4 className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-cyan-400' : 'text-blue-600'}`}>
                                                            Module {moduleIndex + 1}: {module.title}
                                                            {moduleIndex > 0 && !hasActiveSubscription && (
                                                                <span className="ml-2 text-xs text-amber-400">(Premium)</span>
                                                            )}
                                                        </h4>
                                                        {isModuleCompleted && (
                                                            <p className="text-xs text-green-400">Completed</p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="ml-2 flex-shrink-0">
                                                    {isExpanded ? (
                                                        <ChevronDown className={`h-4 w-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                                                            }`} />
                                                    ) : (
                                                        <ChevronRight className={`h-4 w-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                                                            }`} />
                                                    )}
                                                </div>
                                            </div>
                                        </button>

                                        {/* Lessons in Module - Only show if expanded */}
                                        {isExpanded && (
                                            <div className="ml-4 space-y-1">
                                                {module.lessons.map((lesson, lessonIndex) => {
                                                    const lessonKey = `${module.id}_${lesson.id}`;
                                                    const isCompleted = completedLessons.has(lessonKey);
                                                    const isLocked = isLessonLocked(moduleIndex, lessonIndex);

                                                    // Determine lock reason for better labeling
                                                    const isSubscriptionRequired = (moduleIndex === 0 && lessonIndex >= 3) || moduleIndex > 0;

                                                    return (
                                                        <button
                                                            key={lesson.id}
                                                            onClick={() => !isLocked && goToLesson(moduleIndex, lessonIndex)}
                                                            disabled={isLocked}
                                                            className={`w-full text-left p-2 rounded-lg transition-all duration-200 ${isLocked
                                                                ? 'opacity-50 cursor-not-allowed'
                                                                : moduleIndex === currentModuleIndex && lessonIndex === currentLessonIndex
                                                                    ? isDarkMode
                                                                        ? 'bg-cyan-500/20 border border-cyan-400/50'
                                                                        : 'bg-blue-100 border border-blue-300'
                                                                    : isDarkMode
                                                                        ? 'hover:bg-white/10 border border-transparent'
                                                                        : 'hover:bg-gray-100 border border-transparent'
                                                                }`}
                                                        >
                                                            <div className="flex items-center">
                                                                {isCompleted ? (
                                                                    <Check className="h-3 w-3 text-green-400 mr-2" />
                                                                ) : isLocked ? (
                                                                    <Lock className="h-3 w-3 text-gray-500 mr-2" />
                                                                ) : (
                                                                    <Circle className={`h-3 w-3 mr-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                                                                        }`} />
                                                                )}
                                                                <span className={`text-xs font-medium ${isLocked
                                                                    ? 'text-gray-500'
                                                                    : isDarkMode ? 'text-gray-300' : 'text-gray-700'
                                                                    }`}>
                                                                    Lesson {lesson.number}
                                                                    {isLocked && isSubscriptionRequired && (
                                                                        <span className="ml-1 text-xs text-amber-400">(Premium)</span>
                                                                    )}
                                                                </span>
                                                            </div>
                                                            <p className={`text-xs ml-5 ${isLocked
                                                                ? 'text-gray-500'
                                                                : isDarkMode ? 'text-gray-300' : 'text-gray-600'
                                                                }`}>{lesson.title}</p>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content or Locked Lesson Display */}
            {!isLessonAccessible && !subscriptionLoading && lockedLessonInfo ? (
                // Locked Lesson Display - Replace entire lesson content
                <div className="flex items-center justify-center h-[calc(100dvh-4rem)]">
                    <div className="text-center max-w-2xl mx-auto px-6">
                        {lockedLessonInfo.reason === 'subscription_required' ? (
                            // Subscription Required
                            <div className="mb-8">
                                <div className="relative mb-8">
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <div className="animate-pulse">
                                            <div className={`w-32 h-32 rounded-full blur-xl ${isDarkMode
                                                ? 'bg-gradient-to-r from-amber-400/20 to-orange-500/20'
                                                : 'bg-gradient-to-r from-amber-400/10 to-orange-500/10'
                                                }`}></div>
                                        </div>
                                    </div>
                                    <div className="relative z-10">
                                        <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg ${isDarkMode
                                            ? 'bg-gradient-to-br from-amber-500 to-orange-600'
                                            : 'bg-gradient-to-br from-amber-500 to-orange-600'
                                            }`}>
                                            <Lock className="w-12 h-12 text-white" />
                                        </div>
                                    </div>
                                </div>
                                <h2 className={`text-4xl font-bold mb-4 ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                                    Premium Content
                                </h2>
                                <p className={`text-xl mb-8 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                    This module requires an active subscription to access. Subscribe now to unlock all programming modules and premium content.
                                </p>
                                <div className="flex space-x-4 justify-center">
                                    <button
                                        onClick={() => navigate('/basics')}
                                        className={`px-6 py-3 rounded-lg transition-colors ${isDarkMode
                                            ? 'bg-gray-600 hover:bg-gray-700'
                                            : 'bg-gray-300 hover:bg-gray-400'
                                            }`}
                                    >
                                        Back to Basics
                                    </button>
                                    <button
                                        onClick={() => navigate('/subscribe')}
                                        className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white rounded-lg transition-all duration-200 font-medium"
                                    >
                                        Subscribe Now
                                    </button>
                                </div>
                            </div>
                        ) : lockedLessonInfo.reason === 'sequential_required' ? (
                            // Sequential Learning Required
                            <div className="mb-8">
                                <div className="relative mb-8">
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <div className="animate-pulse">
                                            <div className={`w-32 h-32 rounded-full blur-xl ${isDarkMode
                                                ? 'bg-gradient-to-r from-blue-400/20 to-cyan-500/20'
                                                : 'bg-gradient-to-r from-blue-400/10 to-cyan-500/10'
                                                }`}></div>
                                        </div>
                                    </div>
                                    <div className="relative z-10">
                                        <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg ${isDarkMode
                                            ? 'bg-gradient-to-br from-blue-500 to-cyan-600'
                                            : 'bg-gradient-to-br from-blue-500 to-cyan-600'
                                            }`}>
                                            <Lock className="w-12 h-12 text-white" />
                                        </div>
                                    </div>
                                </div>
                                <h2 className={`text-4xl font-bold mb-4 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                                    Lesson Locked
                                </h2>
                                <p className={`text-xl mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                    You need to complete the previous lessons before accessing this one.
                                </p>
                                {lockedLessonInfo.nextAvailableLesson && (
                                    <div className={`mb-8 p-6 rounded-xl ${isDarkMode
                                        ? 'bg-gray-800/50 border border-gray-700'
                                        : 'bg-blue-50 border border-blue-200'
                                        }`}>
                                        <h3 className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                                            Continue with:
                                        </h3>
                                        <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                            Module {lockedLessonInfo.nextAvailableLesson.moduleIndex + 1}, Lesson {lockedLessonInfo.nextAvailableLesson.lessonIndex + 1}
                                        </p>
                                        <p className={`text-lg mt-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                            {lockedLessonInfo.nextAvailableLesson.lesson.title}
                                        </p>
                                    </div>
                                )}
                                <div className="flex space-x-4 justify-center">
                                    <button
                                        onClick={() => navigate('/basics')}
                                        className={`px-6 py-3 rounded-lg transition-colors ${isDarkMode
                                            ? 'bg-gray-600 hover:bg-gray-700'
                                            : 'bg-gray-300 hover:bg-gray-400'
                                            }`}
                                    >
                                        Back to Basics
                                    </button>
                                    <button
                                        onClick={handleGoToNextLesson}
                                        className="px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white rounded-lg transition-all duration-200 font-medium"
                                    >
                                        Continue Learning
                                    </button>
                                </div>
                            </div>
                        ) : (
                            // Fallback for any other reasons
                            <div className="mb-8">
                                <div className="relative mb-8">
                                    <div className="relative z-10">
                                        <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg ${isDarkMode
                                            ? 'bg-gradient-to-br from-gray-500 to-gray-600'
                                            : 'bg-gradient-to-br from-gray-500 to-gray-600'
                                            }`}>
                                            <Lock className="w-12 h-12 text-white" />
                                        </div>
                                    </div>
                                </div>
                                <h2 className={`text-4xl font-bold mb-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                    Access Denied
                                </h2>
                                <p className={`text-xl mb-8 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                    You don't have access to this lesson.
                                </p>
                                <div className="flex space-x-4 justify-center">
                                    <button
                                        onClick={() => navigate('/basics')}
                                        className={`px-6 py-3 rounded-lg transition-colors ${isDarkMode
                                            ? 'bg-gray-600 hover:bg-gray-700'
                                            : 'bg-gray-300 hover:bg-gray-400'
                                            }`}
                                    >
                                        Back to Basics
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                // Normal Lesson Content
                <div className="flex relative lesson-container pt-16 pb-12 lg:pb-0 overflow-hidden" style={{ height: '100dvh' }}>
                    {/* Left Side - Lesson Content */}
                    <div className={`flex flex-col w-full overflow-hidden lg:w-auto ${activeMobileTab === 'lesson' ? 'block' : 'hidden'} lg:block`} style={{ width: window.innerWidth >= 1024 ? `${leftPanelWidth}%` : '100%' }}>



                        {/* Lesson Content */}
                        <div className="lesson-content flex-1 h-full overflow-y-auto px-3 lg:px-6 py-6">
                            <div className="max-w-4xl">
                                <div className="mb-6">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center">
                                            <span className={`px-2 py-0 rounded text-xs font-medium mr-3 ${isDarkMode
                                                ? 'bg-cyan-500/20 text-cyan-400'
                                                : 'bg-blue-100 text-blue-700'
                                                }`}>
                                                Module {currentModuleIndex + 1}
                                            </span>
                                            <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                                }`}>
                                                Lesson {currentLessonIndex + 1} of {currentModule?.lessons.length || 0}
                                            </span>
                                        </div>
                                        <button
                                            onClick={scrollToAssignment}
                                            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 ${isDarkMode
                                                ? 'bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white'
                                                : 'bg-gray-200 hover:bg-gray-300 text-gray-700 hover:text-gray-900'
                                                }`}
                                        >
                                            Go to Assignment
                                        </button>
                                    </div>
                                    {currentLesson && currentModule && completedLessons.has(`${currentModule.id}_${currentLesson.id}`) && (
                                        <div className="flex items-center justify-end mb-4">
                                            <div className="flex items-center text-green-400">
                                                <Check className="h-5 w-5 mr-2" />
                                                <span className="text-sm font-medium">Completed</span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Markdown Content */}
                                <div className="markdown-content prose prose-invert max-w-none leading-relaxed">
                                    <ReactMarkdown
                                        remarkPlugins={[remarkGfm]}
                                        components={markdownComponents}
                                    >
                                        {currentLesson?.lesson}
                                    </ReactMarkdown>
                                </div>

                                {/* Assignment */}
                                {currentLesson?.assignment && (
                                    <div className={`mt-8 rounded-xl p-6 ${isDarkMode
                                        ? 'bg-gray-800/60'
                                        : 'bg-gray-100/80'
                                        }`}>
                                        <div className={`prose max-w-none ${isDarkMode ? 'prose-invert' : 'prose-gray'
                                            }`}>
                                            <ReactMarkdown
                                                remarkPlugins={[remarkGfm]}
                                                components={assignmentMarkdownComponents}
                                            >
                                                {currentLesson?.assignment}
                                            </ReactMarkdown>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>

                    {/* Resize Handle */}
                    <div
                        ref={resizeRef}
                        onMouseDown={handleMouseDown}
                        className={`hidden lg:block w-1 cursor-col-resize transition-colors hover:bg-blue-500/20 ${isResizing ? 'bg-blue-500/30' : 'bg-transparent'
                            } ${isDarkMode ? 'border-white/10' : 'border-gray-200'}`}
                        style={{ minWidth: '4px' }}
                    />

                    {/* Right Side - Code Editor */}
                    <div className={`flex flex-col border-l w-full lg:w-auto ${isDarkMode ? 'border-white/10' : 'border-gray-200'
                        } ${activeMobileTab === 'editor' ? 'block' : 'hidden'} lg:block`} style={{
                            width: window.innerWidth >= 1024 ? `${100 - leftPanelWidth}%` : '100%',
                            height: window.innerWidth <= 768
                                ? '' // Account for mobile tab buttons at bottom
                                : 'calc(100dvh - 4rem)' // Desktop height
                        }}>


                        {/* Monaco Editor */}
                        <div className="relative grow" style={{
                            height: window.innerWidth <= 768
                                ? '' // Account for mobile tab buttons (~60px) + analysis section (~260px)
                                : 'calc(100dvh - 4rem - 240px)' // Desktop height
                        }}>
                            {editorLoading && (
                                <div className={`absolute inset-0 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg ${isDarkMode ? 'bg-gray-800/50' : 'bg-white/50'
                                    }`}>
                                    <div className="flex flex-col items-center space-y-3">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
                                        <p className={`text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'
                                            }`}>Loading lesson code...</p>
                                    </div>
                                </div>
                            )}

                            {/* Editor Overlay Buttons - Bottom Right */}
                            <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-2 items-end">
                                {/* Run Button */}
                                <button
                                    onClick={runCode}
                                    disabled={isRunning || runButtonCooldown}
                                    className={`flex items-center min-w-16 px-2 py-1.5 text-xs font-medium rounded-md shadow-lg backdrop-blur-sm transition-all duration-200 ${isCorrect
                                        ? isDarkMode
                                            ? 'bg-gray-700/80 text-white hover:bg-gray-600/80'
                                            : 'bg-gray-200/80 text-gray-700 hover:bg-gray-300/80'
                                        : isDarkMode
                                            ? 'bg-cyan-600/90 text-white hover:bg-cyan-500/90 disabled:bg-gray-600/50 disabled:text-gray-400 disabled:cursor-not-allowed'
                                            : 'bg-cyan-500/90 text-white hover:bg-cyan-400/90 disabled:bg-gray-400/50 disabled:text-gray-500 disabled:cursor-not-allowed'
                                        }`}
                                >
                                    <Play className="h-3 w-3 mr-1.5" />
                                    {isRunning ? 'Running...' : runButtonCooldown ? 'Wait...' : 'Run'}
                                </button>

                                {/* Chat Toggle Button */}
                                <button
                                    onClick={() => setIsChatOpen(!isChatOpen)}
                                    className={`flex items-center min-w-16 px-2 py-1.5 text-xs font-medium rounded-md shadow-lg backdrop-blur-sm transition-all duration-200 ${isChatOpen
                                        ? isDarkMode
                                            ? 'bg-cyan-600/90 text-white'
                                            : 'bg-cyan-500/90 text-white'
                                        : isDarkMode
                                            ? 'bg-gray-700/80 text-cyan-400 hover:bg-cyan-600/90 hover:text-white'
                                            : 'bg-gray-200/80 text-cyan-600 hover:bg-cyan-500/90 hover:text-white'
                                        }`}
                                >
                                    <MessageCircle className="h-3 w-3 mr-1.5" />
                                    Chat
                                </button>
                            </div>
                            <Editor
                                height="100%"
                                defaultLanguage="python"
                                value={code}
                                onChange={(value) => {
                                    const newCode = value || '';
                                    setCode(newCode);
                                    saveCodeToProgress(newCode);
                                }}
                                onMount={handleEditorDidMount}
                                theme={isEditorDarkMode ? "vs-dark" : "vs-light"}
                                options={{
                                    fontSize: 14,
                                    minimap: { enabled: false },
                                    scrollBeyondLastLine: false,
                                    automaticLayout: true,
                                    padding: { top: 16, bottom: 16 },
                                    lineNumbers: 'on',
                                    renderLineHighlight: 'line',
                                    selectOnLineNumbers: true,
                                    roundedSelection: false,
                                    readOnly: false,
                                    cursorStyle: 'line',
                                    wordWrap: 'on',
                                    folding: true,
                                    lineDecorationsWidth: 10,
                                    lineNumbersMinChars: 3,
                                    glyphMargin: false,
                                    contextmenu: true,
                                    mouseWheelZoom: true,
                                    smoothScrolling: true,
                                    cursorBlinking: 'blink',
                                    cursorSmoothCaretAnimation: "on",
                                    cursorWidth: 0,
                                    fontFamily: 'Monaco, Menlo, "Ubuntu Mono", monospace',
                                }}
                            />
                        </div>

                        {/* Action Buttons */}
                        <div className={`px-3 py-0 flex items-center justify-between border-t border-b ${isDarkMode
                            ? 'bg-gray-800/30 border-white/5'
                            : 'bg-gray-50/50 border-gray-300/30'
                            }`}>
                            <div className="flex items-center space-x-2">
                                <EditorThemeToggle size="sm" />
                            </div>
                            <div className="flex items-center space-x-1">
                                {/* Report a Problem Button */}
                                <button
                                    onClick={handleReportIssue}
                                    className={`flex items-center px-2 py-0 text-xs transition-colors ${isDarkMode
                                        ? 'text-orange-400 hover:text-orange-300'
                                        : 'text-orange-600 hover:text-orange-500'
                                        }`}
                                >
                                    <AlertTriangle className="h-3 w-3 mr-1" />
                                    Report a problem
                                </button>

                                {currentLesson && !showSolution && (
                                    <button
                                        onClick={() => {
                                            if (currentLessonAttempts >= 3) {
                                                setShowSolution(true);
                                            } else {
                                                setShowAttemptNotification(true);
                                                // Hide notification after 5 seconds
                                                setTimeout(() => {
                                                    setShowAttemptNotification(false);
                                                }, 5000);
                                            }
                                        }}
                                        className={`flex items-center px-2 py-0 text-xs transition-colors ${isDarkMode
                                            ? 'text-white hover:text-gray-400'
                                            : 'text-gray-700 hover:text-gray-500'
                                            }`}
                                    >
                                        <Eye className="h-3 w-3 mr-1" />
                                        View Solution
                                    </button>
                                )}


                                {/* Next Lesson Button - Primary when assignment is completed */}
                                {isCorrect && getNextLesson() && (
                                    <button
                                        onClick={goToNextLesson}
                                        className="flex items-center px-2 py-0 text-xs transition-colors text-green-500 hover:text-green-600"
                                    >
                                        <Play className="h-3 w-3 mr-1" />
                                        Next
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Analysis Section */}
                        <div className={`pb-4 max-h-56 min-h-44 flex flex-col ${isDarkMode ? 'bg-gray-800/30' : 'bg-gray-50/50'}`}>
                            <div className="flex items-center justify-between ps-2 mb-2 flex-shrink-0 border-b border-gray-400/30 dark:border-white/5">
                                <div className="flex">
                                    <button
                                        onClick={() => setActiveTab('output')}
                                        className={`px-3 py-2 text-xs font-medium transition-colors ${activeTab === 'output' ? isDarkMode ? 'text-cyan-400 underline' : 'text-cyan-600 underline' : isDarkMode ? 'text-gray-400 hover:text-gray-200' : 'text-gray-600 hover:text-gray-800'}`}
                                    >
                                        OUTPUT
                                    </button>
                                    <button
                                        onClick={() => setActiveTab('analysis')}
                                        className={`px-3 py-2 text-xs font-medium transition-colors ${activeTab === 'analysis' ? isDarkMode ? 'text-cyan-400 underline' : 'text-cyan-600 underline' : isDarkMode ? 'text-gray-400 hover:text-gray-200' : 'text-gray-600 hover:text-gray-800'}`}
                                    >
                                        AI ANALYSIS
                                    </button>
                                </div>
                            </div>
                            <div className="flex-1 text-sm overflow-y-auto min-h-0 px-4 max-h-[124px]">
                                {activeTab === 'output' ? (
                                    !output ? (
                                        <div className="flex items-center py-2">
                                            <Lightbulb className={`h-4 w-4 mr-2 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
                                            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Execute the code to see the output</p>
                                        </div>
                                    ) : (
                                        <div className={`text-sm font-mono whitespace-pre-wrap ${isDarkMode ? 'text-gray-300' : 'text-gray-700'} ${hasError ? 'text-red-400' : ''}`}>
                                            {output}
                                        </div>
                                    )
                                ) : (
                                    // AI Analysis Tab
                                    !output ? (
                                        <div className="flex items-center py-2">
                                            <Lightbulb className={`h-4 w-4 mr-2 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
                                            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                                Execute the code to get AI recommendations
                                            </p>
                                        </div>
                                    ) : isAnalyzing ? (
                                        <div className="text-center flex items-center justify-center py-4">
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-cyan-400 mr-2"></div>
                                            <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Analyzing...</p>
                                        </div>
                                    ) : aiAnalysis && aiAnalysis.success && aiAnalysis.data ? (
                                        <div className="space-y-2">
                                            {aiAnalysis.data.aiAnalysis.weaknesses && aiAnalysis.data.aiAnalysis.weaknesses.length > 0 ? (
                                                <div className="flex items-start">
                                                    <span className="text-red-500 mr-2 text-sm">🔧</span>
                                                    <p className="text-sm text-red-500 font-mono">{aiAnalysis.data.aiAnalysis.weaknesses[0]}</p>
                                                </div>
                                            ) : (
                                                <div className="flex items-start">
                                                    <span className="text-cyan-400 mr-2 text-sm">💡</span>
                                                    <div className="flex-1">
                                                        <p className="text-sm text-cyan-400 font-medium mb-2">AI Feedback:</p>
                                                        <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{aiAnalysis.data.aiAnalysis.feedback}</ReactMarkdown>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="flex items-center py-2">
                                            <Lightbulb className={`h-4 w-4 mr-2 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
                                            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Execute the code to get AI recommendations</p>
                                        </div>
                                    )
                                )}
                            </div>
                        </div>

                        {/* Hint Section */}
                        <div className={`px-4 pt-1 min-h-8 border-t border-gray-400/30 dark:border-white/5 ${isDarkMode ? 'bg-gray-800/30' : 'bg-gray-50/50'}`}>
                            {output && aiAnalysis && aiAnalysis.success && aiAnalysis.data && aiAnalysis.data.aiAnalysis.hints && aiAnalysis.data.aiAnalysis.hints.length > 0 ? (
                                !showHint ? (
                                    <div className="flex items-center h-full">
                                        <button
                                            onClick={() => setShowHint(true)}
                                            className={`flex items-center text-sm transition-colors hover:underline ${isDarkMode ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-700'}`}
                                        >
                                            <Lightbulb className="h-4 w-4 mr-1 text-orange-500" />
                                            Need a hint?
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex items-start max-h-32 overflow-y-auto">
                                        <Lightbulb className="h-4 w-4 text-orange-500 mr-3 mt-0.5 flex-shrink-0" />
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                            {aiAnalysis.data.aiAnalysis.hints[0]}
                                        </p>
                                    </div>
                                )
                            ) : (
                                <div className="flex items-center h-full">
                                    <div className="flex items-center text-sm text-gray-500">
                                        <Lightbulb className="h-4 w-4 mr-1 text-orange-500" />
                                        Run code to receive hints
                                    </div>
                                </div>
                            )}
                        </div>

                    </div>


                    {/* Chat Sidebar Overlay */}
                    <div className={`fixed top-16 right-0 w-full sm:w-1/4 h-[calc(100dvh-4rem)] sm:h-[calc(100dvh-4rem)] flex flex-col border-l z-50 transform transition-transform duration-300 ${isChatOpen ? 'translate-x-0' : 'translate-x-full'
                        } ${isDarkMode
                            ? 'border-white/10 bg-gray-900 shadow-2xl'
                            : 'border-gray-200 bg-gradient-to-br from-gray-50 via-white to-gray-100 shadow-2xl'
                        }`}>
                        {/* Chat Header */}
                        <div className={`border-b px-4 py-3 flex items-center ${isDarkMode
                            ? 'bg-gray-900 border-white/10'
                            : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 border-gray-200'
                            }`}>
                            <div className="flex items-center justify-between w-full">
                                <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'
                                    }`}>Coding Colleague</h3>
                                <button
                                    onClick={() => setIsChatOpen(false)}
                                    className={`p-1 rounded-md transition-colors ${isDarkMode
                                        ? 'hover:bg-white/10 text-gray-400 hover:text-white'
                                        : 'hover:bg-gray-100 text-gray-500 hover:text-gray-700'
                                        }`}
                                    title="Close chat"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        {/* Chat Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                            {isLoadingChatHistory ? (
                                <div className="flex flex-col items-center justify-center h-full text-center">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400 mb-4"></div>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                        }`}>Loading chat history...</p>
                                </div>
                            ) : chatMessages.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full text-center">
                                    <MessageCircle className={`h-12 w-12 mb-4 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'
                                        }`} />
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                        }`}>
                                        Start a conversation with your coding colleague!
                                    </p>
                                    <p className={`text-xs mt-2 ${isDarkMode ? 'text-gray-500' : 'text-gray-500'
                                        }`}>
                                        Ask questions about the lesson, get help with coding, or request explanations.
                                    </p>
                                </div>
                            ) : (
                                <>
                                    {chatMessages.map((message) => (
                                        <div key={message.id} className="mb-4">
                                            {message.isUser ? (
                                                // User message with bubble design
                                                <div className="flex justify-end">
                                                    <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm border ${isDarkMode
                                                        ? 'bg-cyan-500/20 text-cyan-100 border-cyan-400/30'
                                                        : 'bg-cyan-100 text-cyan-800 border-cyan-300'
                                                        }`}>
                                                        <p>{message.text}</p>
                                                    </div>
                                                </div>
                                            ) : (
                                                // Agent response as markdown without bubble
                                                <div className="max-w-none">
                                                    <ReactMarkdown
                                                        remarkPlugins={[remarkGfm]}
                                                        components={{
                                                            h1: ({ children }: any) => (
                                                                <h1 className={`text-lg font-bold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'
                                                                    }`}>
                                                                    {children}
                                                                </h1>
                                                            ),
                                                            h2: ({ children }: any) => (
                                                                <h2 className={`text-base font-bold mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'
                                                                    }`}>
                                                                    {children}
                                                                </h2>
                                                            ),
                                                            h3: ({ children }: any) => (
                                                                <h3 className={`text-sm font-semibold mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'
                                                                    }`}>
                                                                    {children}
                                                                </h3>
                                                            ),
                                                            p: ({ children }: any) => (
                                                                <p className={`mb-3 leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                                                                    }`}>
                                                                    {children}
                                                                </p>
                                                            ),
                                                            ul: ({ children }: any) => (
                                                                <ul className={`mb-3 space-y-1 pl-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                                                                    }`}>
                                                                    {children}
                                                                </ul>
                                                            ),
                                                            ol: ({ children }: any) => (
                                                                <ol className={`mb-3 space-y-1 pl-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                                                                    }`}>
                                                                    {children}
                                                                </ol>
                                                            ),
                                                            li: ({ children }: any) => (
                                                                <li className="leading-relaxed">
                                                                    {children}
                                                                </li>
                                                            ),
                                                            strong: ({ children }: any) => (
                                                                <strong className={`font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'
                                                                    }`}>
                                                                    {children}
                                                                </strong>
                                                            ),
                                                            em: ({ children }: any) => (
                                                                <em className={`italic ${isDarkMode ? 'text-gray-200' : 'text-gray-800'
                                                                    }`}>
                                                                    {children}
                                                                </em>
                                                            ),
                                                            blockquote: ({ children }: any) => (
                                                                <blockquote className={`border-l-4 border-cyan-400 pl-4 py-2 mb-3 rounded-r ${isDarkMode ? 'bg-gray-700/20' : 'bg-gray-100'
                                                                    }`}>
                                                                    <div className={`italic ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                                                                        }`}>
                                                                        {children}
                                                                    </div>
                                                                </blockquote>
                                                            ),
                                                            code({ className, children, ...props }: any) {
                                                                const match = /language-(\w+)/.exec(className || '');
                                                                return match ? (
                                                                    <div className="code-block-scrollbar">
                                                                        <SyntaxHighlighter
                                                                            style={isDarkMode ? vscDarkPlus : vs}
                                                                            language={match[1]}
                                                                            PreTag="div"
                                                                            customStyle={{
                                                                                margin: 0,
                                                                                padding: '16px',
                                                                                background: 'transparent',
                                                                                fontSize: '14px',
                                                                                lineHeight: '1.6',
                                                                                overflow: 'auto',
                                                                            }}
                                                                            {...props}
                                                                        >
                                                                            {String(children).replace(/\n$/, '')}
                                                                        </SyntaxHighlighter>
                                                                    </div>
                                                                ) : (
                                                                    <code className={`${className} ${isDarkMode
                                                                        ? 'bg-gray-700 text-gray-200 px-1 py-0 rounded'
                                                                        : 'bg-gray-100 text-gray-800 px-1 py-0 rounded'
                                                                        }`} {...props}>
                                                                        {children}
                                                                    </code>
                                                                );
                                                            },
                                                        }}
                                                    >
                                                        {message.text}
                                                    </ReactMarkdown>
                                                    <p className={`text-[10px] mt-2 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'
                                                        }`}>
                                                        {message.timestamp.toLocaleTimeString('en-US', {
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    ))}

                                    {/* Loading state with shimmer effect - show until first chunk received */}
                                    {isChatbotLoading && streamingMessageId && !hasReceivedFirstChunk && (
                                        <div className="mb-4">
                                            <div className="flex items-center space-x-2 mb-2">
                                                <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                                                <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                                    }`}>Thinking...</span>
                                            </div>
                                            <div className={`prose prose-sm max-w-none ${isDarkMode ? 'prose-invert' : 'prose-gray'
                                                }`}>
                                                <ShimmerEffect isDarkMode={isDarkMode} />
                                            </div>
                                        </div>
                                    )}

                                    {/* Scroll anchor */}
                                    <div ref={chatMessagesEndRef} />
                                </>
                            )}
                        </div>

                        {/* Chat Input */}
                        <div className={`border-t p-4 flex-shrink-0 ${isDarkMode ? 'border-white/10' : 'border-gray-200'
                            }`}>
                            <div className="flex space-x-2">
                                <input
                                    type="text"
                                    value={chatInput}
                                    onChange={(e) => setChatInput(e.target.value)}
                                    disabled={isChatbotLoading}
                                    onKeyPress={(e) => {
                                        if (e.key === 'Enter' && chatInput.trim() && !isChatbotLoading) {
                                            const messageText = chatInput;
                                            setChatInput('');
                                            sendChatMessage(messageText);
                                        }
                                    }}
                                    placeholder={isChatbotLoading ? "Agent is thinking..." : "Ask a question..."}
                                    className={`flex-1 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/50 disabled:opacity-50 disabled:cursor-not-allowed ${isDarkMode
                                        ? 'bg-gray-700/50 border border-gray-600/50 text-white placeholder-gray-400'
                                        : 'bg-gray-100/50 border border-gray-300/50 text-gray-900 placeholder-gray-500'
                                        }`}
                                />
                                <button
                                    onClick={() => {
                                        if (chatInput.trim() && !isChatbotLoading) {
                                            const messageText = chatInput;
                                            setChatInput('');
                                            sendChatMessage(messageText);
                                        }
                                    }}
                                    disabled={!chatInput.trim() || isChatbotLoading}
                                    className="px-3 py-2 bg-cyan-500 hover:bg-cyan-600 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg transition-colors"
                                >
                                    <ArrowUp className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Attempt Notification Banner */}
            {showAttemptNotification && (
                <div className={`fixed top-4 right-4 z-[110] backdrop-blur-sm px-4 py-3 rounded-lg shadow-lg border border-cyan-500/30 max-w-sm ${isDarkMode
                    ? 'bg-gray-800/95 text-gray-200'
                    : 'bg-white/95 text-gray-800'
                    }`}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center">
                            <div className="w-2 h-2 bg-cyan-400 rounded-full mr-3"></div>
                            <div>
                                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-800'
                                    }`}>
                                    Attempt the assignment 3 times at least in order to view the solution
                                </p>
                                <p className="text-xs text-cyan-400 mt-1">
                                    Current attempts: {currentLessonAttempts}/3
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => setShowAttemptNotification(false)}
                            className={`ml-3 transition-colors ${isDarkMode
                                ? 'text-gray-400 hover:text-gray-200'
                                : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Preparing Congratulations Loading Modal */}
            {isPreparingCongratulations && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className={`backdrop-blur-sm rounded-xl border max-w-md w-full ${isDarkMode
                        ? 'bg-gray-800/95 border-white/10'
                        : 'bg-white/95 border-gray-200'
                        }`}>
                        <div className="p-6 text-center">
                            <div className="flex justify-center mb-4">
                                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-yellow-500/20' : 'bg-yellow-100'
                                    }`}>
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400"></div>
                                </div>
                            </div>
                            <h3 className="text-2xl font-bold text-yellow-400 mb-2">
                                🎉 Preparing Your Achievement!
                            </h3>
                            <p className={`mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                                }`}>
                                Generating your certificate and preparing your congratulations...
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Success Modal */}
            {showSuccessModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className={`backdrop-blur-sm rounded-xl border max-w-2xl w-full max-h-[90vh] overflow-y-auto ${isDarkMode
                        ? 'bg-gray-800/95 border-white/10'
                        : 'bg-white/95 border-gray-200'
                        }`}>
                        <div className="p-6 text-center">
                            <div className="flex justify-center mb-4">
                                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-green-500/20' : 'bg-green-100'
                                    }`}>
                                    <Check className="h-8 w-8 text-green-400" />
                                </div>
                            </div>
                            <h3 className="text-2xl font-bold text-green-400 mb-2">
                                🎉 Congratulations!
                            </h3>
                            <p className={`mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                                }`}>
                                You've successfully completed this lesson! Your code is correct and matches the expected output.
                            </p>

                            {/* Rating Section */}
                            {!hasRatedSuccessModal && (
                                <div className="mt-8 pt-6 border-t border-gray-700">
                                    <div className="text-center mb-6">
                                        <h4 className="text-lg font-semibold text-white mb-2">
                                            How was this lesson?
                                        </h4>
                                        <p className="text-gray-400 text-sm">
                                            Your feedback helps us improve our content
                                        </p>
                                    </div>

                                    {/* Star Rating */}
                                    <div className="flex justify-center mb-6">
                                        <StarRating
                                            rating={successModalRating}
                                            onRatingChange={(rating) => {
                                                setSuccessModalRating(rating);
                                                // Also update progress document immediately
                                                handleStarRatingChange(rating);
                                            }}
                                            size="lg"
                                            interactive={true}
                                        />
                                    </div>

                                    {/* Feedback Text Area - Show only for 3 stars or less */}
                                    {successModalRating > 0 && successModalRating <= 3 && (
                                        <div className="mb-6">
                                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                                How can we improve this lesson?
                                            </label>
                                            <textarea
                                                value={successModalFeedback}
                                                onChange={(e) => setSuccessModalFeedback(e.target.value)}
                                                placeholder="Share your thoughts on how we can make this lesson better..."
                                                className="w-full p-3 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent resize-none"
                                                rows={3}
                                            />
                                        </div>
                                    )}

                                    {/* Submit Rating Button */}
                                    <button
                                        onClick={handleSuccessModalRatingSubmit}
                                        disabled={successModalRating === 0 || isSubmittingRating}
                                        className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 disabled:from-gray-500 disabled:to-gray-600 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-all duration-300 transform hover:scale-105 disabled:hover:scale-100 flex items-center justify-center gap-3 shadow-lg hover:shadow-xl disabled:shadow-none mb-6"
                                    >
                                        {isSubmittingRating ? (
                                            <>
                                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                                Submitting...
                                            </>
                                        ) : (
                                            'Submit Rating'
                                        )}
                                    </button>
                                </div>
                            )}

                            {/* Thank you message after rating */}
                            {hasRatedSuccessModal && (
                                <div className="mt-8 pt-6 border-t border-gray-700 mb-6">
                                    <div className="text-center">
                                        <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <Check className="h-6 w-6 text-white" />
                                        </div>
                                        <h4 className="text-lg font-semibold text-white mb-2">
                                            Thank you for your feedback!
                                        </h4>
                                        <p className="text-gray-400 text-sm">
                                            Your rating helps us improve our lessons.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-center space-x-3">
                                {getNextLesson() ? (
                                    <>
                                        <button
                                            onClick={handleSuccessModalClose}
                                            className={`px-6 py-2 rounded-lg transition-colors text-sm ${isDarkMode
                                                ? 'bg-gray-600 hover:bg-gray-700'
                                                : 'bg-gray-300 hover:bg-gray-400'
                                                }`}
                                        >
                                            Stay Here
                                        </button>
                                        {/* Show subscribe button if user is on 3rd lesson of first module without subscription */}
                                        {currentModuleIndex === 0 && currentLessonIndex === 2 && !hasActiveSubscription ? (
                                            <button
                                                onClick={handleSubscribeClick}
                                                className="px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 rounded-lg transition-colors text-sm font-medium"
                                            >
                                                Subscribe to Continue
                                            </button>
                                        ) : (
                                            <button
                                                onClick={goToNextLesson}
                                                className="px-6 py-2 bg-green-500 hover:bg-green-600 rounded-lg transition-colors text-sm"
                                            >
                                                Next Lesson
                                            </button>
                                        )}
                                    </>
                                ) : (
                                    <button
                                        onClick={handleSuccessModalClose}
                                        className="px-6 py-2 bg-green-500 hover:bg-green-600 rounded-lg transition-colors text-sm"
                                    >
                                        {hasActiveSubscription ? "Continue Learning" : "Subscribe to Continue"}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}


            {/* Report Issue Modal */}
            {showReportIssueModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className={`backdrop-blur-sm rounded-xl border max-w-md w-full ${isDarkMode
                        ? 'bg-gray-800/95 border-white/10'
                        : 'bg-white/95 border-gray-200'
                        }`}>
                        <div className="p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-xl font-bold text-red-400">
                                    Report Issue
                                </h3>
                                <button
                                    onClick={() => setShowReportIssueModal(false)}
                                    className={`transition-colors ${isDarkMode
                                        ? 'text-gray-400 hover:text-white'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                            <p className={`mb-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                                }`}>
                                Please describe the issue you encountered. This will help us improve the platform.
                            </p>
                            <textarea
                                value={issueDescription}
                                onChange={(e) => setIssueDescription(e.target.value)}
                                placeholder="Describe the issue..."
                                className={`w-full h-32 p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 resize-none ${isDarkMode
                                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                                    }`}
                            />
                            <div className="flex space-x-3 mt-4">
                                <button
                                    onClick={() => setShowReportIssueModal(false)}
                                    className={`flex-1 px-4 py-2 rounded-lg transition-colors text-sm ${isDarkMode
                                        ? 'bg-gray-700 hover:bg-gray-600 text-white'
                                        : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                                        }`}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={submitIssueReport}
                                    disabled={!issueDescription.trim()}
                                    className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors text-sm"
                                >
                                    Submit Report
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Output Modal */}
            {showOutputModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className={`backdrop-blur-sm rounded-xl border max-w-2xl w-full max-h-[80vh] overflow-hidden ${isDarkMode
                        ? 'bg-gray-800/95 border-white/10'
                        : 'bg-white/95 border-gray-200'
                        }`}>
                        <div className={`px-4 py-3 border-b ${isDarkMode ? 'border-white/10' : 'border-gray-200'}`}>
                            <div className="flex items-center justify-between">
                                <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                    Output
                                </h3>
                                <button
                                    onClick={() => setShowOutputModal(false)}
                                    className={`p-1.5 rounded-md transition-colors ${isDarkMode
                                        ? 'hover:bg-white/10 text-gray-400 hover:text-white'
                                        : 'hover:bg-gray-100 text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        <div className="p-6 overflow-y-auto max-h-[60vh]">
                            <div className={`rounded-lg p-4 font-mono text-sm whitespace-pre-wrap ${hasError
                                ? 'text-red-400'
                                : isDarkMode
                                    ? 'bg-gray-900/50 text-gray-200'
                                    : 'bg-gray-50 text-gray-800'
                                }`}>
                                {output}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Congratulations Modal */}
            <CongratulationsModal
                isOpen={showCongratulationsModal}
                onClose={handleCongratulationsClose}
                congratulationMessage={congratulationMessage}
                onViewCertificate={handleViewCertificate}
                isGeneratingCertificate={isGeneratingCertificate}
                certificateData={certificateData}
                onRatingSubmit={handleRatingSubmit}
                onStarRatingChange={handleStarRatingChange}
                isSubmittingRating={isSubmittingRating}
            />

            {/* Solution Modal */}
            {showSolution && currentLesson && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className={`backdrop-blur-sm rounded-xl border max-w-2xl w-full max-h-[80vh] overflow-hidden ${isDarkMode
                        ? 'bg-gray-800/95 border-white/10'
                        : 'bg-white/95 border-gray-200'
                        }`}>
                        <div className={`px-4 py-3 border-b ${isDarkMode ? 'border-white/10' : 'border-gray-200'
                            }`}>
                            <div className="flex items-center justify-between">
                                <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'
                                    }`}>Solution</h3>
                                <button
                                    onClick={() => setShowSolution(false)}
                                    className={`p-1 rounded transition-colors ${isDarkMode
                                        ? 'hover:bg-white/10 text-white'
                                        : 'hover:bg-gray-100 text-gray-700'
                                        }`}
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                        <div className="p-4 overflow-y-auto max-h-[60vh] relative">
                            {/* Copy Button */}
                            <button
                                onClick={() => copyToClipboard(currentLesson.solutionCode, 'solution-code')}
                                className={`absolute top-4 right-4 z-10 flex items-center px-3 py-2 text-xs rounded-lg transition-all duration-200 ${isDarkMode
                                    ? 'bg-gray-700/80 hover:bg-gray-600/80 text-gray-300 hover:text-white'
                                    : 'bg-gray-200/80 hover:bg-gray-300/80 text-gray-700 hover:text-gray-900'
                                    }`}
                            >
                                {copiedCode.has('solution-code') ? (
                                    <>
                                        <Check className="h-3 w-3 mr-1.5 text-green-400" />
                                        Copied!
                                    </>
                                ) : (
                                    <>
                                        <Copy className="h-3 w-3 mr-1.5" />
                                        Copy
                                    </>
                                )}
                            </button>

                            <div className="prose prose-invert max-w-none">
                                <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    components={{
                                        code: ({ node, inline, className, children, ...props }: any) => {
                                            const match = /language-(\w+)/.exec(className || '');
                                            const language = match ? match[1] : '';
                                            const codeText = String(children).replace(/\n$/, '');

                                            if (!inline && language) {
                                                return (
                                                    <div className="mb-4">
                                                        <SyntaxHighlighter
                                                            language={language}
                                                            style={isDarkMode ? vscDarkPlus : vs}
                                                            customStyle={{
                                                                margin: 0,
                                                                padding: 0,
                                                                background: 'transparent',
                                                                borderRadius: '0.5rem',
                                                                userSelect: 'text',
                                                                WebkitUserSelect: 'text',
                                                                MozUserSelect: 'text',
                                                                msUserSelect: 'text'
                                                            } as any}
                                                            {...props}
                                                        >
                                                            {codeText}
                                                        </SyntaxHighlighter>
                                                    </div>
                                                );
                                            }

                                            return (
                                                <code className={`px-1 py-0 rounded text-sm font-mono ${isDarkMode
                                                    ? 'bg-gray-700 text-gray-200'
                                                    : 'bg-gray-200 text-gray-800'
                                                    }`} {...props}>
                                                    {children}
                                                </code>
                                            );
                                        },
                                        pre: ({ children, ...props }: any) => {
                                            return (
                                                <pre className={`whitespace-pre-wrap font-mono text-sm select-text ${isDarkMode
                                                    ? 'text-gray-200'
                                                    : 'text-gray-800'
                                                    }`} {...props}>
                                                    {children}
                                                </pre>
                                            );
                                        },
                                        p: ({ children, ...props }: any) => {
                                            // Check if the paragraph contains only code-like content
                                            const text = String(children).trim();
                                            if (text && !text.includes(' ') && (text.includes('=') || text.includes('(') || text.includes('{') || text.includes('[') || text.includes('def ') || text.includes('class ') || text.includes('import ') || text.includes('print('))) {
                                                return (
                                                    <pre className={`whitespace-pre-wrap font-mono text-sm mb-2 select-text ${isDarkMode
                                                        ? 'text-gray-200'
                                                        : 'text-gray-800'
                                                        }`} {...props}>
                                                        {children}
                                                    </pre>
                                                );
                                            }
                                            return <p {...props}>{children}</p>;
                                        }
                                    }}
                                >
                                    {currentLesson.solutionCode.startsWith('```') ? currentLesson.solutionCode : `\`\`\`python\n${currentLesson.solutionCode}\n\`\`\``}
                                </ReactMarkdown>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Mobile Floating Tab Buttons */}
            <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border-t border-gray-200/50 dark:border-gray-700/50">
                <div className="flex">
                    <button
                        onClick={() => setActiveMobileTab('lesson')}
                        className={`flex-1 flex items-center justify-center py-3 px-6 transition-all duration-200 ${activeMobileTab === 'lesson'
                            ? 'text-cyan-500 dark:text-cyan-400 bg-cyan-50/80 dark:bg-cyan-900/30'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-50/50 dark:hover:bg-gray-800/50'
                            }`}
                    >
                        <BookOpen className="h-6 w-6" />
                    </button>
                    <button
                        onClick={() => setActiveMobileTab('editor')}
                        className={`flex-1 flex items-center justify-center py-3 px-6 transition-all duration-200 ${activeMobileTab === 'editor'
                            ? 'text-cyan-500 dark:text-cyan-400 bg-cyan-50/80 dark:bg-cyan-900/30'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-50/50 dark:hover:bg-gray-800/50'
                            }`}
                    >
                        <Code className="h-6 w-6" />
                    </button>
                </div>
            </div>

            {/* Certificate Modal */}
            {certificateData && (
                <CertificateModal
                    isOpen={showCertificateModal}
                    onClose={handleCertificateClose}
                    certificateData={certificateData}
                />
            )}
        </div>
    );
};

export default LessonPage;