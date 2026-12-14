# Mixwell change log

Every time the code is renewed, add one entry at the bottom with three lines:
**Problem** (what was wrong or missing), **Why** (why the code had to change), **Fix** (what was changed, with file names).
The full version, with the list of your problems and the paint measurements, is the "Mixwell: problems, changes and fixes" document.

## Paint measurements (starting values; the Calibrate page adjusts them to your hand)

| Word | Size | ml |
| --- | --- | --- |
| Touch, dab, speck, pinhead | under 3 mm | about 0.08 |
| Drop | about 5 mm | 0.05 |
| Pea-sized | about 8 mm across | 0.25 |
| Bean-sized | about 16 mm long | 1.0 (4 peas) |
| Walnut-sized | about 26 mm across | 3.0 (12 peas) |
| Ribbon or bead | per 1 cm of strip | about 0.5 |
| Brushload | one loaded brush | 0.5 |

Paint per 10 x 10 cm per coat: 0.4 ml thin, 0.75 ml normal, 2.0 ml thick, times coats, times spare (default 20%).
Pictures of every size are in `frontend/src/components/AmountPicture.tsx`.

## v1 First plan and working app
- Problem: copy a reference picture with your own paints and be told what to mix.
- Why: no code existed.
- Fix: React + TypeScript frontend (`lib/mixer.ts`, `palette.ts`, `medium.ts`), FastAPI backend (`app/main.py`) that holds the AI key.

## v2 Painter words and drops
- Problem: percentages were hard to follow; a too-small batch could not be matched again.
- Why: painters think in touch, pea, bean, walnut, ribbon, brushload, drops and parts.
- Fix: `lib/units.ts` (`describeAmount`), `lib/glossary.ts`, `pages/Glossary.tsx`, `pages/Calibrate.tsx`; totals are for the whole painting plus spare %.

## v3 Screen order and glossary links
- Problem: glossary and calibration were hard to find; medium advice came too late.
- Why: advice on which paint suits the picture belongs right after the canvas page.
- Fix: Medium is step 4; help button in the top bar; link in the recipe; `store.tsx` remembers where Back returns to.

## v4 Phone and laptop layout
- Problem: built for phone only.
- Why: used on phone and laptop.
- Fix: responsive rules in `styles.css` (640 px tablet, 900 px two columns); no sideways scrolling at 390, 820, 1366 px.

## v5 PowerShell blocked npm
- Problem: "running scripts is disabled".
- Why: PowerShell execution policy blocks `npm.ps1`.
- Fix: no code change; use Command Prompt, `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, or `npm.cmd`.

## v6 App said there was no AI key
- Problem: key was in `.env.example` and visible in a screenshot.
- Why: the server reads only `backend/.env`; `.env.example` must stay empty.
- Fix: copy to `backend/.env`, restart, revoke the exposed key. README updated.

## v7 Clearer AI error messages
- Problem: only "The AI service returned an error".
- Why: could not tell key, model or Google overload apart.
- Fix: `providers.py` `_explain_http_error`; key removed from logs.

## v8 Canvas shape, empty start, palette, colour picker
- Problem: paint needed depends on shape; app started with paints you did not own; no way to pick a colour.
- Why: a circle uses less paint than a square; automatic palette misses colours.
- Fix: shape buttons + `canvasAreaCm2` in `units.ts`; empty paint list with three ways to add; `lib/grounds.ts` swatches; eyedropper on `pages/Palette.tsx`.

## v9 Colour pins in the wrong place on tall pictures
- Problem: pins on the grey sides of portrait pictures.
- Why: positions were a percentage of the whole box, not of the picture.
- Fix: `.pic-inner` wrapper in `styles.css`; tie-break in `lib/palette.ts`.

## v10 Colour wheel page
- Problem: no way to see which colours suit each other.
- Why: painters choose and balance colours with the wheel.
- Fix: `pages/Wheel.tsx`, `lib/wheel.ts`; buttons on `Reference.tsx` and `Palette.tsx`.

## v11 Gemini 503 "high demand" shown as 502
- Problem: scans failed with 502 even after changing model.
- Why: Google's server was overloaded.
- Fix: `providers.py` retries (1.5 s, 4 s), tries `GEMINI_FALLBACK_MODELS`, clear busy message.

## v12 Welcome screen and your own AI key
- Problem: needed a friendly start and a safe way to use your own free key.
- Why: not everyone should use the owner's key.
- Fix: `components/Splash.tsx`, `components/KeyDialog.tsx`, `lib/userKey.ts`; backend `X-Gemini-Key` header and `/api/key/check`; key never stored or logged by the server.

## v13 Key box rejected a full key
- Problem: "does not look like a Gemini key".
- Why: format check allowed only letters, digits, - and _; newer keys can be longer and contain dots.
- Fix: wider check in `lib/userKey.ts` and `providers.py`; pasted spaces and quotes are removed.

## v14 Scan reads colour charts
- Problem: scan understood tubes, not a table of code, name and hex.
- Why: you keep a colour chart of your paints.
- Fix: prompt and schema in `providers.py`, printed hex wins in `main.py`; button "Scan kit or colour chart".

## v15 Pictures of paint amounts, and the documents
- Problem: pea, bean and walnut are hard to picture; no single record of problems and changes.
- Why: a picture next to a ruler removes the guessing.
- Fix: `components/AmountPicture.tsx` on the Glossary page and in recipe rows; `amountPictureKind` in `units.ts`; this file and the document.
