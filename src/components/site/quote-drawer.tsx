'use client';

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowRight, Check, ChevronLeft, FileText, Shield, Trash2, X } from 'lucide-react';
import { Button, Input, QuantityControl, Select } from '@/components/ds';
import { ProductQuickSearch } from '@/components/catalogue/product-quick-search';
import { listSectors } from '@/data/queries';
import { localizeSectors } from '@/data/i18n/content';
import { submitPublicDevisRequest } from '@/features/quote/actions';
import { useQuoteSelection } from '@/lib/quote-cart-context';
import { type Locale } from '@/i18n/routing';
import { HoneypotField } from '@/components/site/honeypot-field';
import { companyInfo } from '@/data/company';
import { lockBodyScroll, requestBrowseCatalogue, unlockBodyScroll } from '@/lib/overlay';
import type { CatalogueCardProduct } from '@/types/product';

type QuoteDrawerContextValue = {
  open: () => void;
  close: () => void;
  isOpen: boolean;
  /** Whole visible catalogue, loaded once by the public layout. */
  products: CatalogueCardProduct[];
};

const QuoteDrawerContext = createContext<QuoteDrawerContextValue | null>(null);

type FormState = {
  company: string;
  email: string;
  phone: string;
  sectorId: string;
  /** Spam honeypot — stays empty for real users. */
  website: string;
};

const INITIAL_FORM: FormState = { company: '', email: '', phone: '', sectorId: '', website: '' };

