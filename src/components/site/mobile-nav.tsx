'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { flushSync } from 'react-dom';
import Image from 'next/image';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Home,
  LayoutGrid,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { ProductQuickSearch } from '@/components/catalogue/product-quick-search';
import { useQuoteDrawer } from '@/components/site/quote-drawer';
import { WhatsappIcon } from '@/components/site/whatsapp-icon';
import {
  familles,
  getSousCategoriesForFamille,
  TOUS_LES_PRODUITS,
  type FamilleId,
} from '@/data/familles';
import { companyInfo } from '@/data/company';
import { useQuoteSelection } from '@/lib/quote-cart-context';
import {
  BROWSE_CATALOGUE_EVENT,
  lockBodyScroll,
  requestBrowseCatalogue,
  unlockBodyScroll,
} from '@/lib/overlay';
import { cn } from '@/lib/utils';

type Sheet = 'catalogue' | 'contact' | null;
type OpenCatalogueOptions = { focus?: boolean; query?: string };

type MobileNavContextValue = {
  openCatalogue: (options?: OpenCatalogueOptions) => void;
  /** `product` prefills the WhatsApp message and email subject. */
  openContact: (product?: string) => void;
};

const MobileNavContext = createContext<MobileNavContextValue | null>(null);

export function useMobileNav(): MobileNavContextValue {
  const ctx = useContext(MobileNavContext);
  if (!ctx) throw new Error('useMobileNav must be used inside MobileNavProvider');
  return ctx;
}

const ACCOUNT_PATHS = [
  '/espace-client',
  '/devenir-client',
  '/connexion-client',
  '/activation-client',
];

/**
 * Phone navigation. A five-tab bar puts every visitor goal one tap away from
 * any page: home, the catalogue (browse and search in one sheet), the quote,
 * contact (call, WhatsApp, email, directions) and the client area. Hidden
 * above 860px by CSS; the product buy bar stacks above this dock.
 */
