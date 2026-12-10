'use client';

import { useState, useTransition } from 'react';
import { ArrowRight, Check, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button, Input, Select, Textarea } from '@/components/ds';
import { WhatsappIcon } from '@/components/site/whatsapp-icon';
import { companyInfo } from '@/data/company';
import { listSectors } from '@/data/queries';
import { localizeSectors } from '@/data/i18n/content';
import type { Locale } from '@/i18n/routing';
import { submitContactMessage } from '@/features/contact/actions';
import { HoneypotField } from '@/components/site/honeypot-field';

type FormState = {
  company: string;
  name: string;
  email: string;
  phone: string;
  sectorId: string;
  message: string;
  website: string;
};

const INITIAL: FormState = {
  company: '',
  name: '',
  email: '',
  phone: '',
  sectorId: '',
  message: '',
  website: '',
};

const WHATSAPP_HREF = companyInfo.whatsappHref;

export function ContactPage() {
  const t = useTranslations('contact');
  const locale = useLocale() as Locale;
  const sectorOptions = localizeSectors(listSectors(), locale).map((s) => ({
    value: s.id,
    label: s.label,
  }));

  const [form, setForm] = useState<FormState>(INITIAL);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function update<K extends keyof FormState>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const sectorLabel = sectorOptions.find((o) => o.value === form.sectorId)?.label;
    const message = sectorLabel ? `Secteur: ${sectorLabel}\n\n${form.message}` : form.message;

    startTransition(async () => {
      const result = await submitContactMessage({
        company: form.company,
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
        subject: 'quote',
        message,
        website: form.website,
      });
      if (result.ok) setSent(true);
      else if (result.formError) setError(result.formError);
      else if (result.fieldErrors?.message?.length) setError(t('errorMessageShort'));
      else setError(t('error'));
    });
  }

  return (
    <div className="contact">
      <div className="contact__hero">
        <div className="section-wrap">
          <span className="eyebrow eyebrow--ondark">{t('hero.eyebrow')}</span>
          <h1 className="contact__title">{t('hero.title')}</h1>
          <p className="contact__lead">{t('hero.lead')}</p>
          <div className="contact__quick">
            <a href={companyInfo.phoneHref} className="contact__quick-btn">
              <Phone size={19} aria-hidden />
              <span>{t('quick.call')}</span>
            </a>
            <a
              href={companyInfo.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="contact__quick-btn contact__quick-btn--wa"
            >
              <WhatsappIcon size={19} />
              <span>{t('quick.whatsapp')}</span>
            </a>
            <a href={companyInfo.emailHref} className="contact__quick-btn">
              <Mail size={19} aria-hidden />
              <span>{t('quick.email')}</span>
            </a>
            <a
              href={companyInfo.mapHref}
              target="_blank"
              rel="noopener noreferrer"
              className="contact__quick-btn"
            >
              <MapPin size={19} aria-hidden />
              <span>{t('quick.directions')}</span>
            </a>
          </div>
        </div>
      </div>

      <div className="section-wrap contact__layout">
        <div className="contact__form-card">
          {sent ? (
            <div className="contact__success">
              <span className="contact__success-icon">
                <Check size={26} />
              </span>
              <h2>{t('success.title')}</h2>
              <p>{t('success.body')}</p>
              <Button
                variant="outline"
                onClick={() => {
                  setSent(false);
                  setForm(INITIAL);
                }}
              >
                {t('success.again')}
              </Button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <h2 className="contact__form-title">{t('form.title')}</h2>
              <div className="contact__grid">
                <Input
                  label={t('fields.company')}
                  placeholder={t('placeholders.company')}
                  required
                  autoComplete="organization"
                  value={form.company}
                  onChange={(e) => update('company', e.target.value)}
                />
                <Input
                  label={t('fields.name')}
                  placeholder={t('placeholders.name')}
                  required
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                />
                <Input
                  label={t('fields.email')}
                  type="email"
                  icon={<Mail size={17} />}
                  placeholder={t('placeholders.email')}
                  required
                  autoComplete="email"
                  inputMode="email"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                />
                <Input
                  label={t('fields.phone')}
                  type="tel"
                  icon={<Phone size={17} />}
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder={t('placeholders.phone')}
                  value={form.phone}
                  onChange={(e) => update('phone', e.target.value)}
                />
                <div className="contact__span">
                  <Select
                    label={t('fields.sector')}
                    placeholder={t('placeholders.sector')}
                    options={sectorOptions}
                    value={form.sectorId}
                    onChange={(e) => update('sectorId', e.target.value)}
                  />
                </div>
                <div className="contact__span">
                  <Textarea
                    label={t('fields.message')}
                    placeholder={t('placeholders.message')}
                    required
                    value={form.message}
                    onChange={(e) => update('message', e.target.value)}
                  />
                </div>
              </div>
              {error ? (
                <p className="pds-field__error" role="alert" style={{ marginTop: '12px' }}>
                  {error}
                </p>
              ) : null}
              <HoneypotField
                id="contact-website"
                value={form.website}
                onChange={(v) => update('website', v)}
              />
              <div className="contact__actions">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={isPending}
                  iconRight={<ArrowRight size={18} />}
                >
                  {isPending ? t('submitting') : t('submit')}
                </Button>
                <Button
                  type="button"
                  variant="success"
                  size="lg"
                  onClick={() => window.open(WHATSAPP_HREF, '_blank')}
                  iconLeft={<WhatsappIcon size={18} />}
                >
                  {t('whatsapp')}
                </Button>
              </div>
            </form>
          )}
        </div>

        <aside className="contact__info">
          <div className="contact__info-item">
            <span className="contact__info-icon">
              <MapPin size={18} />
            </span>
            <div>
              <strong>{t('info.address')}</strong>
              <span>
                {companyInfo.name}
                <br />
                {companyInfo.addressFull}
              </span>
            </div>
          </div>
          <div className="contact__info-item">
            <span className="contact__info-icon">
              <Phone size={18} />
            </span>
            <div>
              <strong>{t('info.phone')}</strong>
              <a href={companyInfo.phoneHref}>{companyInfo.phoneDisplay}</a>
            </div>
          </div>
          <div className="contact__info-item">
            <span className="contact__info-icon">
              <WhatsappIcon size={18} />
            </span>
            <div>
              <strong>{t('whatsapp')}</strong>
              <a href={companyInfo.whatsappHref} target="_blank" rel="noopener noreferrer">
                {companyInfo.whatsappDisplay}
              </a>
            </div>
          </div>
          <div className="contact__info-item">
            <span className="contact__info-icon">
              <Mail size={18} />
            </span>
            <div>
              <strong>{t('info.email')}</strong>
              <a href={companyInfo.emailHref}>{companyInfo.email}</a>
            </div>
          </div>
          <div className="contact__info-item">
            <span className="contact__info-icon">
              <Clock size={18} />
            </span>
            <div>
              <strong>{t('info.hours')}</strong>
              <span>{t('info.hoursValue')}</span>
            </div>
          </div>
          <div className="contact__map">
            <iframe
              src={companyInfo.mapEmbedSrc}
              title={t('info.mapLabel')}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
          <a
            href={companyInfo.mapHref}
            target="_blank"
            rel="noopener noreferrer"
            className="contact__map-link"
          >
            <MapPin size={14} aria-hidden />
            {t('info.mapLabel')}
          </a>
        </aside>
      </div>
    </div>
  );
}
