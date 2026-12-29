import React, { useState, useEffect } from 'react';
import { Course, Lesson, Exercise } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useStudio } from '../../context/StudioContext';
import {
  BookOpen,
  CheckCircle2,
  Play,
  Award,
  Clock,
  ChevronRight,
  Code2,
  FileCheck,
  Sparkles,
  ArrowRight,
  Layers,
  Check,
  Send,
  AlertCircle,
  LogIn,
} from 'lucide-react';

interface LearningViewProps {
  onOpenStudio?: () => void;
  onNavigateToCertificates?: () => void;
  onNavigate?: (view: string) => void;
}

export const LearningView: React.FC<LearningViewProps> = ({
  onOpenStudio,
  onNavigateToCertificates,
  onNavigate,
}) => {
  const { isAuthenticated } = useAuth();
  const { startChallenge } = useStudio();
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [selectedDomain, setSelectedDomain] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Visitor Auth Prompt Modal
  const [isAuthPromptOpen, setIsAuthPromptOpen] = useState(false);
  const [authPromptAction, setAuthPromptAction] = useState('enroll in courses or submit challenges');

  const requireAuth = (actionName: string, callback: () => void) => {
    if (!isAuthenticated) {
      setAuthPromptAction(actionName);
      setIsAuthPromptOpen(true);
      return;
    }
    callback();
  };

  const domains = ['ALL', 'Web Dev', 'Programming', 'Databases', 'AI'];

  const loadCourses = async () => {
    setIsLoading(true);
    try {
      const data = await api.getCourses(selectedDomain);
      setCourses(data);
      if (data.length > 0 && !selectedCourse) {
        const detail = await api.getCourseById(data[0].id);
        setSelectedCourse(detail);
        if (detail.lessons && detail.lessons.length > 0) {
          setActiveLesson(detail.lessons[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load courses:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, [selectedDomain]);

  const handleSelectCourse = async (id: string) => {
    try {
      const detail = await api.getCourseById(id);
      setSelectedCourse(detail);
      if (detail.lessons && detail.lessons.length > 0) {
        setActiveLesson(detail.lessons[0]);
        setActiveExercise(null);
      }
    } catch (err) {
      console.error('Select course error:', err);
    }
  };

  const handleEnroll = async (courseId: string) => {
    requireAuth('enroll in this learning path', async () => {
      try {
        await api.enrollCourse(courseId);
        handleSelectCourse(courseId);
        loadCourses();
      } catch (err) {
        console.error('Enroll error:', err);
      }
    });
  };

  const handleCompleteLesson = async () => {
    requireAuth('track lesson progress', async () => {
      if (!selectedCourse || !activeLesson) return;
      try {
        await api.completeLesson(selectedCourse.id, activeLesson.id);
        handleSelectCourse(selectedCourse.id);
        loadCourses();
      } catch (err) {
        console.error('Complete lesson error:', err);
      }
    });
  };

  const handleLaunchChallengeInStudio = (ex: Exercise) => {
    requireAuth('solve and submit challenges in StackOverHub Studio', () => {
      startChallenge({
        id: ex.id,
        title: ex.title,
        instructions: ex.instructions,
        difficulty: ex.difficulty,
        type: ex.type,
        validationCriteria: ex.validationCriteria,
        initialCode: ex.initialCode,
        courseTitle: selectedCourse?.title,
        courseDomain: selectedCourse?.domain,
      });
      if (onOpenStudio) onOpenStudio();
      else if (onNavigate) onNavigate('studio');
    });
  };

  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full select-none transition-colors">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-subtle-b">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight flex items-center gap-2 font-sans">
            <BookOpen className="w-5 h-5 text-ink" />
            Structured Learning Paths & Certification
          </h1>
          <p className="text-xs text-ink-muted mt-0.5 font-sans">
            Progressive tracks from fundamentals to verified competency credentials.
          </p>
        </div>

        {/* Domain Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {domains.map((dom) => (
            <button
              key={dom}
              onClick={() => setSelectedDomain(dom)}
              className={`px-2.5 py-1 rounded-badge text-xs font-mono transition-colors border flex-shrink-0 ${
                selectedDomain === dom
                  ? 'bg-ink text-canvas border-ink font-semibold'
                  : 'bg-surface hover:bg-surface-hover text-ink border-muted-ui'
              }`}
            >
              {dom}
            </button>
          ))}
        </div>
      </div>

      {/* Main Learning Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Course Selector Catalog (4 cols on lg, full on mobile) */}
        <div className="lg:col-span-4 space-y-3">
          <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold px-1">
            Learning Paths ({courses.length})
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            {courses.map((course) => {
              const isSelected = selectedCourse?.id === course.id;
              const progress = course.enrollment?.progressPercent || 0;
              return (
                <div
                  key={course.id}
                  onClick={() => handleSelectCourse(course.id)}
                  className={`p-4 rounded-card border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-surface border-ink shadow-card ring-1 ring-ink'
                      : 'bg-surface/70 hover:bg-surface border-muted-ui'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.2 rounded border border-muted-ui bg-canvas text-ink font-semibold">
                      {course.domain}
                    </span>
                    <span className="text-[10px] font-mono text-ink-muted">{course.level}</span>
                  </div>

                  <h3 className="text-sm font-bold text-ink mb-1.5 leading-snug">{course.title}</h3>
                  <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed mb-3 font-sans">
                    {course.description}
                  </p>

                  <div className="pt-2 border-subtle-t">
                    <div className="flex items-center justify-between text-[11px] font-mono text-ink mb-1">
                      <span>Progress:</span>
                      <span className="font-bold text-accent-success">{progress}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-canvas rounded-full overflow-hidden border border-muted-ui">
                      <div
                        className="h-full bg-accent-success transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Classroom Workspace (8 cols on lg, full on mobile) */}
        <div className="lg:col-span-8">
          {selectedCourse ? (
            <div className="bg-surface border border-muted-ui rounded-card p-4 sm:p-6 shadow-card">
              {/* Course Top Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-subtle-b mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-muted-ui bg-canvas text-ink font-semibold">
                      {selectedCourse.domain} Track
                    </span>
                    <span className="text-xs font-mono text-ink-muted">
                      Instructor: <strong className="text-ink">{selectedCourse.instructor.fullName}</strong>
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-ink">{selectedCourse.title}</h2>
                </div>

                {!selectedCourse.enrollment ? (
                  <button
                    onClick={() => handleEnroll(selectedCourse.id)}
                    className="px-4 py-2 bg-ink text-canvas hover:bg-ink-dark rounded-badge text-xs font-semibold font-mono border border-ink self-start sm:self-auto"
                  >
                    Enroll in Track
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono px-2.5 py-1 bg-accent-success-soft text-accent-success border border-accent-success/40 rounded-badge font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {selectedCourse.enrollment.status}
                    </span>
                    {onNavigateToCertificates && selectedCourse.enrollment.progressPercent >= 100 && (
                      <button
                        onClick={onNavigateToCertificates}
                        className="px-2.5 py-1 bg-canvas hover:bg-surface border border-muted-ui text-ink rounded-badge text-xs font-mono flex items-center gap-1"
                      >
                        <Award className="w-3.5 h-3.5 text-accent-warning" />
                        View Certificate
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Module Navigator: Lessons & Exercises Tabs */}
              <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-2 border-subtle-b snap-x">
                <span className="text-xs font-mono text-ink-muted font-bold mr-1 flex-shrink-0">Modules:</span>
                {selectedCourse.lessons?.map((lesson, idx) => {
                  const isActive = activeLesson?.id === lesson.id && !activeExercise;
                  return (
                    <button
                      key={lesson.id}
                      onClick={() => {
                        setActiveLesson(lesson);
                        setActiveExercise(null);
                      }}
                      className={`px-3 py-1.5 rounded-badge text-xs font-mono transition-colors flex items-center gap-1.5 border flex-shrink-0 snap-start ${
                        isActive
                          ? 'bg-ink text-canvas border-ink font-semibold'
                          : 'bg-canvas hover:bg-surface text-ink border-muted-ui'
                      }`}
                    >
                      <span className="text-[10px] opacity-70">L{idx + 1}</span>
                      <span>{lesson.title.slice(0, 22)}...</span>
                    </button>
                  );
                })}

                {/* Practical Exercises */}
                {selectedCourse.exercises?.map((ex, idx) => {
                  const isActive = activeExercise?.id === ex.id;
                  return (
                    <button
                      key={ex.id}
                      onClick={() => {
                        setActiveExercise(ex);
                      }}
                      className={`px-3 py-1.5 rounded-badge text-xs font-mono transition-colors flex items-center gap-1.5 border flex-shrink-0 snap-start ${
                        isActive
                          ? 'bg-accent-warning text-canvas border-accent-warning font-semibold'
                          : 'bg-canvas hover:bg-surface text-accent-warning border-accent-warning/50'
                      }`}
                    >
                      <Code2 className="w-3 h-3" />
                      <span>Challenge {idx + 1}</span>
                    </button>
                  );
                })}
              </div>

              {/* Classroom Active Display */}
              {activeExercise ? (
                /* Practical Coding Challenge Launcher -> Opens in Studio for Live Execution & Verification */
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-canvas p-4 rounded-badge border border-muted-ui">
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[10px] font-mono uppercase bg-accent-warning-soft text-accent-warning px-1.5 py-0.2 rounded font-bold border border-accent-warning/40">
                          {activeExercise.type.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.2 rounded bg-surface border border-muted-ui text-ink-muted">
                          {activeExercise.difficulty}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-ink mt-1">{activeExercise.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLaunchChallengeInStudio(activeExercise)}
                      className="px-4 py-2 bg-ink text-canvas hover:bg-ink-dark border border-ink rounded-badge text-xs font-mono font-semibold flex items-center gap-1.5 self-start sm:self-auto shadow-subtle"
                    >
                      <Play className="w-3.5 h-3.5 text-accent-success" />
                      <span>Solve &amp; Check in Studio IDE</span>
                    </button>
                  </div>

                  {/* Instructions & Validation Criteria */}
                  <div className="p-4 bg-canvas rounded-badge border border-muted-ui text-xs text-ink leading-relaxed space-y-2">
                    <strong className="block text-ink font-mono uppercase text-[11px]">
                      Validation Criteria:
                    </strong>
                    <p className="font-sans">{activeExercise.validationCriteria}</p>
                    <p className="text-ink-muted font-sans">{activeExercise.instructions}</p>
                  </div>

                  {/* How Verification Works */}
                  <div className="p-4 bg-canvas/70 rounded-badge border border-muted-ui flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs font-sans text-ink-muted space-y-1">
                      <p className="font-mono text-[11px] font-bold text-ink uppercase">
                        Live Execution Required Before Submission
                      </p>
                      <p>
                        Open this challenge in <strong>StackOverHub Studio</strong>, write and run your solution with <strong>Run &amp; Check</strong>, and once checks pass, submit to automatically unlock your verified skill certificate.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLaunchChallengeInStudio(activeExercise)}
                      className="px-4 py-2 bg-accent-success text-canvas hover:bg-[#325E46] rounded-badge text-xs font-mono font-semibold flex items-center justify-center gap-1.5 flex-shrink-0 shadow-subtle"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span>Launch Studio Challenge</span>
                    </button>
                  </div>
                </div>
              ) : activeLesson ? (
                /* Editorial Lesson Content */
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-subtle-b">
                    <h3 className="text-base font-bold text-ink">{activeLesson.title}</h3>
                    <span className="text-xs font-mono text-ink-muted flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {activeLesson.durationMinutes} mins
                    </span>
                  </div>

                  <div className="bg-canvas p-4 sm:p-5 rounded-badge border border-muted-ui text-xs text-ink leading-relaxed whitespace-pre-wrap font-sans">
                    {activeLesson.content}
                  </div>

                  {/* Complete Lesson Action */}
                  <div className="pt-4 border-subtle-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono">
                    <span className="text-xs text-ink-muted">
                      Complete this chapter to unlock verifiable skill validation.
                    </span>

                    <button
                      onClick={handleCompleteLesson}
                      className="px-4 py-2 bg-accent-success text-canvas hover:bg-[#325E46] rounded-badge text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-subtle"
                    >
                      <Check className="w-4 h-4" />
                      <span>Mark Completed & Continue</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="p-8 text-center bg-surface border border-muted-ui rounded-card text-xs font-mono text-ink-muted">
              Select a learning path from the catalog to load lessons.
            </div>
          )}
        </div>
      </div>

      {/* Visitor Action Authentication Guard Modal */}
      {isAuthPromptOpen && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface border border-muted-ui rounded-card shadow-modal max-w-sm w-full p-5 text-center space-y-3 font-mono text-xs">
            <div className="w-10 h-10 rounded-full bg-accent-warning-soft text-accent-warning mx-auto flex items-center justify-center border border-accent-warning/40">
              <LogIn className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-ink text-sm">Sign In Required</h3>
            <p className="text-ink-muted text-xs font-sans leading-relaxed">
              You are currently exploring as a Public Visitor. Please sign in to {authPromptAction}.
            </p>
            <div className="pt-2 flex gap-2">
              <button
                onClick={() => setIsAuthPromptOpen(false)}
                className="flex-1 py-2 rounded bg-canvas border border-muted-ui text-ink font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setIsAuthPromptOpen(false);
                  if (onNavigate) onNavigate('login');
                }}
                className="flex-1 py-2 rounded bg-ink text-canvas hover:bg-ink-dark font-semibold border border-ink"
              >
                Go to Sign In
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
