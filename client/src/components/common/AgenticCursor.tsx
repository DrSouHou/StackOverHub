import React, { useEffect, useRef, useState } from 'react';

type CursorMode = 'default' | 'interactive' | 'native';

function detectLabel(el: HTMLElement | null): string | null {
  if (!el) return null;
  const custom = el.closest<HTMLElement>('[data-cursor]');
  if (custom?.dataset.cursor) return custom.dataset.cursor;

  const target = el.closest<HTMLElement>('a, button, [role="button"]');
  if (!target) return null;

  const raw = (target.getAttribute('aria-label') || target.textContent || '').trim().toLowerCase();
  if (target.hasAttribute('download')) return 'GET';
  if (raw.includes('run') || raw.includes('check')) return 'RUN';
  if (raw.includes('copy')) return 'COPY';
  if (raw.includes('hubagent') || raw.includes('ask tutor')) return 'AGENT';
  if (target.tagName === 'A') return 'OPEN';
  return null;
}

function isNativeCursorZone(el: HTMLElement | null): boolean {
  if (!el) return false;
  return Boolean(
    el.closest(
      'input, textarea, select, [contenteditable="true"], .monaco-editor, .monaco-mouse-cursor-text'
    )
  );
}

export const AgenticCursor: React.FC = () => {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<CursorMode>('default');
  const [label, setLabel] = useState<string | null>(null);
  const [isPressed, setIsPressed] = useState(false);

  const pointerRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const chipRef = useRef<HTMLDivElement | null>(null);

  const pos = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    setEnabled(true);
    document.body.classList.add('agentic-cursor-active');

    const updateTransforms = () => {
      // Smooth spring lerp for the trailing reticle ring
      ringPos.current.x += (pos.current.x - ringPos.current.x) * 0.2;
      ringPos.current.y += (pos.current.y - ringPos.current.y) * 0.2;

      if (pointerRef.current) {
        pointerRef.current.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPos.current.x}px, ${ringPos.current.y}px, 0)`;
      }
      if (chipRef.current) {
        chipRef.current.style.transform = `translate3d(${ringPos.current.x + 18}px, ${ringPos.current.y + 18}px, 0)`;
      }

      rafRef.current = window.requestAnimationFrame(updateTransforms);
    };

    const onPointerMove = (e: MouseEvent) => {
      pos.current.x = e.clientX;
      pos.current.y = e.clientY;
      setVisible(true);

      const target = e.target as HTMLElement | null;
      if (isNativeCursorZone(target)) {
        setMode('native');
        setLabel(null);
        document.body.classList.add('agentic-cursor-native');
        return;
      }

      document.body.classList.remove('agentic-cursor-native');
      const interactive = Boolean(target?.closest('a, button, [role="button"], [data-cursor]'));
      setMode(interactive ? 'interactive' : 'default');
      setLabel(interactive ? detectLabel(target) : null);
    };

    const onMouseDown = () => setIsPressed(true);
    const onMouseUp = () => setIsPressed(false);
    const onMouseLeave = () => setVisible(false);
    const onMouseEnter = () => setVisible(true);

    rafRef.current = window.requestAnimationFrame(updateTransforms);
    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);

    return () => {
      document.body.classList.remove('agentic-cursor-active', 'agentic-cursor-native');
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
    };
  }, []);

  if (!enabled) return null;

  const hidden = !visible || mode === 'native';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden print:hidden"
    >
      {/* Trailing editorial reticle ring */}
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 will-change-transform transition-opacity duration-150 ${
          hidden ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div
          className={`-translate-x-1/2 -translate-y-1/2 rounded-full border transition-all duration-150 ${
            isPressed
              ? 'w-5 h-5 border-ink bg-ink/15'
              : mode === 'interactive'
              ? 'w-9 h-9 border-ink bg-surface/35'
              : 'w-6 h-6 border-muted-ui bg-transparent'
          }`}
        />
      </div>

      {/* Crisp agentic pointer chevron */}
      <div
        ref={pointerRef}
        className={`fixed top-0 left-0 will-change-transform transition-opacity duration-100 ${
          hidden ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          className={`-translate-x-[3px] -translate-y-[2px] transition-transform duration-100 drop-shadow-sm ${
            isPressed ? 'scale-90' : mode === 'interactive' ? 'scale-105' : 'scale-100'
          }`}
        >
          <path
            d="M4.5 3.2 19.2 11l-6.4 1.9-2.8 6.4L4.5 3.2Z"
            fill="var(--color-ink)"
            stroke="var(--color-canvas)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Micro context tag chip */}
      <div
        ref={chipRef}
        className={`fixed top-0 left-0 will-change-transform transition-opacity duration-150 ${
          !hidden && label ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-badge bg-ink text-canvas border border-muted-ui/60 font-mono text-[9px] font-bold tracking-wider uppercase shadow-subtle">
          <span className="w-1.5 h-1.5 rounded-full bg-accent-success" />
          {label}
        </span>
      </div>
    </div>
  );
};
