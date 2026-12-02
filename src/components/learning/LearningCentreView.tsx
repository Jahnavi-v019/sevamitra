"use client";

import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  ExternalLink,
  FileDown,
  MessageCircle,
  PlayCircle,
  QrCode,
  Smartphone,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { LearningResourceRow } from "@/types/database";

interface LearningCentreViewProps {
  dbResources: LearningResourceRow[];
}

const MODULE_ICONS = [Smartphone, MessageCircle, QrCode, ClipboardList];

function isSafeResourceHref(url: string): boolean {
  return (
    url.startsWith("/") ||
    url.startsWith("https://") ||
    url.startsWith("http://")
  );
}

export function LearningCentreView({ dbResources }: LearningCentreViewProps) {
  const { locale, t } = useTranslation();
  const l = t.learningPage;

  return (
    <div className="bg-[#FAF8F4]">
      {/* Page Header */}
      <section className="border-b border-[#DED8CC] bg-[#F2EFE8]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
            {l.eyebrow}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#1A1D1B] sm:text-4xl">
            {l.title}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#4F544E] sm:text-base">
            {l.subtitle}
          </p>

          <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
            <a
              href="#digital-skills"
              className="rounded-md border border-[#DED8CC] bg-white px-3 py-1.5 text-[#16422F] hover:border-[#16422F]"
            >
              {l.modulesHeading}
            </a>
            <a
              href="#educational-pdfs"
              className="rounded-md border border-[#DED8CC] bg-white px-3 py-1.5 text-[#16422F] hover:border-[#16422F]"
            >
              {l.pdfsHeading}
            </a>
            <a
              href="#official-videos"
              className="rounded-md border border-[#DED8CC] bg-white px-3 py-1.5 text-[#16422F] hover:border-[#16422F]"
            >
              {l.videosHeading}
            </a>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {/* Core Digital Skills Modules */}
        <section id="digital-skills" className="scroll-mt-24">
          <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
            {l.modulesHeading}
          </h2>
          <p className="mt-1.5 text-sm text-[#4F544E]">{l.modulesSubtitle}</p>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {l.modules.map((mod, idx) => {
              const Icon = MODULE_ICONS[idx] ?? Smartphone;
              return (
                <article
                  key={mod.id}
                  className="rounded-md border border-[#DED8CC] bg-white p-6"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#E8F0EC] text-[#16422F]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C4A27]">
                        {mod.tag}
                      </p>
                      <h3 className="mt-0.5 font-display text-xl font-bold text-[#1A1D1B]">
                        {mod.title}
                      </h3>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#4F544E]">
                    {mod.summary}
                  </p>

                  <ul className="mt-4 divide-y divide-[#DED8CC] border-t border-[#DED8CC]">
                    {mod.tips.map((tip, tipIdx) => (
                      <li
                        key={tip}
                        className="flex gap-3 py-2.5 text-sm leading-relaxed text-[#1A1D1B]"
                      >
                        <span className="shrink-0 font-mono text-xs font-bold text-[#16422F] pt-0.5">
                          0{tipIdx + 1}
                        </span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        {/* Downloadable Bilingual PDFs */}
        <section id="educational-pdfs" className="scroll-mt-24">
          <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
            {l.pdfsHeading}
          </h2>
          <p className="mt-1.5 text-sm text-[#4F544E]">{l.pdfsSubtitle}</p>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {l.pdfList.map((pdf) => (
              <article
                key={pdf.id}
                className="flex flex-col justify-between rounded-md border border-[#DED8CC] bg-white p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-sm bg-[#E8F0EC] px-2.5 py-0.5 text-[11px] font-bold text-[#16422F]">
                      {l.typePdf}
                    </span>
                    <span className="rounded-sm bg-[#F2EFE8] px-2.5 py-0.5 text-[11px] font-semibold text-[#4F544E]">
                      {pdf.language}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[#1A1D1B]">
                    {pdf.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4F544E]">
                    {pdf.description}
                  </p>
                </div>

                <div className="mt-4 border-t border-[#DED8CC] pt-3">
                  <a
                    href={pdf.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-md bg-[#16422F] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0F3022]"
                  >
                    <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{l.openPdf}</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Verified Official Video Channels & Help Guides */}
        <section id="official-videos" className="scroll-mt-24">
          <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
            {l.videosHeading}
          </h2>
          <p className="mt-1.5 text-sm text-[#4F544E]">{l.videosSubtitle}</p>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {l.videoList.map((vid) => (
              <article
                key={vid.id}
                className="flex flex-col justify-between rounded-md border border-[#DED8CC] bg-white p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C4A27]">
                      {vid.source}
                    </span>
                    <span className="rounded-sm bg-[#F2EFE8] px-2 py-0.5 text-[11px] font-semibold text-[#4F544E]">
                      {l.externalLabel}
                    </span>
                  </div>

                  <h3 className="mt-2.5 flex items-start gap-2 text-base font-bold text-[#16422F]">
                    <PlayCircle
                      className="mt-0.5 h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{vid.title}</span>
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4F544E]">
                    {vid.description}
                  </p>
                </div>

                <div className="mt-4 border-t border-[#DED8CC] pt-3">
                  <a
                    href={vid.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-md border border-[#16422F] bg-[#E8F0EC] px-4 py-2 text-xs font-bold text-[#16422F] transition-colors hover:bg-[#d8e7df]"
                  >
                    <span>{l.openExternalResource}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Additional Admin-Managed Resources from public.learning_resources */}
        {dbResources.length > 0 && (
          <section id="additional-resources" className="scroll-mt-24">
            <h2 className="font-display text-2xl font-bold text-[#1A1D1B]">
              {l.dbResourcesHeading}
            </h2>
            <p className="mt-1.5 text-sm text-[#4F544E]">
              {l.dbResourcesSubtitle}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
              {dbResources.map((item) => {
                const title = locale === "kn" ? item.title_kn : item.title_en;
                const desc =
                  locale === "kn" ? item.description_kn : item.description_en;
                const langLabel =
                  item.language === "kn"
                    ? l.langKn
                    : item.language === "en"
                      ? l.langEn
                      : l.langBoth;
                const safeHref = isSafeResourceHref(item.resource_url)
                  ? item.resource_url
                  : "#";

                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-md border border-[#DED8CC] bg-white p-5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-sm bg-[#E8F0EC] px-2.5 py-0.5 text-[11px] font-bold text-[#16422F]">
                          {item.resource_type === "pdf"
                            ? l.typePdf
                            : l.typeVideo}
                        </span>
                        <span className="rounded-sm bg-[#F2EFE8] px-2.5 py-0.5 text-[11px] font-semibold text-[#4F544E]">
                          {langLabel}
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-bold text-[#1A1D1B]">
                        {title}
                      </h3>
                      {desc && (
                        <p className="mt-1.5 text-sm leading-relaxed text-[#4F544E]">
                          {desc}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 border-t border-[#DED8CC] pt-3">
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-md border border-[#16422F] bg-[#E8F0EC] px-4 py-2 text-xs font-bold text-[#16422F] hover:bg-[#d8e7df]"
                      >
                        <span>
                          {item.resource_type === "pdf"
                            ? l.openPdf
                            : l.openExternalResource}
                        </span>
                        <ExternalLink
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Cross-link CTA */}
        <section className="rounded-md border border-[#DED8CC] bg-[#16422F] p-6 text-white sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold text-white">
                {l.guideCtaTitle}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#E8F0EC]">
                {l.guideCtaBody}
              </p>
            </div>

            <Link
              href="/registration-guide"
              className="inline-flex shrink-0 items-center gap-2 rounded-md bg-white px-5 py-2.5 text-xs font-bold text-[#16422F] hover:bg-[#FAF8F4]"
            >
              <span>{l.openGuideButton}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
