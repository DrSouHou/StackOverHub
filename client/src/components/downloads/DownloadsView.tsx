import React from 'react';
import { Download, CheckCircle2, Clock, ExternalLink, Monitor, ShieldCheck } from 'lucide-react';

const WindowsLogo: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M2 3.5 10.6 2.3v8.4H2V3.5Zm9.6-1.4L22 .6v10.1H11.6V2.1ZM2 12.1h8.6v8.5L2 19.4v-7.3Zm9.6 0H22v11.3l-10.4-1.5v-9.8Z" />
  </svg>
);

const AndroidLogo: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M17.52 9.45a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm-9.54 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM16.38 6.4l1.39-2.4a.38.38 0 0 0-.66-.38l-1.42 2.45a8.6 8.6 0 0 0-7.38 0L6.89 3.62a.38.38 0 0 0-.66.38l1.39 2.4C5.19 7.67 3.56 10.09 3.5 12.9h17c-.06-2.81-1.69-5.23-4.12-6.5ZM3.5 14v5.25c0 .97.78 1.75 1.75 1.75h1.25v2a1.25 1.25 0 0 0 2.5 0v-2h6v2a1.25 1.25 0 0 0 2.5 0v-2h1.25c.97 0 1.75-.78 1.75-1.75V14h-17Z" />
  </svg>
);

const AppleLogo: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M16.37 12.66c-.03-2.55 2.09-3.78 2.18-3.84-1.19-1.74-3.04-1.98-3.7-2.01-1.57-.16-3.07.93-3.87.93-.8 0-2.03-.91-3.34-.88-1.72.03-3.31 1-4.19 2.54-1.79 3.1-.46 7.7 1.28 10.22.85 1.23 1.87 2.61 3.21 2.56 1.29-.05 1.78-.83 3.34-.83 1.56 0 2 .83 3.36.8 1.39-.02 2.27-1.26 3.11-2.5.98-1.43 1.39-2.82 1.41-2.89-.03-.01-2.76-1.06-2.79-4.1ZM13.84 5.14c.71-.86 1.19-2.05 1.06-3.24-1.02.04-2.26.68-2.99 1.54-.66.76-1.23 1.98-1.08 3.14 1.14.09 2.3-.58 3.01-1.44Z" />
  </svg>
);

const LinuxLogo: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2c-2.2 0-3.7 1.9-3.7 4.4 0 .9.2 1.8.4 2.6-.9 1.1-2.4 3.4-2.4 5.8 0 1.3.4 2.4 1.1 3.2-.8.4-1.6 1-1.6 1.8 0 .7.8 1.2 2.1 1.2 1 0 1.7-.3 2.2-.8.6.2 1.2.3 1.9.3s1.3-.1 1.9-.3c.5.5 1.2.8 2.2.8 1.3 0 2.1-.5 2.1-1.2 0-.8-.8-1.4-1.6-1.8.7-.8 1.1-1.9 1.1-3.2 0-2.4-1.5-4.7-2.4-5.8.2-.8.4-1.7.4-2.6C15.7 3.9 14.2 2 12 2Zm-1.2 4.2a.6.6 0 1 1 0 1.2.6.6 0 0 1 0-1.2Zm2.4 0a.6.6 0 1 1 0 1.2.6.6 0 0 1 0-1.2ZM12 7.8c.8 0 1.5.4 1.5.8 0 .5-.7 1-1.5 1s-1.5-.5-1.5-1c0-.4.7-.8 1.5-.8Zm0 3c1.8 0 3.3 2.1 3.3 4.3 0 2-1.3 3.4-3.3 3.4s-3.3-1.4-3.3-3.4c0-2.2 1.5-4.3 3.3-4.3Z" />
  </svg>
);

interface PlatformCard {
  id: 'windows' | 'android' | 'macos' | 'linux';
  name: string;
  subtitle: string;
  version: string;
  fileInfo: string;
  requirements: string;
  available: boolean;
  href?: string;
  downloadName?: string;
  buttonLabel: string;
  statusNote: string;
  Logo: React.FC<{ className?: string }>;
  accentClass: string;
}

