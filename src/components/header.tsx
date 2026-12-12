'use client';

import { Link, useLocation, useParams } from '@tanstack/react-router';
import { type AuthSession } from '@/server/auth.fn';
import { useTranslation } from 'react-i18next';
import { useState, useEffect, useRef, memo } from 'react';
import {
  ArrowRight,
  Bug,
  LogOut,
  Menu,
  User,
  Trophy,
  X,
  LayoutDashboard,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UserMenu } from '@/components/user-menu';
import { signOut } from '@/lib/auth.client';
import { BugReportDialog } from '@/components/bug-report-dialog';
import { LanguageSwitcher } from '@/components/language-switcher';
import { localeParams, LocaleRoutes } from '@/lib/navigation';
import { cn } from '@/lib/utils';

export function HeaderComponent({ session }: { session: AuthSession | null }) {
  const user = session?.user;
  const isAuthenticated = !!user;
  const isAdmin = (user as { role?: string })?.role === 'ADMIN';

  const { t } = useTranslation(['common', 'bugs', 'legal']);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const params = useParams({ strict: false });
  const locale = params.locale || 'en';
  const isAuthPage =
    location.pathname.includes('/login') ||
    location.pathname.includes('/register');

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [isMobileMenuOpen]);

  const navLinks = [
    {
      to: LocaleRoutes.learn,
      params: localeParams(locale),
      label: t('common:navigation.learn'),
    },
    {
      to: LocaleRoutes.practice,
      params: localeParams(locale),
      label: t('common:navigation.practice'),
    },
  ];

  const aboutLink = {
    to: LocaleRoutes.about,
    params: localeParams(locale),
    label: t('common:navigation.about'),
  };

  const primaryCta = {
    to: LocaleRoutes.learn,
    params: localeParams(locale),
  };
  const showPrimaryCta = isAuthenticated || !isAuthPage;

  const handleSignOut = async () => {
    try {
      await signOut({
        fetchOptions: {
          onSuccess: () => {
            window.location.href = `/${locale}/`;
          },
        },
      });
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  return (
    <>
      <header
        data-shell="header"
        className={cn(
          'sticky top-0 z-40 w-full border-b bg-[var(--paper-surface)] transition-colors duration-200',
          scrolled
            ? 'border-[var(--soft-border)]'
            : 'border-[var(--soft-border)]/70',
        )}
        style={{
          paddingRight: 'var(--removed-body-scroll-bar-size, 0px)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-[4.5rem] items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-9">
              <Link
                to={LocaleRoutes.home}
                params={localeParams(locale)}
                className="group inline-flex min-h-11 items-center"
              >
                <span className="text-[1.2rem] font-semibold tracking-[-0.04em] text-[var(--graphite)] group-hover:text-[var(--brand-orange-text)]">
                  TestingWith
                  <span className="twe-wordmark-ekki text-[var(--brand-orange-text)]">
                    Ekki
                  </span>
                </span>
              </Link>

              <nav
                aria-label="Primary"
                className="hidden items-center gap-7 lg:flex"
              >
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    params={link.params}
                    className="relative flex min-h-11 items-center text-[0.9rem] font-medium text-[var(--muted-graphite)] transition-colors after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-[var(--brand-orange)] after:transition-transform after:duration-200 after:ease-(--ease-ui-out) hover:text-[var(--graphite)] hover:after:scale-x-100 focus-visible:text-[var(--graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]"
                    activeProps={{
                      className:
                        'relative flex min-h-11 items-center text-[0.9rem] font-semibold text-[var(--graphite)] transition-colors after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-100 after:bg-[var(--brand-orange)] after:transition-transform after:duration-200 after:ease-(--ease-ui-out) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]',
                    }}
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to={LocaleRoutes.labs}
                  params={localeParams(locale)}
                  className="inline-flex min-h-11 items-center gap-2 text-[0.9rem] font-medium text-[var(--muted-graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]"
                  activeProps={{
                    className:
                      'inline-flex min-h-11 items-center gap-2 text-[0.9rem] font-semibold text-[var(--graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]',
                  }}
                >
                  {t('common:navigation.labs')}{' '}
                  <span className="rounded bg-[var(--orange-tint)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                    {t('common:navigation.labsSoon')}
                  </span>
                </Link>
                {locale === 'id' && (
                  <Link
                    to={LocaleRoutes.playwrightApiWorkshop}
                    params={localeParams(locale)}
                    className="inline-flex min-h-11 items-center gap-2 text-[0.9rem] font-medium text-[var(--muted-graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]"
                    activeProps={{
                      className:
                        'inline-flex min-h-11 items-center gap-2 text-[0.9rem] font-semibold text-[var(--graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]',
                    }}
                  >
                    {t('common:navigation.workshops')}{' '}
                    <span className="rounded bg-[var(--orange-tint)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                      {t('common:navigation.workshopsFree')}
                    </span>
                  </Link>
                )}
                <Link
                  to={aboutLink.to}
                  params={aboutLink.params}
                  className="relative flex min-h-11 items-center text-[0.9rem] font-medium text-[var(--muted-graphite)] transition-colors after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-[var(--brand-orange)] after:transition-transform after:duration-200 after:ease-(--ease-ui-out) hover:text-[var(--graphite)] hover:after:scale-x-100 focus-visible:text-[var(--graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]"
                  activeProps={{
                    className:
                        'relative flex min-h-11 items-center text-[0.9rem] font-semibold text-[var(--graphite)] transition-colors after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-100 after:bg-[var(--brand-orange)] after:transition-transform after:duration-200 after:ease-(--ease-ui-out) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]',
                  }}
                >
                  {aboutLink.label}
                </Link>
              </nav>
            </div>

            {/* Right side */}
            <div className="flex items-center gap-3">
              <div className="hidden items-center sm:flex">
                <LanguageSwitcher />
              </div>

              {isAuthenticated && user ? (
                <UserMenu user={user} locale={locale} />
              ) : (
                !isAuthPage && (
                  <div className="hidden items-center gap-3 lg:flex">
                    <Link
                      to={LocaleRoutes.login}
                      params={localeParams(locale)}
                      className="inline-flex min-h-11 items-center text-[0.9rem] font-medium text-[var(--graphite)] transition-colors hover:text-[var(--brand-orange-text)] focus-visible:text-[var(--brand-orange-text)]"
                    >
                      {t('common:actions.signIn')}
                    </Link>
                    <Button
                      size="sm"
                      asChild
                      className="rounded-md bg-[var(--brand-orange-deep)] px-5 text-[var(--paper-surface)] shadow-none hover:bg-[var(--brand-orange-deep)]/90"
                    >
                      <Link
                        to={primaryCta.to}
                        params={primaryCta.params}
                      >
                        {t('common:actions.startWebAutomation')}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                )
              )}

              {/* Mobile menu button */}
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                type="button"
                onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-navigation"
                aria-label={
                  isMobileMenuOpen
                    ? t('common:actions.closeMenu')
                    : t('common:actions.openMenu')
                }
              >
                {isMobileMenuOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[var(--graphite)]/15"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="relative flex h-full w-full max-w-[22rem] flex-col border-r border-[var(--soft-border)] bg-[var(--paper-surface)] px-5 py-5 animate-in fade-in-0 slide-in-from-left duration-200 ease-(--ease-ui-out) motion-reduce:animate-none motion-reduce:opacity-100"
          >
            <div className="mb-7 flex items-center justify-between">
              <Link
                to={LocaleRoutes.home}
                params={localeParams(locale)}
                onClick={() => setIsMobileMenuOpen(false)}
                className="group inline-flex min-h-11 items-center"
              >
                <span className="text-[1.15rem] font-semibold tracking-[-0.04em] text-[var(--graphite)] group-hover:text-[var(--brand-orange-text)]">
                  TestingWith
                  <span className="twe-wordmark-ekki text-[var(--brand-orange-text)]">
                    Ekki
                  </span>
                </span>
              </Link>
              <Button
                ref={closeButtonRef}
                variant="ghost"
                size="icon"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label={t('common:actions.closeMenu')}
                className="rounded-md text-[var(--graphite)] hover:bg-[var(--orange-tint)]"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <div className="space-y-0.5">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    params={link.params}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex min-h-12 items-center border-b border-transparent px-1 text-[1rem] font-medium text-[var(--graphite)] transition-colors hover:border-[var(--brand-orange)] hover:text-[var(--brand-orange-text)] focus-visible:text-[var(--brand-orange-text)]"
                    activeProps={{
                      className:
                        'flex min-h-12 items-center border-b-2 border-[var(--brand-orange)] px-1 text-[1rem] font-semibold text-[var(--graphite)]',
                    }}
                  >
                    {link.label}
                  </Link>
                ))}

                <Link
                  to={LocaleRoutes.labs}
                  params={localeParams(locale)}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-12 items-center gap-2 px-1 text-[1rem] font-medium text-[var(--muted-graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]"
                  activeProps={{
                    className:
                      'flex min-h-12 items-center gap-2 px-1 text-[1rem] font-semibold text-[var(--graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]',
                  }}
                >
                  {t('common:navigation.labs')}{' '}
                  <span className="rounded bg-[var(--orange-tint)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                    {t('common:navigation.labsSoon')}
                  </span>
                </Link>
                {locale === 'id' && (
                  <Link
                    to={LocaleRoutes.playwrightApiWorkshop}
                    params={localeParams(locale)}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex min-h-12 items-center gap-2 px-1 text-[1rem] font-medium text-[var(--muted-graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]"
                    activeProps={{
                      className:
                        'flex min-h-12 items-center gap-2 px-1 text-[1rem] font-semibold text-[var(--graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]',
                    }}
                  >
                    {t('common:navigation.workshops')}{' '}
                    <span className="rounded bg-[var(--orange-tint)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                      {t('common:navigation.workshopsFree')}
                    </span>
                  </Link>
                )}

                <Link
                  to={aboutLink.to}
                  params={aboutLink.params}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-12 items-center border-b border-transparent px-1 text-[1rem] font-medium text-[var(--graphite)] transition-colors hover:border-[var(--brand-orange)] hover:text-[var(--brand-orange-text)] focus-visible:text-[var(--brand-orange-text)]"
                  activeProps={{
                    className:
                      'flex min-h-12 items-center border-b-2 border-[var(--brand-orange)] px-1 text-[1rem] font-semibold text-[var(--graphite)]',
                  }}
                >
                  {aboutLink.label}
                </Link>
              </div>

              <div className="my-5 border-t border-[var(--soft-border)]" />

              <Link
                to={LocaleRoutes.contact}
                params={localeParams(locale)}
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex min-h-12 items-center px-1 text-[1rem] font-medium text-[var(--graphite)] transition-colors hover:text-[var(--brand-orange-text)] focus-visible:text-[var(--brand-orange-text)]"
              >
                {t('legal:contact.title')}
              </Link>

              <div className="my-5 border-t border-[var(--soft-border)]" />

              <div className="space-y-0.5">
                <div className="flex min-h-12 items-center px-1">
                  <LanguageSwitcher />
                </div>

                {isAuthenticated && user ? (
                  <>
                    <Link
                      to={LocaleRoutes.profile}
                      params={localeParams(locale)}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 px-1 text-[var(--graphite)] transition-colors hover:text-[var(--brand-orange-text)]"
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                      {t('common:navigation.profile')}
                    </Link>
                    <Link
                      to={LocaleRoutes.leaderboard}
                      params={localeParams(locale)}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 px-1 text-[var(--graphite)] transition-colors hover:text-[var(--brand-orange-text)]"
                    >
                      <Trophy className="h-4 w-4" aria-hidden="true" />
                      {t('common:navigation.leaderboard')}
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex min-h-12 items-center gap-3 px-1 text-[var(--graphite)] transition-colors hover:text-[var(--brand-orange-text)]"
                      >
                        <LayoutDashboard
                          className="h-4 w-4"
                          aria-hidden="true"
                        />
                        {t('common:navigation.admin')}
                      </Link>
                    )}
                    <div className="flex min-h-12 items-center px-1">
                      <BugReportDialog
                        trigger={
                          <button className="inline-flex items-center gap-3 text-[var(--graphite)] transition-colors hover:text-[var(--brand-orange-text)]">
                            <Bug className="h-4 w-4" aria-hidden="true" />
                            {t('bugs:dialog.trigger')}
                          </button>
                        }
                      />
                    </div>
                    <button
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        void handleSignOut();
                      }}
                      className="flex min-h-12 w-full items-center gap-3 px-1 text-left text-[var(--brand-error)] transition-colors hover:text-[var(--brand-error)]/80"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      {t('common:navigation.logout')}
                    </button>
                  </>
                ) : (
                  !isAuthPage && (
                    <Link
                      to={LocaleRoutes.login}
                      params={localeParams(locale)}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 px-1 text-[1rem] font-medium text-[var(--graphite)] transition-colors hover:text-[var(--brand-orange-text)]"
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                      {t('common:actions.signIn')}
                    </Link>
                  )
                )}
              </div>
            </div>

            {showPrimaryCta && (
              <div className="mt-5 border-t border-[var(--soft-border)] pt-5">
                <Button
                  asChild
                  className="h-12 w-full rounded-md bg-[var(--brand-orange-deep)] text-[var(--paper-surface)] shadow-none hover:bg-[var(--brand-orange-deep)]/90"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Link to={primaryCta.to} params={primaryCta.params}>
                    {t(
                      isAuthenticated
                        ? 'common:actions.startLearning'
                        : 'common:actions.startWebAutomation',
                    )}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            )}
          </nav>
        </div>
      )}
    </>
  );
}

export const Header = memo(HeaderComponent, areHeaderPropsEqual);

function areHeaderPropsEqual(
  prev: { session: AuthSession | null },
  next: { session: AuthSession | null },
) {
  // If session existence changes, re-render
  if (!!prev.session !== !!next.session) return false;
  // If both null, no change
  if (!prev.session && !next.session) return true;

  // Check user details specifically (name, image, email)
  return (
    prev.session?.user?.id === next.session?.user?.id &&
    prev.session?.user?.name === next.session?.user?.name &&
    prev.session?.user?.image === next.session?.user?.image &&
    prev.session?.user?.email === next.session?.user?.email &&
    prev.session?.user?.role === next.session?.user?.role
  );
}

export default Header;
