'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter as useNextRouter } from 'next/navigation';
import {
  ArrowRight,
  FileText,
  Factory,
  Shield,
  Truck,
  ChevronRight,
  Search,
  Sparkles,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { Button } from '@/components/ds';
import {
  CATALOGUE_PATH,
  SEARCH_PATH,
  TOUS_LES_PRODUITS,
  catalogueSearchPath,
} from '@/data/familles';
import { ProductMarquee } from '@/components/home/product-marquee';
import { ClientWall } from '@/components/home/client-wall';
import { ProductRail } from '@/components/home/home-rails';
import { HomeAccount, HomeFindUs, HomeSteps } from '@/components/home/home-hub';
import { SearchTrigger } from '@/components/site/mobile-nav';
import { ChipRail } from '@/components/catalogue/chip-rail';
import { useQuoteDrawer } from '@/components/site/quote-drawer';
import type { Product } from '@/types/product';
import type { SectorId } from '@/types/sector';
import type { FamilleId } from '@/data/familles';

type SectorLink = { id: SectorId; label: string; image: string };
type FamilleCard = { id: FamilleId; image: string; count: number };

const TRUST = [
  { key: 'local', icon: Factory },
  { key: 'delivery', icon: Truck },
  { key: 'advice', icon: Shield },
  { key: 'quote', icon: FileText },
] as const;

const HERO_STATS = ['metaReferences', 'metaServices', 'metaExperience'] as const;

function HeroSearch({ label, placeholder }: { label: string; placeholder: string }) {
  const locale = useLocale();
  const router = useNextRouter();
  const [query, setQuery] = useState('');
  const action = `/${locale}${SEARCH_PATH}`;

  return (
    <form
      className="hero__search"
      role="search"
      action={action}
      onSubmit={(event) => {
        event.preventDefault();
        router.push(`/${locale}${catalogueSearchPath(query)}`);
      }}
    >
      <Search size={18} className="hero__search-icon" aria-hidden />
      <input
        type="search"
        name="q"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        maxLength={80}
        enterKeyHint="search"
        autoComplete="off"
        aria-label={label}
        placeholder={placeholder}
      />
    </form>
  );
}

export function HomePage({
  showcase,
  sectors,
  familles,
}: {
  showcase: Product[];
  sectors: SectorLink[];
  familles: FamilleCard[];
}) {
  const t = useTranslations('home');
  const tf = useTranslations('familles');
  const router = useRouter();
  const { open: openQuote } = useQuoteDrawer();

  return (
    <div className="home">
      <section className="hero">
        <div className="hero__inner">
          <div className="hero__text">
            <span className="hero__eyebrow">
              <Sparkles size={14} /> {t('hero.eyebrow')}
            </span>
            <h1 className="hero__title">{t('hero.title')}</h1>
            <p className="hero__sub">{t('hero.sub')}</p>
            <div className="hero__cta">
              <Button
                variant="primary"
                size="xl"
                onClick={openQuote}
                iconRight={<ArrowRight size={18} />}
              >
                {t('hero.ctaQuote')}
              </Button>
              <p className="hero__note">{t('hero.ctaNote')}</p>
            </div>
            <HeroSearch label={t('hero.searchLabel')} placeholder={t('hero.searchPlaceholder')} />
            <SearchTrigger tone="dark" className="hero__trigger" />
            <dl className="hero__stats">
              {HERO_STATS.map((key) => (
                <div className="hero__stat" key={key}>
                  <dt>{t(`hero.${key}`)}</dt>
                  <dd>{t(`hero.${key}Value`)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="hero__visual">
            <div className="hero__shot">
              {/* LCP element — manufactured range (Pro Vitre, Profour, Prokill, DeoFresh). */}
              <Image
                src="/images/home/hero-range-shelf.jpg"
                alt={t('hero.madeAlt')}
                fill
                priority
                sizes="(max-width: 1080px) 92vw, 520px"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="trust section-wrap">
        {TRUST.map(({ key, icon: Icon }) => (
          <div className="trust__item" key={key}>
            <span className="trust__icon">
              <Icon size={20} />
            </span>
            <div>
              <div className="trust__title">{t(`trust.${key}.title`)}</div>
              <div className="trust__body">{t(`trust.${key}.body`)}</div>
            </div>
          </div>
        ))}
      </section>

      <section className="section-wrap home-familles">
        <div className="section-head">
          <span className="eyebrow">{tf('home.eyebrow')}</span>
          <h2 className="section-title">{tf('home.title')}</h2>
          <p className="section-lead">{tf('home.lead')}</p>
        </div>
        <div className="famille-grid famille-grid--product">
          {familles.map((famille) => (
            <Link
              key={famille.id}
              href={`/produits/${famille.id}`}
              className="famille-card famille-card--product"
            >
              <span className="famille-card__media">
                {famille.image ? (
                  <Image
                    src={famille.image}
                    alt=""
                    fill
                    sizes="(max-width: 700px) 45vw, 220px"
                    style={{ objectFit: 'contain' }}
                  />
                ) : (
                  <span className="famille-card__placeholder" aria-hidden>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/logo/prodet-logo.svg" alt="" />
                  </span>
                )}
              </span>
              <span className="famille-card__body">
                <span className="famille-card__label">{tf(`items.${famille.id}.label`)}</span>
                <span className="famille-card__tagline">{tf(`items.${famille.id}.tagline`)}</span>
                {famille.count > 0 ? (
                  <span className="famille-card__cta">
                    {tf('page.productsCount', { count: famille.count })}
                    <ChevronRight size={15} className="famille-card__arrow" />
                  </span>
                ) : null}
              </span>
            </Link>
          ))}
        </div>
        <Link href={`/produits/${TOUS_LES_PRODUITS}`} className="home-familles__all">
          {t('hub.catalogueAll')} <ArrowRight size={16} aria-hidden />
        </Link>
        <div className="home-familles__sectors">
          <span className="home-familles__sectors-label">{t('hub.bySector')}</span>
          <ChipRail label={t('hub.bySector')}>
            {sectors.map((sector) => (
              <Link key={sector.id} href={`/secteurs/${sector.id}`} className="chip">
                {sector.label}
              </Link>
            ))}
          </ChipRail>
        </div>
      </section>

      <section className="home-band home-band--white">
        <div className="section-wrap">
          <div className="section-head">
            <span className="eyebrow">{t('sectors.eyebrow')}</span>
            <h2 className="section-title">{t('sectors.title')}</h2>
            <p className="section-lead">{t('sectors.lead')}</p>
          </div>
          <div className="home-sector-grid">
            {sectors.map((sector) => (
              <Link
                key={sector.id}
                href={`/secteurs/${sector.id}`}
                className="home-sector"
                aria-label={sector.label}
              >
                {sector.image ? (
                  <Image
                    src={sector.image}
                    alt=""
                    fill
                    sizes="(max-width: 620px) 100vw, (max-width: 1080px) 50vw, 33vw"
                  />
                ) : null}
                <span className="home-sector__scrim" aria-hidden />
                <span className="home-sector__name">
                  {sector.label}
                  <ChevronRight size={18} aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section-wrap home-featured">
        <div className="section-head section-head--row">
          <div>
            <span className="eyebrow">{t('featured.eyebrow')}</span>
            <h2 className="section-title">{t('featured.title')}</h2>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push('/produits/produits-nettoyage')}
            iconRight={<ArrowRight size={16} />}
          >
            {t('featured.cta')}
          </Button>
          <Link href={CATALOGUE_PATH} className="home-featured__all">
            {t('featured.ctaShort')} <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
        <ProductMarquee products={showcase} />
        <ProductRail products={showcase} />
      </section>

      <HomeSteps />
      <HomeAccount />
      <HomeFindUs />

      <section className="section-wrap clients">
        <div className="clients__head">
          <span className="eyebrow">{t('clients.eyebrow')}</span>
          <h2 className="clients__title">{t('clients.title')}</h2>
        </div>
        <ClientWall />
      </section>

      <section className="cta-band">
        <div className="cta-band__inner">
          <div>
            <h2>{t('cta.title')}</h2>
            <p>{t('cta.body')}</p>
          </div>
          <div className="cta-band__actions">
            <Button variant="primary" size="lg" onClick={openQuote}>
              {t('cta.quote')}
            </Button>
            <Link href="/contact" className="pds-btn pds-btn--ghost pds-btn--lg cta-band__ghost">
              {t('cta.contact')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
