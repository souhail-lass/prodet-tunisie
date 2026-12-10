// @vitest-environment jsdom
/// <reference types="vitest/jsdom" />
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { NextIntlClientProvider } from 'next-intl';
import { expect, it, vi } from 'vitest';
import portal from '@/messages/fr/portal.json';
import { clearPortalCart, setPortalCart } from '@/lib/portal-cart';
import { ReorderBuilder } from './reorder-builder';

vi.mock('@/features/client-portal/quote-actions', () => ({ submitPortalQuoteAction: vi.fn() }));

it('merges an explicit reorder into the saved draft once, even after remount or clearing', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('localStorage', jsdom.window.localStorage);
  const product = { slug: 'a', name: 'Produit A', tagline: '', format: '', made: true };
  const other = { ...product, slug: 'b', name: 'Produit B' };
  const read = () => JSON.parse(localStorage.getItem('prodet.portal.cart.v1')!);
  setPortalCart({ qty: { a: 1, b: 2 }, picked: ['a', 'b'], extra: [product, other] });
  window.history.replaceState(null, '', '/fr/client/commander?from=test&q=produit');
  const host = document.createElement('div');
  const root = createRoot(host);
  const render = (key: number) =>
    act(() =>
      root.render(
        <NextIntlClientProvider locale="fr" timeZone="Africa/Tunis" messages={{ portal }}>
          <ReorderBuilder
            key={key}
            catalogue={[product, other]}
            frequent={[]}
            initialQty={{ a: 3 }}
            initialExtra={[product]}
            noticeFrom="test"
            selectionQuery="from=test"
          />
        </NextIntlClientProvider>,
      ),
    );
  try {
    render(0);
    expect(read().qty).toEqual({ a: 4, b: 2 });
    expect(window.location.search).toBe('?q=produit');
    expect(host.querySelector('.desk-chip.is-active')?.textContent).toBe(portal.reorder.filterAll);
    render(1);
    expect(read().qty).toEqual({ a: 4, b: 2 });
    act(() => host.querySelector<HTMLButtonElement>('.desk-cart__head button')!.click());
    render(2);
    expect(read().picked).toEqual([]);
    expect(host.querySelector('.desk-cart__row')).toBeNull();
  } finally {
    act(() => root.unmount());
    clearPortalCart();
    vi.unstubAllGlobals();
  }
});
