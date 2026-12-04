import React from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';
import { AnkhSanctuarySeal, EgyptianFrieze } from './EgyptianMotifs';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected clinical application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBF8F1] dark:bg-[#0E1116] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#161A22] border border-[#DFD2B8] dark:border-[#34373D] rounded-xl overflow-hidden shadow-md">
            <EgyptianFrieze />
            <div className="p-8 space-y-5">
              <div className="flex items-center gap-3 text-[#991B1B] dark:text-[#FCA5A5]">
                <AnkhSanctuarySeal size={34} className="shrink-0" />
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 shrink-0" />
                  <h1 className="text-xl font-semibold text-[#1C1917] dark:text-[#F4EFE4]">
                    Clinical Session Protection Triggered
                  </h1>
                </div>
              </div>
              <p className="text-sm text-[#44403C] dark:text-[#D5CEC0] leading-relaxed">
                A security or data validation check halted this operation to protect patient record integrity.
              </p>
              <div className="bg-[#F6F0E4] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg p-3 text-xs font-mono text-[#1C1917] dark:text-[#F4EFE4] break-words">
                {this.state.message}
              </div>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.reload();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] border border-[#C5933A]/50 rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Reload Clinical Workspace
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
