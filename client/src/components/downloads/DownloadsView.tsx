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

// Official Linux (Tux) silhouette logo
const LinuxLogo: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-label="Linux">
    <path
      fill="currentColor"
      d="M12.504 0c-.155 0-.315.008-.48.021-4.226.333-3.105 4.807-3.17 6.298-.076 1.092-.3 1.953-1.05 3.02-.885 1.051-2.127 2.75-2.716 4.521-.278.832-.41 1.684-.287 2.489a.424.424 0 0 0-.11.135c-.26.268-.45.6-.663.839-.199.199-.485.267-.797.4-.313.136-.658.269-.864.68-.09.189-.136.394-.132.602 0 .199.027.4.055.536.058.399.116.728.04.97-.249.68-.28 1.145-.106 1.484.174.334.535.47.94.601.81.2 1.91.135 2.774.6.926.466 1.866.67 2.616.47.526-.116.97-.464 1.208-.946.587-.003 1.23-.269 2.26-.334.699-.058 1.574.267 2.577.2.025.134.063.198.114.333l.003.003c.391.778 1.113 1.132 1.884 1.071.771-.06 1.592-.536 2.257-1.306.631-.765 1.683-1.084 2.378-1.503.348-.199.629-.469.649-.853.023-.4-.2-.811-.714-1.376v-.097l-.003-.003c-.17-.2-.25-.535-.338-.926-.085-.401-.182-.786-.492-1.046h-.003c-.059-.054-.123-.067-.188-.135a.357.357 0 0 0-.19-.064c.431-1.278.264-2.55-.173-3.694-.533-1.41-1.465-2.638-2.175-3.483-.796-1.005-1.576-1.957-1.56-3.368.026-2.152.236-6.133-3.544-6.139zm.529 3.405h.013c.213 0 .396.062.584.198.19.135.33.332.438.533.105.259.158.459.166.724 0-.02.006-.04.006-.06v.105a.086.086 0 0 1-.004-.021l-.004-.024a1.807 1.807 0 0 1-.15.706.953.953 0 0 1-.213.335.71.71 0 0 0-.088-.042c-.104-.045-.198-.064-.284-.133a1.312 1.312 0 0 0-.22-.066c.05-.06.146-.133.183-.198.053-.128.082-.264.088-.402v-.02a1.21 1.21 0 0 0-.061-.4c-.045-.134-.101-.2-.183-.333-.084-.066-.167-.132-.267-.132h-.016c-.093 0-.176.03-.262.132a.8.8 0 0 0-.205.2c-.053.066-.089.133-.12.266-.014.066-.02.132-.026.2a1.05 1.05 0 0 0 .013.199 1.21 1.21 0 0 0-.083-.066c-.119-.066-.24-.132-.365-.2a.525.525 0 0 1-.043-.199 1.494 1.494 0 0 1 .08-.467c.078-.266.203-.466.382-.6.178-.133.39-.2.628-.2zm-2.467.269c.155 0 .306.046.447.133.144.132.256.266.342.466.082.2.126.4.126.6 0 .066-.004.133-.013.2-.064.066-.135.132-.202.2-.036-.133-.082-.266-.14-.333-.053-.133-.11-.2-.175-.266-.063-.066-.132-.133-.21-.133-.082 0-.15.066-.214.133-.062.066-.112.133-.147.266-.036.133-.053.266-.053.4 0 .066.004.133.01.2l-.002.005a.764.764 0 0 0-.209.132 1.298 1.298 0 0 1-.083-.333c-.022-.2-.016-.4.027-.6.045-.2.119-.333.225-.466.107-.133.237-.2.385-.2h.004zm1.425 2.025c.172 0 .353.033.541.1.335.125.676.34.97.601.148.133.27.27.36.41.09.14.14.28.14.42 0 .08-.02.16-.05.23-.07.17-.2.32-.36.45-.33.27-.78.47-1.26.6-.49.13-1 .19-1.45.19s-.96-.06-1.45-.19c-.48-.13-.93-.33-1.26-.6-.16-.13-.29-.28-.36-.45-.03-.07-.05-.15-.05-.23 0-.14.05-.28.14-.42.09-.14.21-.28.36-.41.29-.26.63-.48.97-.6.19-.07.37-.1.54-.1z"
    />
  </svg>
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
    subtitle: 'Mobile Companion APK',
    version: 'v1.0.0',
    fileInfo: 'Android Package (.apk) • 1.3 MB',
    requirements: 'Android 8.0 or later',
    href: '/downloads/UIB-AI-Tutor.apk',
    downloadName: 'UIB-AI-Tutor.apk',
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
                className="w-full py-2.5 px-4 bg-ink hover:bg-ink-dark text-canvas rounded-badge text-xs font-mono font-semibold flex items-center justify-center gap-2 transition-colors border border-ink shadow-subtle"
              >
                {isExternal ? (
                  <ExternalLink className="w-4 h-4 text-accent-success" />
                ) : (
                  <Download className="w-4 h-4 text-accent-success" />
                )}
                <span>{buttonLabel}</span>
              </a>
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
