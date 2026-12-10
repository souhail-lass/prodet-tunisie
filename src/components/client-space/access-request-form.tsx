'use client';

import { AlertCircle, Check, MailCheck, Send } from 'lucide-react';
import {
  cloneElement,
  isValidElement,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useId, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { sectors } from '@/data/sectors';
import { submitClientAccessRequest } from '@/features/client-access/actions';
import { cn } from '@/lib/utils';
import { HoneypotField } from '@/components/site/honeypot-field';
import { companyInfo } from '@/data/company';

type AccessRequestFormState = {
  fullName: string;
  company: string;
  vatNumber: string;
  sectorId: string;
  phone: string;
  email: string;
  address: string;
  message: string;
  /** Spam honeypot — stays empty for real users. */
  website: string;
};

type FormStatus =
  | { type: 'idle' }
  | { type: 'error'; message: string }
  | { type: 'saved'; message: string };

const initialFormState: AccessRequestFormState = {
  fullName: '',
  company: '',
  vatNumber: '',
  sectorId: '',
  phone: '',
  email: '',
  address: '',
  website: '',
  message: '',
};

export function AccessRequestForm() {
  const [formState, setFormState] = useState<AccessRequestFormState>(initialFormState);
  const [status, setStatus] = useState<FormStatus>({ type: 'idle' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedSectorLabel = useMemo(() => {
    return sectors.find((sector) => sector.id === formState.sectorId)?.label ?? 'Non précisé';
  }, [formState.sectorId]);

  function updateField(field: keyof AccessRequestFormState, value: string) {
    setFormState((current) => ({ ...current, [field]: value }));
    setStatus({ type: 'idle' });
  }

  async function submitAccessRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationMessage = validateForm(formState);
    if (validationMessage) {
      setStatus({ type: 'error', message: validationMessage });
      return;
    }

    setIsSubmitting(true);
    const result = await submitClientAccessRequest({
      name: formState.fullName,
      companyName: formState.company,
      vatNumber: formState.vatNumber,
      sector: selectedSectorLabel,
      phone: formState.phone,
      email: formState.email,
      addressLine: formState.address,
      // Champs retirés du formulaire mais toujours exigés par le schéma :
      // on envoie une valeur neutre plutôt que d'imposer la saisie au client.
      cityOrZone: '—',
      postalCode: '—',
      needType: '—',
      message: formState.message,
      website: formState.website,
    });
    setIsSubmitting(false);

    if (!result.ok) {
      setStatus({
        type: 'error',
        message: result.formError ?? "Impossible d'enregistrer la demande.",
      });
      return;
    }

    setFormState(initialFormState);
    setStatus({
      type: 'saved',
      message:
        "Demande enregistrée. Prodet vérifiera vos informations avant l'ouverture de l'accès client.",
    });
  }

  // Demande envoyée : on remplace entièrement le formulaire. Laisser les champs
  // remplis sous un bandeau vert invite à re-soumettre — ici il n'y a plus rien
  // à faire, juste attendre le rappel de l'équipe.
  if (status.type === 'saved') {
    return (
      <div className="border-border rounded-sm border bg-white px-6 py-14 shadow-[0_18px_50px_-44px_rgba(8,41,78,0.45)] md:px-10 md:py-16">
        <div className="mx-auto flex max-w-sm flex-col items-center text-center">
          <span className="bg-support/10 text-support flex h-12 w-12 items-center justify-center rounded-full">
            <Check className="h-6 w-6" aria-hidden strokeWidth={2.5} />
          </span>
          <h2 className="font-display text-prodet-text mt-6 text-2xl leading-tight font-bold">
            Demande envoyée
          </h2>
          <p className="text-muted-foreground mt-3 text-sm leading-6">
            Notre équipe vérifie vos informations et vous recontacte sous 24&nbsp;heures ouvrées.
          </p>
          <a
            href={companyInfo.emailHref}
            className="border-border text-primary mt-8 border-t pt-6 text-sm font-semibold"
          >
            {companyInfo.email}
          </a>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={submitAccessRequest}
      className="border-border rounded-sm border bg-white p-5 shadow-[0_18px_50px_-44px_rgba(8,41,78,0.45)] md:p-6"
    >
      <div className="border-border border-b pb-4">
        <p className="eyebrow-label">Demande d&apos;accès</p>
        <h2 className="font-display text-prodet-text mt-2 text-2xl leading-tight font-bold">
          Informations professionnelles
        </h2>
        <p className="text-muted-foreground mt-1 text-sm leading-6">
          Prodet vérifie la demande avant ouverture.
        </p>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <FormField label="Nom / Prénom" required>
          <Input
            value={formState.fullName}
            onChange={(event) => updateField('fullName', event.target.value)}
            autoComplete="name"
          />
        </FormField>
        <FormField label="Société / Établissement" required>
          <Input
            value={formState.company}
            onChange={(event) => updateField('company', event.target.value)}
            autoComplete="organization"
          />
        </FormField>
        <FormField label="Matricule fiscal" required>
          <Input
            value={formState.vatNumber}
            onChange={(event) => updateField('vatNumber', event.target.value)}
            placeholder="Ex : 1234567/A/M/000"
          />
        </FormField>
        <FormField label="Secteur d'activité" required inputId="access-sector">
          <Select
            value={formState.sectorId}
            onValueChange={(value) => updateField('sectorId', value)}
          >
            <SelectTrigger id="access-sector" aria-required>
              <SelectValue placeholder="Choisir un secteur" />
            </SelectTrigger>
            <SelectContent>
              {sectors.map((sector) => (
                <SelectItem key={sector.id} value={sector.id}>
                  {sector.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="Téléphone" required>
          <Input
            type="tel"
            value={formState.phone}
            onChange={(event) => updateField('phone', event.target.value)}
            autoComplete="tel"
          />
        </FormField>
        <FormField label="Email" required>
          <Input
            type="email"
            value={formState.email}
            onChange={(event) => updateField('email', event.target.value)}
            autoComplete="email"
          />
        </FormField>
        <FormField label="Adresse" required className="md:col-span-2">
          <Input
            value={formState.address}
            onChange={(event) => updateField('address', event.target.value)}
            autoComplete="street-address"
            placeholder="Rue, numéro, zone industrielle…"
          />
        </FormField>
        <FormField label="Message" className="md:col-span-2">
          <Textarea
            rows={5}
            value={formState.message}
            onChange={(event) => updateField('message', event.target.value)}
            placeholder="Décrivez les produits recherchés, les formats, les volumes ou le nombre de sites à approvisionner."
          />
        </FormField>
      </div>

      <HoneypotField value={formState.website} onChange={(v) => updateField('website', v)} />

      <div className="mt-6">
        <Button
          type="submit"
          variant="quote"
          size="xl"
          className="w-full md:w-auto"
          disabled={isSubmitting}
        >
          <Send className="h-4 w-4" aria-hidden />
          {isSubmitting ? 'Enregistrement...' : 'Envoyer la demande'}
        </Button>

        {status.type !== 'idle' ? (
          <p
            className={cn(
              'mt-4 flex items-start gap-2 rounded-sm px-3 py-2 text-sm leading-6',
              status.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-support/10 text-support',
            )}
          >
            {status.type === 'error' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            ) : (
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            )}
            {status.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}

function FormField({
  label,
  required,
  className,
  children,
  inputId,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
  /** When the control cannot receive a cloned id (e.g. Radix Select). */
  inputId?: string;
}) {
  const generatedId = useId();
  const id = inputId ?? generatedId;
  const control =
    !inputId && isValidElement(children)
      ? cloneElement(
          children as ReactElement<{ id?: string; required?: boolean }>,
          {
            id,
            required: required || undefined,
            'aria-required': required || undefined,
          } as never,
        )
      : children;

  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={id}>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {control}
    </div>
  );
}

function validateForm(formState: AccessRequestFormState): string | null {
  const requiredFields: Array<keyof AccessRequestFormState> = [
    'fullName',
    'company',
    'vatNumber',
    'sectorId',
    'phone',
    'email',
    'address',
  ];

  const missingField = requiredFields.some((field) => !formState[field].trim());
  if (missingField) return 'Complétez les champs obligatoires avant de préparer la demande.';

  if (!formState.email.includes('@')) return "L'adresse email n'est pas valide.";

  return null;
}
