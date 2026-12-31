import React, { useState } from 'react';
import { Download, ExternalLink, Monitor, Terminal, Copy, Check } from 'lucide-react';

// Official Windows 11 4-pane logo
const WindowsLogo: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-label="Windows">
    <path fill="#0078D4" d="M0 0h11.377v11.372H0zm12.623 0H24v11.372H12.623zM0 12.623h11.377V24H0zm12.623 0H24V24H12.623" />
  </svg>
);

// Official Android robot logo
const AndroidLogo: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-label="Android">
    <path
      fill="#3DDC84"
      d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.463 11.463 0 0 0-8.94 0L5.65 5.67c-.19-.29-.58-.38-.87-.2-.28.18-.37.54-.22.83L6.4 9.48A10.78 10.78 0 0 0 1 18h22a10.78 10.78 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z"
    />
  </svg>
);

// Official Apple logo
const AppleLogo: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-label="macOS">
    <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
  </svg>
);

// Official full-color Linux (Tux) logo
const LinuxLogo: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <img src="/icons/linux-original.svg" alt="Linux" className={`${className} object-contain`} />
);

interface PlatformCard {
  id: 'windows' | 'android' | 'macos' | 'linux';
  name: string;
  subtitle: string;
  version: string;
  fileInfo: string;
  requirements: string;
  href: string;
  downloadName?: string;
  buttonLabel: string;
  Logo: React.FC<{ className?: string }>;
  logoClass: string;
}

const PLATFORMS: PlatformCard[] = [
  {
    id: 'windows',
    name: 'Windows',
    subtitle: 'Native Desktop App (64-bit)',
    version: 'v1.0.0',
    fileInfo: 'NSIS Setup Installer (.exe) • 5.0 MB',
    requirements: 'Windows 10 / 11 (x64) • WebView2',
    href: '/downloads/StackOverHub-Setup.exe',
    downloadName: 'StackOverHub-Setup.exe',
    buttonLabel: 'Download for Windows',
    Logo: WindowsLogo,
    logoClass: 'w-8 h-8',
  },
  {
    id: 'android',
    name: 'Android',
    subtitle: 'Mobile App (APK)',
    version: 'v1.0.0',
    fileInfo: 'Android Package (.apk) • 2.4 MB',
    requirements: 'Android 8.0 or later',
    href: '/downloads/StackOverHub.apk',
    downloadName: 'StackOverHub.apk',
    buttonLabel: 'Download for Android',
    Logo: AndroidLogo,
    logoClass: 'w-9 h-9',
  },
  {
    id: 'macos',
    name: 'macOS',
    subtitle: 'Universal Desktop App',
    version: 'v1.0.0',
    fileInfo: 'Universal Disk Image (.dmg) • Apple Silicon & Intel',
    requirements: 'macOS 12 Monterey or later',
    href: 'https://github.com/DrSouHou/StackOverHub/releases/latest',
    buttonLabel: 'Download for macOS',
    Logo: AppleLogo,
    logoClass: 'w-8 h-8 text-ink',
  },
  {
    id: 'linux',
    name: 'Linux',
    subtitle: 'Desktop AppImage & Debian Package',
    version: 'v1.0.0',
    fileInfo: '.AppImage & .deb • x86_64',
    requirements: 'Ubuntu 22.04+, Debian, Fedora, Arch',
    href: 'https://github.com/DrSouHou/StackOverHub/releases/latest',
    buttonLabel: 'Download for Linux',
    Logo: LinuxLogo,
    logoClass: 'w-9 h-9 text-ink',
  },
];

