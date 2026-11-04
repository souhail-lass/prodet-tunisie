'use client';

import { ArrowRight, Clock, MapPin, Navigation, Phone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { companyInfo } from '@/data/company';
import { WhatsappIcon } from '@/components/site/whatsapp-icon';
import { useQuoteDrawer } from '@/components/site/quote-drawer';

const FIND_US_ID = 'nous-trouver';

const STEPS = ['pick', 'send', 'receive'] as const;

export function HomeSteps() {
  const t = useTranslations('home.hub.steps');
  const { open: openQuote } = useQuoteDrawer();

  return (
    <section className="section-wrap hsteps" aria-labelledby="hsteps-title">
      <h2 id="hsteps-title" className="section-title">
        {t('title')}
      </h2>
      <ol className="hsteps__list">
        {STEPS.map((key, index) => (
          <li key={key} className="hsteps__item">
            <span className="hsteps__num" aria-hidden>
              {index + 1}
            </span>
            <span>
              <span className="hsteps__title">{t(`${key}.title`)}</span>
              <span className="hsteps__body">{t(`${key}.body`)}</span>
            </span>
          </li>
        ))}
      </ol>
      <button type="button" className="pds-btn pds-btn--primary pds-btn--lg" onClick={openQuote}>
        {t('cta')} <ArrowRight size={18} aria-hidden />
      </button>
    </section>
  );
}

const ACCOUNT_PERKS = ['habituals', 'tracking', 'documents'] as const;

export function HomeAccount() {
  const t = useTranslations('home.hub.account');

  return (
    <section className="section-wrap haccount" aria-labelledby="haccount-title">
      <div className="haccount__card">
        <span className="eyebrow eyebrow--ondark">{t('eyebrow')}</span>
        <h2 id="haccount-title" className="haccount__title">
          {t('title')}
        </h2>
        <ul className="haccount__perks">
          {ACCOUNT_PERKS.map((key) => (
            <li key={key}>{t(`perks.${key}`)}</li>
          ))}
        </ul>
        <div className="haccount__actions">
          <Link href="/espace-client" className="pds-btn pds-btn--primary pds-btn--lg">
            {t('login')}
          </Link>
          <Link
            href="/devenir-client"
            className="pds-btn pds-btn--ghost pds-btn--lg haccount__ghost"
          >
            {t('request')}
          </Link>
        </div>
      </div>
    </section>
  );
}

export function HomeFindUs() {
  const t = useTranslations('home.hub.findUs');
  const tc = useTranslations('contact.info');

  return (
    <section id={FIND_US_ID} className="section-wrap hfind" aria-labelledby="hfind-title">
      <h2 id="hfind-title" className="section-title">
        {t('title')}
      </h2>
      <p className="hfind__address">
        <MapPin size={18} aria-hidden />
        {companyInfo.addressFull}
      </p>
      <p className="hfind__address hfind__hours">
        <Clock size={18} aria-hidden />
        {tc('hoursValue')}
      </p>
      <div className="hfind__map">
        <iframe
          src={companyInfo.mapEmbedSrc}
          title={t('mapLabel')}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <div className="hfind__actions">
        <a
          href={companyInfo.mapHref}
          target="_blank"
          rel="noopener noreferrer"
          className="pds-btn pds-btn--primary pds-btn--lg hfind__directions"
        >
          <Navigation size={18} aria-hidden /> {t('directions')}
        </a>
        <a href={companyInfo.phoneHref} className="pds-btn pds-btn--outline pds-btn--lg">
          <Phone size={18} aria-hidden /> {t('call')}
        </a>
        <a
          href={companyInfo.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="pds-btn pds-btn--outline pds-btn--lg hfind__wa"
        >
          <WhatsappIcon size={18} /> WhatsApp
        </a>
      </div>
      <a href={companyInfo.emailHref} className="hfind__email">
        {companyInfo.email}
      </a>
    </section>
  );
}
