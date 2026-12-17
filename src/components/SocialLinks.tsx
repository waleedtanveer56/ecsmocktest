import React from 'react';
import { ExternalLink } from 'lucide-react';
import {
  WHATSAPP_CHANNEL_NAME,
  WHATSAPP_CHANNEL_URL,
  YOUTUBE_CHANNEL_NAME,
  YOUTUBE_URL,
} from '../config/socialAndPromo';
import { WhatsAppIcon, YouTubeIcon } from './SocialIcons';

interface SocialLinksProps {
  variant: 'nav' | 'mobile-nav' | 'footer';
  onLinkClick?: () => void;
}

export function SocialLinks({ variant, onLinkClick }: SocialLinksProps) {
  if (variant === 'nav') {
    return (
      <>
        <a
          href={YOUTUBE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="YouTube Channel — CA Strategic Study (opens in new tab)"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#DC2626] whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#DC2626] transition-colors"
        >
          <YouTubeIcon className="w-4 h-4 text-[#DC2626] shrink-0" />
          <span>YouTube Channel</span>
        </a>
        <a
          href={WHATSAPP_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp Channel — CA Strategic Study (opens in new tab)"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D] hover:text-[#166534] whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#15803D] transition-colors"
        >
          <WhatsAppIcon className="w-4 h-4 text-[#16A34A] shrink-0" />
          <span>WhatsApp Channel</span>
        </a>
      </>
    );
  }

  if (variant === 'mobile-nav') {
    return (
      <div className="pt-2 mt-2 border-t border-[#E2E8F0] space-y-1.5">
        <a
          href={YOUTUBE_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onLinkClick}
          className="flex items-center justify-between w-full px-3 py-2.5 text-sm font-medium text-[#172033] hover:bg-[#FEF2F2] rounded-lg transition-colors"
        >
          <span className="inline-flex items-center gap-2.5">
            <YouTubeIcon className="w-4 h-4 text-[#DC2626]" />
            <span>YouTube Channel</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
        </a>
        <a
          href={WHATSAPP_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onLinkClick}
          className="flex items-center justify-between w-full px-3 py-2.5 text-sm font-medium text-[#15803D] bg-[#F0FDF4] hover:bg-[#DCFCE7] rounded-lg transition-colors"
        >
          <span className="inline-flex items-center gap-2.5">
            <WhatsAppIcon className="w-4 h-4 text-[#16A34A]" />
            <span>WhatsApp Channel</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <a
        href={YOUTUBE_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`YouTube — ${YOUTUBE_CHANNEL_NAME} (opens in new tab)`}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#FEF2F2] hover:border-[#FECACA] text-xs font-medium text-[#172033] transition-colors"
      >
        <YouTubeIcon className="w-4 h-4 text-[#DC2626] shrink-0" />
        <span>YouTube — {YOUTUBE_CHANNEL_NAME}</span>
      </a>
      <a
        href={WHATSAPP_CHANNEL_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`WhatsApp — ${WHATSAPP_CHANNEL_NAME} (opens in new tab)`}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] hover:bg-[#DCFCE7] text-xs font-medium text-[#15803D] transition-colors"
      >
        <WhatsAppIcon className="w-4 h-4 text-[#16A34A] shrink-0" />
        <span>WhatsApp — {WHATSAPP_CHANNEL_NAME}</span>
      </a>
    </div>
  );
}
