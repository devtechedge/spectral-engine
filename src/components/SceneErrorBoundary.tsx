'use client';

import React from 'react';
import { WebGLFallback } from './WebGLFallback';

interface State {
  hasError: boolean;
  message: string;
}

export class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error interrupted the 3D viewport.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <WebGLFallback
          reason={this.state.message}
          onRetry={() => this.setState({ hasError: false, message: '' })}
        />
      );
    }
    return this.props.children;
  }
}
