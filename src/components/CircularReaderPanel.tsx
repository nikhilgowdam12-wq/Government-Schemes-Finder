import { useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Link2,
  Loader2,
} from 'lucide-react';
import type { Scheme, SchemeNotification } from '../types/scheme.ts';
import type { UiDictionary } from '../utils/i18n.ts';
import { sanitizeCitizenErrorMessage } from '../utils/otpValidation.ts';

interface CircularReaderPanelProps {
  adminToken: string;
  onCircularIngested: (
    ingestedScheme: Scheme,
    updatedSchemes: Scheme[],
    source: 'supabase' | 'fallback',
    matchedNotifications?: SchemeNotification[],
  ) => void;
  onUnauthorized: () => void;
  t: UiDictionary;
}

export function CircularReaderPanel({
  adminToken,
  onCircularIngested,
  onUnauthorized,
  t,
}: CircularReaderPanelProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [circularUrl, setCircularUrl] = useState('');
  const [ingesting, setIngesting] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);
  const [ingestSuccess, setIngestSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePdfIngest = async () => {
    if (!selectedFile) {
      setIngestError('Please select a PDF circular file first.');
      return;
    }
    setIngesting(true);
    setIngestError(null);
    setIngestSuccess(null);

    try {
      const formData = new FormData();
      formData.append('circularPdf', selectedFile);

      const res = await fetch('/api/ingest', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
        body: formData,
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to parse PDF circular.');
      }

      onCircularIngested(
        data.scheme,
        data.schemes,
        data.source,
        data.matchedNotifications,
      );
      const rawDispatchStatus = data.dispatchSummary?.statusMessage;
      const dispatchNote = rawDispatchStatus
        ? ` · ${sanitizeCitizenErrorMessage(
            rawDispatchStatus,
            `Dispatched ${data.scheme.name} alerts to matching subscribers.`,
          )}`
        : '';
      setIngestSuccess(
        `${t.readerSuccessPrefix} ${data.scheme.name} (${data.scheme.criteria.length} criteria, stored in ${data.savedTo})${data.warning ? ` — ${data.warning}` : ''}${dispatchNote}`,
      );
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setIngestError(
        err instanceof Error ? err.message : 'PDF ingestion failed.',
      );
    } finally {
      setIngesting(false);
    }
  };

  const handleUrlIngest = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = circularUrl.trim();
    if (!trimmed) {
      setIngestError('Please paste an official government circular URL.');
      return;
    }

    setIngesting(true);
    setIngestError(null);
    setIngestSuccess(null);

    try {
      const res = await fetch('/api/ingest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ circularUrl: trimmed }),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to fetch circular URL.');
      }

      onCircularIngested(
        data.scheme,
        data.schemes,
        data.source,
        data.matchedNotifications,
      );
      const rawDispatchStatus = data.dispatchSummary?.statusMessage;
      const dispatchNote = rawDispatchStatus
        ? ` · ${sanitizeCitizenErrorMessage(
            rawDispatchStatus,
            `Dispatched ${data.scheme.name} alerts to matching subscribers.`,
          )}`
        : '';
      setIngestSuccess(
        `${t.readerSuccessPrefix} ${data.scheme.name} (${data.scheme.criteria.length} criteria, stored in ${data.savedTo})${data.warning ? ` — ${data.warning}` : ''}${dispatchNote}`,
      );
      setCircularUrl('');
    } catch (err) {
      setIngestError(
        err instanceof Error ? err.message : 'URL ingestion failed.',
      );
    } finally {
      setIngesting(false);
    }
  };

  return (
    <section
      id="admin-circular-reader"
      className="rounded-xl border border-[#DFD8CA] bg-white p-6 sm:p-8"
    >
      <div className="mb-5">
        <h2 className="font-display text-xl font-semibold text-[#1C1917]">
          {t.readerTitle}
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#57534E]">
          {t.readerSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* PDF Upload */}
        <div className="rounded-lg border border-[#E5E0D8] bg-[#FBF9F5] p-4">
          <label
            htmlFor="admin-circular-pdf-input"
            className="mb-1.5 block text-xs font-semibold text-[#44403C]"
          >
            {t.readerUploadLabel}
          </label>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              ref={fileInputRef}
              id="admin-circular-pdf-input"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] ?? null);
                setIngestError(null);
              }}
              className="block w-full text-xs text-[#57534E] file:mr-3 file:rounded-md file:border file:border-[#D6CEBE] file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#1C1917] hover:file:bg-[#F3EFE8]"
            />
            <button
              type="button"
              onClick={handlePdfIngest}
              disabled={ingesting || !selectedFile}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#292524] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.readerIngestPdfBtn}</span>
            </button>
          </div>
          <p className="mt-2 text-xs text-[#78716C]">{t.readerUploadHint}</p>
        </div>

        {/* Circular URL Fetch */}
        <form
          onSubmit={handleUrlIngest}
          className="rounded-lg border border-[#E5E0D8] bg-[#FBF9F5] p-4"
        >
          <label
            htmlFor="admin-circular-url-input"
            className="mb-1.5 block text-xs font-semibold text-[#44403C]"
          >
            {t.readerUrlLabel}
          </label>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              id="admin-circular-url-input"
              type="url"
              value={circularUrl}
              onChange={(e) => {
                setCircularUrl(e.target.value);
                setIngestError(null);
              }}
              placeholder={t.readerUrlPlaceholder}
              className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={ingesting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#172554] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.readerIngestUrlBtn}</span>
            </button>
          </div>
        </form>
      </div>

      {ingesting && (
        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-[#1E3A8A]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{t.readerLoading}</span>
        </div>
      )}

      {ingestError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{ingestError}</span>
        </div>
      )}

      {ingestSuccess && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#14532D]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{ingestSuccess}</span>
        </div>
      )}
    </section>
  );
}
