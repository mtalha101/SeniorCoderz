import { Calendar, Clock, PlayCircle, Users, Video } from 'lucide-react';
import React from 'react';
import { LiveSession } from '../../types';

interface LiveSessionsProps {
  sessions: LiveSession[];
}

const LiveSessions: React.FC<LiveSessionsProps> = ({ sessions }) => {
  const formatDateTime = (dateTime: string) => {
    const date = new Date(dateTime);
    return {
      date: date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      time: date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
      })
    };
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Live Sessions</h1>
          <p className="text-gray-600">Join interactive sessions with expert instructors</p>
        </div>

        {/* Sessions Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {sessions.map((session) => {
            const { date, time } = formatDateTime(session.scheduledTime);
            return (
              <div key={session.id} className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                {/* Session Header */}
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="bg-white bg-opacity-20 px-3 py-1 rounded-full text-sm font-medium">
                      Live Session
                    </span>
                    {session.isRecorded && (
                      <span className="bg-red-500 px-3 py-1 rounded-full text-sm font-medium">
                        Recording Available
                      </span>
                    )}
                  </div>

                  <h3 className="text-2xl font-bold mb-2">{session.title}</h3>
                  <p className="text-indigo-100 mb-4">{session.description}</p>

                  <div className="flex items-center space-x-4 text-sm">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-2" />
                      {date}
                    </div>
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 mr-2" />
                      {time}
                    </div>
                  </div>
                </div>

                {/* Session Content */}
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center text-sm text-gray-600">
                      <Users className="h-4 w-4 mr-1" />
                      <span>{session.attendees.length} attendees</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Clock className="h-4 w-4 mr-1" />
                      <span>{session.duration}</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">What you'll learn:</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        <li>• Advanced React patterns and best practices</li>
                        <li>• Performance optimization techniques</li>
                        <li>• Real-world project implementation</li>
                        <li>• Q&A session with the instructor</li>
                      </ul>
                    </div>

                    <div className="flex items-center space-x-3">
                      <button className="flex-1 bg-indigo-600 text-white py-3 px-4 rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center">
                        <Video className="h-5 w-5 mr-2" />
                        Join Session
                      </button>
                      {session.recordingUrl && (
                        <button className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center">
                          <PlayCircle className="h-5 w-5 mr-2" />
                          Watch Recording
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Zoom Integration Info */}
        <div className="mt-12 bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Live Session Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="bg-indigo-100 rounded-full p-3 w-12 h-12 flex items-center justify-center mx-auto mb-3">
                <Video className="h-6 w-6 text-indigo-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">HD Video Quality</h3>
              <p className="text-sm text-gray-600">Crystal clear video and audio quality</p>
            </div>
            <div className="text-center">
              <div className="bg-emerald-100 rounded-full p-3 w-12 h-12 flex items-center justify-center mx-auto mb-3">
                <Users className="h-6 w-6 text-emerald-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Interactive Sessions</h3>
              <p className="text-sm text-gray-600">Participate in real-time discussions and Q&A</p>
            </div>
            <div className="text-center">
              <div className="bg-purple-100 rounded-full p-3 w-12 h-12 flex items-center justify-center mx-auto mb-3">
                <PlayCircle className="h-6 w-6 text-purple-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Recorded Sessions</h3>
              <p className="text-sm text-gray-600">Access recordings anytime for review</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveSessions;