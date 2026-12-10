'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  Boxes,
  ChevronRight,
  FileText,
  FolderOpen,
  Headset,
  Layers2,
  LayoutGrid,
  LogOut,
  MoreHorizontal,
  Package,
  ReceiptText,
  ShoppingBag,
  Truck,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import { companyInfo } from '@/data/company';
import { lockBodyScroll, unlockBodyScroll } from '@/lib/overlay';
import { usePortalCartCount } from '@/lib/portal-cart';

export type PortalShellAccount = { name: string; contact: string; initials: string };

type Destination = { href: string; icon: LucideIcon; key: string };
const overview: Destination = { href: '/client', icon: LayoutGrid, key: 'dashboard' };
const catalogue: Destination = { href: '/client/commander', icon: Boxes, key: 'reorder' };
const orders: Destination = { href: '/client/commandes', icon: Package, key: 'orders' };
const deliveries: Destination = { href: '/client/livraisons', icon: Truck, key: 'deliveries' };
const quotes: Destination = { href: '/client/devis', icon: FileText, key: 'quotes' };
const invoices: Destination = { href: '/client/factures', icon: ReceiptText, key: 'invoices' };
const documents: Destination = { href: '/client/documents', icon: FolderOpen, key: 'documents' };
const support: Destination = { href: '/client/support', icon: Headset, key: 'support' };
const profile: Destination = { href: '/client/compte', icon: UserRound, key: 'account' };

const groups = [
  { label: 'workspace', links: [overview, catalogue, orders, deliveries] },
  { label: 'management', links: [quotes, invoices, documents, support] },
];
const phoneLinks = [overview, catalogue, orders, invoices];
const moreLinks = [quotes, deliveries, documents, support, profile];
const destinations = [...groups.flatMap((group) => group.links), profile];

export function PortalShell({
  account,
  children,
}: {
  account: PortalShellAccount;
  children: ReactNode;
}) {
  const t = useTranslations('portal');
  const pathname = usePathname();
  const locale = useLocale();
  const cartCount = usePortalCartCount();
  const [plusOpen, setPlusOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const plusTitleId = useId();
  const isActive = (item: Destination) =>
    pathname === item.href || (item !== overview && pathname.startsWith(item.href + '/'));
  const current = destinations.find(isActive);
  const title = current ? t(`titles.${current.key}`) : t('nav.tag');
  const signout = `/auth/signout?next=/${locale}/espace-client`;

  useEffect(() => {
    setPlusOpen(false);
  }, [pathname]);
  useEffect(() => {
    const sheet = dialog.current;
    if (!sheet || !plusOpen) return;
    sheet.showModal();
    lockBodyScroll();
    const desktop = window.matchMedia('(min-width: 861px)');
    const closeOnResize = () => {
      if (desktop.matches) setPlusOpen(false);
    };
    desktop.addEventListener('change', closeOnResize);
    return () => {
      desktop.removeEventListener('change', closeOnResize);
      sheet.close();
      unlockBodyScroll();
    };
  }, [plusOpen]);

  return (
    <div className="portal client-workspace">
      <aside className="workspace-rail" aria-label={t('nav.tag')}>
        <Link href="/" className="workspace-brand" aria-label={t('workspace.home')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo/prodet-logo.svg" alt="Prodet" />
          <span>{t('nav.tag')}</span>
        </Link>
        <nav className="workspace-nav" aria-label={t('nav.tag')}>
          {groups.map((group) => (
            <div className="workspace-nav__group" key={group.label}>
              <p>{t(`workspace.${group.label}`)}</p>
              {group.links.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item) ? 'page' : undefined}
                >
                  <item.icon size={18} aria-hidden />
                  <span>{t(`nav.${item.key}`)}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="workspace-rail__foot">
          <a
            className="workspace-contact"
            href={companyInfo.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Headset size={21} aria-hidden />
            <span>
              <strong>{t('nav.help')}</strong>
              <small>{companyInfo.whatsappDisplay}</small>
            </span>
            <ArrowUpRight size={14} aria-hidden />
          </a>
          <a href={signout} className="workspace-logout">
            <LogOut size={17} aria-hidden />
            {t('workspace.logout')}
          </a>
        </div>
      </aside>

      <div className="portal__main">
        <header className="workspace-top">
          <div className="workspace-path">
            <Layers2 size={17} aria-hidden />
            <Link href="/client">{t('nav.tag')}</Link>
            <ChevronRight size={13} aria-hidden />
            <strong>{title}</strong>
          </div>
          <Link href="/client" className="workspace-mobile-brand" aria-label={t('nav.tag')}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo/prodet-logo.svg" alt="Prodet" />
          </Link>
          <div className="workspace-tools">
            <Link
              href="/client/commander"
              className="workspace-cart"
              aria-label={t('workspace.cartLabel', { count: cartCount })}
            >
              <ShoppingBag size={17} aria-hidden />
              <span>{t('workspace.cart')}</span>
              {cartCount > 0 && <b>{cartCount}</b>}
            </Link>
            <Link
              href="/client/compte"
              className="workspace-account"
              aria-label={t('workspace.accountLabel', { name: account.name })}
            >
              <span className="workspace-avatar">{account.initials}</span>
              <strong>{account.name}</strong>
            </Link>
          </div>
        </header>
        <main className="portal__content" key={pathname}>
          {current && current !== overview && current !== documents && (
            <div className="workspace-pagehead">
              <h1>{title}</h1>
              {current && <p>{t(`titles.${current.key}Sub`)}</p>}
            </div>
          )}
          {children}
        </main>
      </div>

      <nav className="portal-bottomnav" aria-label={t('nav.tag')}>
        {phoneLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item) ? 'page' : undefined}
            className={cn('portal-bottomnav__item', isActive(item) && 'is-active')}
          >
            <item.icon size={19} aria-hidden />
            <span>{t(`navShort.${item.key}`)}</span>
          </Link>
        ))}
        <button
          type="button"
          className={cn(
            'portal-bottomnav__item',
            (plusOpen || moreLinks.some(isActive)) && 'is-active',
          )}
          aria-haspopup="dialog"
          aria-expanded={plusOpen}
          onClick={() => setPlusOpen(true)}
        >
          <MoreHorizontal size={19} aria-hidden />
          <span>{t('navShort.more')}</span>
        </button>
      </nav>
      <dialog
        ref={dialog}
        className="workspace-sheet"
        aria-labelledby={plusTitleId}
        onCancel={() => setPlusOpen(false)}
        onClick={(event) => {
          if (event.target === dialog.current) setPlusOpen(false);
        }}
      >
        <div className="workspace-sheet__body">
          <div className="workspace-sheet__header">
            <h2 id={plusTitleId}>{t('navShort.more')}</h2>
            <button
              type="button"
              onClick={() => setPlusOpen(false)}
              aria-label={t('workspace.close')}
            >
              <X size={20} />
            </button>
          </div>
          {moreLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="portal-plus__row"
              aria-current={isActive(item) ? 'page' : undefined}
              onClick={() => setPlusOpen(false)}
            >
              <item.icon size={19} aria-hidden />
              {t(`nav.${item.key}`)}
            </Link>
          ))}
          <a href={signout} className="portal-plus__row">
            <LogOut size={19} aria-hidden />
            {t('workspace.logout')}
          </a>
        </div>
      </dialog>
    </div>
  );
}
