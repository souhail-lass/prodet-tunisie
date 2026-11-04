'use client';

import { ArrowRight, Phone, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { QuantityControl } from '@/components/ds';
import { useQuoteDrawer } from '@/components/site/quote-drawer';
import { useMobileNav } from '@/components/site/mobile-nav';
import type { Product } from '@/data/types';
import { toQuoteSelectionProduct, useQuoteSelection } from '@/lib/quote-cart-context';

/**
 * Phone-only sticky action bar on the product page. Replaces the site dock
 * there (CSS hides `.mdock` while this bar is on the page), so the one action
 * that matters stays under the thumb however far the visitor scrolls.
 */
export function ProductBuyBar({ product }: { product: Product }) {
  const t = useTranslations('catalogue.detail.buyBar');
  const { getQuantity, setProductQuantity, totalProducts } = useQuoteSelection();
  const { open: openQuote } = useQuoteDrawer();
  const quantity = getQuantity(product.id);
  const { openContact } = useMobileNav();
  const quoteProduct = toQuoteSelectionProduct(product);

  return (
    <div className="pbuy" role="region" aria-label={t('label')}>
      {quantity > 0 ? (
        <>
          <QuantityControl
            className="pbuy__qty"
            value={quantity}
            onChange={(next) => setProductQuantity(quoteProduct, next)}
          />
          <button type="button" className="pbuy__view" onClick={openQuote}>
            <span>{t('view')}</span>
            <span className="pbuy__count">{totalProducts}</span>
            <ArrowRight size={18} aria-hidden />
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className="pbuy__contact"
            onClick={() => openContact(product.name)}
            aria-label={t('contact')}
          >
            <Phone size={20} aria-hidden />
          </button>
          <button
            type="button"
            className="pbuy__add"
            onClick={() => setProductQuantity(quoteProduct, 1)}
          >
            <Plus size={19} aria-hidden />
            <span>{t('add')}</span>
          </button>
        </>
      )}
    </div>
  );
}
