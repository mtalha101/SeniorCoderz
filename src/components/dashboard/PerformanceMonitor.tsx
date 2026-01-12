import React, { useEffect, useState } from 'react';
import { firestoreCache } from '../../services/firestoreCache';
import { performanceMonitor } from '../../services/performanceMonitor';

const PerformanceMonitor: React.FC = () => {
    const [stats, setStats] = useState(performanceMonitor.getStats());
    const [cacheStats, setCacheStats] = useState(firestoreCache.getStats());
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const interval = setInterval(() => {
            setStats(performanceMonitor.getStats());
            setCacheStats(firestoreCache.getStats());
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    if (!isVisible) {
        return (
            <button
                onClick={() => setIsVisible(true)}
                className="fixed bottom-4 right-4 bg-blue-600 text-white p-2 rounded-full shadow-lg hover:bg-blue-700 z-50"
                title="Show Performance Monitor"
            >
                📊
            </button>
        );
    }

    return (
        <div className="fixed bottom-4 right-4 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg p-4 w-80 z-50">
            <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Performance Monitor</h3>
                <button
                    onClick={() => setIsVisible(false)}
                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                    ✕
                </button>
            </div>

            <div className="space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-2">
                    <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded">
                        <div className="text-gray-600 dark:text-gray-400">Operations</div>
                        <div className="font-mono text-lg">{stats.totalOperations}</div>
                    </div>
                    <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded">
                        <div className="text-gray-600 dark:text-gray-400">Avg Duration</div>
                        <div className="font-mono text-lg">{stats.averageDuration}ms</div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                    <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded">
                        <div className="text-gray-600 dark:text-gray-400">Slow Ops</div>
                        <div className="font-mono text-lg text-orange-600">{stats.slowOperations}</div>
                    </div>
                    <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded">
                        <div className="text-gray-600 dark:text-gray-400">Error Rate</div>
                        <div className="font-mono text-lg text-red-600">{stats.errorRate}%</div>
                    </div>
                </div>

                <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded">
                    <div className="text-gray-600 dark:text-gray-400 mb-1">Cache Stats</div>
                    <div className="grid grid-cols-2 gap-1 text-xs">
                        <div>Entries: {cacheStats.size}</div>
                        <div>Listeners: {cacheStats.listeners}</div>
                    </div>
                </div>

                {stats.recentOperations.length > 0 && (
                    <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded">
                        <div className="text-gray-600 dark:text-gray-400 mb-1">Recent Operations</div>
                        <div className="space-y-1 max-h-20 overflow-y-auto">
                            {stats.recentOperations.slice(-5).map((op, index) => (
                                <div key={index} className="flex justify-between text-xs">
                                    <span className="truncate">{op.operation}</span>
                                    <span className={`font-mono ${op.duration > 1000 ? 'text-orange-600' : 'text-green-600'}`}>
                                        {Math.round(op.duration)}ms
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="flex gap-2">
                    <button
                        onClick={() => performanceMonitor.clear()}
                        className="flex-1 bg-red-500 text-white px-2 py-1 rounded text-xs hover:bg-red-600"
                    >
                        Clear Stats
                    </button>
                    <button
                        onClick={() => firestoreCache.clear()}
                        className="flex-1 bg-yellow-500 text-white px-2 py-1 rounded text-xs hover:bg-yellow-600"
                    >
                        Clear Cache
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PerformanceMonitor;
