import { CATALOGUE_PATH } from '@/data/familles';
import { Link, type Locale } from '@/i18n/routing';

interface ProductBreadcrumbProps {
  locale: Locale;
  productName: string;
}

export function ProductBreadcrumb({ locale, productName }: ProductBreadcrumbProps) {
  const rootLabel = locale === 'en' ? 'All Products' : 'Tous les produits';
  const ariaLabel = locale === 'en' ? 'Breadcrumb' : 'Fil d’Ariane';

  return (
    <nav aria-label={ariaLabel} className="text-[13px] font-medium">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <Link
            href={CATALOGUE_PATH}
            className="inline-flex min-h-11 items-center text-[#1F9C49] transition-colors hover:text-[#1B5FA7] md:min-h-0"
          >
            {rootLabel}
          </Link>
        </li>
        <li className="hidden text-[#9CA3AF] md:block" aria-hidden>
          /
        </li>
        <li className="hidden text-[#6B7280] md:block" aria-current="page">
          {productName}
        </li>
      </ol>
    </nav>
  );
}
