'use client';

import { FileText, Menu, UserRound, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { useParams } from 'next/navigation';
import { Link, usePathname, useRouter, locales, type Locale } from '@/i18n/routing';
import { Button } from '@/components/ds';
import { useQuoteSelection } from '@/lib/quote-cart-context';
import { useQuoteDrawer } from '@/components/site/quote-drawer';
import { lockBodyScroll, unlockBodyScroll } from '@/lib/overlay';
import { cn } from '@/lib/utils';

const LANG_LABEL: Record<Locale, string> = { fr: 'FR', en: 'EN' };

export function SiteHeader() {
  const t = useTranslations('common');
  const th = useTranslations('header');
  const pathname = usePathname();
  const { totalProducts } = useQuoteSelection();
  const { open: openQuote } = useQuoteDrawer();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTitleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  const desktopNav = [
    { href: '/', label: t('navigation.home') },
    { href: '/produits/produits-nettoyage', label: t('navigation.catalog') },
    { href: '/secteurs', label: t('navigation.sectors') },
    { href: '/a-propos', label: t('navigation.about') },
    { href: '/contact', label: t('navigation.contact') },
  ] as const;

  // Phone menu keeps only what the tab bar does not already own.
  const mobileNav = [
    { href: '/secteurs', label: t('navigation.sectors') },
    { href: '/a-propos', label: t('navigation.about') },
  ] as const;

  function isActive(href: string) {
    if (href === '/') return pathname === '/';
    if (href.startsWith('/produits'))
      return pathname.startsWith('/produits') || pathname.startsWith('/catalogue');
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    lockBodyScroll();
    closeRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockBodyScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <header className="site-header">
        <div className="site-header__inner">
          <Link href="/" className="site-header__logo" aria-label="Prodet Tunisie">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo/prodet-logo.svg"
              alt="Prodet Tunisie"
              width={2117}
              height={1148}
            />
          </Link>

          <nav className="site-header__nav" aria-label={th('primaryNavLabel')}>
            {desktopNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
                className={cn('site-nav-link', isActive(item.href) && 'is-active')}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="site-header__actions">
            <LangSwitch />
            <Link href="/espace-client" className="pds-btn pds-btn--outline pds-btn--sm">
              <UserRound size={16} />
              <span>{t('navigation.clientSpace')}</span>
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={openQuote}
              iconLeft={<FileText size={16} />}
            >
              {t('navigation.quote')}
              {totalProducts > 0 ? ` · ${totalProducts}` : ''}
            </Button>
          </div>

          <div className="site-header__mobile">
            <button
              type="button"
              ref={closeRef}
              className="site-header__burger"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? th('catalogueSheet.close') : 'Menu'}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <div
          id="site-menu"
          className="site-menu"
          role="dialog"
          aria-modal="true"
          aria-labelledby={menuTitleId}
        >
          <h2 id={menuTitleId} className="sr-only">
            Menu
          </h2>
          <nav className="site-menu__nav" aria-label={th('primaryNavLabel')}>
            {mobileNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
                className={cn('site-menu__link', isActive(item.href) && 'is-active')}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="site-menu__lang">
            <LangSwitch />
          </div>
        </div>
      ) : null}
    </>
  );
}

function LangSwitch() {
  const current = useLocale() as Locale;
  const pathname = usePathname();
  const params = useParams();
  const router = useRouter();
  const [, startTransition] = useTransition();

  function switchTo(locale: Locale) {
    if (locale === current) return;
    startTransition(() => {
      router.replace(
        // @ts-expect-error -- typed routes can't validate a dynamic pathname
        { pathname, params },
        { locale },
      );
    });
  }

  return (
    <div className="lang-switch" role="group" aria-label="Language">
      {locales.map((locale) => (
        <button
          key={locale}
          type="button"
          lang={locale}
          aria-pressed={locale === current}
          className={cn('lang-switch__opt', locale === current && 'is-active')}
          onClick={() => switchTo(locale)}
        >
          {LANG_LABEL[locale]}
        </button>
      ))}
    </div>
  );
}