const PLATFORMS: PlatformCard[] = [
  {
    id: 'windows',
    name: 'Windows',
    subtitle: 'Native Desktop App (64-bit)',
    version: 'v1.0.0',
    fileInfo: 'NSIS Setup Installer (.exe) • 5.0 MB',
    requirements: 'Windows 10 / 11 (x64) • WebView2',
    available: true,
    href: '/downloads/StackOverHub-Setup.exe',
    downloadName: 'StackOverHub-Setup.exe',
    buttonLabel: 'Download for Windows',
    statusNote: 'Direct download • Auto-syncs with live platform',
    Logo: WindowsLogo,
    accentClass: 'text-ink',
  },
  {
    id: 'android',
    name: 'Android',
    subtitle: 'Mobile Companion APK',
    version: 'v1.0.0',
    fileInfo: 'Android Package (.apk) • 1.3 MB',
    requirements: 'Android 8.0 or later',
    available: true,
    href: '/downloads/UIB-AI-Tutor.apk',
    downloadName: 'UIB-AI-Tutor.apk',
    buttonLabel: 'Download for Android',
    statusNote: 'Direct APK download • Allow unknown sources to install',
    Logo: AndroidLogo,
    accentClass: 'text-accent-success',
  },
  {
    id: 'macos',
    name: 'macOS',
    subtitle: 'Universal Desktop App',
    version: 'v1.0.0',
    fileInfo: 'Universal Disk Image (.dmg) • Apple Silicon & Intel',
    requirements: 'macOS 12 Monterey or later',
    available: true,
    href: 'https://github.com/DrSouHou/StackOverHub/releases/latest',
    buttonLabel: 'Download for macOS',
    statusNote: 'Hosted on GitHub Releases (Apple Silicon & Intel)',
    Logo: AppleLogo,
    accentClass: 'text-ink',
  },
  {
    id: 'linux',
    name: 'Linux',
    subtitle: 'Desktop AppImage & Debian Package',
    version: 'v1.0.0',
    fileInfo: '.AppImage & .deb • x86_64',
    requirements: 'Ubuntu 22.04+, Debian, Fedora, Arch',
    available: true,
    href: 'https://github.com/DrSouHou/StackOverHub/releases/latest',
    buttonLabel: 'Download for Linux',
    statusNote: 'Hosted on GitHub Releases (.AppImage / .deb)',
    Logo: LinuxLogo,
    accentClass: 'text-accent-warning',
  },
];

export const DownloadsView: React.FC = () => {
  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full select-none space-y-8 pb-16 transition-colors">
      {/* Header */}
      <div className="pb-5 border-subtle-b flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-badge bg-surface border border-muted-ui text-[10px] font-mono uppercase tracking-wider text-ink-muted font-semibold">
            <Monitor className="w-3 h-3 text-accent-success" />
            <span>Cross-Platform Apps</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight font-sans">
            Download StackOverHub
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted max-w-2xl font-sans leading-relaxed">
            Run StackOverHub as a fast, lightweight native app on your desktop or phone — connected seamlessly to your live courses, Studio IDE, discussions, and verifiable certificates.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-ink-muted bg-surface border border-muted-ui rounded-badge px-3 py-1.5 self-start sm:self-auto">
          <ShieldCheck className="w-3.5 h-3.5 text-accent-success" />
          <span>Built with Tauri v2 • Zero bloat</span>
        </div>
      </div>

      {/* 4 Platform Download Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {PLATFORMS.map(({ id, name, subtitle, version, fileInfo, requirements, available, href, downloadName, buttonLabel, statusNote, Logo, accentClass }) => (
          <div
            key={id}
            className="bg-surface border border-muted-ui hover:border-ink rounded-card p-6 shadow-subtle hover:shadow-card transition-all flex flex-col justify-between gap-5"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-card bg-canvas border border-muted-ui flex items-center justify-center shadow-subtle flex-shrink-0">
                    <Logo className={`w-8 h-8 ${accentClass}`} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-ink font-sans leading-tight">{name}</h2>
                    <p className="text-xs text-ink-muted font-sans mt-0.5">{subtitle}</p>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border font-semibold flex items-center gap-1 flex-shrink-0 ${
                    available
                      ? 'bg-accent-success-soft border-accent-success/40 text-accent-success'
                      : 'bg-canvas border-muted-ui text-ink-muted'
                  }`}
                >
                  {available ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Ready</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-3 h-3" />
                      <span>CI Build</span>
                    </>
                  )}
                </span>
              </div>

              <div className="bg-canvas border border-muted-ui rounded-badge p-3 font-mono text-[11px] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted">Version</span>
                  <span className="font-bold text-ink">{version}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted">Package</span>
                  <span className="text-ink text-right">{fileInfo}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted">Requires</span>
                  <span className="text-ink-muted text-right">{requirements}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {available && href ? (
                <a
                  href={href}
                  download={downloadName}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel={href.startsWith('http') ? 'noreferrer' : undefined}
                  className="w-full py-2.5 px-4 bg-ink hover:bg-ink-dark text-canvas rounded-badge text-xs font-mono font-semibold flex items-center justify-center gap-2 transition-colors border border-ink shadow-subtle"
                >
                  {href.startsWith('http') ? (
                    <ExternalLink className="w-4 h-4 text-accent-success" />
                  ) : (
                    <Download className="w-4 h-4 text-accent-success" />
                  )}
                  <span>{buttonLabel}</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 px-4 bg-canvas text-ink-muted rounded-badge text-xs font-mono font-semibold flex items-center justify-center gap-2 border border-muted-ui cursor-not-allowed opacity-80"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{buttonLabel}</span>
                </button>
              )}
              <p className="text-[10px] font-mono text-ink-muted text-center">{statusNote}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Info Note */}
      <div className="bg-surface border border-muted-ui rounded-card p-4 sm:p-5 text-xs text-ink-muted font-sans flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="font-mono text-[11px] font-bold text-ink uppercase">
            Automatic Updates Included
          </div>
          <p>
            The desktop wrappers load the live StackOverHub platform directly — so every new feature, learning path, and Studio language update appears instantly without reinstalling.
          </p>
        </div>
        <span className="text-[10px] font-mono text-ink bg-canvas border border-muted-ui rounded-badge px-2.5 py-1 flex-shrink-0">
          stackoverhub.pages.dev
        </span>
      </div>
    </div>
  );
};
