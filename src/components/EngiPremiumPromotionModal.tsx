import React, { useEffect, useRef } from 'react';
import { CheckCircle2, ExternalLink, X } from 'lucide-react';
import {
  buildWhatsAppContactUrl,
  ENGI_PROMO_ACCESS_MESSAGE,
  ENGI_PROMO_DETAILS_MESSAGE,
  ENGI_PROMOTION_COPY,
} from '../config/socialAndPromo';
import { WhatsAppIcon } from './SocialIcons';

interface EngiPremiumPromotionModalProps {
  isOpen: boolean;
  onDismiss: () => void;
}

export function EngiPremiumPromotionModal({
  isOpen,
  onDismiss,
}: EngiPremiumPromotionModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onDismiss();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  const primaryWhatsAppUrl = buildWhatsAppContactUrl(ENGI_PROMO_ACCESS_MESSAGE);
  const secondaryWhatsAppUrl = buildWhatsAppContactUrl(ENGI_PROMO_DETAILS_MESSAGE);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 transition-opacity duration-200 motion-reduce:transition-none"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)' }}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onDismiss();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="engi-promo-heading"
        aria-describedby="engi-promo-description"
        className="relative w-full max-w-lg max-h-[94vh] overflow-y-auto bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl shadow-xl p-4 sm:p-7 space-y-3 sm:space-y-5 transition-all duration-200 motion-reduce:transition-none"
      >
        {/* Top Row: Eyebrow Label & Close Button */}
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs font-semibold tracking-wider text-[#2563EB]">
            {ENGI_PROMOTION_COPY.eyebrow}
          </span>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onDismiss}
            aria-label="Close Engi Premium promotion"
            className="p-1.5 sm:p-2 -mr-1.5 sm:-mr-2 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-[#2563EB] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Educational Illustration Banner */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:p-4 flex items-center gap-3 sm:gap-4">
          <div className="shrink-0" aria-hidden="true">
            <svg viewBox="0 0 96 72" className="w-16 h-12 sm:w-20 sm:h-16 block" fill="none">
              <rect x="2" y="4" width="92" height="64" rx="12" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="1.5" />
              <path
                d="M18 22c0-2.2 1.8-4 4-4h19c3.3 0 6 2.7 6 6v28c-1.8-1.4-4-2-6.5-2H22c-2.2 0-4-1.8-4-4V22Z"
                fill="#FFFFFF"
                stroke="#93C5FD"
                strokeWidth="1.5"
              />
              <path
                d="M76 22c0-2.2-1.8-4-4-4H53c-3.3 0-6 2.7-6 6v28c1.8-1.4 4-2 6.5-2H72c2.2 0 4-1.8 4-4V22Z"
                fill="#FFFFFF"
                stroke="#93C5FD"
                strokeWidth="1.5"
              />
              <rect x="24" y="25" width="15" height="3" rx="1.5" fill="#2563EB" />
              <rect x="24" y="32" width="15" height="3" rx="1.5" fill="#BFDBFE" />
              <rect x="24" y="39" width="11" height="3" rx="1.5" fill="#BFDBFE" />
              <rect x="53" y="25" width="16" height="3" rx="1.5" fill="#60A5FA" />
              <rect x="53" y="32" width="12" height="3" rx="1.5" fill="#BFDBFE" />
              <circle cx="72" cy="48" r="11" fill="#15803D" stroke="#FFFFFF" strokeWidth="2" />
              <path
                d="M67.2 48.2 70.5 51.4 76.8 44.8"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#172033]">Engi Premium</p>
            <p className="text-xs text-[#64748B] leading-snug sm:leading-relaxed">
              Structured English communication learning support alongside your mock exam practice.
            </p>
          </div>
        </div>

        {/* Main Heading & Supporting Copy */}
        <div className="space-y-1.5 sm:space-y-2.5">
          <h2
            id="engi-promo-heading"
            className="text-lg sm:text-2xl font-bold tracking-tight text-[#172033] text-balance leading-snug"
          >
            {ENGI_PROMOTION_COPY.heading}
          </h2>
          <p
            id="engi-promo-description"
            className="text-xs sm:text-sm text-[#64748B] leading-relaxed"
          >
            {ENGI_PROMOTION_COPY.description}
          </p>
        </div>

        {/* Feature Highlights */}
        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3 sm:p-4">
          <ul className="space-y-1.5 sm:space-y-2.5 text-xs sm:text-sm text-[#172033]">
            {ENGI_PROMOTION_COPY.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Supporting Call-to-Action Statement */}
        <p className="text-xs sm:text-sm font-medium text-[#172033] leading-snug sm:leading-relaxed">
          {ENGI_PROMOTION_COPY.supportingStatement}
        </p>

        {/* Action Buttons */}
        <div className="space-y-2 sm:space-y-2.5 pt-0.5 sm:pt-1">
          <a
            href={primaryWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Get Access on WhatsApp — opens WhatsApp personal chat in new tab"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-[#15803D] rounded-lg shadow-xs transition-colors"
          >
            <WhatsAppIcon className="w-4 h-4 shrink-0" />
            <span>{ENGI_PROMOTION_COPY.primaryButtonLabel}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5">
            <a
              href={secondaryWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Ask for More Details on WhatsApp — opens WhatsApp personal chat in new tab"
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 sm:py-2.5 text-sm font-semibold text-[#2563EB] bg-white border border-[#2563EB] hover:bg-[#EFF6FF] focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded-lg transition-colors"
            >
              <span>{ENGI_PROMOTION_COPY.secondaryButtonLabel}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={onDismiss}
              className="px-4 py-2 sm:py-2.5 text-sm font-medium text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9] rounded-lg transition-colors cursor-pointer"
            >
              {ENGI_PROMOTION_COPY.dismissButtonLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
