import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="card p-8 text-center m-6">
          <p className="text-4xl mb-4">⚠️</p>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Noe gikk galt</h2>
          <p className="text-sm text-gray-500 mb-4">
            {this.state.error?.message || 'En uventet feil oppstod.'}
          </p>
          <button
            onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }}
            className="btn-primary"
          >
            Last siden på nytt
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
