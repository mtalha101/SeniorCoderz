import Editor from '@monaco-editor/react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { AlertTriangle, ArrowUp, BookOpen, Check, ChevronDown, ChevronRight, Code, Copy, Eye, Lightbulb, MessageCircle, Play, X } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useNavigate, useParams } from 'react-router-dom';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vs, vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkGfm from 'remark-gfm';
import EditorThemeToggle from '../components/common/EditorThemeToggle';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StarRating from '../components/common/StarRating';
import { db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useEditorTheme } from '../contexts/EditorThemeContext';
import { useTheme } from '../contexts/ThemeContext';
import { chatbotStreamService } from '../services/chatbotStreamService';
import { CodeAnalysisResponse, codeAnalysisService } from '../services/codeAnalysisService';
import { exerciseService, projectService } from '../services/firestoreService';
import { pythonApiService } from '../services/pythonApiService';
import { Exercise } from '../types/firestore';

// Shimmer effect component for loading state
const ShimmerEffect: React.FC<{ isDarkMode?: boolean }> = ({ isDarkMode = true }) => (
    <div className="animate-pulse">
        <div className="space-y-3">
            <div className={`h-4 rounded w-3/4 ${isDarkMode ? 'bg-gray-700/50' : 'bg-gray-300/50'}`}></div>
            <div className={`h-4 rounded w-1/2 ${isDarkMode ? 'bg-gray-700/50' : 'bg-gray-300/50'}`}></div>
            <div className={`h-4 rounded w-5/6 ${isDarkMode ? 'bg-gray-700/50' : 'bg-gray-300/50'}`}></div>
            <div className={`h-4 rounded w-2/3 ${isDarkMode ? 'bg-gray-700/50' : 'bg-gray-300/50'}`}></div>
            <div className={`h-4 rounded w-4/5 ${isDarkMode ? 'bg-gray-700/50' : 'bg-gray-300/50'}`}></div>
        </div>
    </div>
);

