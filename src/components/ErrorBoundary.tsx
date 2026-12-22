import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

/** Zadnja varovalka: namesto črnega zaslona pokaže, kaj se je zgodilo, in ponudi ponovni zagon. */
export class ErrorBoundary extends Component<Props, { message: string | null }> {
  declare props: Props;
  state = { message: null as string | null };

  static getDerivedStateFromError(error: unknown) {
    return { message: error instanceof Error ? error.message : String(error) };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('[RXHQ]', error, info.componentStack);
    // Po novi objavi stari zavihek išče datoteke, ki jih ni več: enkrat samodejno osveži.
    try {
      if (
        /dynamically imported module|importing a module|ChunkLoad|Failed to fetch/i.test(String(error)) &&
        !sessionStorage.getItem('rxhq_chunk_reload')
      ) {
        sessionStorage.setItem('rxhq_chunk_reload', '1');
        window.location.reload();
      }
    } catch {
      // ignore storage errors
    }
  }

  render() {
    if (this.state.message === null) return this.props.children;
    const sl = !(document.documentElement.lang || 'sl').startsWith('en');
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center gap-3 bg-[#0b0f0d] p-6 text-center text-[#f3f1ea]">
        <h1 className="text-xl font-bold">{sl ? 'RXHQ se je ustavil' : 'RXHQ stopped'}</h1>
        <p className="max-w-md text-sm text-stone-300">
          {sl
            ? 'Napredek je shranjen. Osveži stran; če se ponovi, pošlji RAXDEV spodnje besedilo.'
            : 'Your progress is saved. Reload the page; if it happens again, send RAXDEV the text below.'}
        </p>
        <code className="max-w-md break-words rounded-lg bg-white/8 px-3 py-2 text-xs text-amber-200">{this.state.message}</code>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-[46px] rounded-xl bg-[#4ade80] px-6 text-sm font-bold text-[#06210f] cursor-pointer"
        >
          {sl ? 'Osveži' : 'Reload'}
        </button>
      </div>
    );
  }
}
