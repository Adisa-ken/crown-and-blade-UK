import { LogOut, Moon, Scissors, Sun } from 'lucide-react';
import type { User } from 'firebase/auth';
import { BRAND } from '../brand';

export type AppView = 'book' | 'manage' | 'owner';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  currentUser: User | null;
  onGoogleSignIn: () => Promise<User | null>;
  onGoogleSignOut: () => Promise<void>;
}

export function GoogleMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function Header({
  activeView,
  onNavigate,
  isDark,
  onToggleTheme,
  currentUser,
  onGoogleSignIn,
  onGoogleSignOut,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 dark:border-stone-800/80 glass-header backdrop-blur-md transition-colors">
      <div className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('book')}
          className="flex items-center gap-1.5 sm:gap-2.5 text-left min-w-0 shrink-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg cursor-pointer"
        >
          {BRAND.logoUrl ? (
            <img
              src={BRAND.logoUrl}
              alt={BRAND.businessName}
              referrerPolicy="no-referrer"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover shrink-0"
            />
          ) : (
            <span
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-600 flex items-center justify-center text-white shrink-0 shadow-xs"
              style={{ background: `var(--brand-accent, ${BRAND.colors.accent})` }}
            >
              <Scissors className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </span>
          )}
          <span className="font-display text-[13px] sm:text-lg font-bold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap truncate max-w-[112px] sm:max-w-none">
            {BRAND.businessName}
          </span>
        </button>

        {/* Zone 2: Clean Typography Navigation Links */}
        <nav className="flex items-center gap-2.5 sm:gap-6 text-[13px] sm:text-sm font-medium shrink-0" aria-label="Primary">
          <button
            type="button"
            onClick={() => onNavigate('book')}
            className={`py-2 min-h-[44px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeView === 'book'
                ? 'text-stone-900 dark:text-stone-100 font-semibold underline decoration-2 underline-offset-8 decoration-amber-600'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            Book
          </button>
          <button
            type="button"
            onClick={() => onNavigate('manage')}
            className={`py-2 min-h-[44px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeView === 'manage'
                ? 'text-stone-900 dark:text-stone-100 font-semibold underline decoration-2 underline-offset-8 decoration-amber-600'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            <span className="sm:hidden">Bookings</span>
            <span className="hidden sm:inline">Appointments</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('owner')}
            className={`hidden sm:inline-flex items-center py-2 min-h-[44px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeView === 'owner'
                ? 'text-stone-900 dark:text-stone-100 font-semibold underline decoration-2 underline-offset-8 decoration-amber-600'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            Owner
          </button>
        </nav>

        {/* Zone 3: Theme Toggle & Google Account Action */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-xl border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {currentUser ? (
            <div className="flex items-center gap-1.5 sm:gap-2 pl-1.5 pr-1 py-1 rounded-xl border border-stone-200/90 dark:border-stone-800 bg-white/85 dark:bg-stone-900/85">
              {currentUser.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.displayName || 'Account'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover shrink-0"
                />
              ) : (
                <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  {(currentUser.displayName || currentUser.email || 'U')[0].toUpperCase()}
                </span>
              )}
              <span className="hidden md:inline text-xs font-semibold text-stone-800 dark:text-stone-200 max-w-[120px] truncate">
                {currentUser.displayName?.split(' ')[0] || currentUser.email}
              </span>
              <button
                type="button"
                onClick={() => void onGoogleSignOut()}
                aria-label="Sign out"
                title={`Signed in as ${currentUser.email || 'Google user'} · Click to sign out`}
                className="min-h-[28px] min-w-[28px] sm:min-h-[30px] sm:min-w-[30px] flex items-center justify-center rounded-lg text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void onGoogleSignIn()}
              className="min-h-[36px] sm:min-h-[40px] px-2.5 sm:px-4 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:border-amber-500 text-xs sm:text-sm font-semibold text-stone-800 dark:text-stone-100 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 shadow-2xs transition-colors cursor-pointer"
            >
              <GoogleMark className="w-4 h-4 shrink-0" />
              <span>Sign in</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
