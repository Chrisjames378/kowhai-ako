import type { ActiveView } from '../types/homeschool';

interface TopNavProps {
  isAuthenticated: boolean;
  hasAccount: boolean;
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  signingIn?: boolean;
}

const NAV_ITEMS: { id: ActiveView; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'parent', label: 'Parent Hub' },
  { id: 'curriculum', label: 'Curriculum' },
  { id: 'tutor', label: 'AI Mentor' },
  { id: 'logs', label: 'Study Logs' },
];

export function TopNav({
  isAuthenticated,
  hasAccount,
  activeView,
  onNavigate,
  onSignIn,
  onSignOut,
  signingIn,
}: TopNavProps) {
  return (
    <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E8E5]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="font-display text-xl font-semibold tracking-tight text-[#111C18] whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-[#0E6B4E] rounded"
        >
          Kōwhai Ako
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        {isAuthenticated && hasAccount ? (
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#0E6B4E] border-[#0E6B4E]'
                      : 'text-[#4A5A53] border-transparent hover:text-[#111C18] hover:border-[#C5D1CB]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav
            aria-label="Landing Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4A5A53]"
          >
            <a href="#curriculum-overview" className="hover:text-[#111C18] whitespace-nowrap shrink-0">
              Curriculum
            </a>
            <a href="#socratic-mentor" className="hover:text-[#111C18] whitespace-nowrap shrink-0">
              AI Mentor
            </a>
            <a href="#moe-compliance" className="hover:text-[#111C18] whitespace-nowrap shrink-0">
              MoE Summary
            </a>
          </nav>
        )}

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 text-xs font-medium text-[#111C18] bg-[#EEF2F0] hover:bg-[#E2E8E5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="px-4 py-2 text-xs font-medium text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingIn ? 'Signing In...' : 'Sign In'}
            </button>
          )}
        </div>
      </div>

      {/* Mobile secondary nav strip (only when signed in, keeps mobile sticky height minimal) */}
      {isAuthenticated && hasAccount && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-[#E2E8E5] px-4 py-1.5 flex items-center gap-4 overflow-x-auto text-xs font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  active
                    ? 'text-[#0E6B4E] border-[#0E6B4E]'
                    : 'text-[#4A5A53] border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
