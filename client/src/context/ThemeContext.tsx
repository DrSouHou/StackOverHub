import React, { createContext, useContext, useState, useEffect, useRef } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function playVortexShatter(fromTheme: Theme, onSwap: () => void, onDone: () => void) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    onSwap();
    onDone();
    return;
  }

  // Respect reduced motion preference
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    onSwap();
    onDone();
    return;
  }

  const vw = window.innerWidth || 390;
  const vh = window.innerHeight || 844;
  const isMobile = vw < 640;
  const isTablet = vw >= 640 && vw < 1024;

  // Keep shards roughly square and GPU-friendly on mobile (4x6 = 24 layers vs 48 on desktop)
  const cols = isMobile ? 4 : isTablet ? 6 : 8;
  const rows = isMobile ? Math.max(5, Math.min(7, Math.round((vh / vw) * cols))) : isTablet ? 5 : 6;

  const fromBg = fromTheme === 'dark' ? '#30364F' : '#F0F0DB';
  const fromAlt = fromTheme === 'dark' ? '#383F5B' : '#E1D9BC';
  const borderCol = fromTheme === 'dark' ? 'rgba(172, 186, 196, 0.28)' : 'rgba(48, 54, 79, 0.14)';

  const overlay = document.createElement('div');
  overlay.setAttribute('aria-hidden', 'true');
  Object.assign(overlay.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '9999',
    pointerEvents: 'none',
    perspective: isMobile ? '700px' : '1100px',
    overflow: 'hidden',
    contain: 'strict',
  });

  const tileW = 100 / cols;
  const tileH = 100 / rows;
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  const minDim = Math.min(vw, vh);

  const durationMs = isMobile ? 540 : 680;
  const staggerPerUnit = isMobile ? 26 : 32;
  let maxDelay = 0;

  const shards: {
    el: HTMLDivElement;
    dx: number;
    dy: number;
    dist: number;
    delay: number;
  }[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shard = document.createElement('div');
      const dx = c - cx;
      const dy = r - cy;
      const dist = Math.hypot(dx, dy);
      const delay = Math.round(dist * staggerPerUnit);
      if (delay > maxDelay) maxDelay = delay;

      Object.assign(shard.style, {
        position: 'absolute',
        left: `${c * tileW}%`,
        top: `${r * tileH}%`,
        width: `${tileW + 0.4}%`,
        height: `${tileH + 0.4}%`,
        background: (r + c) % 2 === 0 ? fromBg : fromAlt,
        border: `1px solid ${borderCol}`,
        boxSizing: 'border-box',
        backfaceVisibility: 'hidden',
        willChange: 'transform, opacity',
        transform: 'translate3d(0, 0, 0) scale(1)',
        opacity: '1',
      });

      overlay.appendChild(shard);
      shards.push({ el: shard, dx, dy, dist, delay });
    }
  }

  document.body.appendChild(overlay);

  // Swap underlying theme right after overlay is painted
  onSwap();

  // Animate each shard along a smooth swirling vortex trajectory (GPU-composited)
  requestAnimationFrame(() => {
    for (const { el, dx, dy, dist, delay } of shards) {
      // Combine radial outward push with tangential swirl for a true vortex feel
      const baseAngle = Math.atan2(dy, dx);
      const swirlAngle = baseAngle + (isMobile ? 0.55 : 0.45);
      const push = minDim * (isMobile ? 0.24 : 0.26) + dist * (isMobile ? 22 : 28);
      const tx = Math.round(Math.cos(swirlAngle) * push);
      const ty = Math.round(Math.sin(swirlAngle) * push);
      const tz = isMobile ? 80 : 160;
      const rotZ = Math.round((dx >= 0 ? 1 : -1) * (isMobile ? 75 : 110) + (dy * 18));
      const rotX = Math.round((dy / (cy || 1)) * (isMobile ? 55 : 95));
      const rotY = Math.round((dx / (cx || 1)) * (isMobile ? -55 : -95));

      if (typeof el.animate === 'function') {
        el.animate(
          [
            {
              transform: 'translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)',
              opacity: 1,
            },
            {
              transform: `translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(0.18)`,
              opacity: 0,
            },
          ],
          {
            duration: durationMs,
            delay,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'forwards',
          }
        );
      } else {
        el.style.transition = `transform ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, opacity ${durationMs - 60}ms ease ${delay}ms`;
        el.style.transform = `translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(0.18)`;
        el.style.opacity = '0';
      }
    }
  });

  window.setTimeout(() => {
    overlay.remove();
    onDone();
  }, maxDelay + durationMs + 80);
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('stackoverhub_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  });
  const animatingRef = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('stackoverhub_theme', theme);
  }, [theme]);

  const switchWithVortex = (nextTheme: Theme) => {
    if (nextTheme === theme || animatingRef.current) return;
    animatingRef.current = true;
    playVortexShatter(
      theme,
      () => setThemeState(nextTheme),
      () => {
        animatingRef.current = false;
      }
    );
  };

  const toggleTheme = () => {
    switchWithVortex(theme === 'light' ? 'dark' : 'light');
  };

  const setTheme = (newTheme: Theme) => {
    switchWithVortex(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, isDark: theme === 'dark', toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
};
