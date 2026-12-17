import React from 'react';
import { ExternalLink } from 'lucide-react';
import { SOCIAL_SECTION_COPY, WHATSAPP_CHANNEL_URL } from '../config/socialAndPromo';
import { WhatsAppIcon } from './SocialIcons';

export function WhatsAppChannelCard() {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-7 shadow-xs flex flex-col justify-between gap-6">
      <div>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
            <WhatsAppIcon className="w-6 h-6" />
          </div>
          <p className="text-xs font-semibold text-[#15803D]">
            {SOCIAL_SECTION_COPY.whatsapp.eyebrow}
          </p>
        </div>
        <h3 className="mt-4 text-xl font-bold text-[#172033]">
          {SOCIAL_SECTION_COPY.whatsapp.title}
        </h3>
        <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
          {SOCIAL_SECTION_COPY.whatsapp.description}
        </p>
      </div>

      <div className="pt-2">
        <a
          href={WHATSAPP_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Join WhatsApp Channel — CA Strategic Study Community (opens in new tab)"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap"
        >
          <WhatsAppIcon className="w-4 h-4" />
          <span>{SOCIAL_SECTION_COPY.whatsapp.buttonLabel}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
