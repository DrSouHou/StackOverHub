import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import {
  User as UserIcon,
  Save,
  Lock,
  Trash2,
  Sun,
  Moon,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  GitBranch,
  Link2,
  Shield,
} from 'lucide-react';

interface SettingsViewProps {
  onNavigate: (view: string) => void;
  onOpenProfile?: (username: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onNavigate, onOpenProfile }) => {
  const { user, isAuthenticated, updateSessionUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [headline, setHeadline] = useState(user?.headline || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [githubUrl, setGithubUrl] = useState(user?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedinUrl || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  // Password change
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');
  const [isUpdatingPw, setIsUpdatingPw] = useState(false);

  // Danger zone
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setUsername(user.username || '');
      setHeadline(user.headline || '');
      setBio(user.bio || '');
      setGithubUrl(user.githubUrl || '');
      setLinkedinUrl(user.linkedinUrl || '');
      setAvatarUrl(user.avatarUrl || '');
    }
  }, [user]);

  if (!isAuthenticated || !user) {
    return (
      <div className="flex-1 bg-canvas p-8 max-w-2xl mx-auto text-center space-y-3">
        <h1 className="text-xl font-bold text-ink">Sign in to manage your settings</h1>
        <p className="text-xs text-ink-muted">You need an active account to edit your profile or security settings.</p>
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="px-4 py-2 bg-ink text-canvas rounded-badge text-xs font-mono font-semibold"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage('');
    setSaveError('');
    setIsSaving(true);
    try {
      const res = await api.updateMyProfile({
        fullName,
        username,
        headline,
        bio,
        githubUrl,
        linkedinUrl,
        avatarUrl,
      });
      updateSessionUser(res.user, res.token);
      setSaveMessage('Profile saved successfully.');
    } catch (err: any) {
      setSaveError(err?.message || 'Could not save profile changes.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage('');
    setPwError('');
    if (newPassword.length < 6) {
      setPwError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }
    setIsUpdatingPw(true);
    try {
      await api.changePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPwMessage('Password updated successfully.');
    } catch (err: any) {
      setPwError(err?.message || 'Failed to update password.');
    } finally {
      setIsUpdatingPw(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      `Permanently delete your account (${user.email})? This cannot be undone.`
    );
    if (!confirmed) return;
    setDeleteError('');
    setIsDeleting(true);
    try {
      await api.deleteMyAccount();
      logout();
      onNavigate('landing');
    } catch (err: any) {
      setDeleteError(err?.message || 'Could not delete account.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto w-full space-y-6 transition-colors">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-subtle-b">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight flex items-center gap-2">
            <UserIcon className="w-5 h-5" />
            Profile &amp; Account Settings
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Update your public developer profile, appearance preferences, and account security.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenProfile?.(user.username)}
          className="px-3 py-1.5 bg-surface hover:bg-surface-hover border border-muted-ui rounded-badge text-xs font-mono text-ink flex items-center gap-1.5 self-start sm:self-auto"
        >
          <span>View Public Profile</span>
          <ExternalLink className="w-3.5 h-3.5 text-ink-muted" />
        </button>
      </div>

      {/* Section 1: Public Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-surface border border-muted-ui rounded-card p-5 sm:p-6 shadow-card space-y-4"
      >
        <div className="flex items-center justify-between pb-2 border-subtle-b">
          <h2 className="text-xs font-bold text-ink font-mono uppercase tracking-wider">
            Public Profile
          </h2>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-canvas border border-muted-ui text-accent-success font-semibold">
            {user.role}
          </span>
        </div>

        {/* Avatar preview */}
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="w-14 h-14 rounded-card object-cover border border-muted-ui bg-canvas"
            />
          ) : (
            <div className="w-14 h-14 rounded-card bg-ink text-canvas font-mono font-bold text-lg flex items-center justify-center flex-shrink-0">
              {(username || fullName || 'SO').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0 space-y-1">
            <label className="block text-[11px] font-mono font-bold text-ink uppercase">
              Avatar Image URL
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-1.5 text-xs font-mono text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-ink"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-ink uppercase">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink focus:outline-none focus:border-ink"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-ink uppercase">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink focus:outline-none focus:border-ink"
            />
          </div>
        </div>

        <div className="space-y-1 font-mono text-xs">
          <label className="block text-[11px] font-bold text-ink uppercase">Headline</label>
          <input
            type="text"
            placeholder="e.g. Full-Stack Engineering Student"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-ink"
          />
        </div>

        <div className="space-y-1 font-mono text-xs">
          <label className="block text-[11px] font-bold text-ink uppercase">Bio</label>
          <textarea
            rows={3}
            placeholder="Tell the community what you're building or learning..."
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-ink font-sans resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-ink uppercase flex items-center gap-1">
              <GitBranch className="w-3 h-3" /> GitHub URL
            </label>
            <input
              type="url"
              placeholder="https://github.com/username"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-ink"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-ink uppercase flex items-center gap-1">
              <Link2 className="w-3 h-3" /> LinkedIn URL
            </label>
            <input
              type="url"
              placeholder="https://linkedin.com/in/username"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-ink"
            />
          </div>
        </div>

        {saveMessage && (
          <div className="p-2.5 rounded-badge bg-accent-success-soft border border-accent-success/40 text-accent-success text-xs font-mono flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{saveMessage}</span>
          </div>
        )}
        {saveError && (
          <div className="p-2.5 rounded-badge bg-accent-danger-soft border border-accent-danger/40 text-accent-danger text-xs font-mono flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4" />
            <span>{saveError}</span>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={isSaving}
            className="px-4 py-2 bg-ink text-canvas hover:bg-ink-dark rounded-badge text-xs font-mono font-semibold flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>

      {/* Section 2: Account, Theme & Password */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Account & Appearance */}
        <div className="bg-surface border border-muted-ui rounded-card p-5 space-y-4">
          <h2 className="text-xs font-bold text-ink font-mono uppercase tracking-wider pb-2 border-subtle-b flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            Account &amp; Preferences
          </h2>
          <div className="text-xs font-mono space-y-2">
            <div className="flex items-center justify-between p-2.5 bg-canvas rounded-badge border border-muted-ui">
              <span className="text-ink-muted">Email</span>
              <span className="text-ink font-semibold truncate ml-2">{user.email}</span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-canvas rounded-badge border border-muted-ui">
              <span className="text-ink-muted">Role</span>
              <span className="text-accent-success font-bold">{user.role}</span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-canvas rounded-badge border border-muted-ui">
              <span className="text-ink-muted">Appearance</span>
              <button
                type="button"
                onClick={toggleTheme}
                className="px-2.5 py-1 rounded bg-surface border border-muted-ui text-ink font-semibold flex items-center gap-1.5 hover:bg-surface-hover"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-accent-warning" /> Light Mode
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5" /> Dark Mode
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="bg-surface border border-muted-ui rounded-card p-5 space-y-3 font-mono text-xs"
        >
          <h2 className="text-xs font-bold text-ink uppercase tracking-wider pb-2 border-subtle-b flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            Update Password
          </h2>
          <div className="space-y-1">
            <label className="block text-[11px] text-ink-muted uppercase">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-1.5 text-ink focus:outline-none focus:border-ink"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] text-ink-muted uppercase">Confirm Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
              className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-1.5 text-ink focus:outline-none focus:border-ink"
            />
          </div>
          {pwMessage && <p className="text-accent-success text-[11px]">{pwMessage}</p>}
          {pwError && <p className="text-accent-danger text-[11px]">{pwError}</p>}
          <button
            type="submit"
            disabled={isUpdatingPw}
            className="w-full py-2 bg-ink text-canvas hover:bg-ink-dark rounded-badge font-semibold disabled:opacity-50"
          >
            {isUpdatingPw ? 'Updating...' : 'Set New Password'}
          </button>
        </form>
      </div>

      {/* Section 3: Danger Zone */}
      <div className="bg-surface border border-accent-danger/50 rounded-card p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xs font-bold text-accent-danger font-mono uppercase tracking-wider">
              Danger Zone
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Permanently remove your StackOverHub account and personal settings.
            </p>
          </div>
          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDeleteAccount}
            className="px-3.5 py-2 bg-accent-danger text-[#F0F0DB] hover:opacity-90 rounded-badge text-xs font-mono font-semibold flex items-center gap-1.5 disabled:opacity-50 flex-shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isDeleting ? 'Deleting...' : 'Delete Account'}</span>
          </button>
        </div>
        {deleteError && (
          <p className="text-xs font-mono text-accent-danger">{deleteError}</p>
        )}
      </div>
    </div>
  );
};