export function MobileNavProvider({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<Sheet>(null);
  const [query, setQuery] = useState('');
  const [contactProduct, setContactProduct] = useState<string | undefined>();
  const catalogueRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const close = useCallback(() => setSheet(null), []);

  const openCatalogue = useCallback(({ focus = false, query = '' }: OpenCatalogueOptions = {}) => {
    // iOS only raises the keyboard for a focus() made inside the tap handler,
    // so render the sheet synchronously and focus it in the same gesture.
    flushSync(() => {
      setQuery(query);
      setSheet('catalogue');
    });
    if (focus) {
      catalogueRef.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
    }
  }, []);

  const openContact = useCallback((product?: string) => {
    setContactProduct(product);
    setSheet('contact');
  }, []);

  useEffect(() => {
    setSheet(null);
  }, [pathname]);

  useEffect(() => {
    function onBrowse() {
      openCatalogue({ focus: true });
    }
    window.addEventListener(BROWSE_CATALOGUE_EVENT, onBrowse);
    return () => window.removeEventListener(BROWSE_CATALOGUE_EVENT, onBrowse);
  }, [openCatalogue]);

  useEffect(() => {
    if (!sheet) return undefined;
    lockBodyScroll();
    const marker = `prodet-sheet-${sheet}`;
    window.history.pushState({ [marker]: true }, '');
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setSheet(null);
    }
    function onPopState() {
      setSheet(null);
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', onPopState);
    return () => {
      unlockBodyScroll();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', onPopState);
    };
  }, [sheet]);

  const value = useMemo(() => ({ openCatalogue, openContact }), [openCatalogue, openContact]);

  return (
    <MobileNavContext.Provider value={value}>
      {children}
      <MobileTabBar sheet={sheet} pathname={pathname} onClose={close} />
      {sheet === 'catalogue' ? (
        <CatalogueSheet
          query={query}
          pathname={pathname}
          sheetRef={catalogueRef}
          onClose={close}
          onContact={openContact}
        />
      ) : null}
      {sheet === 'contact' ? <ContactSheet product={contactProduct} onClose={close} /> : null}
    </MobileNavContext.Provider>
  );
}

function MobileTabBar({
  sheet,
  pathname,
  onClose,
}: {
  sheet: Sheet;
  pathname: string;
  onClose: () => void;
}) {
  const t = useTranslations('header.tabs');
  const { totalProducts } = useQuoteSelection();
  const { open: openQuote } = useQuoteDrawer();
  const { openCatalogue, openContact } = useMobileNav();

  const onPage = (prefixes: string[]) => !sheet && prefixes.some((p) => pathname.startsWith(p));
  const isHome = !sheet && pathname === '/';
  const isCatalogue = sheet === 'catalogue' || onPage(['/produits', '/catalogue']);
  const isContact = sheet === 'contact' || onPage(['/contact']);
  const isAccount = onPage(ACCOUNT_PATHS);

  return (
    <nav className="mdock" aria-label={t('label')}>
      <Link
        href="/"
        className={cn('mdock__item', isHome && 'is-active')}
        aria-current={isHome ? 'page' : undefined}
        onClick={onClose}
      >
        <Home size={21} aria-hidden />
        <span>{t('home')}</span>
      </Link>
      <button
        type="button"
        className={cn('mdock__item', isCatalogue && 'is-active')}
        onClick={() => (sheet === 'catalogue' ? onClose() : openCatalogue())}
        aria-haspopup="dialog"
        aria-expanded={sheet === 'catalogue'}
        aria-current={isCatalogue ? 'page' : undefined}
      >
        <LayoutGrid size={21} aria-hidden />
        <span>{t('catalogue')}</span>
      </button>
      <button
        type="button"
        className="mdock__item mdock__item--quote"
        onClick={() => {
          onClose();
          if (totalProducts === 0) requestBrowseCatalogue();
          else openQuote();
        }}
        aria-label={totalProducts > 0 ? t('quoteCount', { count: totalProducts }) : t('quote')}
      >
        <span className="mdock__quote-icon">
          <FileText size={22} aria-hidden />
          {totalProducts > 0 ? (
            <span className="mdock__badge" aria-hidden>
              {totalProducts > 99 ? '99+' : totalProducts}
            </span>
          ) : null}
        </span>
        <span aria-hidden>{t('quote')}</span>
      </button>
      <button
        type="button"
        className={cn('mdock__item', isContact && 'is-active')}
        onClick={() => (sheet === 'contact' ? onClose() : openContact())}
        aria-haspopup="dialog"
        aria-expanded={sheet === 'contact'}
        aria-current={isContact ? 'page' : undefined}
      >
        <Phone size={21} aria-hidden />
        <span>{t('contact')}</span>
      </button>
      <Link
        href="/espace-client"
        className={cn('mdock__item', isAccount && 'is-active')}
        aria-current={isAccount ? 'page' : undefined}
        aria-label={t('account')}
        onClick={onClose}
      >
        <UserRound size={21} aria-hidden />
        <span className="mdock__label--long" aria-hidden>
          {t('account')}
        </span>
        <span className="mdock__label--short" aria-hidden>
          {t('accountShort')}
        </span>
      </Link>
    </nav>
  );
}

function CatalogueSheet({
  query,
  pathname,
  sheetRef,
  onClose,
  onContact,
}: {
  query: string;
  pathname: string;
  sheetRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onContact: () => void;
}) {
  const t = useTranslations('header.catalogueSheet');
  const tf = useTranslations('familles');
  const { products } = useQuoteDrawer();
  const ordered = useMemo(
    () =>
      [...familles]
        .filter((f) => f.id !== TOUS_LES_PRODUITS)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [],
  );
  const currentFamille = ordered.find((f) => pathname.startsWith(`/produits/${f.id}`))?.id ?? null;
  const [expanded, setExpanded] = useState<FamilleId | null>(currentFamille);

  return (
    <div className="ssheet" role="dialog" aria-modal="true" aria-label={t('title')} ref={sheetRef}>
      <div className="ssheet__head">
        <ProductQuickSearch
          key={query}
          products={products}
          initialQuery={query}
          className="ssheet__search"
        />
        <button type="button" className="ssheet__close" onClick={onClose} aria-label={t('close')}>
          <X size={22} aria-hidden />
        </button>
      </div>

      <div className="ssheet__browse">
        <Link href={`/produits/${TOUS_LES_PRODUITS}`} className="ssheet__all" onClick={onClose}>
          <span>
            <span className="ssheet__all-title">{t('all')}</span>
            <span className="ssheet__all-sub">{t('allCount', { count: products.length })}</span>
          </span>
          <ChevronRight size={20} aria-hidden />
        </Link>

        <h2 className="ssheet__label">{t('browse')}</h2>
        <ul className="cacc">
          {ordered.map((famille) => {
            const subs = getSousCategoriesForFamille(famille.id);
            const isOpen = expanded === famille.id;
            const head = (
              <>
                <span className="cacc__thumb">
                  {famille.packshot ? (
                    <Image
                      src={famille.packshot}
                      alt=""
                      fill
                      sizes="48px"
                      style={{ objectFit: 'contain' }}
                    />
                  ) : null}
                </span>
                <span className="cacc__text">
                  <span className="cacc__label">{tf(`items.${famille.id}.label`)}</span>
                  <span className="cacc__tag">{tf(`items.${famille.id}.tagline`)}</span>
                </span>
              </>
            );
            return (
              <li key={famille.id} className={cn('cacc__item', isOpen && 'is-open')}>
                {subs.length > 0 ? (
                  <button
                    type="button"
                    className="cacc__head"
                    aria-expanded={isOpen}
                    onClick={() => setExpanded(isOpen ? null : famille.id)}
                  >
                    {head}
                    <ChevronDown size={20} className="cacc__chevron" aria-hidden />
                  </button>
                ) : (
                  <Link href={`/produits/${famille.id}`} className="cacc__head" onClick={onClose}>
                    {head}
                    <ChevronRight size={20} className="cacc__chevron" aria-hidden />
                  </Link>
                )}
                {isOpen ? (
                  <ul className="cacc__subs">
                    <li>
                      <Link
                        href={`/produits/${famille.id}`}
                        className="cacc__sub cacc__sub--all"
                        onClick={onClose}
                      >
                        {t('seeFamille')}
                        <ChevronRight size={16} aria-hidden />
                      </Link>
                    </li>
                    {subs.map((sub) => (
                      <li key={sub.slug}>
                        <Link
                          href={`/produits/${famille.id}/${sub.slug}`}
                          className={cn(
                            'cacc__sub',
                            pathname === `/produits/${famille.id}/${sub.slug}` && 'is-active',
                          )}
                          onClick={onClose}
                        >
                          {tf(`souscats.${sub.slug}`)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>

        <div className="ssheet__help">
          <p>{t('help')}</p>
          <button
            type="button"
            className="pds-btn pds-btn--outline pds-btn--md"
            onClick={onContact}
          >
            <Phone size={17} aria-hidden />
            <span>{t('helpCta')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function ContactSheet({ product, onClose }: { product?: string; onClose: () => void }) {
  const t = useTranslations('header.contactSheet');
  const tc = useTranslations('contact.info');
  const whatsappHref = product
    ? `${companyInfo.whatsappHref}?text=${encodeURIComponent(t('whatsappText', { product }))}`
    : companyInfo.whatsappHref;
  const emailHref = product
    ? `${companyInfo.emailHref}?subject=${encodeURIComponent(product)}`
    : companyInfo.emailHref;

  const rows = [
    {
      key: 'call',
      href: companyInfo.phoneHref,
      icon: <Phone size={20} aria-hidden />,
      title: t('call'),
      sub: companyInfo.phoneDisplay,
      external: false,
    },
    {
      key: 'whatsapp',
      href: whatsappHref,
      icon: <WhatsappIcon size={20} />,
      title: t('whatsapp'),
      sub: companyInfo.whatsappDisplay,
      external: true,
    },
    {
      key: 'email',
      href: emailHref,
      icon: <Mail size={20} aria-hidden />,
      title: t('email'),
      sub: companyInfo.email,
      external: false,
    },
    {
      key: 'directions',
      href: companyInfo.mapHref,
      icon: <MapPin size={20} aria-hidden />,
      title: t('directions'),
      sub: companyInfo.addressLine,
      external: true,
    },
  ];

  return (
    <div className="csheet" role="dialog" aria-modal="true" aria-labelledby="csheet-title">
      <button
        type="button"
        className="csheet__backdrop"
        onClick={onClose}
        aria-label={t('close')}
      />
      <div className="csheet__panel">
        <div className="csheet__head">
          <div>
            <h2 id="csheet-title" className="csheet__title">
              {t('title')}
            </h2>
            {product ? <p className="csheet__about">{t('about', { product })}</p> : null}
          </div>
          <button type="button" className="csheet__close" onClick={onClose} aria-label={t('close')}>
            <X size={22} aria-hidden />
          </button>
        </div>
        <ul className="csheet__list">
          {rows.map((row) => (
            <li key={row.key}>
              <a
                href={row.href}
                className={cn('csheet__row', `csheet__row--${row.key}`)}
                {...(row.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <span className="csheet__icon">{row.icon}</span>
                <span className="csheet__text">
                  <span className="csheet__row-title">{row.title}</span>
                  <span className="csheet__row-sub">{row.sub}</span>
                </span>
                <ChevronRight size={18} className="csheet__chevron" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
        <p className="csheet__hours">
          <Clock size={16} aria-hidden />
          {tc('hoursValue')}
        </p>
        <Link href="/contact" className="pds-btn pds-btn--outline pds-btn--lg csheet__write">
          <MessageSquareText size={18} aria-hidden />
          {t('write')}
        </Link>
      </div>
    </div>
  );
}

/**
 * Phone stand-in for an inline search field: looks like one, opens the
 * catalogue sheet with the keyboard up. Keeps a single search experience on
 * phones instead of a different dropdown on every page.
 */
export function SearchTrigger({
  query = '',
  tone = 'light',
  className,
}: {
  query?: string;
  tone?: 'light' | 'dark';
  className?: string;
}) {
  const t = useTranslations('header.catalogueSheet');
  const { openCatalogue } = useMobileNav();

  return (
    <button
      type="button"
      className={cn('stg', tone === 'dark' && 'stg--dark', className)}
      onClick={() => openCatalogue({ focus: true, query })}
    >
      <Search size={18} aria-hidden />
      <span className={cn('stg__text', !query && 'is-placeholder')}>
        {query || t('placeholder')}
      </span>
    </button>
  );
}