const ExercisePage: React.FC = () => {
    const { exerciseId } = useParams<{ exerciseId: string }>();
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const { isDarkMode } = useTheme();
    const { isEditorDarkMode } = useEditorTheme();
    const [exercise, setExercise] = useState<Exercise | null>(null);
    const [code, setCode] = useState('');
    const [isRunning, setIsRunning] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [showSolution, setShowSolution] = useState(false);
    const [output, setOutput] = useState('');
    const [activeTab, setActiveTab] = useState<'analysis' | 'output' | 'testCases'>('output');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isCorrect, setIsCorrect] = useState(false);
    const [runButtonCooldown, setRunButtonCooldown] = useState(false);
    const [aiAnalysis, setAiAnalysis] = useState<CodeAnalysisResponse | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const [currentAttempts, setCurrentAttempts] = useState(0);
    const [showAttemptNotification, setShowAttemptNotification] = useState(false);
    const [expandedTestCases, setExpandedTestCases] = useState<Set<number>>(new Set());
    const [showReportIssueModal, setShowReportIssueModal] = useState(false);
    const [issueDescription, setIssueDescription] = useState('');
    const [issueType, setIssueType] = useState('');
    const [issueSeverity, setIssueSeverity] = useState('');
    const [copiedCode, setCopiedCode] = useState<Set<string>>(new Set());
    const [testResults, setTestResults] = useState<Array<{
        description: string;
        code: string;
        passed: boolean;
        error: string | null;
        output: string | null;
    }>>([]);
    const [testSummary, setTestSummary] = useState<{
        total: number;
        passed: number;
        failed: number;
        allPassed: boolean;
    } | null>(null);
    const [currentProgressDocId, setCurrentProgressDocId] = useState<string>('');
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [isSubmittingRating, setIsSubmittingRating] = useState(false);
    const [successModalRating, setSuccessModalRating] = useState(0);
    const [successModalFeedback, setSuccessModalFeedback] = useState('');
    const [hasRatedSuccessModal, setHasRatedSuccessModal] = useState(false);

    // Chat sidebar state
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [isChatbotLoading, setIsChatbotLoading] = useState(false);
    const [isLoadingChatHistory, setIsLoadingChatHistory] = useState(false);
    const [chatMessages, setChatMessages] = useState<Array<{ id: string; text: string; isUser: boolean; timestamp: Date }>>([]);
    const [chatInput, setChatInput] = useState('');
    const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
    const [hasReceivedFirstChunk, setHasReceivedFirstChunk] = useState(false);
    const chatMessagesEndRef = useRef<HTMLDivElement>(null);

    // Mobile tab state
    const [activeMobileTab, setActiveMobileTab] = useState<'exercise' | 'editor'>('exercise');

    // Resize functionality
    const [leftPanelWidth, setLeftPanelWidth] = useState(50);
    const [isResizing, setIsResizing] = useState(false);
    const resizeRef = useRef<HTMLDivElement>(null);
    const editorRef = useRef<any>(null);

    // Resize handlers
    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault();
        setIsResizing(true);
    };

    const handleMouseMove = useCallback((e: MouseEvent) => {
        if (!isResizing) return;
        const container = document.querySelector('.exercise-container');
        if (!container) return;
        const containerRect = container.getBoundingClientRect();
        const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
        const constrainedWidth = Math.min(Math.max(newWidth, 20), 80);
        setLeftPanelWidth(constrainedWidth);
    }, [isResizing]);

    const handleMouseUp = useCallback(() => {
        setIsResizing(false);
    }, []);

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

    // Load chat messages from exercise progress
    useEffect(() => {
        const loadChatMessages = async () => {
            if (!currentUser || !exerciseId) return;

            setIsLoadingChatHistory(true);

            try {
                // Query for exercise progress document
                const progressQuery = query(
                    collection(db, 'exercise_progress'),
                    where('userId', '==', currentUser.uid),
                    where('exerciseId', '==', exerciseId)
                );

                const progressSnapshot = await getDocs(progressQuery);

                if (!progressSnapshot.empty) {
                    const progressDoc = progressSnapshot.docs[0];
                    const progressData = progressDoc.data();

                    // Store progress doc ID for chat
                    setCurrentProgressDocId(progressDoc.id);

                    // Load recent messages if available
                    if (progressData.recentMessages && Array.isArray(progressData.recentMessages)) {
                        const messages = progressData.recentMessages
                            .map((msg: any, index: number) => ({
                                id: `msg_${index}_${msg.timestamp?.toMillis?.() || Date.now()}`,
                                text: msg.content,
                                isUser: msg.role === 'user',
                                timestamp: msg.timestamp?.toDate?.() || new Date()
                            }))
                            .sort((a, b) => {
                                const timeDiff = a.timestamp.getTime() - b.timestamp.getTime();
                                // If timestamps are the same, user messages come before assistant messages
                                if (timeDiff === 0) {
                                    return a.isUser ? -1 : 1;
                                }
                                return timeDiff;
                            });
                        setChatMessages(messages);

                        // Scroll to bottom after loading chat history
                        if (messages.length > 0) {
                            requestAnimationFrame(() => {
                                setTimeout(() => {
                                    scrollToBottom();
                                }, 100);
                            });
                        }
                    }
                }
            } catch (error) {
                console.error('Error loading chat history:', error);
                setChatMessages([]);
            } finally {
                setIsLoadingChatHistory(false);
            }
        };

        loadChatMessages();
    }, [currentUser, exerciseId]);

    // Fetch exercise data
    useEffect(() => {
        const fetchExercise = async () => {
            if (!exerciseId) return;
            try {
                setLoading(true);
                const exerciseData = await exerciseService.getExercise(exerciseId);
                if (exerciseData) {
                    setExercise(exerciseData);
                    setCode('# Write your code here\n');
                } else {
                    setError('Exercise not found');
                }
            } catch (err) {
                console.error('Error fetching exercise:', err);
                setError('Failed to load exercise');
            } finally {
                setLoading(false);
            }
        };
        fetchExercise();
    }, [exerciseId]);

    const handleEditorDidMount = (editor: any) => {
        editorRef.current = editor;
    };

    const toggleTestCase = (index: number) => {
        setExpandedTestCases(prev => {
            const newSet = new Set(prev);
            if (newSet.has(index)) {
                newSet.delete(index);
            } else {
                newSet.add(index);
            }
            return newSet;
        });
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

    // Handle success modal close
    const handleSuccessModalClose = () => {
        setShowSuccessModal(false);
        // Reset rating state
        setSuccessModalRating(0);
        setSuccessModalFeedback('');
        setHasRatedSuccessModal(false);
    };

    // Handle immediate star rating update
    const handleStarRatingChange = async (rating: number) => {
        if (!currentProgressDocId) {
            console.error('No progress document ID available for star rating update');
            return;
        }

        try {
            // Update exercise progress with star rating immediately using the progress document ID
            await exerciseService.updateExerciseProgressRating(currentProgressDocId, rating);
        } catch (error) {
            console.error('Error updating star rating:', error);
        }
    };

    // Handle rating submission
    const handleSuccessModalRatingSubmit = async () => {
        if (successModalRating === 0) return;

        if (!currentUser || !exercise) {
            console.error('Missing required data for rating submission');
            return;
        }

        setIsSubmittingRating(true);
        try {
            // Submit rating and feedback for the exercise
            await exerciseService.submitExerciseRating(
                exercise.id || exercise.exerciseId,
                currentUser.uid,
                successModalRating,
                successModalFeedback.trim() || undefined
            );

            setHasRatedSuccessModal(true);
            console.log('Rating submitted successfully');
        } catch (error) {
            console.error('Error submitting rating:', error);
        } finally {
            setIsSubmittingRating(false);
        }
    };

    // Handle practice more button
    const handlePracticeMore = () => {
        navigate('/practice');
    };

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

    // Scroll to bottom when messages change
    useEffect(() => {
        if (chatMessages.length > 0) {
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

    // Add class to body when chat is open
    useEffect(() => {
        if (isChatOpen) {
            document.body.classList.add('chat-open');
        } else {
            document.body.classList.remove('chat-open');
        }
        return () => {
            document.body.classList.remove('chat-open');
        };
    }, [isChatOpen]);

    // Function to send message to chatbot API
    const sendChatMessage = async (message: string) => {
        if (!currentUser || !exercise) return;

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

        // Create a placeholder for the streaming response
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
            const userCode = code || '';

            await chatbotStreamService.sendExerciseMessageStream(
                {
                    progressDocId: currentProgressDocId || '',
                    exerciseId: exercise.id || exercise.exerciseId,
                    userId: currentUser.uid,
                    userCode: userCode,
                    message: message
                },
                (chunk) => {
                    if (chunk.type === 'chunk' && chunk.content) {
                        if (!hasReceivedFirstChunk) {
                            setHasReceivedFirstChunk(true);
                        }
                        setChatMessages(prevMessages => {
                            return prevMessages.map(msg => {
                                if (msg.id === streamingMessageId) {
                                    return { ...msg, text: msg.text + chunk.content };
                                }
                                return msg;
                            });
                        });
                    }
                },
                () => {
                    setStreamingMessageId(null);
                    setIsChatbotLoading(false);
                    setHasReceivedFirstChunk(false);
                },
                (error) => {
                    console.error('Streaming error:', error);
                    setStreamingMessageId(null);
                    setIsChatbotLoading(false);
                    setHasReceivedFirstChunk(false);
                    setChatMessages(prev => prev.map(msg =>
                        msg.id === streamingMessageId
                            ? { ...msg, text: 'Sorry, I encountered an error. Please try again.' }
                            : msg
                    ));
                }
            );
        } catch (error) {
            console.error('Error sending chat message:', error);
            setStreamingMessageId(null);
            setIsChatbotLoading(false);
            setHasReceivedFirstChunk(false);
            setChatMessages(prev => prev.map(msg =>
                msg.id === streamingMessageId
                    ? { ...msg, text: 'Sorry, I encountered an error. Please try again.' }
                    : msg
            ));
        }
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
                exerciseId: exerciseId,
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

    const runCode = async () => {
        if (!exercise || runButtonCooldown) return;

        setRunButtonCooldown(true);
        setTimeout(() => setRunButtonCooldown(false), 3000);

        setIsRunning(true);
        setHasError(false);
        setOutput('');
        if (!isCorrect) setIsCorrect(false);

        const newAttemptCount = currentAttempts + 1;
        setCurrentAttempts(newAttemptCount);

        try {
            const executeRequest = {
                code: code,
                language: exercise.language.toLowerCase(),
                userId: currentUser?.uid || '',
                exerciseId: exercise.id || exercise.exerciseId,
                exercise: exercise.exercise || '',
                expectedOutput: exercise.expectedOutput || '',
                testCases: exercise.testCases || []
            };

            const result = await pythonApiService.executeExerciseCode(executeRequest);

            if (result.error) {
                setHasError(true);
                setOutput(`Error: ${result.error}`);
                setTestResults([]);
                setTestSummary(null);
            } else {
                setHasError(false);
                let combinedOutput = result.output + (result.result ? `\n${result.result}` : '');
                combinedOutput = combinedOutput.replace(/\t/g, '    ').replace(/\\r\\n/g, '\n').replace(/\\n/g, '\n').replace(/\\r/g, '\n').trim();
                setOutput(combinedOutput || 'Code executed successfully (no output)');

                // Store test results and summary
                if (result.testResults) {
                    setTestResults(result.testResults);
                }
                if (result.testSummary) {
                    setTestSummary(result.testSummary);
                }

                // Store the progress document ID for chat
                if (result.progressDocId) {
                    setCurrentProgressDocId(result.progressDocId);
                }

                if (result.progressDocId) {
                    setIsAnalyzing(true);
                    setAiAnalysis(null);
                    setShowHint(false);

                    try {
                        const analysisRequest = {
                            progressDocId: result.progressDocId,
                            type: 'exercise' as const
                        };

                        const analysisResponse = await codeAnalysisService.analyzeExerciseCode(analysisRequest);
                        setAiAnalysis(analysisResponse);

                        console.log('Test summary:', result.testSummary);

                        setIsCorrect(result.testSummary?.allPassed || false);

                        setShowSuccessModal(result.testSummary?.allPassed || false);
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
                } else {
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

    // Markdown components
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
        p: ({ children }: any) => (
            <p className={`leading-relaxed mb-3 text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {children}
            </p>
        ),
        ul: ({ children }: any) => (
            <ul className={`mb-3 space-y-1 pl-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {children}
            </ul>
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
                <code className={className}>{children}</code>
            );
        },
        pre: ({ children, className }: any) => {
            const extractText = (node: any): string => {
                if (typeof node === 'string') return node;
                if (typeof node === 'number') return String(node);
                if (Array.isArray(node)) return node.map(extractText).join('');
                if (node && typeof node === 'object' && node.props && node.props.children) {
                    return extractText(node.props.children);
                }
                return '';
            };

            const codeText = extractText(children);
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
        strong: ({ children }: any) => (
            <strong className={`font-bold ${isDarkMode
                ? 'text-white bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent'
                : 'text-gray-900 bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent'
                }`}>
                {children}
            </strong>
        ),
        blockquote: ({ children }: any) => (
            <blockquote className="border-l-4 border-cyan-400 pl-4 py-2 mb-3 bg-gradient-to-r from-cyan-500/5 to-blue-500/5 rounded-r-lg relative">
                <div className={`italic leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    {children}
                </div>
            </blockquote>
        ),
    };

    if (loading) {
        return (
            <div className={`min-h-screen pt-16 flex items-center justify-center ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <LoadingSpinner size="lg" text="Loading exercise..." />
            </div>
        );
    }

    if (error || !exercise) {
        return (
            <div className={`min-h-screen pt-16 text-white flex items-center justify-center ${isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900'}`}>
                <div className="text-center max-w-md mx-auto p-6">
                    <X className={`h-16 w-16 mx-auto mb-4 ${isDarkMode ? 'text-red-400' : 'text-red-600'}`} />
                    <h2 className={`text-2xl font-bold mb-4 ${isDarkMode ? 'text-red-400' : 'text-red-600'}`}>Error</h2>
                    <p className={`mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{error || 'Exercise not found'}</p>
                    <button
                        onClick={() => navigate('/practice')}
                        className="px-6 py-2 bg-cyan-500 hover:bg-cyan-600 rounded-lg transition-colors"
                    >
                        Back to Practice
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={`text-white ${isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900'}`}>
            <div className="flex relative exercise-container pt-16 pb-12 lg:pb-0 overflow-hidden" style={{ height: '100dvh' }}>
                {/* Left Side - Exercise Content */}
                <div className={`flex flex-col w-full overflow-hidden lg:w-auto ${activeMobileTab === 'exercise' ? 'block' : 'hidden'} lg:block`} style={{ width: window.innerWidth >= 1024 ? `${leftPanelWidth}%` : '100%' }}>
                    {/* Exercise Content */}
                    <div className="exercise-content flex-1 h-full overflow-y-auto px-3 lg:px-6 py-6">
                        <div className="max-w-4xl">
                            {/* Header */}
                            <div className="mb-6">
                                <button
                                    onClick={() => navigate('/practice')}
                                    className={`flex items-center space-x-2 text-sm font-medium transition-colors mb-4 ${isDarkMode
                                        ? 'text-gray-300 hover:text-white'
                                        : 'text-gray-600 hover:text-gray-900'
                                        }`}
                                >
                                    <ArrowUp className="h-4 w-4 rotate-[-90deg]" />
                                    <span>Back to Practice</span>
                                </button>
                                <h1 className={`text-3xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                    {exercise.title}
                                </h1>
                                <div className="flex items-center space-x-3 mb-4">
                                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${exercise.difficulty === 'Easy'
                                        ? isDarkMode ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'
                                        : exercise.difficulty === 'Medium'
                                            ? isDarkMode ? 'bg-yellow-500/20 text-yellow-400' : 'bg-yellow-100 text-yellow-700'
                                            : isDarkMode ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-700'
                                        }`}>
                                        {exercise.difficulty}
                                    </span>
                                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${isDarkMode ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
                                        {exercise.language}
                                    </span>
                                    <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                        Topic: {exercise.topic}
                                    </span>
                                </div>
                            </div>

                            {/* Markdown Content */}
                            <div className="markdown-content prose prose-invert max-w-none leading-relaxed">
                                <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                                    {`${exercise.scenario}\n\n${exercise.exercise}`}
                                </ReactMarkdown>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Resize Handle */}
                <div
                    ref={resizeRef}
                    onMouseDown={handleMouseDown}
                    className={`hidden lg:block w-1 cursor-col-resize transition-colors hover:bg-blue-500/20 ${isResizing ? 'bg-blue-500/30' : 'bg-transparent'} ${isDarkMode ? 'border-white/10' : 'border-gray-200'}`}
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

                        {/* Editor Overlay Buttons */}
                        <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-2 items-end">
                            <button
                                onClick={runCode}
                                disabled={isRunning || runButtonCooldown}
                                className={`flex items-center min-w-16 px-2 py-1.5 text-xs font-medium rounded-md shadow-lg backdrop-blur-sm transition-all duration-200 ${isCorrect
                                    ? isDarkMode ? 'bg-gray-700/80 text-white hover:bg-gray-600/80' : 'bg-gray-200/80 text-gray-700 hover:bg-gray-300/80'
                                    : isDarkMode ? 'bg-cyan-600/90 text-white hover:bg-cyan-500/90 disabled:bg-gray-600/50 disabled:text-gray-400 disabled:cursor-not-allowed' : 'bg-cyan-500/90 text-white hover:bg-cyan-400/90 disabled:bg-gray-400/50 disabled:text-gray-500 disabled:cursor-not-allowed'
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
                            onChange={(value) => setCode(value || '')}
                            onMount={handleEditorDidMount}
                            theme={isEditorDarkMode ? "vs-dark" : "vs-light"}
                            options={{
                                fontSize: 14,
                                minimap: { enabled: false },
                                scrollBeyondLastLine: false,
                                automaticLayout: true,
                                padding: { top: 16, bottom: 16 },
                            }}
                        />
                    </div>

                    {/* Action Buttons */}
                    <div className={`px-3 py-0 flex items-center justify-between border-t border-b ${isDarkMode ? 'bg-gray-800/30 border-white/5' : 'bg-gray-50/50 border-gray-300/30'}`}>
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

                            {exercise && !showSolution && (
                                <button
                                    onClick={() => {
                                        if (currentAttempts >= 3) {
                                            setShowSolution(true);
                                        } else {
                                            setShowAttemptNotification(true);
                                            setTimeout(() => setShowAttemptNotification(false), 5000);
                                        }
                                    }}
                                    className={`flex items-center px-2 py-0 text-xs transition-colors ${isDarkMode ? 'text-white hover:text-gray-400' : 'text-gray-700 hover:text-gray-500'}`}
                                >
                                    <Eye className="h-3 w-3 mr-1" />
                                    View Solution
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
                                    onClick={() => setActiveTab('testCases')}
                                    className={`px-3 py-2 text-xs font-medium transition-colors flex items-center ${activeTab === 'testCases' ? isDarkMode ? 'text-cyan-400 underline' : 'text-cyan-600 underline' : isDarkMode ? 'text-gray-400 hover:text-gray-200' : 'text-gray-600 hover:text-gray-800'}`}
                                >
                                    TEST CASES
                                    {/* Test Summary Indicators */}
                                    {testSummary && testSummary.total > 0 && (
                                        <div className="flex items-center space-x-2 ml-2">
                                            <div className="flex items-center space-x-1">
                                                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                                <span className={`text-xs font-medium ${isDarkMode ? 'text-green-400' : 'text-green-600'}`}>
                                                    {testSummary.passed}
                                                </span>
                                            </div>
                                            <div className="flex items-center space-x-1">
                                                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                                                <span className={`text-xs font-medium ${isDarkMode ? 'text-red-400' : 'text-red-600'}`}>
                                                    {testSummary.failed}
                                                </span>
                                            </div>
                                        </div>
                                    )}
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
                            ) : activeTab === 'testCases' ? (
                                // Test Cases Tab
                                exercise?.testCases && exercise.testCases.length > 0 ? (
                                    <div className="">
                                        {exercise.testCases.map((testCase, index) => {
                                            const isExpanded = expandedTestCases.has(index);
                                            const testResult = testResults.find(r => r.description === testCase.description);
                                            const hasPassed = testResult?.passed;
                                            const hasFailed = testResult && !testResult.passed;

                                            return (
                                                <div key={index}>
                                                    <div className="py-2">
                                                        <button
                                                            onClick={() => toggleTestCase(index)}
                                                            className={`w-full text-left flex items-start space-x-2 transition-colors ${isDarkMode
                                                                ? 'hover:text-white'
                                                                : 'hover:text-gray-900'
                                                                }`}
                                                        >
                                                            <div className="flex-shrink-0 mt-0.5">
                                                                {isExpanded ? (
                                                                    <ChevronDown className={`h-4 w-4 ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}`} />
                                                                ) : (
                                                                    <ChevronRight className={`h-4 w-4 ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}`} />
                                                                )}
                                                            </div>
                                                            <div className={`text-sm flex-1 flex items-start justify-between ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                                <span>
                                                                    <span className={`font-medium ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}`}>
                                                                        Test {index + 1}:
                                                                    </span>{' '}
                                                                    {testCase.description}
                                                                </span>
                                                                {hasPassed && (
                                                                    <Check className="h-4 w-4 text-green-500 flex-shrink-0 ml-2" />
                                                                )}
                                                                {hasFailed && (
                                                                    <X className="h-4 w-4 text-red-500 flex-shrink-0 ml-2" />
                                                                )}
                                                            </div>
                                                        </button>
                                                        {isExpanded && (
                                                            <div className={`mt-2 ml-6 rounded p-2 text-xs font-mono ${isDarkMode
                                                                ? 'bg-gray-800/50 text-gray-400'
                                                                : 'bg-gray-100 text-gray-600'
                                                                }`}>
                                                                {testCase.code}
                                                            </div>
                                                        )}
                                                    </div>
                                                    {index < (exercise.testCases?.length || 0) - 1 && (
                                                        <div className={`border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-300'}`} />
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="flex items-center py-2">
                                        <Code className={`h-4 w-4 mr-2 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                            No test cases available for this exercise
                                        </p>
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
                        <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Coding Colleague</h3>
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
                            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Loading chat history...</p>
                        </div>
                    ) : chatMessages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center">
                            <MessageCircle className={`h-12 w-12 mb-4 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
                            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                Start a conversation with your coding colleague!
                            </p>
                            <p className={`text-xs mt-2 ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                                Ask questions about the exercise, get help with coding, or request explanations.
                            </p>
                        </div>
                    ) : (
                        <>
                            {chatMessages.map((message) => (
                                <div key={message.id} className="mb-4">
                                    {message.isUser ? (
                                        <div className="flex justify-end">
                                            <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm border ${isDarkMode
                                                ? 'bg-cyan-500/20 text-cyan-100 border-cyan-400/30'
                                                : 'bg-cyan-100 text-cyan-800 border-cyan-300'
                                                }`}>
                                                <p>{message.text}</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="max-w-none">
                                            <ReactMarkdown
                                                remarkPlugins={[remarkGfm]}
                                                components={{
                                                    h1: ({ children }: any) => (
                                                        <h1 className={`text-lg font-bold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                            {children}
                                                        </h1>
                                                    ),
                                                    h2: ({ children }: any) => (
                                                        <h2 className={`text-base font-bold mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                                                            {children}
                                                        </h2>
                                                    ),
                                                    h3: ({ children }: any) => (
                                                        <h3 className={`text-sm font-semibold mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                                                            {children}
                                                        </h3>
                                                    ),
                                                    p: ({ children }: any) => (
                                                        <p className={`mb-3 leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                            {children}
                                                        </p>
                                                    ),
                                                    ul: ({ children }: any) => (
                                                        <ul className={`mb-3 space-y-1 pl-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                            {children}
                                                        </ul>
                                                    ),
                                                    ol: ({ children }: any) => (
                                                        <ol className={`mb-3 space-y-1 pl-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                                            {children}
                                                        </ol>
                                                    ),
                                                    li: ({ children }: any) => (
                                                        <li className="leading-relaxed">
                                                            {children}
                                                        </li>
                                                    ),
                                                    strong: ({ children }: any) => (
                                                        <strong className={`font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                            {children}
                                                        </strong>
                                                    ),
                                                    em: ({ children }: any) => (
                                                        <em className={`italic ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                                                            {children}
                                                        </em>
                                                    ),
                                                    blockquote: ({ children }: any) => (
                                                        <blockquote className={`border-l-4 border-cyan-400 pl-4 py-2 mb-3 rounded-r ${isDarkMode ? 'bg-gray-700/20' : 'bg-gray-100'}`}>
                                                            <div className={`italic ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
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
                                            <p className={`text-[10px] mt-2 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                                                {message.timestamp.toLocaleTimeString('en-US', {
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            ))}

                            {/* Loading state with shimmer effect */}
                            {isChatbotLoading && streamingMessageId && !hasReceivedFirstChunk && (
                                <div className="mb-4">
                                    <div className="flex items-center space-x-2 mb-2">
                                        <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                                        <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Thinking...</span>
                                    </div>
                                    <div className={`prose prose-sm max-w-none ${isDarkMode ? 'prose-invert' : 'prose-gray'}`}>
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
                <div className={`border-t p-4 flex-shrink-0 ${isDarkMode ? 'border-white/10' : 'border-gray-200'}`}>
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

            {/* Attempt Notification Banner */}
            {showAttemptNotification && (
                <div className={`fixed top-20 right-4 z-[110] backdrop-blur-sm px-4 py-3 rounded-lg shadow-lg border border-cyan-500/30 max-w-sm ${isDarkMode ? 'bg-gray-800/95 text-gray-200' : 'bg-white/95 text-gray-800'}`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                                Attempt 3 times to view the solution
                            </p>
                            <p className="text-xs text-cyan-400 mt-1">Current attempts: {currentAttempts}/3</p>
                        </div>
                        <button onClick={() => setShowAttemptNotification(false)} className={`ml-3 ${isDarkMode ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'}`}>
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Solution Modal */}
            {showSolution && exercise && (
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
                                onClick={() => copyToClipboard(exercise.solutionCode, 'solution-code')}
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
                                    {exercise.solutionCode.startsWith('```') ? exercise.solutionCode : `\`\`\`python\n${exercise.solutionCode}\n\`\`\``}
                                </ReactMarkdown>
                            </div>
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
                                You've successfully completed this exercise! All test cases passed. Great job!
                            </p>

                            {/* Rating Section */}
                            {!hasRatedSuccessModal && (
                                <div className="mt-8 pt-6 border-t border-gray-700">
                                    <div className="text-center mb-6">
                                        <h4 className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'
                                            }`}>
                                            How was this exercise?
                                        </h4>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                            }`}>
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
                                            <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                                                }`}>
                                                How can we improve this exercise?
                                            </label>
                                            <textarea
                                                value={successModalFeedback}
                                                onChange={(e) => setSuccessModalFeedback(e.target.value)}
                                                placeholder="Share your thoughts on how we can make this exercise better..."
                                                className={`w-full p-3 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent ${isDarkMode
                                                    ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400'
                                                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                                                    }`}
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
                                        <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${isDarkMode ? 'bg-green-500' : 'bg-green-500'
                                            }`}>
                                            <Check className="h-6 w-6 text-white" />
                                        </div>
                                        <h4 className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'
                                            }`}>
                                            Thank you for your feedback!
                                        </h4>
                                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                            }`}>
                                            Your rating helps us improve our exercises.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-center space-x-3">
                                <button
                                    onClick={handleSuccessModalClose}
                                    className={`px-6 py-2 rounded-lg transition-colors text-sm ${isDarkMode
                                        ? 'bg-gray-600 hover:bg-gray-700'
                                        : 'bg-gray-300 hover:bg-gray-400'
                                        }`}
                                >
                                    Stay Here
                                </button>
                                <button
                                    onClick={handlePracticeMore}
                                    className="px-6 py-2 bg-green-500 hover:bg-green-600 rounded-lg transition-colors text-sm text-white"
                                >
                                    Practice More
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Report Issue Modal */}
            {showReportIssueModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className={`backdrop-blur-sm rounded-xl border max-w-lg w-full ${isDarkMode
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
                            <p className={`mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                                }`}>
                                Please help us improve by reporting the issue you encountered.
                            </p>

                            {/* Issue Type Selection */}
                            <div className="mb-4">
                                <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                    Issue Type <span className="text-red-400">*</span>
                                </label>
                                <select
                                    value={issueType}
                                    onChange={(e) => setIssueType(e.target.value)}
                                    className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 ${isDarkMode
                                        ? 'bg-gray-700 border-gray-600 text-white'
                                        : 'bg-white border-gray-300 text-gray-900'
                                        }`}
                                >
                                    <option value="">Select issue type...</option>
                                    <option value="exercise-loading">Exercise not loading</option>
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
                                <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                    Severity
                                </label>
                                <select
                                    value={issueSeverity}
                                    onChange={(e) => setIssueSeverity(e.target.value)}
                                    className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 ${isDarkMode
                                        ? 'bg-gray-700 border-gray-600 text-white'
                                        : 'bg-white border-gray-300 text-gray-900'
                                        }`}
                                >
                                    <option value="low">Low - Minor inconvenience</option>
                                    <option value="medium">Medium - Affects functionality</option>
                                    <option value="high">High - Blocks progress</option>
                                    <option value="critical">Critical - System unusable</option>
                                </select>
                            </div>

                            {/* Description Field */}
                            <div className="mb-6">
                                <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                    Description (Optional)
                                </label>
                                <textarea
                                    value={issueDescription}
                                    onChange={(e) => setIssueDescription(e.target.value)}
                                    placeholder="Please provide additional details about the issue..."
                                    className={`w-full h-32 p-3 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-red-500 ${isDarkMode
                                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                                        }`}
                                />
                            </div>

                            <div className="flex space-x-3">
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
                                    disabled={!issueType.trim()}
                                    className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors text-sm text-white"
                                >
                                    Submit Report
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Mobile Floating Tab Buttons */}
            <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border-t border-gray-200/50 dark:border-gray-700/50">
                <div className="flex">
                    <button
                        onClick={() => setActiveMobileTab('exercise')}
                        className={`flex-1 flex items-center justify-center py-3 px-6 transition-all duration-200 ${activeMobileTab === 'exercise' ? 'text-cyan-500 dark:text-cyan-400 bg-cyan-50/80 dark:bg-cyan-900/30' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}
                    >
                        <BookOpen className="h-6 w-6" />
                    </button>
                    <button
                        onClick={() => setActiveMobileTab('editor')}
                        className={`flex-1 flex items-center justify-center py-3 px-6 transition-all duration-200 ${activeMobileTab === 'editor' ? 'text-cyan-500 dark:text-cyan-400 bg-cyan-50/80 dark:bg-cyan-900/30' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}
                    >
                        <Code className="h-6 w-6" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ExercisePage;

