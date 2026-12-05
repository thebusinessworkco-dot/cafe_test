"use client";

import React from "react";

interface ThreeErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface ThreeErrorBoundaryState {
  hasError: boolean;
}

export class ThreeErrorBoundary extends React.Component<
  ThreeErrorBoundaryProps,
  ThreeErrorBoundaryState
> {
  constructor(props: ThreeErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ThreeErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
