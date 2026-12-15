import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  MessageSquare,
  Send,
} from 'lucide-react';
import type { ChatMessage, Language } from '../types/scheme.ts';
import { localizeDivisionName, type UiDictionary } from '../utils/i18n.ts';
import { isSafePublicHttpUrl } from '../utils/circularParser.ts';

interface SchemeRagChatProps {
  language: Language;
  t: UiDictionary;
}

export function SchemeRagChat({ language, t }: SchemeRagChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language,
          history: nextMessages.slice(-6).map((m) => ({
            role: m.role === 'user' ? 'user' : 'model',
            text: m.text,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || t.chatErrorFallback);
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.answer,
        citations: Array.isArray(data.citations) ? data.citations : [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.chatErrorFallback);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <div
      id="scheme-chat"
      data-testid="rag-chat-panel"
      className="mt-8 rounded-xl border border-[#DFD8CA] bg-white p-6 sm:p-8"
    >
      <div className="mb-5 flex flex-col gap-1.5">
        <div className="flex items-center gap-2 text-[#1E3A8A]">
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          <h3 className="font-display text-xl font-semibold text-[#1C1917]">
            {t.chatTitle}
          </h3>
        </div>
        <p className="max-w-3xl text-sm leading-relaxed text-[#57534E]">
          {t.chatSubtitle}
        </p>
      </div>

      {/* Example Quick Prompts */}
      <div className="mb-4 flex flex-wrap gap-2">
        {t.chatExamplePrompts.map((promptText, idx) => (
          <button
            key={idx}
            type="button"
            disabled={loading}
            onClick={() => void sendQuestion(promptText)}
            className="rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-left text-xs font-medium text-[#44403C] transition-colors hover:border-[#1E3A8A] hover:text-[#1C1917] disabled:opacity-50"
          >
            {promptText}
          </button>
        ))}
      </div>

      {/* Conversation History */}
      <div
        aria-live="polite"
        className="mb-4 max-h-96 space-y-4 overflow-y-auto rounded-lg border border-[#E5E0D8] bg-[#FBF9F5] p-4"
      >
        {messages.length === 0 ? (
          <p className="text-xs leading-relaxed text-[#78716C]">
            {t.chatWelcome}
          </p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              data-testid={`chat-msg-${msg.role}`}
              className={
                msg.role === 'user'
                  ? 'ml-auto max-w-2xl rounded-lg border border-[#D6CEBE] bg-white p-3.5 text-sm text-[#1C1917]'
                  : 'mr-auto max-w-3xl rounded-lg border border-[#E5E0D8] bg-white p-4 text-sm text-[#1C1917]'
              }
            >
              <div className="whitespace-pre-line leading-relaxed">
                {msg.text}
              </div>

              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-3 border-t border-[#F0ECE4] pt-2.5">
                  <p className="mb-1.5 text-xs font-semibold text-[#57534E]">
                    {t.chatCitationsLabel}:
                  </p>
                  <ul className="space-y-1 text-xs text-[#44403C]">
                    {msg.citations.map((cit) => {
                      const safeUrl = isSafePublicHttpUrl(cit.official_url)
                        ? cit.official_url
                        : undefined;
                      const levelLabel = t.levelLabels[cit.level];
                      const domainLabel = localizeDivisionName(
                        cit.domain,
                        t.divisionLabels,
                      );

                      return (
                        <li
                          key={cit.id}
                          className="flex flex-wrap items-center gap-x-2 gap-y-0.5"
                        >
                          <span className="font-semibold text-[#1C1917]">
                            {cit.name}
                          </span>
                          <span className="text-[#78716C]">
                            ({levelLabel} · {domainLabel})
                          </span>
                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[#1E3A8A] hover:underline"
                            >
                              <span>{t.officialPortalCta}</span>
                              <ExternalLink
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-center gap-2 text-xs font-medium text-[#1E3A8A]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{t.chatThinking}</span>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Ask Form */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <label htmlFor="rag-chat-input" className="sr-only">
          {t.chatTitle}
        </label>
        <input
          id="rag-chat-input"
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setError(null);
          }}
          placeholder={t.chatPlaceholder}
          disabled={loading}
          className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#172554] disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{t.chatSendBtn}</span>
        </button>
      </form>
    </div>
  );
}
