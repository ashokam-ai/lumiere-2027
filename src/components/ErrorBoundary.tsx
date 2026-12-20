import { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  compact?: boolean;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Luxury dark sapphire-and-gold React Error Boundary preventing any runtime or WebGL
 * exception from ever turning the page into a blank white screen on mobile or desktop.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    // Log gently for developer diagnostics without crashing UI
    console.warn('UI recovery boundary caught error:', error?.message, info?.componentStack);
  }

  private handleReload = () => {
    this.setState({ hasError: false });
    if (typeof window !== 'undefined' && !this.props.compact) {
      window.location.reload();
    }
  };

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback) {
      return this.props.fallback;
    }

    if (this.props.compact) {
      return (
        <div
          role="region"
          aria-label="Fallback celebration view"
          className="royal-glass mx-auto my-6 flex w-full max-w-2xl flex-col items-center rounded-3xl px-6 py-8 text-center"
        >
          <p className="font-[family-name:var(--font-display)] text-xs font-semibold tracking-[0.22em] text-[#F5CF7A]">
            LUMIÈRE 2027
          </p>
          <h3 className="mt-2 font-[family-name:var(--font-regal)] text-xl font-semibold text-[#FFF1C8]">
            {this.props.fallbackTitle ?? 'Interactive 3D view paused'}
          </h3>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-[#E3DBC7]">
            {this.props.fallbackMessage ??
              'Your browser paused 3D rendering to save memory. Tap below to retry, or continue enjoying the rest of the 2027 celebration.'}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#F5DCA0]/55 bg-[#162350] px-5 py-1.5 text-xs font-medium text-[#FFF4CE] transition-colors hover:bg-[#1F316E]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry 3D View</span>
          </button>
        </div>
      );
    }

    return (
      <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#0b1538] px-6 py-12 text-center text-[#FAF6EE]">
        <div className="royal-glass flex w-full max-w-md flex-col items-center rounded-3xl px-8 py-10">
          <p className="font-[family-name:var(--font-script)] text-3xl text-[#F9E3A6]">
            Lumière 2027
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-regal)] text-2xl font-semibold text-[#FFF1C8]">
            {this.props.fallbackTitle ?? 'Happy New Year 2027'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#E3DBC7]">
            {this.props.fallbackMessage ??
              'A graphics hiccup occurred on this device. Tap below to reload the full celebration experience.'}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-b from-[#FFF0C4] via-[#E8BE5A] to-[#B88625] px-7 py-2.5 text-sm font-semibold text-[#090E1D]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Reload Celebration</span>
          </button>
        </div>
      </div>
    );
  }
}
