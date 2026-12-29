import React, { useState, useEffect } from 'react';
import { Post, CommentItem } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  CheckCircle2,
  Plus,
  Search,
  Filter,
  Flag,
  Share2,
  Tag,
  Eye,
  CornerDownRight,
  Pin,
  Clock,
  Send,
  X,
  Check,
  LogIn,
  Trash2,
  MinusSquare,
  PlusSquare,
} from 'lucide-react';

interface CommunityViewProps {
  onNavigate?: (view: string) => void;
  initialSearchQuery?: string;
  onOpenProfile?: (username: string) => void;
}

export const CommunityView: React.FC<CommunityViewProps> = ({
  onNavigate,
  initialSearchQuery = '',
  onOpenProfile,
}) => {
  const { user, role, isAuthenticated } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchQuery);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // New post modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState('Web Dev');
  const [newTags, setNewTags] = useState('react,typescript,dom');
  const [newType, setNewType] = useState<'QUESTION' | 'SOLUTION' | 'DISCUSSION'>('QUESTION');

  // Comment submission state
  const [commentInput, setCommentInput] = useState('');
  const [replyParentId, setReplyParentId] = useState<string | null>(null);
  const [inlineReplyText, setInlineReplyText] = useState('');
  const [collapsedBranches, setCollapsedBranches] = useState<Record<string, boolean>>({});
  const [isThreadLoading, setIsThreadLoading] = useState(false);
  const [threadError, setThreadError] = useState<string | null>(null);

  const isStaff = role === 'ADMIN' || role === 'MODERATOR';

  const countAllComments = (list?: CommentItem[]): number => {
    if (!list) return 0;
    return list.reduce((acc, c) => acc + 1 + countAllComments(c.replies), 0);
  };

  // Report modal state
  const [reportModalData, setReportModalData] = useState<{
    isOpen: boolean;
    targetType: string;
    targetId: string;
    reason: string;
  }>({
    isOpen: false,
    targetType: 'POST',
    targetId: '',
    reason: 'OFF_TOPIC',
  });

  // Visitor Auth Prompt Modal
  const [isAuthPromptOpen, setIsAuthPromptOpen] = useState(false);
  const [authPromptAction, setAuthPromptAction] = useState('post questions or vote on answers');

  const requireAuth = (actionName: string, callback: () => void) => {
    if (!isAuthenticated) {
      setAuthPromptAction(actionName);
      setIsAuthPromptOpen(true);
      return;
    }
    callback();
  };

  const categories = ['ALL', 'Web Dev', 'Backend', 'AI', 'Databases', 'Security'];

  const loadPosts = async () => {
    setIsLoading(true);
    try {
      const data = await api.getPosts({
        category: selectedCategory,
        type: selectedType,
        search: searchQuery,
      });
      setPosts(data);
    } catch (err) {
      console.error('Failed to load posts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setSearchQuery(initialSearchQuery);
  }, [initialSearchQuery]);

  useEffect(() => {
    loadPosts();
  }, [selectedCategory, selectedType, initialSearchQuery]);

  const handleOpenPost = async (id: string) => {
    setIsThreadLoading(true);
    setThreadError(null);
    try {
      const detailed = await api.getPostById(id);
      setSelectedPost(detailed);
    } catch (err: any) {
      console.error('Failed to open post:', err);
      setThreadError(err?.message || 'Could not open this discussion.');
    } finally {
      setIsThreadLoading(false);
    }
  };

  const handleDeletePost = async (postId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!window.confirm('Delete this discussion and all its comments?')) return;
    try {
      await api.deletePost(postId);
      if (selectedPost?.id === postId) setSelectedPost(null);
      loadPosts();
    } catch (err: any) {
      alert(err?.message || 'Failed to delete discussion.');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!selectedPost) return;
    if (!window.confirm('Delete this comment and all nested replies under it?')) return;
    try {
      await api.deleteComment(selectedPost.id, commentId);
      handleOpenPost(selectedPost.id);
      loadPosts();
    } catch (err: any) {
      alert(err?.message || 'Failed to delete comment.');
    }
  };

  const handleSubmitInlineReply = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!selectedPost || !inlineReplyText.trim()) return;
    requireAuth('reply to this comment', async () => {
      try {
        await api.addComment(selectedPost.id, inlineReplyText.trim(), parentId);
        setInlineReplyText('');
        setReplyParentId(null);
        setCollapsedBranches((prev) => ({ ...prev, [parentId]: false }));
        handleOpenPost(selectedPost.id);
        loadPosts();
      } catch (err) {
        console.error('Inline reply failed:', err);
      }
    });
  };

  const handleVote = async (targetId: string, value: number, isComment = false) => {
    requireAuth('vote on discussions', async () => {
      try {
        await api.vote(targetId, value, isComment);
        if (selectedPost) {
          handleOpenPost(selectedPost.id);
        }
        loadPosts();
      } catch (err) {
        console.error('Vote failed:', err);
      }
    });
  };

  const handleAcceptSolution = async (commentId: string) => {
    requireAuth('mark accepted solutions', async () => {
      if (!selectedPost) return;
      try {
        await api.acceptSolution(selectedPost.id, commentId);
        handleOpenPost(selectedPost.id);
        loadPosts();
      } catch (err) {
        console.error('Accept solution failed:', err);
      }
    });
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createPost({
        title: newTitle,
        content: newContent,
        category: newCategory,
        tags: newTags,
        type: newType,
      });
      setIsCreateModalOpen(false);
      setNewTitle('');
      setNewContent('');
      loadPosts();
    } catch (err) {
      console.error('Create post failed:', err);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    requireAuth('submit an answer or reply', async () => {
      if (!selectedPost || !commentInput.trim()) return;

      try {
        await api.addComment(selectedPost.id, commentInput, replyParentId);
        setCommentInput('');
        setReplyParentId(null);
        handleOpenPost(selectedPost.id);
        loadPosts();
      } catch (err) {
        console.error('Add comment failed:', err);
      }
    });
  };

  const handleSubmitReport = async () => {
    try {
      await api.submitReport({
        targetType: reportModalData.targetType,
        targetId: reportModalData.targetId,
        reason: reportModalData.reason,
      });
      setReportModalData({ isOpen: false, targetType: 'POST', targetId: '', reason: 'OFF_TOPIC' });
      alert('Report submitted to moderation queue.');
    } catch (err) {
      console.error('Report failed:', err);
    }
  };

  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full select-none transition-colors">
      {/* Community Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-subtle-b">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight flex items-center gap-2 font-sans">
            <MessageSquare className="w-5 h-5 text-ink" />
            Technical Community & Q&A
          </h1>
          <p className="text-xs text-ink-muted mt-0.5 font-sans">
            Architectural discussions, verified engineering solutions, and peer debugging.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => requireAuth('create a technical discussion', () => setIsCreateModalOpen(true))}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-ink hover:bg-ink-dark text-canvas text-xs font-semibold rounded-badge transition-colors shadow-subtle border border-ink font-mono"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Discussion</span>
          </button>
        </div>
      </div>

      {/* Category Pills & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 bg-surface p-2.5 rounded-card border border-muted-ui">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 w-full sm:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-badge text-xs font-mono transition-colors border flex-shrink-0 ${
                selectedCategory === cat
                  ? 'bg-ink text-canvas border-ink font-semibold'
                  : 'bg-canvas hover:bg-surface-hover text-ink border-muted-ui'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search & Type filter */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="bg-canvas border border-muted-ui text-xs font-mono text-ink rounded-badge px-2 py-1 focus:outline-none"
          >
            <option value="ALL">All Types</option>
            <option value="QUESTION">Questions</option>
            <option value="SOLUTION">Solutions</option>
            <option value="DISCUSSION">Discussions</option>
          </select>

          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadPosts()}
              className="w-full sm:w-44 bg-canvas border border-muted-ui rounded-badge pl-7 pr-2 py-1 text-xs text-ink placeholder:text-ink-muted font-mono focus:outline-none focus:border-ink"
            />
          </div>
        </div>
      </div>

      {/* Main Content Layout: Post List or Active Thread Detail */}
      {selectedPost ? (
        /* Single Thread View */
        <div className="space-y-4">
          <button
            onClick={() => setSelectedPost(null)}
            className="text-xs font-mono text-ink-muted hover:text-ink flex items-center gap-1.5 transition-colors mb-2"
          >
            ← Back to Community Feed
          </button>

          {/* Question / Main Post Card */}
          <div className="bg-surface border border-muted-ui rounded-card p-4 sm:p-5 shadow-card">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-muted-ui bg-canvas text-ink font-bold">
                  {selectedPost.type}
                </span>
                <span className="text-[10px] font-mono text-ink-muted">in {selectedPost.category}</span>
                {selectedPost.hasAcceptedSolution && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-accent-success/50 bg-accent-success-soft text-accent-success font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Solved
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {(isStaff || selectedPost.author.id === user?.id) && (
                  <button
                    type="button"
                    onClick={(e) => handleDeletePost(selectedPost.id, e)}
                    className="text-ink-muted hover:text-accent-danger p-1 rounded transition-colors"
                    title="Delete discussion"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() => requireAuth('report content', () => setReportModalData({ isOpen: true, targetType: 'POST', targetId: selectedPost.id, reason: 'OFF_TOPIC' }))}
                  className="text-ink-muted hover:text-accent-danger p-1 rounded transition-colors"
                  title="Report Post"
                >
                  <Flag className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <h2 className="text-base sm:text-lg font-bold text-ink mb-3">{selectedPost.title}</h2>

            {/* Author info */}
            <div className="flex flex-wrap items-center gap-2 mb-4 text-xs font-mono text-ink-muted">
              <button
                type="button"
                onClick={() => onOpenProfile?.(selectedPost.author.username)}
                className="font-semibold text-ink hover:underline"
              >
                {selectedPost.author.fullName}
              </button>
              <span>•</span>
              <span>rep: {selectedPost.author.reputation}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date(selectedPost.createdAt).toLocaleDateString()}
              </span>
            </div>

            {/* Markdown Body */}
            <div className="text-xs text-ink leading-relaxed whitespace-pre-wrap bg-canvas p-4 rounded-badge border border-muted-ui mb-4 font-sans">
              {selectedPost.content}
            </div>

            {/* Tags & Voting */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-subtle-t">
              <div className="flex flex-wrap gap-1.5">
                {selectedPost.tags.map((tag) => (
                  <span key={tag} className="text-[10px] font-mono bg-canvas border border-muted-ui px-2 py-0.5 rounded text-ink-muted">
                    #{tag}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2 font-mono text-xs">
                <button
                  onClick={() => handleVote(selectedPost.id, 1)}
                  className={`p-1.5 rounded border flex items-center gap-1 transition-colors ${
                    selectedPost.userVote === 1
                      ? 'bg-accent-success text-canvas border-accent-success'
                      : 'bg-canvas hover:bg-surface text-ink border-muted-ui'
                  }`}
                  title="Upvote"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>{selectedPost.voteScore}</span>
                </button>
                <button
                  onClick={() => handleVote(selectedPost.id, -1)}
                  className={`p-1.5 rounded border flex items-center gap-1 transition-colors ${
                    selectedPost.userVote === -1
                      ? 'bg-accent-danger text-canvas border-accent-danger'
                      : 'bg-canvas hover:bg-surface text-ink border-muted-ui'
                  }`}
                  title="Downvote"
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Answers & Reddit-style Threaded Branches */}
          <div className="mt-6 space-y-4">
            <h3 className="text-sm font-bold text-ink font-mono flex items-center gap-2">
              <span>Answers & Threaded Replies</span>
              <span className="text-xs px-1.5 py-0.2 bg-surface rounded border border-muted-ui">
                {countAllComments(selectedPost.comments)}
              </span>
            </h3>

            {/* Recursive Comment Branch Renderer */}
            {selectedPost.comments && selectedPost.comments.length > 0 ? (
              <div className="space-y-3">
                {(() => {
                  const renderCommentBranch = (comment: CommentItem, depth = 0): React.ReactNode => {
                    const isCollapsed = Boolean(collapsedBranches[comment.id]);
                    const hasReplies = Boolean(comment.replies && comment.replies.length > 0);
                    const isReplyingHere = replyParentId === comment.id;
                    const canDeleteComment = isStaff || comment.author.id === user?.id;

                    return (
                      <div
                        key={comment.id}
                        className={`${
                          depth === 0
                            ? `rounded-card p-3.5 sm:p-4 border transition-all ${
                                comment.isAcceptedSolution
                                  ? 'bg-surface border-accent-success shadow-card ring-1 ring-accent-success/40'
                                  : 'bg-surface border-muted-ui'
                              }`
                            : 'mt-2.5 pl-3 sm:pl-4 border-l-2 border-muted-ui hover:border-ink/50 transition-colors'
                        }`}
                      >
                        {/* Branch Header */}
                        <div className="flex items-center justify-between gap-2 mb-1.5 text-[11px] font-mono">
                          <div className="flex flex-wrap items-center gap-1.5 text-ink-muted min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                setCollapsedBranches((prev) => ({
                                  ...prev,
                                  [comment.id]: !isCollapsed,
                                }))
                              }
                              className="text-ink-muted hover:text-ink flex-shrink-0"
                              title={isCollapsed ? 'Expand branch' : 'Collapse branch'}
                            >
                              {isCollapsed ? (
                                <PlusSquare className="w-3.5 h-3.5" />
                              ) : (
                                <MinusSquare className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenProfile?.(comment.author.username)}
                              className="font-semibold text-ink hover:underline"
                            >
                              {comment.author.fullName}
                            </button>
                            <span className="text-[10px]">({comment.author.role?.name || 'MEMBER'})</span>
                            <span>•</span>
                            <span className="text-[10px]">{new Date(comment.createdAt).toLocaleDateString()}</span>
                            {comment.isAcceptedSolution && (
                              <span className="text-[10px] uppercase tracking-wider text-accent-success font-bold flex items-center gap-1 bg-canvas px-1.5 py-0.5 rounded border border-accent-success/40">
                                <CheckCircle2 className="w-3 h-3" />
                                Accepted
                              </span>
                            )}
                          </div>

                          {canDeleteComment && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(comment.id)}
                              className="text-ink-muted hover:text-accent-danger p-1 rounded transition-colors flex-shrink-0"
                              title="Delete comment & replies"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {isCollapsed ? (
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedBranches((prev) => ({ ...prev, [comment.id]: false }))
                            }
                            className="text-[11px] font-mono text-ink-muted italic hover:text-ink"
                          >
                            Branch collapsed ({1 + countAllComments(comment.replies)} comment{countAllComments(comment.replies) > 0 ? 's' : ''}) — click to expand
                          </button>
                        ) : (
                          <>
                            <div className="text-xs text-ink leading-relaxed whitespace-pre-wrap font-sans mb-2.5">
                              {comment.content}
                            </div>

                            {/* Action Row */}
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                              <button
                                type="button"
                                onClick={() => handleVote(comment.id, 1, true)}
                                className={`px-1.5 py-0.5 rounded border flex items-center gap-1 ${
                                  comment.userVote === 1
                                    ? 'bg-accent-success text-canvas border-accent-success'
                                    : 'bg-canvas text-ink border-muted-ui hover:border-ink'
                                }`}
                              >
                                <ThumbsUp className="w-3 h-3" />
                                <span>{comment.voteScore}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleVote(comment.id, -1, true)}
                                className={`px-1.5 py-0.5 rounded border ${
                                  comment.userVote === -1
                                    ? 'bg-accent-danger text-canvas border-accent-danger'
                                    : 'bg-canvas text-ink border-muted-ui hover:border-ink'
                                }`}
                              >
                                <ThumbsDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  requireAuth('reply to this comment', () => {
                                    setReplyParentId(isReplyingHere ? null : comment.id);
                                    setInlineReplyText('');
                                  })
                                }
                                className={`px-1.5 py-0.5 rounded flex items-center gap-1 transition-colors ${
                                  isReplyingHere
                                    ? 'bg-ink text-canvas'
                                    : 'text-ink-muted hover:text-ink hover:bg-canvas'
                                }`}
                              >
                                <CornerDownRight className="w-3 h-3" />
                                Reply
                              </button>
                              {depth === 0 &&
                                !comment.isAcceptedSolution &&
                                (selectedPost.author.id === user?.id || role === 'INSTRUCTOR' || isStaff) && (
                                  <button
                                    type="button"
                                    onClick={() => handleAcceptSolution(comment.id)}
                                    className="px-2 py-0.5 rounded border border-accent-success text-accent-success hover:bg-accent-success hover:text-canvas transition-colors flex items-center gap-1"
                                  >
                                    <Check className="w-3 h-3" />
                                    Mark Accepted
                                  </button>
                                )}
                            </div>

                            {/* Inline Reply Composer directly beneath this comment */}
                            {isReplyingHere && (
                              <form
                                onSubmit={(e) => handleSubmitInlineReply(e, comment.id)}
                                className="mt-2.5 p-2.5 bg-canvas rounded-badge border border-muted-ui space-y-2"
                              >
                                <textarea
                                  autoFocus
                                  rows={2}
                                  value={inlineReplyText}
                                  onChange={(e) => setInlineReplyText(e.target.value)}
                                  placeholder={`Reply to ${comment.author.fullName}...`}
                                  className="w-full bg-surface border border-muted-ui rounded px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink font-sans resize-none"
                                />
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReplyParentId(null);
                                      setInlineReplyText('');
                                    }}
                                    className="px-2.5 py-1 text-[11px] font-mono text-ink-muted hover:text-ink"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={!inlineReplyText.trim()}
                                    className="px-2.5 py-1 bg-ink text-canvas hover:bg-ink-dark disabled:opacity-50 rounded text-[11px] font-mono font-semibold flex items-center gap-1"
                                  >
                                    <Send className="w-3 h-3" />
                                    Post Reply
                                  </button>
                                </div>
                              </form>
                            )}

                            {/* Nested child branches */}
                            {hasReplies && (
                              <div className="mt-2 space-y-1">
                                {comment.replies!.map((child) => renderCommentBranch(child, depth + 1))}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  };

                  return selectedPost.comments.map((c) => renderCommentBranch(c, 0));
                })()}
              </div>
            ) : (
              <div className="p-8 text-center bg-surface border border-muted-ui rounded-card text-xs text-ink-muted">
                No answers yet. Share your technical knowledge below!
              </div>
            )}

            {/* Top-Level Answer Input Box */}
            <form onSubmit={handleAddComment} className="bg-surface border border-muted-ui rounded-card p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-ink font-mono">
                  Write a Top-Level Answer or Comment
                </span>
              </div>
              <textarea
                rows={3}
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder={isAuthenticated ? "Provide code examples, architectural explanations, or troubleshooting steps..." : "Sign in to submit your answer or solution..."}
                className="w-full bg-canvas border border-muted-ui rounded-badge p-3 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink font-mono"
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-ink text-canvas hover:bg-ink-dark rounded-badge text-xs font-semibold flex items-center gap-1.5 font-mono"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Response</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* Post Feed Grid / List */
        <div className="space-y-3">
          {threadError && (
            <div className="p-3 rounded-badge bg-accent-danger-soft border border-accent-danger/40 text-xs text-accent-danger font-mono flex items-center justify-between">
              <span>{threadError}</span>
              <button type="button" onClick={() => setThreadError(null)} className="underline">Dismiss</button>
            </div>
          )}
          {isThreadLoading && (
            <div className="p-3 text-center text-xs font-mono text-ink-muted">
              Opening discussion thread...
            </div>
          )}
          {isLoading ? (
            <div className="p-8 text-center text-xs font-mono text-ink-muted">
              Loading community discussions...
            </div>
          ) : posts.length === 0 ? (
            <div className="p-8 text-center bg-surface border border-muted-ui rounded-card text-xs text-ink-muted">
              No discussions found matching criteria. Create the first topic!
            </div>
          ) : (
            posts.map((post) => (
              <div
                key={post.id}
                onClick={() => handleOpenPost(post.id)}
                className="bg-surface hover:bg-surface-hover border border-muted-ui rounded-card p-4 transition-all cursor-pointer shadow-subtle hover:shadow-card"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      {post.isPinned && (
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-ink text-canvas font-bold flex items-center gap-1">
                          <Pin className="w-2.5 h-2.5" />
                          Pinned
                        </span>
                      )}
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.2 rounded border border-muted-ui bg-canvas text-ink font-semibold">
                        {post.type}
                      </span>
                      <span className="text-[10px] font-mono text-ink-muted">{post.category}</span>
                      {post.hasAcceptedSolution && (
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded border border-accent-success/50 bg-accent-success-soft text-accent-success font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Solved
                        </span>
                      )}
                      {(isStaff || post.author.id === user?.id) && (
                        <button
                          type="button"
                          onClick={(e) => handleDeletePost(post.id, e)}
                          className="ml-auto text-ink-muted hover:text-accent-danger p-1 rounded transition-colors"
                          title="Delete discussion (Mod/Admin/Author)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-ink hover:underline leading-snug mb-1">
                      {post.title}
                    </h3>

                    <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed font-sans">
                      {post.content.replace(/#+\s/g, '').replace(/```[\s\S]*?```/g, '[Code Block]')}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 mt-3 pt-2 border-subtle-t text-[11px] font-mono text-ink-muted">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenProfile?.(post.author.username);
                        }}
                        className="font-semibold text-ink hover:underline"
                      >
                        {post.author.fullName}
                      </button>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" />
                        {post.commentCount} answers
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {post.views} views
                      </span>
                      <span>•</span>
                      <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Vote score badge */}
                  <div className="flex flex-col items-center justify-center p-2 rounded-badge bg-canvas border border-muted-ui min-w-11 text-center">
                    <span className="text-xs font-mono font-bold text-ink">{post.voteScore}</span>
                    <span className="text-[9px] font-mono uppercase text-ink-muted">votes</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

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

      {/* Create Post Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface border border-muted-ui rounded-card shadow-modal max-w-xl w-full p-5">
            <div className="flex items-center justify-between pb-3 border-subtle-b mb-4">
              <h3 className="text-sm font-bold text-ink font-mono flex items-center gap-2">
                <Plus className="w-4 h-4 text-accent-warning" />
                Publish Technical Topic
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 hover:bg-canvas rounded text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-3 font-mono text-xs">
              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. How to safely isolate user-submitted code in an iframe?"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-ink mb-1">Topic Type</label>
                  <select
                    value={newType}
                    onChange={(e: any) => setNewType(e.target.value)}
                    className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink focus:outline-none"
                  >
                    <option value="QUESTION">Question (Needs Solution)</option>
                    <option value="SOLUTION">Technical Solution / Guide</option>
                    <option value="DISCUSSION">Architectural Discussion</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-ink mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink focus:outline-none"
                  >
                    <option value="Web Dev">Web Dev</option>
                    <option value="Backend">Backend</option>
                    <option value="AI">AI</option>
                    <option value="Databases">Databases</option>
                    <option value="Security">Security</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">Tags (Comma-separated)</label>
                <input
                  type="text"
                  placeholder="react, typescript, iframe, performance"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">Content (Markdown supported)</label>
                <textarea
                  rows={6}
                  required
                  placeholder="Explain the background, paste snippets, and state exact requirements..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full bg-canvas border border-muted-ui rounded-badge p-3 text-ink focus:outline-none focus:border-ink font-sans"
                />
              </div>

              <div className="pt-3 border-subtle-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3 py-1.5 rounded-badge border border-muted-ui bg-canvas text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-badge bg-ink text-canvas hover:bg-ink-dark font-semibold"
                >
                  Publish to Community
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Content Report Modal */}
      {reportModalData.isOpen && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface border border-muted-ui rounded-card shadow-modal max-w-sm w-full p-4 font-mono text-xs">
            <h3 className="font-bold text-ink mb-2 flex items-center gap-1.5">
              <Flag className="w-4 h-4 text-accent-danger" />
              Report Inappropriate Content
            </h3>
            <p className="text-[11px] text-ink-muted mb-3 font-sans">
              Help maintain craftsman community standards. Select violation reason:
            </p>
            <select
              value={reportModalData.reason}
              onChange={(e) => setReportModalData({ ...reportModalData, reason: e.target.value })}
              className="w-full bg-canvas border border-muted-ui rounded-badge p-2 mb-4 text-ink"
            >
              <option value="SPAM">Spam or Unsolicited Promotion</option>
              <option value="OFF_TOPIC">Off-Topic or Inaccurate Code</option>
              <option value="HARASSMENT">Hostile or Unprofessional Conduct</option>
              <option value="PLAGIARISM">Plagiarized Solution</option>
            </select>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setReportModalData({ isOpen: false, targetType: 'POST', targetId: '', reason: 'OFF_TOPIC' })}
                className="px-2.5 py-1 rounded border border-muted-ui bg-canvas text-ink"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitReport}
                className="px-2.5 py-1 rounded bg-accent-danger text-canvas font-semibold"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