export function QuoteDrawerProvider({
  children,
  products = [],
}: {
  children: ReactNode;
  products?: CatalogueCardProduct[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { totalProducts } = useQuoteSelection();

  const open = useCallback(() => {
    // Empty cart: send them to browse instead of a dead-end empty drawer.
    if (totalProducts === 0) {
      requestBrowseCatalogue();
      return;
    }
    setIsOpen(true);
  }, [totalProducts]);
  const close = useCallback(() => setIsOpen(false), []);
  const value = useMemo<QuoteDrawerContextValue>(
    () => ({ open, close, isOpen, products }),
    [open, close, isOpen, products],
  );

  return (
    <QuoteDrawerContext.Provider value={value}>
      {children}
      <Suspense fallback={null}>
        <DevisQueryOpener open={open} />
      </Suspense>
      <QuoteDrawer open={isOpen} onClose={close} products={products} />
    </QuoteDrawerContext.Provider>
  );
}

/** Old /devis bookmarks land on `?devis=1`; open the drawer and drop the flag. */
function DevisQueryOpener({ open }: { open: () => void }) {
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (searchParams.get('devis') !== '1') return;
    open();
    const next = new URLSearchParams(searchParams.toString());
    next.delete('devis');
    const qs = next.toString();
    router.replace(qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
  }, [searchParams, open, router]);

  return null;
}

export function useQuoteDrawer() {
  const value = useContext(QuoteDrawerContext);
  if (!value) throw new Error('useQuoteDrawer must be used inside QuoteDrawerProvider.');
  return value;
}

function QuoteDrawer({
  open,
  onClose,
  products,
}: {
  open: boolean;
  onClose: () => void;
  products: CatalogueCardProduct[];
}) {
  const { items, setProductQuantity, clearSelection, removeProduct } = useQuoteSelection();
  const t = useTranslations('devis.drawer');
  const locale = useLocale() as Locale;
  const [step, setStep] = useState<'list' | 'form'>('list');
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [reference, setReference] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const sectorOptions = useMemo(
    () =>
      localizeSectors(listSectors(), locale).map((sector) => ({
        value: sector.id,
        label: sector.label,
      })),
    [locale],
  );

  const lines = useMemo(() => [...items.values()].filter((item) => item.quantity > 0), [items]);
  const total = lines.reduce((sum, line) => sum + line.quantity, 0);

  // Reset to the list step + clear any prior result each time the drawer opens.
  useEffect(() => {
    if (open) {
      setStep('list');
      setReference(null);
      setFormError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    lockBodyScroll();
    window.history.pushState({ 'prodet-quote': true }, '');
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    function onPopState() {
      onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', onPopState);
    return () => {
      unlockBodyScroll();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', onPopState);
    };
  }, [open, onClose]);

  if (!open) return null;

  function submit() {
    setFormError(null);
    if (!form.email.trim() && !form.phone.trim()) {
      setFormError(t('contactRequired'));
      return;
    }
    startTransition(async () => {
      const result = await submitPublicDevisRequest({
        company: form.company,
        email: form.email,
        phone: form.phone,
        sectorId: form.sectorId,
        website: form.website,
        lines: lines.map((line) => ({
          productId: line.productId,
          productName: line.productName,
          slug: line.slug,
          format: line.format,
          category: line.category,
          quantity: line.quantity,
        })),
      });

      if (result.ok) {
        setReference(result.referenceCode ?? null);
        clearSelection();
      } else {
        setFormError(result.formError ?? t('formError'));
      }
    });
  }

  const whatsappFollowUp = reference
    ? `${companyInfo.whatsappHref}?text=${encodeURIComponent(
        t('whatsappFollowUp', { ref: reference }),
      )}`
    : companyInfo.whatsappHref;

  return (
    <div className="qm" onClick={onClose}>
      <div
        className="qm__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qm-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="qm__head">
          <div>
            <span className="eyebrow">{t('eyebrow')}</span>
            <h2 id="qm-title" className="qm__title">
              {reference
                ? t('sentTitle')
                : step === 'list'
                  ? t('selectionTitle')
                  : t('contactTitle')}
            </h2>
          </div>
          <button className="qm__close" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </header>

        {reference ? (
          <div className="qm__body">
            <div className="qm__empty">
              <span
                className="qm__empty-icon"
                style={{ background: 'var(--prodet-green-tint)', color: 'var(--prodet-green)' }}
              >
                <Check size={26} />
              </span>
              <p>{t('successBody', { ref: reference ?? '' })}</p>
              <a
                href={whatsappFollowUp}
                target="_blank"
                rel="noopener noreferrer"
                className="pds-btn pds-btn--primary pds-btn--md"
              >
                {t('whatsappCta')}
              </a>
              <Button variant="outline" onClick={onClose}>
                {t('close')}
              </Button>
            </div>
          </div>
        ) : step === 'list' ? (
          <>
            {products.length > 0 ? (
              <div className="qm__search">
                <ProductQuickSearch products={products} embedded className="qm__search-field" />
              </div>
            ) : null}
            <div className="qm__body">
              {lines.length === 0 ? (
                <div className="qm__empty">
                  <span className="qm__empty-icon">
                    <FileText size={26} />
                  </span>
                  <p>{t('empty')}</p>
                  {products.length > 0 ? <p className="qm__empty-hint">{t('emptyHint')}</p> : null}
                  <button
                    type="button"
                    className="pds-btn pds-btn--primary pds-btn--md"
                    onClick={() => {
                      onClose();
                      requestBrowseCatalogue();
                    }}
                  >
                    {t('browseCatalogue')}
                  </button>
                </div>
              ) : (
                <>
                  <div className="qm__actions-top">
                    <button type="button" className="qm__clear" onClick={clearSelection}>
                      <Trash2 size={14} /> {t('clearList')}
                    </button>
                  </div>
                  <div className="qm__lines">
                    {lines.map((line) => (
                      <div className="qm__line" key={line.productId}>
                        <div className="qm__line-thumb">
                          {line.imageUrl ? (
                            /\.(png|jpe?g|webp|avif)$/i.test(line.imageUrl) ? (
                              <Image
                                src={line.imageUrl}
                                alt=""
                                width={48}
                                height={48}
                                sizes="48px"
                                style={{
                                  width: 'auto',
                                  height: 'auto',
                                  maxWidth: '80%',
                                  maxHeight: '80%',
                                  objectFit: 'contain',
                                }}
                              />
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={line.imageUrl} alt="" />
                            )
                          ) : (
                            <span>{line.productName.slice(0, 2).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="qm__line-info">
                          <strong>{line.productName}</strong>
                          {line.format ? <span>{line.format}</span> : null}
                        </div>
                        <div className="qm__line-qty">
                          <QuantityControl
                            className="pds-qty--compact"
                            value={line.quantity}
                            onChange={(n) =>
                              setProductQuantity(
                                { productId: line.productId, productName: line.productName },
                                n,
                              )
                            }
                          />
                        </div>
                        {/* Always rendered, not only above qty 1: the stepper's
                        trash only appears at qty 1, so removing a line with a
                        large quantity otherwise meant clicking − that many
                        times. Keeping it permanent also stops the row from
                        reflowing while the quantity is being stepped down. */}
                        <button
                          type="button"
                          className="qm__line-remove"
                          onClick={() => removeProduct(line.productId)}
                          aria-label={t('removeLine', { product: line.productName })}
                          title={t('removeLine', { product: line.productName })}
                        >
                          <X size={16} aria-hidden />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        ) : (
          <div className="qm__body">
            <div className="qm__form">
              <Input
                label={t('fields.company')}
                placeholder={t('placeholders.company')}
                required
                autoComplete="organization"
                value={form.company}
                onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
              />
              <p className="qm__contact-hint">{t('contactHint')}</p>
              <Input
                label={t('fields.phone')}
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder={t('placeholders.phone')}
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
              <Input
                label={t('fields.email')}
                type="email"
                placeholder={t('placeholders.email')}
                autoComplete="email"
                inputMode="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
              <Select
                label={t('fields.sector')}
                placeholder={t('placeholders.sector')}
                options={sectorOptions}
                value={form.sectorId}
                onChange={(e) => setForm((f) => ({ ...f, sectorId: e.target.value }))}
              />
            </div>
            {formError ? (
              <p className="qm__reassure" role="alert" style={{ color: 'var(--color-danger)' }}>
                {formError}
              </p>
            ) : (
              <p className="qm__reassure">
                <Shield size={15} /> {t('reassure')}
              </p>
            )}
            <HoneypotField
              id="devis-website"
              value={form.website}
              onChange={(v) => setForm((f) => ({ ...f, website: v }))}
            />
          </div>
        )}

        {!reference ? (
          <footer className="qm__foot">
            <span className="qm__total">
              {total > 0 ? t('summary', { refs: lines.length, units: total }) : t('noProducts')}
            </span>
            {step === 'list' ? (
              <Button
                variant="primary"
                size="lg"
                disabled={lines.length === 0}
                onClick={() => setStep('form')}
                iconRight={<ArrowRight size={18} />}
              >
                {t('continue')}
              </Button>
            ) : (
              <div className="qm__foot-actions">
                <Button
                  variant="ghost"
                  onClick={() => setStep('list')}
                  iconLeft={<ChevronLeft size={16} />}
                >
                  {t('back')}
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  disabled={isPending}
                  onClick={submit}
                  iconRight={<Check size={18} />}
                >
                  {isPending ? t('submitting') : t('submit')}
                </Button>
              </div>
            )}
          </footer>
        ) : null}
      </div>
    </div>
  );
}
