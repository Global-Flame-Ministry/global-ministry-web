import { Component, type ErrorInfo, type ReactNode } from 'react';
import { isChunkLoadError, reloadForNewBuild } from '../utils/chunkError';

interface Props {
  children: ReactNode;
  /** When this changes (e.g. the route), the boundary clears its error so navigation recovers. */
  resetKey?: string;
}

interface State {
  error: Error | null;
}

/**
 * CQ-004: a render error used to blank the whole site. This shows a branded message with a way
 * out instead, and quietly reloads once when the error is a page chunk missing after a deploy.
 * Plain markup on purpose; the redesign can restyle it freely.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (isChunkLoadError(error) && reloadForNewBuild()) return;
    console.error('Unhandled render error', error, info.componentStack);
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const stale = isChunkLoadError(error);
    return (
      <div role="alert" className="flex flex-col items-center justify-center min-h-screen px-6 text-center">
        <h1 className="text-3xl font-bold text-purple-700 mb-3">
          {stale ? 'The site has been updated' : 'Something went wrong'}
        </h1>
        <p className="text-gray-600 mb-6 max-w-md">
          {stale
            ? 'Please reload the page to get the latest version.'
            : 'Sorry, this page ran into a problem. Reloading usually fixes it; if not, head back home.'}
        </p>
        <div className="flex gap-3">
          <button type="button" onClick={() => window.location.reload()} className="px-6 py-2 bg-purple-700 text-white rounded-lg">
            Reload page
          </button>
          <a href="/" className="px-6 py-2 border border-purple-700 text-purple-700 rounded-lg">
            Go back home
          </a>
        </div>
      </div>
    );
  }
}
