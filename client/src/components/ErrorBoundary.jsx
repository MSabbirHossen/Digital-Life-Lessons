import { Component } from "react";

export class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Application error:", error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-page px-4 py-20 sm:px-6">
        <h1 className="text-3xl font-bold">This page stopped working</h1>
        <p className="mt-3 max-w-prose text-muted">
          Reload to try again. Anything you already published is safe.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn btn-primary mt-6"
        >
          Reload page
        </button>
      </div>
    );
  }
}
