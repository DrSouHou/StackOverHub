import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import {
  Terminal,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

interface LoginPageProps {
  onNavigate: (view: string) => void;
  targetAfterLogin?: string;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate, targetAfterLogin }) => {
  const { login, register, loginWithOAuthToken } = useAuth();

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const routeByRole = (role: UserRole) => {
    if (targetAfterLogin && targetAfterLogin !== 'landing' && targetAfterLogin !== 'login') {
      onNavigate(targetAfterLogin);
      return;
    }
    switch (role) {
      case 'LEARNER':
        onNavigate('dashboard');
        break;
      case 'INSTRUCTOR':
        onNavigate('instructor-submissions');
        break;
      case 'MODERATOR':
        onNavigate('moderation-queue');
        break;
      case 'ADMIN':
        onNavigate('admin-governance');
        break;
      default:
        onNavigate('dashboard');
        break;
    }
  };

  // Handle OAuth return from Google / GitHub via Supabase Auth hash fragment
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash.replace(/^#/, '');
    const search = window.location.search.replace(/^\?/, '');
    const hashParams = new URLSearchParams(hash);
    const searchParams = new URLSearchParams(search);

    const accessToken = hashParams.get('access_token');
    const oauthError =
      hashParams.get('error_description') ||
      searchParams.get('error_description') ||
      hashParams.get('error') ||
      searchParams.get('error');

    if (oauthError) {
      setErrorMessage(
        decodeURIComponent(oauthError.replace(/\+/g, ' ')) +
          ' (Make sure Google/GitHub is enabled in Supabase Authentication → Providers.)'
      );
      window.history.replaceState({}, '', '/login');
      return;
    }

    if (accessToken) {
      setIsLoading(true);
      setErrorMessage('');
      window.history.replaceState({}, '', '/login');
      loginWithOAuthToken(accessToken)
        .then((u) => routeByRole(u.role))
        .catch((err: any) => {
          setErrorMessage(err?.message || 'OAuth sign-in failed. Please try again.');
        })
        .finally(() => setIsLoading(false));
    }
  }, []);

  const handleOAuthStart = (provider: 'google' | 'github') => {
    setErrorMessage('');
    window.location.href = `${API_BASE}/auth/oauth/${provider}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (authTab === 'register') {
      if (!fullName.trim() || !username.trim() || !email.trim() || password.length < 6) {
        setErrorMessage('Please fill all fields (password min. 6 characters).');
        return;
      }
      setIsLoading(true);
      try {
        const created = await register({
          fullName: fullName.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim(),
          password,
        });
        routeByRole(created.role);
      } catch (err: any) {
        setErrorMessage(err.message || 'Registration failed.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (!email.trim() || !password.trim()) {
      setErrorMessage('Please enter your email and password.');
      return;
    }

    setIsLoading(true);
    try {
      const loggedUser = await login(email, password);
      routeByRole(loggedUser.role);
    } catch (err: any) {
      setErrorMessage(err.message || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-canvas flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8 select-none">
      <div className="w-full max-w-md mx-auto space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-badge bg-surface border border-muted-ui text-xs font-mono text-ink shadow-subtle">
            <Terminal className="w-3.5 h-3.5 text-accent-warning" />
            <span>StackOverHub Account</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight font-sans">
            {authTab === 'register' ? 'Create Your Account' : 'Sign In to StackOverHub'}
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted max-w-sm mx-auto font-sans leading-relaxed">
            Access structured learning paths, collaborative projects, the live IDE studio, and verifiable certificates.
          </p>
        </div>

        {/* Main Auth Card */}
        <div className="bg-surface border border-muted-ui rounded-card p-6 sm:p-7 shadow-card space-y-5">
          {/* Sign In / Create Account Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-canvas border border-muted-ui rounded-badge font-mono text-xs">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setErrorMessage('');
              }}
              className={`py-1.5 rounded font-semibold transition-colors ${
                authTab === 'login' ? 'bg-ink text-canvas' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setErrorMessage('');
              }}
              className={`py-1.5 rounded font-semibold transition-colors ${
                authTab === 'register' ? 'bg-ink text-canvas' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* OAuth Social Login Buttons (Google & GitHub) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleOAuthStart('google')}
              className="py-2.5 px-3 bg-canvas hover:bg-surface-hover border border-muted-ui hover:border-ink rounded-badge text-xs font-semibold text-ink flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              <span>Google</span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleOAuthStart('github')}
              className="py-2.5 px-3 bg-canvas hover:bg-surface-hover border border-muted-ui hover:border-ink rounded-badge text-xs font-semibold text-ink flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
                />
              </svg>
              <span>GitHub</span>
            </button>
          </div>

          <div className="relative flex items-center gap-3">
            <div className="flex-1 border-t border-muted-ui" />
            <span className="flex-shrink-0 whitespace-nowrap text-[10px] font-mono uppercase tracking-wider text-ink-muted">
              or with email
            </span>
            <div className="flex-1 border-t border-muted-ui" />
          </div>

          {errorMessage && (
            <div className="p-3 bg-accent-danger-soft border border-accent-danger/40 text-accent-danger rounded-badge text-xs font-mono flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
            {authTab === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-ink uppercase tracking-wider">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Nadia Mansour"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-ink transition-colors"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-ink uppercase tracking-wider">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. nadia.dev"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-ink transition-colors"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-ink uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-canvas border border-muted-ui rounded-badge pl-9 pr-3 py-2 text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-ink transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-ink uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-canvas border border-muted-ui rounded-badge pl-9 pr-9 py-2 text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-ink transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <label className="flex items-center gap-1.5 text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-muted-ui text-ink"
                />
                <span>Remember me on this browser</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-ink text-canvas hover:bg-ink-dark rounded-badge font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-subtle border border-ink disabled:opacity-50"
            >
              <span>
                {isLoading
                  ? 'Please wait...'
                  : authTab === 'register'
                  ? 'Create Learner Account'
                  : 'Sign In to Workspace'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-3 border-subtle-t text-center font-mono">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="w-full py-2 px-3 bg-canvas hover:bg-surface-subtle border border-muted-ui rounded-badge text-xs font-semibold text-ink transition-colors flex items-center justify-center gap-1.5"
            >
              <span>Continue as Public Visitor</span>
              <span className="text-ink-muted text-[10px]">→</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center text-xs font-mono text-ink-muted px-2">
          <span>StackOverHub v1.0</span>
        </div>
      </div>
    </div>
  );
};
