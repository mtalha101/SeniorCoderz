import React, { useState } from 'react';
import { Course } from '../../types';
import { Star, Users, Clock, PlayCircle, BookOpen, Award, ArrowLeft } from 'lucide-react';

interface CourseDetailProps {
  course: Course;
  onBack: () => void;
}

const CourseDetail: React.FC<CourseDetailProps> = ({ course, onBack }) => {
  const [activeTab, setActiveTab] = useState('overview');

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'curriculum', label: 'Curriculum' },
    { id: 'instructor', label: 'Instructor' },
    { id: 'reviews', label: 'Reviews' }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={onBack}
          className="flex items-center text-indigo-600 hover:text-indigo-700 mb-6"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Back to Courses
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Course Header */}
            <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
              <div className="flex items-center mb-4">
                <span className="text-sm font-medium text-indigo-600">{course.category}</span>
                <span className={`ml-3 px-3 py-1 rounded-full text-xs font-medium ${
                  course.level === 'Beginner' ? 'bg-green-100 text-green-800' :
                  course.level === 'Intermediate' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {course.level}
                </span>
              </div>
              
              <h1 className="text-3xl font-bold text-gray-900 mb-4">{course.title}</h1>
              <p className="text-gray-600 mb-6">{course.description}</p>
              
              <div className="flex items-center space-x-6 mb-6">
                <div className="flex items-center">
                  <Star className="h-5 w-5 text-yellow-400 fill-current" />
                  <span className="ml-1 text-sm font-medium text-gray-700">{course.rating}</span>
                  <span className="ml-2 text-sm text-gray-500">({course.studentsCount.toLocaleString()} students)</span>
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <Clock className="h-4 w-4 mr-1" />
                  {course.duration}
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <Users className="h-4 w-4 mr-1" />
                  {course.studentsCount.toLocaleString()} enrolled
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                <img
                  src={course.instructorAvatar}
                  alt={course.instructor}
                  className="w-12 h-12 rounded-full"
                />
                <div>
                  <h3 className="font-semibold text-gray-900">{course.instructor}</h3>
                  <p className="text-sm text-gray-600">Course Instructor</p>
                </div>
              </div>
            </div>

            {/* Course Image */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-6">
              <img
                src={course.thumbnail}
                alt={course.title}
                className="w-full h-64 object-cover"
              />
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-xl shadow-sm">
              <div className="border-b border-gray-200">
                <div className="flex space-x-8 px-6">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`py-4 px-1 border-b-2 font-medium text-sm ${
                        activeTab === tab.id
                          ? 'border-indigo-500 text-indigo-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="p-6">
                {activeTab === 'overview' && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">What you'll learn</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                      <div className="flex items-start">
                        <Award className="h-5 w-5 text-emerald-500 mr-3 mt-1" />
                        <span className="text-gray-700">Master React fundamentals and advanced concepts</span>
                      </div>
                      <div className="flex items-start">
                        <Award className="h-5 w-5 text-emerald-500 mr-3 mt-1" />
                        <span className="text-gray-700">Build modern web applications</span>
                      </div>
                      <div className="flex items-start">
                        <Award className="h-5 w-5 text-emerald-500 mr-3 mt-1" />
                        <span className="text-gray-700">Understand state management patterns</span>
                      </div>
                      <div className="flex items-start">
                        <Award className="h-5 w-5 text-emerald-500 mr-3 mt-1" />
                        <span className="text-gray-700">Deploy applications to production</span>
                      </div>
                    </div>
                    
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Tags</h3>
                    <div className="flex flex-wrap gap-2">
                      {course.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {activeTab === 'curriculum' && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Curriculum</h3>
                    <div className="space-y-4">
                      {course.modules.map((module, index) => (
                        <div key={module.id} className="border border-gray-200 rounded-lg">
                          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-t-lg">
                            <div className="flex items-center">
                              <span className="text-sm font-medium text-indigo-600 mr-3">
                                Module {index + 1}
                              </span>
                              <h4 className="font-semibold text-gray-900">{module.title}</h4>
                            </div>
                            <span className="text-sm text-gray-500">{module.duration}</span>
                          </div>
                          <div className="p-4">
                            <p className="text-gray-600 mb-3">{module.description}</p>
                            <div className="space-y-2">
                              {module.lessons.map((lesson) => (
                                <div key={lesson.id} className="flex items-center">
                                  <PlayCircle className="h-4 w-4 text-indigo-600 mr-3" />
                                  <span className="text-sm text-gray-700">{lesson.title}</span>
                                  <span className="ml-auto text-xs text-gray-500">{lesson.duration}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {activeTab === 'instructor' && (
                  <div>
                    <div className="flex items-center mb-6">
                      <img
                        src={course.instructorAvatar}
                        alt={course.instructor}
                        className="w-20 h-20 rounded-full mr-6"
                      />
                      <div>
                        <h3 className="text-2xl font-bold text-gray-900">{course.instructor}</h3>
                        <p className="text-gray-600">Senior Software Engineer & Educator</p>
                      </div>
                    </div>
                    <p className="text-gray-700 mb-4">
                      {course.instructor} is a seasoned software engineer with over 8 years of experience 
                      in full-stack development. She has worked at leading tech companies and has taught 
                      thousands of students worldwide.
                    </p>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-900">Experience:</span>
                        <span className="text-gray-600 ml-2">8+ years</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-900">Students:</span>
                        <span className="text-gray-600 ml-2">50,000+</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-900">Courses:</span>
                        <span className="text-gray-600 ml-2">12</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-900">Rating:</span>
                        <span className="text-gray-600 ml-2">4.8/5</span>
                      </div>
                    </div>
                  </div>
                )}
                
                {activeTab === 'reviews' && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Student Reviews</h3>
                    <div className="space-y-4">
                      {[1, 2, 3].map((review) => (
                        <div key={review} className="border-b border-gray-200 pb-4">
                          <div className="flex items-center mb-2">
                            <div className="flex items-center">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star key={star} className="h-4 w-4 text-yellow-400 fill-current" />
                              ))}
                            </div>
                            <span className="ml-2 text-sm font-medium text-gray-900">John Doe</span>
                            <span className="ml-2 text-sm text-gray-500">2 days ago</span>
                          </div>
                          <p className="text-gray-700">
                            Great course! The instructor explains complex concepts in a very clear way. 
                            The hands-on projects really helped me understand the material.
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm p-6 sticky top-8">
              <div className="text-center mb-6">
                <div className="flex items-center justify-center mb-2">
                  <span className="text-3xl font-bold text-gray-900">${course.price}</span>
                  {course.originalPrice && (
                    <span className="ml-2 text-lg text-gray-500 line-through">${course.originalPrice}</span>
                  )}
                </div>
                {course.originalPrice && (
                  <span className="text-sm text-emerald-600 font-medium">
                    Save ${course.originalPrice - course.price}
                  </span>
                )}
              </div>
              
              <button className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors mb-4">
                Enroll Now
              </button>
              
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Duration</span>
                  <span className="font-medium text-gray-900">{course.duration}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Level</span>
                  <span className="font-medium text-gray-900">{course.level}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Students</span>
                  <span className="font-medium text-gray-900">{course.studentsCount.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Language</span>
                  <span className="font-medium text-gray-900">English</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Certificate</span>
                  <span className="font-medium text-gray-900">Yes</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseDetail;