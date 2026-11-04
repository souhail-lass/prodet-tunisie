'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { QuantityControl } from '@/components/ds';
import { toQuoteSelectionProduct, useQuoteSelection } from '@/lib/quote-cart-context';
import type { Product } from '@/types/product';

/**
 * Phone-only replacement for the drifting marquee: a swipeable row where every
 * card can be added to the quote without leaving the home page.
 */
export function ProductRail({ products }: { products: Product[] }) {
  const t = useTranslations('home.featured');
  const { getQuantity, setProductQuantity } = useQuoteSelection();

  if (products.length === 0) return null;

  return (
    <ul className="prail" aria-label={t('title')}>
      {products.map((product) => {
        const format = product.formats[0]?.label;
        return (
          <li key={product.id} className="prail__card">
            <Link href={`/catalogue/${product.slug}`} className="prail__link">
              <span className="prail__stage">
                {product.image ? (
                  <Image
                    src={product.image}
                    alt=""
                    fill
                    sizes="150px"
                    loading="lazy"
                    style={{ objectFit: 'contain' }}
                  />
                ) : null}
              </span>
              <span className="prail__name">{product.name}</span>
              {format ? <span className="prail__format">{format}</span> : null}
            </Link>
            <QuantityControl
              className="prail__qty"
              addLabel={t('add')}
              value={getQuantity(product.id)}
              onChange={(next) => setProductQuantity(toQuoteSelectionProduct(product), next)}
            />
          </li>
        );
      })}
    </ul>
  );
}
