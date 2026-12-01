# Spanish app (ספרדית ביום)

## Goal
A mobile-first PWA for a native Hebrew speaker to learn everyday **Argentine (Rioplatense) Spanish** in 10–15 minutes a day. The learner already has some basics. Personal use first; may be opened to others later.

Features: interactive, tap-only lessons (no typing by default; typing and dictation can be turned on in settings) that teach 6 words in groups of 3 and mix exercise types (multiple choice both ways, listen and choose, match pairs, build a sentence from word tiles, build the sentence you hear, fill in the blank); wrong answers repeat at the end of the session. SM-2 spaced repetition with a daily review in the same mixed exercises. Pronunciation via the Web Speech API. Chat-style conversations with characters (src/content/conversations.json): pick the right reply, wrong picks explain why. Personalization (src/lib/adaptive.ts): word strength from SM-2 state and recent accuracy per skill; weak words get easier exercises and are mixed into new lessons, strong words get harder ones, weak skills get their exercise types more often, and a "personal practice" session targets weak words. Learning path (src/lib/path.ts): topics have level 1 (basics) or 2 (everyday expressions and sentences); with "skip basics" (default on) the path starts at level 2 and each unit unlocks at 60% of the previous one. Topics have a `kind` (words or phrases); a lesson takes 4 words from its unit and 2 from the next open unit of the other kind (`lessonWords`). Speaking exercises come in three variants: the word, its example sentence, or the sentence heard and repeated (echo). Short stories (src/content/stories.json, src/lib/story.ts): lines read and heard one by one, then Hebrew comprehension questions (first option correct). Present-tense conjugation practice (multiple choice). Points (XP), a daily goal, streak, sounds (can be muted).

Out of scope for now: accounts, login, backend, payments, AI features. Everything runs locally in the browser.

## Stack
- React + Vite + TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`)
- Vitest for unit tests
- Persistence in `localStorage` (versioned schema), with optional cloud backup in Supabase (project `nmrlvxlrzvymkpyqhjvf`, table `public.progress`, one row per user, RLS own-row only; email magic link or 6-digit code). `src/lib/merge.ts` merges device and cloud copies; `src/useCloudSync.ts` pulls on sign-in/foreground and pushes after changes.
- Speaking exercises use the Web Speech recognition API (`src/lib/recognition.ts`, lang `es-AR`), lenient grading; hidden when unsupported or turned off.
- PWA via `vite-plugin-pwa` (installable, offline precache of all assets and content)
- Hosting: GitHub Pages from the `gh-pages` branch, deployed with `scripts/deploy-pages.sh` (https://yonatanby39.github.io/my-projects/)

## How to run
All commands run from `spanish-app/`:

```bash
npm install
npm run dev        # dev server (add --host to open from a phone on the same Wi-Fi)
npm test           # run Vitest once
npm run test:watch # Vitest in watch mode
npm run build      # type-check + production build into dist/
npm run lint       # oxlint
./scripts/deploy-pages.sh  # build and publish to GitHub Pages (gh-pages branch)
```

## Folder structure
```
src/
  content/     learning content as JSON: words/<topic>.json, topics.json, verbs.json, sentences.json (extra sentences per topic),
               conversations.json (chat scenes; first option of each reply list is the right one), stories.json (short stories with questions).
               Never hard-code content in components.
  lib/         pure logic with no React (srs, answer checking, exercises + lesson/review builders, session queue,
               progress, storage, speech, sound, dates)
               each module has a *.test.ts next to it
  components/  reusable UI pieces; components/exercises/ has one component per exercise type
  screens/     full screens (Home, Session, Chat, LessonDone, Conjugation, Settings)
```

## Conventions
- **UI language is Hebrew, RTL.** `<html dir="rtl" lang="he">`. Use logical Tailwind utilities (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`) rather than left/right.
- **Spanish text is LTR.** Always wrap it with the `<Es>` component (`src/components/Es.tsx`), which sets `dir="ltr"` and `lang="es-AR"`.
- **Dialect:** Rioplatense Spanish. Conjugations use *vos* (vos tenés, vos hablás) and *ustedes*; no vosotros. Prefer Argentine vocabulary (colectivo, auto, celular, frutilla, palta, computadora). Speech prefers an `es-AR` voice and falls back to other Latin American voices.
- **Typed answers:** compare ignoring case, accents and extra spaces, but always show the correct spelling. Provide quick-insert buttons for á é í ó ú ñ ü ¿ ¡.
- **Dates:** use local calendar date keys `YYYY-MM-DD` (`src/lib/date.ts`) for streaks and due dates, never raw timestamps.
- Mobile-first: tap targets at least 48px tall (`min-h-12`+), large readable text.
- Keep logic in `src/lib` pure and tested; components stay thin.
- Build one small step at a time; each step must pass `npm test`, `npm run build` and `npm run lint`.
- **Exercises:** add a new type in `src/lib/exercises.ts` (type, builder, grading, tests), a component in `src/components/exercises/`, and a case in `src/screens/Session.tsx`.
- **Design:** the app's own look (orange/amber, rounded cards, chunky buttons). It uses common language-app mechanics but must not copy any existing app's branding, characters or visuals.
