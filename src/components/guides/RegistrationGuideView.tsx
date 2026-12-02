"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckSquare,
  ExternalLink,
  FileDown,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Square,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";

export function RegistrationGuideView() {
  const { locale, t } = useTranslation();
  const g = t.guidePage;

  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleResetChecklist = () => {
    setCheckedIds([]);
  };

  return (
    <div className="bg-[#FAF8F4]">
      {/* Page Header */}
      <section className="border-b border-[#DED8CC] bg-[#F2EFE8]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
            {g.eyebrow}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#1A1D1B] sm:text-4xl">
            {g.title}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#4F544E] sm:text-base">
            {g.subtitle}
          </p>

          {/* Prominent Non-Government Notice */}
          <div className="mt-6 flex items-start gap-3 rounded-md border border-[#8C4A27] bg-[#FBF4EF] p-4 sm:p-5">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-[#8C4A27]"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-bold text-[#703619]">
                {g.nonGovTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#1A1D1B] sm:text-sm">
                {g.nonGovBody}
              </p>
            </div>
          </div>

          {/* Section Jump Links */}
          <nav
            aria-label={g.sectionsNavLabel}
            className="mt-6 flex flex-wrap gap-2 text-xs font-semibold"
          >
            <a
              href="#what-it-means"
              className="rounded-md border border-[#DED8CC] bg-white px-3 py-1.5 text-[#16422F] hover:border-[#16422F]"
            >
              {g.whatMeansTitle}
            </a>
            <a
              href="#eligibility"
              className="rounded-md border border-[#DED8CC] bg-white px-3 py-1.5 text-[#16422F] hover:border-[#16422F]"
            >
              {g.eligibilityTitle}
            </a>
            <a
              href="#official-process"
              className="rounded-md border border-[#DED8CC] bg-white px-3 py-1.5 text-[#16422F] hover:border-[#16422F]"
            >
              {g.findProcessTitle}
            </a>
            <a
              href="#step-by-step"
              className="rounded-md border border-[#DED8CC] bg-white px-3 py-1.5 text-[#16422F] hover:border-[#16422F]"
            >
              {g.stepsTitle}
            </a>
            <a
              href="#document-checklist"
              className="rounded-md border border-[#DED8CC] bg-white px-3 py-1.5 text-[#16422F] hover:border-[#16422F]"
            >
              {g.checklistTitle}
            </a>
            <a
              href="#official-links"
              className="rounded-md border border-[#16422F] bg-[#16422F] px-3 py-1.5 text-white hover:bg-[#0F3022]"
            >
              {g.officialLinksTitle}
            </a>
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {/* Section 1: What Street Vendor Registration Means */}
        <section id="what-it-means" className="scroll-mt-24">
          <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
            {g.whatMeansTitle}
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            <article className="rounded-md border border-[#DED8CC] bg-white p-5">
              <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#E8F0EC] px-2.5 py-1 text-[11px] font-bold text-[#16422F]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {g.verifiedLabel}
              </span>
              <p className="mt-3 text-sm leading-relaxed text-[#1A1D1B]">
                {g.whatMeansVerified}
              </p>
            </article>

            <article className="rounded-md border border-[#DED8CC] bg-white p-5">
              <span className="inline-flex items-center rounded-sm bg-[#F2EFE8] px-2.5 py-1 text-[11px] font-bold text-[#4F544E]">
                {g.guidanceLabel}
              </span>
              <p className="mt-3 text-sm leading-relaxed text-[#1A1D1B]">
                {g.whatMeansGuidance}
              </p>
            </article>
          </div>
        </section>

        {/* Section 2: Who May Be Eligible */}
        <section id="eligibility" className="scroll-mt-24">
          <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
            {g.eligibilityTitle}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4F544E]">
            {g.eligibilityNote}
          </p>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            {g.eligibilityCards.map((card) => (
              <article
                key={card.title}
                className="flex flex-col rounded-md border border-[#DED8CC] bg-white p-5"
              >
                <span
                  className={`self-start rounded-sm px-2.5 py-1 text-[11px] font-bold ${
                    card.badge === "verified"
                      ? "bg-[#E8F0EC] text-[#16422F]"
                      : "bg-[#F2EFE8] text-[#4F544E]"
                  }`}
                >
                  {card.badge === "verified"
                    ? g.verifiedLabel
                    : g.guidanceLabel}
                </span>
                <h3 className="mt-3 text-base font-bold text-[#16422F]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4F544E]">
                  {card.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Section 3: How to Find the Official Registration Process */}
        <section id="official-process" className="scroll-mt-24">
          <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
            {g.findProcessTitle}
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            {g.findProcessCards.map((item) => (
              <article
                key={item.title}
                className="rounded-md border border-[#DED8CC] bg-white p-5"
              >
                <Building2
                  className="h-5 w-5 text-[#8C4A27]"
                  aria-hidden="true"
                />
                <h3 className="mt-3 text-base font-bold text-[#1A1D1B]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4F544E]">
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Section 4: Simple Step-by-Step Guide */}
        <section
          id="step-by-step"
          className="scroll-mt-24 rounded-md border border-[#DED8CC] bg-white p-6 sm:p-8"
        >
          <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
            {g.stepsTitle}
          </h2>
          <p className="mt-2 text-sm text-[#4F544E]">{g.stepsSubtitle}</p>

          <ol className="mt-6 divide-y divide-[#DED8CC]">
            {g.steps.map((step, idx) => (
              <li key={step.title} className="flex gap-4 py-4">
                <span className="shrink-0 font-mono text-base font-bold text-[#16422F]">
                  0{idx + 1}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#1A1D1B] sm:text-base">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#4F544E]">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Section 5: Interactive Document Preparation Checklist (Client-only, Zero Collection) */}
        <section
          id="document-checklist"
          className="scroll-mt-24 rounded-md border border-[#DED8CC] bg-white p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
                {g.checklistTitle}
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[#4F544E]">
                {g.checklistSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-sm bg-[#E8F0EC] px-3 py-1 font-mono text-xs font-bold text-[#16422F]">
                {checkedIds.length} / {g.checklistItems.length}{" "}
                {g.checklistPrepared}
              </span>
              {checkedIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetChecklist}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-1 text-xs font-semibold text-[#1A1D1B] hover:border-[#16422F] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{g.checklistReset}</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 rounded-md border border-[#B7D4C3] bg-[#E8F0EC] px-4 py-3 text-xs font-medium leading-relaxed text-[#16422F]">
            {g.checklistPrivacyNote}
          </div>

          <ul className="mt-5 divide-y divide-[#DED8CC]">
            {g.checklistItems.map((item) => {
              const isChecked = checkedIds.includes(item.id);
              return (
                <li key={item.id} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-pressed={isChecked}
                    className="flex w-full items-start gap-3.5 text-left cursor-pointer"
                  >
                    <span className="mt-0.5 shrink-0 text-[#16422F]">
                      {isChecked ? (
                        <CheckSquare className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Square className="h-5 w-5 text-[#4F544E]" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-bold ${
                            isChecked
                              ? "text-[#16422F] line-through"
                              : "text-[#1A1D1B]"
                          }`}
                        >
                          {item.title}
                        </span>
                        <span
                          className={`rounded-sm px-2 py-0.5 text-[10px] font-bold ${
                            item.badge === "verified"
                              ? "bg-[#E8F0EC] text-[#16422F]"
                              : "bg-[#F2EFE8] text-[#4F544E]"
                          }`}
                        >
                          {item.badge === "verified"
                            ? g.verifiedLabel
                            : g.guidanceLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#4F544E]">
                        {item.detail}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Section 6: Verified Official Government Websites */}
        <section id="official-links" className="scroll-mt-24">
          <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
            {g.officialLinksTitle}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4F544E]">
            {g.officialLinksSubtitle}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {g.links.map((portal) => {
              const targetUrl = locale === "kn" ? portal.urlKn : portal.urlEn;
              return (
                <article
                  key={portal.id}
                  className="flex flex-col justify-between rounded-md border border-[#DED8CC] bg-white p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C4A27]">
                        {portal.authority}
                      </span>
                      <span className="rounded-sm bg-[#F2EFE8] px-2 py-0.5 text-[11px] font-semibold text-[#4F544E]">
                        {g.externalBadge}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-base font-bold text-[#16422F]">
                      {portal.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4F544E]">
                      {portal.description}
                    </p>
                    <p className="mt-2 break-all font-mono text-xs text-[#4F544E]">
                      {targetUrl}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#DED8CC]">
                    <a
                      href={targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-md border border-[#16422F] bg-[#E8F0EC] px-4 py-2 text-xs font-bold text-[#16422F] transition-colors hover:bg-[#d8e7df]"
                    >
                      <span>{g.visitPortal}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Cross-link CTA */}
        <section className="rounded-md border border-[#DED8CC] bg-[#16422F] p-6 text-white sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold text-white">
                {g.nextStepTitle}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#E8F0EC]">
                {g.nextStepBody}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href="/guides/official-registration-steps-en-kn.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-white/30 bg-[#1B4D37] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#225d43]"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                <span>{g.downloadGuidePdfButton}</span>
              </a>

              <Link
                href="/learning"
                className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-xs font-bold text-[#16422F] hover:bg-[#FAF8F4]"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>{g.openLearningButton}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
