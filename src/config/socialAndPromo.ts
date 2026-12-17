export const YOUTUBE_URL = 'https://youtube.com/@castrategystudy';
export const YOUTUBE_CHANNEL_NAME = 'CA Strategic Study';

export const WHATSAPP_CHANNEL_URL =
  'https://whatsapp.com/channel/0029VbDTg05DTkK0iQX6Lf3D';
export const WHATSAPP_CHANNEL_NAME = 'CA Strategic Study Channel';

export const WHATSAPP_PHONE_NUMBER = '923256146706';
export const WHATSAPP_CONTACT_URL = `https://wa.me/${WHATSAPP_PHONE_NUMBER}`;

export const ENGI_PROMO_ACCESS_MESSAGE =
  'Assalam-o-Alaikum, I am interested in getting access to Engi Premium.';
export const ENGI_PROMO_DETAILS_MESSAGE =
  'Assalam-o-Alaikum, I would like to know more about Engi Premium.';
export const ENGI_PROMO_CARD_ENQUIRY_MESSAGE =
  'Assalam-o-Alaikum, I would like information about Engi Premium.';

export function buildWhatsAppContactUrl(message: string): string {
  return `${WHATSAPP_CONTACT_URL}?text=${encodeURIComponent(message)}`;
}

export const ENGI_PROMO_SESSION_KEY = 'ecs_engi_premium_promo_dismissed_v1';
export const ENGI_PROMO_DELAY_MS = 1500;

export const ENGI_PROMOTION_COPY = {
  eyebrow: 'INTRODUCING ENGI PREMIUM',
  heading: 'Take Your English Preparation to the Next Level',
  description:
    'Looking for more structured English communication preparation? Explore Engi Premium, an additional learning platform designed to support your English learning journey.',
  features: [
    'Structured English learning resources.',
    'Guided lessons and study materials.',
    'Practice activities for improving English.',
    'Additional preparation support.',
  ] as const,
  supportingStatement:
    'Interested in getting access? Contact us directly on WhatsApp for information and access details.',
  primaryButtonLabel: 'Get Access on WhatsApp',
  secondaryButtonLabel: 'Ask for More Details',
  dismissButtonLabel: 'Maybe Later',
} as const;

export const ENGI_HOMEPAGE_CARD_COPY = {
  heading: 'Looking for More Structured English Preparation?',
  description:
    'Discover additional English learning resources through Engi Premium. Contact us on WhatsApp to ask about access.',
  buttonLabel: 'Enquire on WhatsApp',
} as const;

export const SOCIAL_SECTION_COPY = {
  heading: 'Stay Connected with CA Strategic Study',
  description:
    'Follow our educational channels for study guidance, preparation resources and important updates.',
  youtube: {
    eyebrow: 'Learn More with CA Strategic Study',
    title: 'CA Strategic Study',
    description:
      'Explore additional CA preparation guidance, English communication tips, examination strategies and educational content through our YouTube channel.',
    buttonLabel: 'Subscribe on YouTube',
  },
  whatsapp: {
    eyebrow: 'Join Our WhatsApp Community',
    title: 'CA Strategic Study Community',
    description:
      'Stay connected with CA Strategic Study and receive educational updates, examination preparation resources and important announcements through our WhatsApp channel.',
    buttonLabel: 'Join WhatsApp Channel',
  },
} as const;
