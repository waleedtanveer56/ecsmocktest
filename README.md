# ECS Practice Lab

**ECS Practice Lab** is an independent, static, browser-based English Communication Skills (ECS) mock examination and structured self-assessment platform aligned with the official 110-minute ICAP ECS and Aptis General examination format.

## Features

- **Zero Registration, Zero Accounts, Zero External Data Collection**: Students can open the website and immediately start any mock examination without entering a name, ICAP CRN, or password.
- **Zero AI & Zero Backend Databases**: Runs entirely as a static React/Vite application in the browser with built-in answer keys, passage evidence, and manually authored model writing responses.
- **Complete 110-Minute Examination Structure** across **3 Full-Length Mock Papers**:
  - **Section A — Core Test (25 minutes)**: 25 Grammar MCQs + 25 Vocabulary items (word matching, definitions, contextual usage, word pairs, collocations).
  - **Section B — Reading Comprehension (35 minutes)**: Part 1 (5 sentence MCQs), Part 2 (2 sentence-ordering cohesion tasks), Part 3 (4 opinions matched to 7 statements), Part 4 (~750-word passage with 7 paragraphs and 8 headings).
  - **Section C — Writing Tasks (50 minutes)**: Part 1 (5 short word-level chat replies), Part 2 (20–30 words), Part 3 (3 forum responses, 30–40 words each), Part 4 (Informal email 40–50 words + Formal email 120–150 words).
- **Browser-Local Temporary Persistence**: Active answers, section locking, and reload-safe countdown timers persist in `localStorage` so accidental refreshes do not lose progress. Includes a **Clear Saved Attempt** control.
- **Post-Submission Solutions & Writing Self-Assessment**:
  - Locked before submission.
  - **Results Summary**: Shows total objective items attempted, correct, incorrect, unanswered, Core results, Reading results, overall objective accuracy percentage, time taken, and Writing status (`Self-assessment required`).
  - **Core Solutions**: Question-by-question answers with clear grammar and vocabulary explanations.
  - **Reading Solutions**: Supporting clues, complete 6-sentence cohesion sequences, verbatim speaker quotes for opinion matching, paragraph central ideas, and explanation of the unused distractor heading.
  - **Writing Model Answers & Interactive Checklists**: Side-by-side comparison with model examples respecting exact word limits, vocabulary/expressions, grammar structures, register notes, and persistent self-assessment checklists.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Testing & Verification

Run unit tests (covering scoring logic, timer state machine, solution lock gate, and exact model writing word counts):

```bash
npx --yes tsx --test tests/core.test.ts
```

Type-check and build production static bundle:

```bash
npm run lint
npm run build
```

## Static Hosting Deployment

ECS Practice Lab builds to static files in `dist/` (`npm run build`) and can be hosted directly on any static web host (Vercel, Netlify, Cloudflare Pages, GitHub Pages, or static container hosting) with SPA routing fallback to `index.html`. No environment variables or API keys are required.

## Adding Additional Mock Papers

1. Create a new file under `src/data/` (e.g. `mock4.ts`) using `buildMockPaper(...)` from `src/data/mockBuilder.ts`.
2. Provide complete objective explanations, Reading supporting evidence/quotes/central ideas, and Writing model answers satisfying each task's word limits.
3. Export the bundle from `src/data/mockCatalog.ts`.
