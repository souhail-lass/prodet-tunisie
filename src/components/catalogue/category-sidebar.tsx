import { getTranslations } from 'next-intl/server';
import { Link, type Locale } from '@/i18n/routing';
import { familles, getSousCategoriesForFamille, type FamilleId } from '@/data/familles';
import { ChipRail } from '@/components/catalogue/chip-rail';
import { cn } from '@/lib/utils';

/**
 * Greenlab-style category tree shown on the famille / sous-catégorie pages.
 * Server component — reads labels from the `familles` namespace. The active
 * famille is expanded to reveal its sous-catégories.
 */
export async function CategorySidebar({
  locale,
  activeFamille,
  activeSousCat,
}: {
  locale: Locale;
  activeFamille?: FamilleId;
  activeSousCat?: string;
}) {
  const tf = await getTranslations({ locale, namespace: 'familles' });
  const ordered = [...familles].sort((a, b) => a.displayOrder - b.displayOrder);
  const activeSubs = activeFamille ? getSousCategoriesForFamille(activeFamille) : [];

  return (
    <>
      {/* Phones: the sidebar is hidden, so the tree becomes one pinned chip row.
          Inside a famille it lists that famille's sous-catégories (switching
          famille lives in the catalogue sheet); elsewhere it lists familles. */}
      <div className="cat-rails">
        {activeFamille && activeSubs.length > 0 ? (
          <ChipRail label={tf(`items.${activeFamille}.label`)}>
            <Link
              href={`/produits/${activeFamille}`}
              className={cn('chip', !activeSousCat && 'is-active')}
            >
              {tf('sidebar.all')}
            </Link>
            {activeSubs.map((sub) => (
              <Link
                key={sub.slug}
                href={`/produits/${activeFamille}/${sub.slug}`}
                className={cn('chip', sub.slug === activeSousCat && 'is-active')}
              >
                {tf(`souscats.${sub.slug}`)}
              </Link>
            ))}
          </ChipRail>
        ) : (
          <ChipRail label={tf('sidebar.title')}>
            {ordered.map((famille) => (
              <Link
                key={famille.id}
                href={`/produits/${famille.id}`}
                className={cn('chip', famille.id === activeFamille && 'is-active')}
              >
                {tf(`items.${famille.id}.label`)}
              </Link>
            ))}
          </ChipRail>
        )}
      </div>

      <aside className="cat-sidebar">
        <div className="cat-sidebar__title">{tf('sidebar.title')}</div>
        <nav className="cat-sidebar__nav">
          {ordered.map((famille) => {
            const isActive = famille.id === activeFamille;
            const subs = getSousCategoriesForFamille(famille.id);
            return (
              <div className="cat-sidebar__group" key={famille.id}>
                <Link
                  href={`/produits/${famille.id}`}
                  className={cn('cat-sidebar__fam', isActive && 'is-active')}
                >
                  {tf(`items.${famille.id}.label`)}
                </Link>
                {isActive && subs.length > 0 ? (
                  <ul className="cat-sidebar__subs">
                    {subs.map((sub) => (
                      <li key={sub.slug}>
                        <Link
                          href={`/produits/${famille.id}/${sub.slug}`}
                          className={cn(
                            'cat-sidebar__sub',
                            sub.slug === activeSousCat && 'is-active',
                          )}
                        >
                          {tf(`souscats.${sub.slug}`)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
