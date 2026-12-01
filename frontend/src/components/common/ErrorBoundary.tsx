import { Component, type ReactNode } from "react";
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (<div role="alert" className="mx-auto max-w-md p-10 text-center"><h1 className="text-2xl font-bold">Something went wrong</h1><p className="mt-2 text-muted-foreground">Please refresh the page. If it keeps happening, contact the clinic.</p><button className="mt-4 rounded-full bg-primary px-5 py-2 text-primary-foreground" onClick={() => location.reload()}>Reload</button></div>);
  }
}