const TERMINAL_COMMANDS = [
  {
    id: 'windows',
    label: 'Windows (PowerShell)',
    command:
      'Invoke-WebRequest -Uri "https://stackoverhub.pages.dev/downloads/StackOverHub-Setup.exe" -OutFile "$env:TEMP\\StackOverHub-Setup.exe"; Start-Process "$env:TEMP\\StackOverHub-Setup.exe"',
  },
  {
    id: 'macos',
    label: 'macOS (Terminal)',
    command:
      "curl -fsSL https://api.github.com/repos/DrSouHou/StackOverHub/releases/latest | grep -o 'https://[^\"]*\\.dmg' | head -n1 | xargs curl -fL -o ~/Downloads/StackOverHub.dmg && open ~/Downloads/StackOverHub.dmg",
  },
  {
    id: 'linux',
    label: 'Linux (Terminal)',
    command:
      "curl -fsSL https://api.github.com/repos/DrSouHou/StackOverHub/releases/latest | grep -o 'https://[^\"]*\\.AppImage' | head -n1 | xargs curl -fL -o ~/Downloads/StackOverHub.AppImage && chmod +x ~/Downloads/StackOverHub.AppImage && ~/Downloads/StackOverHub.AppImage",
  },
];

export const DownloadsView: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [pwaNotice, setPwaNotice] = useState<string | null>(null);

  React.useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } else {
      setPwaNotice('Open in Chrome on Android and tap Menu (⋮) → "Install app" / "Add to Home screen".');
      setTimeout(() => setPwaNotice(null), 5000);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full select-none space-y-8 pb-16 transition-colors">
      {/* Header */}
      <div className="pb-5 border-subtle-b space-y-1.5">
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

      {/* 4 Platform Download Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {PLATFORMS.map(({ id, name, subtitle, version, fileInfo, requirements, href, downloadName, buttonLabel, Logo, logoClass }) => {
          const isExternal = href.startsWith('http');
          return (
            <div
              key={id}
              className="bg-surface border border-muted-ui hover:border-ink rounded-card p-6 shadow-subtle hover:shadow-card transition-all flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-card bg-canvas border border-muted-ui flex items-center justify-center shadow-subtle flex-shrink-0">
                    <Logo className={logoClass} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-ink font-sans leading-tight">{name}</h2>
                    <p className="text-xs text-ink-muted font-sans mt-0.5">{subtitle}</p>
                  </div>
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

              <a
                href={href}
                download={downloadName}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noreferrer' : undefined}
                onClick={href === '#install-pwa' ? handleInstallPwa : undefined}
                className="w-full py-2.5 px-4 bg-ink hover:bg-ink-dark text-canvas rounded-badge text-xs font-mono font-semibold flex items-center justify-center gap-2 transition-colors border border-ink shadow-subtle"
              >
                {isExternal ? (
                  <ExternalLink className="w-4 h-4 text-accent-success" />
                ) : (
                  <Download className="w-4 h-4 text-accent-success" />
                )}
                <span>{buttonLabel}</span>
              </a>
              {id === 'android' && pwaNotice && (
                <p className="text-[11px] font-mono text-ink-muted text-center mt-2">
                  {pwaNotice}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {/* Terminal Install Commands (Desktop OS Only) */}
      <div className="bg-surface border border-muted-ui rounded-card p-5 sm:p-6 shadow-subtle space-y-4">
        <div className="flex items-center gap-2 pb-3 border-subtle-b">
          <Terminal className="w-4 h-4 text-ink" />
          <h2 className="text-xs sm:text-sm font-bold text-ink font-mono uppercase tracking-wider">
            Install via Terminal
          </h2>
        </div>

        <div className="space-y-3">
          {TERMINAL_COMMANDS.map((item) => (
            <div key={item.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="font-semibold text-ink">{item.label}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.command)}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-canvas hover:bg-surface-hover border border-muted-ui text-ink transition-colors"
                >
                  {copiedId === item.id ? (
                    <>
                      <Check className="w-3 h-3 text-accent-success" />
                      <span className="text-accent-success font-semibold">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <div className="bg-[#30364F] text-[#F0F0DB] border border-muted-ui rounded-badge px-3.5 py-2.5 font-mono text-[11px] overflow-x-auto select-all whitespace-nowrap">
                <span className="text-[#ACBAC4] mr-2 select-none">
                  {item.id === 'windows' ? 'PS>' : '$'}
                </span>
                {item.command}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
