export interface RouteSeoConfig {
  title: string;
  description: string;
  robots: string;
  canonicalPath: string;
}

export function getRouteSeoConfig(pathname: string): RouteSeoConfig {
  if (pathname === '/about') {
    return {
      title: 'About & ICAP ECS References — ECS Practice Lab',
      description:
        'Review ICAP Education Scheme 2025 ECS syllabus references, official 3 November 2026 assessment benchmarks, and zero-collection browser-local privacy rules.',
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      canonicalPath: '/about',
    };
  }

  if (pathname === '/exam') {
    return {
      title: 'Timed Mock Examination — ECS Practice Lab',
      description:
        'Timed 110-minute ICAP ECS mock examination workspace covering Core Grammar & Vocabulary, Reading Parts 1–4, and Writing Parts 1–4.',
      robots: 'noindex, nofollow',
      canonicalPath: '/exam',
    };
  }

  if (pathname.startsWith('/results/')) {
    return {
      title: 'Diagnostic Results Report — ECS Practice Lab',
      description:
        'Objective Core and Reading diagnostics, topic accuracy breakdown, time-management review, and 7-day personal study plan.',
      robots: 'noindex, nofollow',
      canonicalPath: pathname,
    };
  }

  if (pathname.startsWith('/solutions/')) {
    return {
      title: 'Solutions & Writing Rubric — ECS Practice Lab',
      description:
        'Detailed objective explanations, verbatim Reading passage evidence, model Writing examples, and structured 4-level self-assessment rubric.',
      robots: 'noindex, nofollow',
      canonicalPath: pathname,
    };
  }

  return {
    title: 'ECS Practice Lab — ICAP ECS Mock Exams & Self-Assessment',
    description:
      'Attempt 3 full-length 110-minute ICAP ECS mock exams with instant Core & Reading scoring, evidence-backed keys, and a 4-level Writing rubric.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1',
    canonicalPath: '/',
  };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyRouteSeo(pathname: string): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const config = getRouteSeoConfig(pathname);
  const origin = window.location.origin;
  const canonicalUrl = `${origin}${config.canonicalPath}`;
  const ogImageUrl = `${origin}/og-image.jpg`;

  document.title = config.title;
  upsertMeta('name', 'description', config.description);
  upsertMeta('name', 'robots', config.robots);
  upsertMeta('property', 'og:title', config.title);
  upsertMeta('property', 'og:description', config.description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImageUrl);
  upsertMeta('name', 'twitter:title', config.title);
  upsertMeta('name', 'twitter:description', config.description);
  upsertMeta('name', 'twitter:image', ogImageUrl);

  let canonicalEl = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute('href', canonicalUrl);
}
