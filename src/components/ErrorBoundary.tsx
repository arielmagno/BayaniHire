import { AlertCircle } from 'lucide-react';
import React from 'react';

type Props = {
  children: React.ReactNode;
  fallback?: React.ReactNode;
};

type State = { hasError: boolean };

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    // Optionally log error
    console.error('ErrorBoundary caught:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div
            data-presence="operational"
            role="alert"
            className="flex min-h-48 items-center justify-center bg-bg p-6 font-body text-i0"
          >
            <div className="w-full max-w-md rounded-[28px] border border-line bg-wh p-6 text-center shadow-sm">
              <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-neg-bg text-neg">
                <AlertCircle className="h-7 w-7" />
              </span>
              <h2 className="font-brand text-[20px] font-bold tracking-[-0.02em]">
                Something went wrong
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-i2">
                Please refresh the page and try again.
              </p>
            </div>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
