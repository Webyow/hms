import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  componentDidCatch(error, info) { console.error('MediCore rendering error:', error, info); }
  render() {
    if (this.state.hasError) return <main className="fatal-error"><div className="fatal-error-card"><div className="fatal-error-icon"><AlertTriangle size={24} /></div><p className="eyebrow">MEDICORE HMS</p><h1>This workspace couldn't be displayed</h1><p>An unexpected display error occurred. Your saved demo records have not been intentionally cleared.</p><details><summary>Technical details</summary><pre>{String(this.state.error?.message || 'Unknown rendering error')}</pre></details><button className="btn btn-primary" onClick={() => window.location.reload()}><RefreshCw size={16} /> Reload workspace</button></div></main>;
    return this.props.children;
  }
}
