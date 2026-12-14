# 🎨 Mixwell

**Find the exact paint mix for any colour in a reference picture — using only the paints you own.**

Upload a photo, tap a colour, and Mixwell tells you what to squeeze out of your tubes, in words painters actually use
(a *pea*, a *bean*, a *walnut*, a *touch*, a *brushload*) instead of percentages. It works on phone, tablet and laptop.
Everything except the two optional AI features runs in your browser.

<!-- Add 2–3 screenshots here, e.g.:
![Recipe screen](docs/screenshot-recipe.png)
-->
App link: https://mixwell.prod.page/
## Features

- **Mix from your own paints** — add tubes by hand, pick from swatches, use the eyedropper, or let the AI read them from a photo.
- **Reads colour charts** — scan a table of paint code, name and hex and Mixwell imports the paints for you.
- **Painter-friendly amounts** — touch, drop, pea, bean, walnut, ribbon, brushload, plus drops and parts, each with a picture next to a ruler.
- **Totals for the whole painting** — based on canvas size and shape (a circle needs less than a square), number of coats, thin/normal/thick paint, and a spare allowance (default 20 %).
- **Calibrate to your hand** — a Calibrate page adjusts the starting measurements to the size of *your* "pea".
- **Colour wheel** — see which colours suit each other and how to balance a palette.
- **Medium advice** — which paint type suits the picture, right after the canvas step.
- **Glossary** — every painter word explained, one tap from the top bar.
- **Your own AI key** — bring a free Gemini key; the server never stores or logs it.
- **Responsive** — no sideways scrolling at 390 px, 820 px or 1366 px wide.

## How the amounts work

| Word | Size | ml |
| --- | --- | --- |
| Touch, dab, speck, pinhead | under 3 mm | about 0.08 |
| Drop | about 5 mm | 0.05 |
| Pea-sized | about 8 mm across | 0.25 |
| Bean-sized | about 16 mm long | 1.0 (4 peas) |
| Walnut-sized | about 26 mm across | 3.0 (12 peas) |
| Ribbon or bead | per 1 cm of strip | about 0.5 |
| Brushload | one loaded brush | 0.5 |

Paint per 10 × 10 cm per coat: **0.4 ml** thin, **0.75 ml** normal, **2.0 ml** thick — times the number of coats, times the spare allowance.
These are starting values; the Calibrate page adjusts them to your hand.

## Tech stack

| Part | Built with |
| --- | --- |
| Frontend | React + TypeScript |
| Backend | Python 3.11+ · FastAPI |
| AI (optional) | Google Gemini, behind a small provider interface |
| Tests | `npm test` (frontend) · `pytest` (backend) |

## Project layout

```text
Mixwell/
├── backend/
│   ├── app/
│   │   ├── main.py          # API routes, uploads, rate limiting
│   │   └── providers.py     # AI provider (Gemini) — swap this to use another
│   ├── requirements.txt
│   └── .env.example         # copy to .env (never commit .env)
├── frontend/
│   └── src/
│       ├── lib/             # mixer, palette, medium, units, wheel, glossary, grounds, userKey
│       ├── pages/           # Palette, Wheel, Glossary, Calibrate, Reference, …
│       ├── components/      # Splash, KeyDialog, AmountPicture, …
│       ├── store.tsx        # app state and Back navigation
│       └── styles.css       # responsive rules
├── Dockerfile               # one-image deploy (frontend + backend)
├── CHANGELOG.md             # every change, with the problem it solved
└── README.md
```

## Run it locally

You need **Python 3.11+** and **Node.js 20+**. Use two terminals.

### 1. Backend

```bash
cd backend
python -m venv .venv

# macOS / Linux
source .venv/bin/activate
# Windows (Command Prompt)
.venv\Scripts\activate.bat
# Windows (PowerShell)
.venv\Scripts\Activate.ps1

pip install -r requirements.txt

# macOS / Linux
cp .env.example .env
# Windows
copy .env.example .env

uvicorn app.main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (also reachable from your phone on the same Wi-Fi)
```

The frontend forwards `/api` calls to the backend on port 8000. **Without an AI key the app still works** — only
"Scan kit or colour chart" and "Ask AI about this picture" are switched off, with a message saying why.

> **Windows tip:** if PowerShell says *"running scripts is disabled"* when you run `npm`, use Command Prompt,
> run `npm.cmd` instead, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.

### Run it as one app (what you deploy)

```bash
cd frontend && npm run build
cd ../backend && uvicorn app.main:app --port 8000
```

Open http://localhost:8000 — the backend serves the built website and the API together.

## Tests

```bash
cd frontend && npm test          # colour maths, mixing, units, palette extraction
cd backend && python -m pytest   # uploads, rate limit, key handling, AI failure cases
```

## The AI features

1. Get a free key at <https://aistudio.google.com/apikey>.
2. Put it in `backend/.env` as `GEMINI_API_KEY`, then restart the backend.

| Setting (in `backend/.env`) | What it does |
| --- | --- |
| `GEMINI_API_KEY` | Your server key. Leave empty to make visitors bring their own. |
| `GEMINI_MODEL` | Defaults to `gemini-2.5-flash`. Model names and free-tier limits change — if the default is retired, set a current one. |
| `GEMINI_FALLBACK_MODELS` | Models to try if Google is overloaded (503). |
| Rate-limit settings | See `.env.example` — default 6 AI calls a minute and 60 a day per client. |

**Privacy and safety**

- The key lives only on the server. It is never sent to the browser or put in a URL.
- A visitor can paste their **own** key in the app. It is sent in a header, used for that request, and never stored or logged.
- Pictures are checked, shrunk and re-saved as plain JPEG before being sent (location data is removed) and are **not stored**.
- Per-client limits stop the free quota being used up by accident or by a stranger.
- The AI sits behind `backend/app/providers.py`, so another provider can replace Gemini.

## Deploy

Mixwell deploys as **one web service**: the Dockerfile builds the frontend and the backend serves it.
The step-by-step guide for Render (free, no card) is in the section below; Fly.io and Google Cloud Run work with the same Dockerfile.

### Render (free)

1. Push the repo to GitHub.
2. On <https://render.com>: **New → Web Service → connect your GitHub repo**.
3. Choose **Language: Docker** (it finds the `Dockerfile` automatically) and the **Free** instance type.
4. Add environment variables: `GEMINI_API_KEY` (optional), `GEMINI_MODEL`.
5. Deploy. Render gives you a public `https://….onrender.com` address.

Free services **sleep after 15 minutes without visitors** and take about a minute to wake on the next request, so the
first visit after a quiet spell is slow. For an always-on app use a small paid instance, or Fly.io / Cloud Run with a card on file.

**Never put your key in the repository** — set it only as an environment variable on the host.

## Changelog

Every change, with the problem it solved and why, is in [CHANGELOG.md](CHANGELOG.md).

## License

Add a `LICENSE` file (for example MIT) and name it here.
