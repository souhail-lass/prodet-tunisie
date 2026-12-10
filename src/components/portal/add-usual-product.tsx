'use client';

import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { FrequentProduct } from '@/features/client-portal/orders';
import { addToPortalCart, usePortalCart } from '@/lib/portal-cart';

export function AddUsualProduct({ product }: { product: FrequentProduct }) {
  const t = useTranslations('portal.overview');
  const cart = usePortalCart();
  const quantity = cart.qty[product.slug] ?? 0;
  function add() {
    addToPortalCart(
      [
        {
          slug: product.slug,
          name: product.name,
          image: product.image ?? undefined,
          sku: product.sku,
          swiverId: product.swiverId,
          unitPrice: product.unitPrice,
          tagline: '',
          format: '',
        },
      ],
      { [product.slug]: 1 },
    );
  }
  return (
    <button type="button" onClick={add} aria-label={t('addProduct', { name: product.name })}>
      {quantity > 0 && <span>{quantity}</span>}
      <Plus size={16} aria-hidden />
      <span className="sr-only" role="status">
        {quantity > 0 && t('inDraft', { count: quantity, name: product.name })}
      </span>
    </button>
  );
}
