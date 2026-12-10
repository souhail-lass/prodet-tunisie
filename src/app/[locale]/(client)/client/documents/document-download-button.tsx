'use client';

import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getCustomerDocumentSignedUrlAction } from '@/features/client-portal/documents/actions';

export function DocumentDownloadButton({ documentId }: { documentId: string }) {
  const t = useTranslations('portal.documents');
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      const result = await getCustomerDocumentSignedUrlAction({ documentId }).catch(() => null);
      if (!result?.ok) {
        setError(t('downloadFailed'));
        return;
      }
      // Signed URLs return an attachment; same-tab navigation also works with popups blocked.
      window.location.assign(result.url);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <Button type="button" variant="outline" size="xs" onClick={handleClick} disabled={isPending}>
        {isPending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
        ) : (
          <Download className="h-3.5 w-3.5" aria-hidden />
        )}
        {t('download')}
      </Button>
      {error ? <span className="text-destructive text-[11px]">{error}</span> : null}
    </div>
  );
}
