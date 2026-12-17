import React from 'react';
import { BookOpenCheck, ExternalLink } from 'lucide-react';
import {
  buildWhatsAppContactUrl,
  ENGI_HOMEPAGE_CARD_COPY,
  ENGI_PROMO_CARD_ENQUIRY_MESSAGE,
} from '../config/socialAndPromo';
import { WhatsAppIcon } from './SocialIcons';

export function EngiPremiumPromotionCard() {
  const enquiryUrl = buildWhatsAppContactUrl(ENGI_PROMO_CARD_ENQUIRY_MESSAGE);

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-7 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div className="flex items-start gap-4 max-w-2xl">
        <div className="w-11 h-11 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] flex items-center justify-center shrink-0">
          <BookOpenCheck className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#2563EB]">Engi Premium · Additional Study Support</p>
          <h3 className="text-lg sm:text-xl font-bold text-[#172033]">
            {ENGI_HOMEPAGE_CARD_COPY.heading}
          </h3>
          <p className="text-sm text-[#64748B] leading-relaxed">
            {ENGI_HOMEPAGE_CARD_COPY.description}
          </p>
        </div>
      </div>

      <div className="shrink-0">
        <a
          href={enquiryUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Enquire on WhatsApp about Engi Premium (opens in new tab)"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg shadow-xs transition-colors whitespace-nowrap"
        >
          <WhatsAppIcon className="w-4 h-4" />
          <span>{ENGI_HOMEPAGE_CARD_COPY.buttonLabel}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
