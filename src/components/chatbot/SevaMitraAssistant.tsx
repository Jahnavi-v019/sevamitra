"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  ExternalLink,
  MessageSquare,
  Minus,
  RotateCcw,
  Send,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  matchAssistantIntent,
  type ChatIntentId,
} from "@/lib/chatbot/assistantEngine";
import { useTranslation } from "@/lib/i18n/LanguageContext";

type ChatMessage = {
  id: string;
  sender: "assistant" | "user";
  intentId?: ChatIntentId;
  userText?: string;
  userLabel?: string;
  showSuggestions?: boolean;
  showMainTopics?: boolean;
};

const SENSITIVE_PATTERN =
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b|\b[A-Z]{5}\d{4}[A-Z]\b/i;

export function SevaMitraAssistant() {
  const { locale, setLocale, t } = useTranslation();
  const c = t.chatbot;

  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-0",
      sender: "assistant",
      intentId: "welcome",
      showSuggestions: true,
    },
  ]);

  const msgCounterRef = useRef(1);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ block: "end" });
    }
  }, [messages, isOpen]);

  const nextId = (prefix: string) => {
    msgCounterRef.current += 1;
    return `${prefix}-${msgCounterRef.current}`;
  };

  const handleIntentSelection = (
    intentId: ChatIntentId,
    displayLabel: string
  ) => {
    setInputError(null);
    setMessages((prev) => [
      ...prev,
      {
        id: nextId("usr"),
        sender: "user",
        userLabel: displayLabel,
      },
      {
        id: nextId("ast"),
        sender: "assistant",
        intentId,
        showMainTopics: true,
      },
    ]);
  };

  const handleShowMainTopics = () => {
    setInputError(null);
    setMessages((prev) => [
      ...prev,
      {
        id: nextId("ast"),
        sender: "assistant",
        intentId: "welcome",
        showSuggestions: true,
        showMainTopics: true,
      },
    ]);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();

    if (!trimmed) {
      setInputError(c.emptyInputError);
      return;
    }

    if (trimmed.length > 300) {
      setInputError(c.tooLongError);
      return;
    }

    setInputError(null);
    setInputValue("");

    const matchedIntent = matchAssistantIntent(trimmed);
    const containsSensitiveNumber = SENSITIVE_PATTERN.test(trimmed);

    setMessages((prev) => [
      ...prev,
      {
        id: nextId("usr"),
        sender: "user",
        userText: containsSensitiveNumber
          ? "[Redacted sensitive number]"
          : trimmed,
      },
      {
        id: nextId("ast"),
        sender: "assistant",
        intentId: matchedIntent,
        showMainTopics: true,
        showSuggestions: matchedIntent === "fallback",
      },
    ]);
  };

  const handleInternalLinkClick = () => {
    if (typeof window !== "undefined" && window.innerWidth < 640) {
      setIsOpen(false);
    }
  };

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={c.buttonAriaLabel}
          className="inline-flex items-center gap-2 rounded-md border border-[#0F3022] bg-[#16422F] px-4 py-2.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#0F3022] cursor-pointer"
        >
          <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{c.buttonLabel}</span>
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label={c.title}
      className="fixed inset-x-3 bottom-3 z-40 flex h-[78dvh] max-h-[36rem] flex-col overflow-hidden rounded-md border border-[#CFC8B8] bg-[#FAF8F4] shadow-xl sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[25rem]"
    >
      {/* Terracotta + Forest Green Top Accent Header */}
      <header className="border-b border-[#0F3022] bg-[#16422F] text-white">
        <div className="flex h-1 w-full">
          <span className="w-3/4 bg-[#16422F]" />
          <span className="w-1/4 bg-[#8C4A27]" />
        </div>
        <div className="flex items-start justify-between gap-2 px-4 py-3">
          <div className="min-w-0">
            <h2 className="text-sm font-bold leading-snug text-white">
              {c.title}
            </h2>
            <p className="text-[11px] text-[#E8F0EC]">{c.subtitle}</p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* Chatbot Language Toggle */}
            <div
              className="inline-flex items-center rounded border border-white/25 bg-[#0F3022] p-0.5 text-[11px] font-semibold"
              role="group"
              aria-label={t.common.languageLabel}
            >
              <button
                type="button"
                onClick={() => setLocale("en")}
                aria-pressed={locale === "en"}
                className={`rounded px-1.5 py-0.5 cursor-pointer ${
                  locale === "en"
                    ? "bg-white text-[#16422F]"
                    : "text-[#E8F0EC] hover:text-white"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("kn")}
                aria-pressed={locale === "kn"}
                className={`rounded px-1.5 py-0.5 cursor-pointer ${
                  locale === "kn"
                    ? "bg-white text-[#16422F]"
                    : "text-[#E8F0EC] hover:text-white"
                }`}
              >
                ಕನ್ನಡ
              </button>
            </div>

            <button
              type="button"
              onClick={handleShowMainTopics}
              aria-label={c.resetAriaLabel}
              title={c.resetButton}
              className="rounded p-1.5 text-[#E8F0EC] hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={c.closeAriaLabel}
              className="rounded p-1.5 text-[#E8F0EC] hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Minus className="h-4 w-4 sm:hidden" aria-hidden="true" />
              <X className="hidden h-4 w-4 sm:block" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Privacy Notice Strip */}
      <div className="flex items-start gap-2 border-b border-[#DED8CC] bg-[#F2EFE8] px-3.5 py-2 text-[11px] leading-snug text-[#4F544E]">
        <ShieldAlert
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8C4A27]"
          aria-hidden="true"
        />
        <span>{c.privacyBanner}</span>
      </div>

      {/* Scrollable Conversation Area */}
      <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3.5">
        {messages.map((msg) => {
          if (msg.sender === "user") {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-md bg-[#16422F] px-3.5 py-2 text-xs leading-relaxed text-white">
                  {msg.userLabel ?? msg.userText}
                </div>
              </div>
            );
          }

          const intentKey = msg.intentId ?? "welcome";
          const intentEntry = c.intents[intentKey];

          return (
            <div key={msg.id} className="space-y-2.5">
              <div className="rounded-md border border-[#DED8CC] bg-white p-3.5">
                <p className="text-xs leading-relaxed text-[#1A1D1B] sm:text-[13px]">
                  {intentEntry.answer}
                </p>

                {intentEntry.links.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#DED8CC] pt-2.5">
                    {intentEntry.links.map((item) =>
                      item.external ? (
                        <a
                          key={item.href + item.label}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-[#8C4A27]/40 bg-[#FBF4EF] px-2.5 py-1 text-[11px] font-bold text-[#703619] hover:bg-[#f4e5dc]"
                        >
                          <span>{item.label}</span>
                          <ExternalLink
                            className="h-3 w-3 shrink-0"
                            aria-hidden="true"
                          />
                        </a>
                      ) : (
                        <Link
                          key={item.href + item.label}
                          href={item.href}
                          onClick={handleInternalLinkClick}
                          className="inline-flex items-center gap-1 rounded border border-[#16422F] bg-[#E8F0EC] px-2.5 py-1 text-[11px] font-bold text-[#16422F] hover:bg-[#d8e7df]"
                        >
                          <span>{item.label}</span>
                          <ArrowUpRight
                            className="h-3 w-3 shrink-0"
                            aria-hidden="true"
                          />
                        </Link>
                      )
                    )}
                  </div>
                )}
              </div>

              {msg.showSuggestions && (
                <div className="rounded-md border border-[#DED8CC] bg-[#F2EFE8] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#4F544E]">
                    {c.suggestedHeading}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {c.quickSuggestions.map((s) => (
                      <button
                        key={s.intentId}
                        type="button"
                        onClick={() =>
                          handleIntentSelection(
                            s.intentId as ChatIntentId,
                            s.label
                          )
                        }
                        className="rounded border border-[#CFC8B8] bg-white px-2.5 py-1 text-left text-[11px] font-semibold text-[#16422F] transition-colors hover:border-[#16422F] hover:bg-[#E8F0EC] cursor-pointer"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {msg.showMainTopics && !msg.showSuggestions && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {c.mainTopics.map((topic) => (
                    <button
                      key={topic.intentId}
                      type="button"
                      onClick={() =>
                        handleIntentSelection(
                          topic.intentId as ChatIntentId,
                          topic.label
                        )
                      }
                      className="rounded border border-[#CFC8B8] bg-white px-2 py-1 text-[11px] font-medium text-[#4F544E] hover:border-[#16422F] hover:text-[#16422F] cursor-pointer"
                    >
                      {topic.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleShowMainTopics}
                    className="rounded border border-[#8C4A27]/40 bg-[#FBF4EF] px-2 py-1 text-[11px] font-semibold text-[#8C4A27] hover:bg-[#f4e5dc] cursor-pointer"
                  >
                    {c.backToTopics}
                  </button>
                </div>
              )}
            </div>
          );
        })}
        <div ref={scrollEndRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[#DED8CC] bg-white p-3"
      >
        {inputError && (
          <p
            role="alert"
            className="mb-2 text-[11px] font-medium text-[#991B1B]"
          >
            {inputError}
          </p>
        )}
        <div className="flex items-center gap-2">
          <label htmlFor="sevamitra-chat-input" className="sr-only">
            {c.inputLabel}
          </label>
          <input
            id="sevamitra-chat-input"
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              if (inputError) setInputError(null);
            }}
            placeholder={c.inputPlaceholder}
            className="min-w-0 flex-1 rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2 text-xs text-[#1A1D1B] placeholder:text-[#6E736C] focus:border-[#16422F] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#16422F] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0F3022] cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{c.sendButton}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
