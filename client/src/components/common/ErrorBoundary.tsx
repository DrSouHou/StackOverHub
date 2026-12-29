import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  componentDidCatch(error: Error) {
    console.error('[StackOverHub ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6 font-mono">
          <div className="max-w-md w-full bg-surface border border-muted-ui rounded-card p-6 space-y-3 text-center">
            <h1 className="text-base font-bold text-ink">Something went wrong</h1>
            <p className="text-xs text-ink-muted break-words">{this.state.message}</p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  window.location.href = '/';
                }}
                className="px-3 py-1.5 bg-ink text-canvas rounded-badge text-xs font-semibold"
              >
                Go Home
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-3 py-1.5 bg-canvas border border-muted-ui text-ink rounded-badge text-xs font-semibold"
              >
                Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
