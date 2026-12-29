import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { SubmissionItem, Course } from '../../types';
import { api } from '../../services/api';
import {
  GraduationCap,
  CheckSquare,
  BookOpen,
  Award,
  Users,
  Plus,
  Check,
  X,
  FileCode,
  Send,
  Eye,
  CheckCircle2,
} from 'lucide-react';

export const InstructorDashboard: React.FC = () => {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedSub, setSelectedSub] = useState<SubmissionItem | null>(null);
  const [reviewScore, setReviewScore] = useState<number>(95);
  const [reviewFeedback, setReviewFeedback] = useState<string>('Code meets architectural requirements cleanly.');
  const [issueCertCheck, setIssueCertCheck] = useState<boolean>(true);
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);

  // New Course Modal
  const [isNewCourseModalOpen, setIsNewCourseModalOpen] = useState(false);
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseDesc, setNewCourseDesc] = useState('');
  const [newCourseDomain, setNewCourseDomain] = useState('Web Dev');
  const [newCourseLevel, setNewCourseLevel] = useState('INTERMEDIATE');
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonContent, setNewLessonContent] = useState('');
  const [newCourseRubric, setNewCourseRubric] = useState('');
  const [isCreatingCourse, setIsCreatingCourse] = useState(false);

  const loadData = async () => {
    try {
      const [subs, cs] = await Promise.all([
        api.getInstructorSubmissions(),
        api.getCourses(),
      ]);
      setSubmissions(subs);
      setCourses(cs);
      if (subs.length > 0) {
        setSelectedSub(subs[0]);
      }
    } catch (err) {
      console.error('Failed to load instructor dashboard data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleReviewSubmission = async (status: 'PASSED' | 'FAILED') => {
    if (!selectedSub) return;
    setIsSubmittingReview(true);
    try {
      await api.reviewSubmission(selectedSub.id, {
        status,
        score: reviewScore,
        feedback: reviewFeedback,
        issueCertificate: issueCertCheck && status === 'PASSED',
      });
      alert(`Submission ${status} recorded! Certificate ${issueCertCheck && status === 'PASSED' ? 'issued.' : 'not issued.'}`);
      loadData();
    } catch (err) {
      console.error('Review submission failed:', err);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseTitle.trim() || !newCourseDesc.trim()) return;
    setIsCreatingCourse(true);
    try {
      await api.createCourse({
        title: newCourseTitle.trim(),
        description: newCourseDesc.trim(),
        domain: newCourseDomain,
        level: newCourseLevel,
        lessonTitle: newLessonTitle.trim() || undefined,
        lessonContent: newLessonContent.trim() || undefined,
        rubric: newCourseRubric.trim() || undefined,
      });
      setIsNewCourseModalOpen(false);
      setNewCourseTitle('');
      setNewCourseDesc('');
      setNewLessonTitle('');
      setNewLessonContent('');
      setNewCourseRubric('');
      loadData();
    } catch (err) {
      console.error('Create course error:', err);
      alert('Failed to create course. Ensure you are signed in as Instructor or Admin.');
    } finally {
      setIsCreatingCourse(false);
    }
  };

  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full select-none space-y-6 transition-colors">
      {/* Header Bar */}
      <div className="bg-surface border border-muted-ui rounded-card p-4 sm:p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 font-mono text-xs">
            <span className="text-accent-warning font-bold flex items-center gap-1">
              <GraduationCap className="w-4 h-4 text-accent-warning" />
              Instructor Dashboard (Formateur)
            </span>
            <span className="text-ink-muted">•</span>
            <span className="text-ink-muted">Lead Curriculum Authority</span>
          </div>

          <h1 className="text-xl font-bold text-ink tracking-tight font-sans">
            Pedagogical Center & Submission Queue
          </h1>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed max-w-2xl font-sans">
            Author courses, define practical coding challenge rubrics, monitor learner enrollments, and manually evaluate project submissions for skill certification.
          </p>
        </div>

        <button
          onClick={() => setIsNewCourseModalOpen(true)}
          className="px-3.5 py-2 bg-ink hover:bg-ink-dark text-canvas rounded-badge font-mono text-xs font-semibold flex items-center gap-1.5 shadow-subtle border border-ink"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Course & Rubric</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
        <div className="p-4 bg-surface border border-muted-ui rounded-card">
          <span className="text-[10px] text-ink-muted uppercase">Pending Submissions</span>
          <div className="text-2xl font-bold text-accent-warning mt-1">{submissions.length}</div>
          <span className="text-[10px] text-ink-muted font-semibold">Ready for review</span>
        </div>

        <div className="p-4 bg-surface border border-muted-ui rounded-card">
          <span className="text-[10px] text-ink-muted uppercase">Authored Courses</span>
          <div className="text-2xl font-bold text-ink mt-1">{courses.length}</div>
          <span className="text-[10px] text-accent-success font-semibold">Active curriculum</span>
        </div>

        <div className="p-4 bg-surface border border-muted-ui rounded-card">
          <span className="text-[10px] text-ink-muted uppercase">Enrolled Learners</span>
          <div className="text-2xl font-bold text-ink mt-1">18</div>
          <span className="text-[10px] text-ink font-semibold">Across all tracks</span>
        </div>

        <div className="p-4 bg-surface border border-muted-ui rounded-card">
          <span className="text-[10px] text-ink-muted uppercase">Certificates Issued</span>
          <div className="text-2xl font-bold text-ink mt-1">7</div>
          <span className="text-[10px] text-accent-success font-semibold">100% verified</span>
        </div>
      </div>

      {/* Main Grid: Submission Queue & Evaluation Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Submissions Queue List (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold px-1 flex items-center justify-between">
            <span>Submissions Queue ({submissions.length})</span>
            <span className="text-[10px] text-accent-warning">Requires Instructor Review</span>
          </div>

          {submissions.length === 0 ? (
            <div className="p-8 text-center bg-surface border border-muted-ui rounded-card text-xs font-mono text-ink-muted">
              No submissions currently pending review.
            </div>
          ) : (
            submissions.map((sub) => {
              const isSelected = selectedSub?.id === sub.id;
              return (
                <div
                  key={sub.id}
                  onClick={() => setSelectedSub(sub)}
                  className={`p-4 rounded-card border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-surface border-ink shadow-card ring-1 ring-ink'
                      : 'bg-surface/70 hover:bg-surface border-muted-ui'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5 font-mono text-[10px]">
                    <span className="px-1.5 py-0.2 rounded border border-muted-ui bg-canvas text-ink font-semibold">
                      {sub.exercise?.type}
                    </span>
                    <span className="text-ink-muted">{new Date(sub.createdAt).toLocaleDateString()}</span>
                  </div>

                  <h3 className="text-xs font-bold text-ink mb-1">{sub.exercise?.title}</h3>
                  <div className="text-[11px] font-mono text-ink-muted flex items-center gap-1.5">
                    <span>Student:</span>
                    <strong className="text-ink">{sub.user.fullName}</strong>
                  </div>

                  <div className="mt-2 pt-2 border-subtle-t flex items-center justify-between text-[10px] font-mono">
                    <span className="text-accent-warning font-semibold">Status: {sub.status}</span>
                    <span className="text-ink underline">Evaluate →</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Active Submission Evaluation & Rubric Grading (7 cols) */}
        <div className="lg:col-span-7">
          {selectedSub ? (
            <div className="bg-surface border border-muted-ui rounded-card p-6 shadow-card space-y-4">
              <div className="pb-3 border-subtle-b">
                <div className="flex items-center justify-between mb-1 text-xs font-mono">
                  <span className="text-ink-muted">Course: {selectedSub.exercise?.course?.title || 'Web Architecture'}</span>
                  <span className="text-accent-warning font-bold">{selectedSub.exercise?.type}</span>
                </div>
                <h2 className="text-base font-bold text-ink">{selectedSub.exercise?.title}</h2>
                <p className="text-xs font-mono text-ink-muted mt-1">
                  Learner: <strong className="text-ink">{selectedSub.user.fullName}</strong> ({selectedSub.user.email})
                </p>
              </div>

              {/* Validation Rubric Criteria */}
              <div className="bg-canvas p-3 rounded-badge border border-muted-ui text-xs">
                <span className="text-[10px] font-mono uppercase text-ink-muted font-bold block mb-1">
                  Rubric & Validation Criteria:
                </span>
                <p className="text-ink leading-relaxed font-sans">{selectedSub.exercise?.validationCriteria}</p>
              </div>

              {/* Student Submitted Code Preview */}
              <div>
                <span className="text-xs font-mono text-ink font-bold block mb-1">
                  Submitted Implementation Code:
                </span>
                <pre className="p-3 bg-[#30364F] text-[#F0F0DB] rounded-badge border border-muted-ui text-xs font-mono overflow-x-auto max-h-48 leading-relaxed">
                  <code>{selectedSub.code || '// No code body attached'}</code>
                </pre>
              </div>

              {/* Evaluation Form */}
              <div className="p-4 bg-canvas rounded-badge border border-muted-ui space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-ink">Rubric Score (0 - 100):</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={reviewScore}
                    onChange={(e) => setReviewScore(Number(e.target.value))}
                    className="w-20 bg-surface border border-muted-ui rounded px-2 py-1 text-ink text-center font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-ink block mb-1">Instructor Qualitative Feedback:</label>
                  <textarea
                    rows={2}
                    value={reviewFeedback}
                    onChange={(e) => setReviewFeedback(e.target.value)}
                    className="w-full bg-surface border border-muted-ui rounded p-2 text-ink focus:outline-none font-sans"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="issueCert"
                    checked={issueCertCheck}
                    onChange={(e) => setIssueCertCheck(e.target.checked)}
                    className="rounded border-muted-ui text-ink"
                  />
                  <label htmlFor="issueCert" className="text-ink font-semibold flex items-center gap-1 cursor-pointer">
                    <Award className="w-3.5 h-3.5 text-accent-warning" />
                    Issue Verifiable Digital Skill Certificate on Pass
                  </label>
                </div>

                <div className="pt-3 border-subtle-t flex justify-end gap-2">
                  <button
                    disabled={isSubmittingReview}
                    onClick={() => handleReviewSubmission('FAILED')}
                    className="px-3 py-1.5 bg-canvas border border-accent-danger text-accent-danger hover:bg-accent-danger hover:text-canvas rounded-badge font-semibold transition-colors flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject / Request Rework</span>
                  </button>

                  <button
                    disabled={isSubmittingReview}
                    onClick={() => handleReviewSubmission('PASSED')}
                    className="px-4 py-1.5 bg-ink text-canvas hover:bg-ink-dark rounded-badge font-semibold transition-colors flex items-center gap-1.5 border border-ink"
                  >
                    <Check className="w-3.5 h-3.5 text-accent-success" />
                    <span>Approve & Validate Skill</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-surface border border-muted-ui rounded-card text-xs font-mono text-ink-muted">
              Select a submission from the queue to open evaluation rubric.
            </div>
          )}
        </div>
      </div>

      {/* New Course & Rubric Modal */}
      {isNewCourseModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface border border-muted-ui rounded-card shadow-modal max-w-lg w-full p-5 font-mono text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-subtle-b mb-4">
              <h3 className="font-bold text-ink flex items-center gap-2 text-sm">
                <Plus className="w-4 h-4 text-accent-warning" />
                Create Course &amp; Validation Rubric
              </h3>
              <button
                type="button"
                onClick={() => setIsNewCourseModalOpen(false)}
                className="p-1 hover:bg-canvas rounded text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCourse} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">Course Title</label>
                <input
                  type="text"
                  required
                  value={newCourseTitle}
                  onChange={(e) => setNewCourseTitle(e.target.value)}
                  placeholder="e.g. Systems Programming in C & C++"
                  className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-ink mb-1">Domain</label>
                  <select
                    value={newCourseDomain}
                    onChange={(e) => setNewCourseDomain(e.target.value)}
                    className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink focus:outline-none"
                  >
                    <option value="Web Dev">Web Dev</option>
                    <option value="Programming">Programming</option>
                    <option value="Databases">Databases</option>
                    <option value="AI">AI</option>
                    <option value="IoT">IoT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-ink mb-1">Level</label>
                  <select
                    value={newCourseLevel}
                    onChange={(e) => setNewCourseLevel(e.target.value)}
                    className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink focus:outline-none"
                  >
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">Course Description</label>
                <textarea
                  rows={2}
                  required
                  value={newCourseDesc}
                  onChange={(e) => setNewCourseDesc(e.target.value)}
                  placeholder="Outline the skills learners will validate..."
                  className="w-full bg-canvas border border-muted-ui rounded-badge p-2.5 text-ink focus:outline-none focus:border-ink font-sans"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">First Lesson Title (Optional)</label>
                <input
                  type="text"
                  value={newLessonTitle}
                  onChange={(e) => setNewLessonTitle(e.target.value)}
                  placeholder="e.g. Pointers & Memory Safety Fundamentals"
                  className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink focus:outline-none focus:border-ink"
                />
              </div>

              {newLessonTitle.trim() && (
                <div>
                  <label className="block text-[11px] font-bold text-ink mb-1">Lesson Content (Markdown)</label>
                  <textarea
                    rows={3}
                    value={newLessonContent}
                    onChange={(e) => setNewLessonContent(e.target.value)}
                    placeholder="Write lesson explanation and code samples..."
                    className="w-full bg-canvas border border-muted-ui rounded-badge p-2.5 text-ink focus:outline-none focus:border-ink font-sans"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">Certification Evaluation Rubric (Optional)</label>
                <textarea
                  rows={2}
                  value={newCourseRubric}
                  onChange={(e) => setNewCourseRubric(e.target.value)}
                  placeholder="e.g. Pass mini-project with zero memory leaks and >= 85% score."
                  className="w-full bg-canvas border border-muted-ui rounded-badge p-2.5 text-ink focus:outline-none focus:border-ink font-sans"
                />
              </div>

              <div className="pt-3 border-subtle-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewCourseModalOpen(false)}
                  className="px-3 py-1.5 rounded-badge border border-muted-ui bg-canvas text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingCourse}
                  className="px-4 py-1.5 rounded-badge bg-ink text-canvas hover:bg-ink-dark font-semibold disabled:opacity-50"
                >
                  {isCreatingCourse ? 'Publishing...' : 'Publish Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

