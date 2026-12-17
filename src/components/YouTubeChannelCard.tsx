import React from 'react';
import { ExternalLink } from 'lucide-react';
import { SOCIAL_SECTION_COPY, YOUTUBE_URL } from '../config/socialAndPromo';
import { YouTubeIcon } from './SocialIcons';

export function YouTubeChannelCard() {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-7 shadow-xs flex flex-col justify-between gap-6">
      <div>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] flex items-center justify-center shrink-0">
            <YouTubeIcon className="w-6 h-6" />
          </div>
          <p className="text-xs font-semibold text-[#DC2626]">
            {SOCIAL_SECTION_COPY.youtube.eyebrow}
          </p>
        </div>
        <h3 className="mt-4 text-xl font-bold text-[#172033]">
          {SOCIAL_SECTION_COPY.youtube.title}
        </h3>
        <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
          {SOCIAL_SECTION_COPY.youtube.description}
        </p>
      </div>

      <div className="pt-2">
        <a
          href={YOUTUBE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Subscribe on YouTube — CA Strategic Study (opens in new tab)"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors whitespace-nowrap"
        >
          <YouTubeIcon className="w-4 h-4" />
          <span>{SOCIAL_SECTION_COPY.youtube.buttonLabel}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
