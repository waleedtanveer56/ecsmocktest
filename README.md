# ECS Practice Lab

**ECS Practice Lab** is an independent, static, browser-based English Communication Skills (ECS) mock examination and structured self-assessment platform aligned with the official 110-minute ICAP Education Scheme 2025 ECS and Aptis General examination format.

## Features

- **Zero Registration, Zero Accounts, Zero External Data Collection**: Attempt any full-length mock examination immediately without entering a name, ICAP CRN, or password.
- **Zero AI & Zero Backend Databases**: Runs purely client-side in React + TypeScript + Vite with deterministic scoring, evidence-backed answer keys, and word-count-verified model writing responses.
- **Complete 110-Minute Examination Structure** across **3 Full-Length Mock Papers** (`B1–B2+` balanced calibration):
  - **Section A — Core Test (25 minutes)**: 25 Grammar MCQs (3 options) + 25 Vocabulary items (4 options across word matching, definitions, contextual usage, word pairs, and collocations).
  - **Section B — Reading Comprehension (35 minutes)**: Part 1 (5 sentence MCQs), Part 2 (2 sentence-ordering cohesion tasks), Part 3 (4 opinions matched to 7 statements), Part 4 (~750-word passage with 7 paragraphs and 8 headings, enforcing strict 1-to-1 matching).
  - **Section C — Writing Tasks (50 minutes)**: Part 1 (5 word-level chat replies), Part 2 (20–30 words), Part 3 (3 forum responses, 30–40 words each), Part 4 (Informal email 40–50 words + Formal email 120–150 words around a shared situation).
- **Anti-Bias & Fair Exam Simulation**:
  - Balanced canonical answer distribution plus deterministic per-attempt shuffling of MCQ choices and Reading Part 4 headings.
  - Reload-safe section timers with non-carryover section locking and local autosave.
- **Post-Submission Diagnostics, Solutions & 4-Level Writing Rubric**:
  - 10-section printable Diagnostic Results Report with Core/Reading accuracy, topic diagnostics, active time breakdown, targeted revision recommendations, and a 7-day personal study plan.
  - Cross-Paper Progress Dashboard in `localStorage` tracking Core, Reading, Grammar, Vocabulary, and Reading Parts 1–4 progression across completed papers.
  - Evidence-backed Solutions Explorer (`Core`, `Reading`, `All Incorrect`, `All Unanswered`, and `Writing Model Answers`) with distractor rationales, adjacent cohesion links, verbatim speaker quotes, unused heading explanations, and a model-comparison-gated 4-level Writing self-assessment rubric.
  - Official educational reference summary citing ICAP's ECS Assessment FAQs dated **3 November 2026** (without inventing official scaled-score conversions or pass percentages).
- **SEO & Branded Icons**: Route-aware metadata, OpenGraph & Twitter cards, Schema.org `WebApplication` + `FAQPage` JSON-LD, `robots.txt`, `sitemap.xml`, `site.webmanifest`, and custom SVG/PNG favicons.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Testing & Verification

Run unit tests (covering scoring invariants, deterministic shuffling, Reading Part 4 one-to-one enforcement, non-carryover timing, word counts, cross-paper trends, and route SEO rules):

```bash
npx --yes tsx --test tests/core.test.ts
```

Type-check and build production static bundle:

```bash
npm run lint
npm run build
```

## Static Hosting Deployment

ECS Practice Lab compiles to static assets in `dist/` (`npm run build`) and can be deployed directly to any static host (Vercel, Netlify, Cloudflare Pages, GitHub Pages, or container static serving) with SPA fallback to `index.html`. No environment variables or API keys are required.
