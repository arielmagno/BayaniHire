import React, { Component, ReactNode } from 'react';
import { MapIcon, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class MapErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Map Error Boundary caught an error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div data-presence="operational" className="w-full h-full flex items-center justify-center bg-bg font-body">
          <div className="text-center p-6 max-w-md">
            <div className="w-20 h-20 bg-a10 rounded-full flex items-center justify-center mx-auto mb-4">
              <MapIcon className="w-10 h-10 text-a50" />
            </div>
            <h3 className="font-brand font-bold text-lg text-i1 mb-2">Map Failed to Load</h3>
            <p className="text-sm text-i2 mb-4">
              The map encountered an error. This might be due to your browser or connection.
            </p>
            <button
              onClick={this.handleRetry}
              className="inline-flex min-h-11 items-center gap-2 px-4 py-2 bg-d60 text-wh rounded-xl font-semibold text-sm hover:bg-d70 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
            >
              <RefreshCw className="w-4 h-4" />
              Retry Loading Map
            </button>
            <p className="text-xs text-i3 mt-3">
              Try switching to Grid view or refreshing the page
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default MapErrorBoundary;
