# MultiMongo AI

MultiMongo AI is a full-stack multilingual voice-to-MongoDB web application designed so anyone—including people who cannot write code or read English—can query databases simply by speaking or typing in their own language.

Users can ask questions in **Tamil (`தமிழ்`)**, **Hindi (`हिन्दी`)**, **Telugu (`తెలుగు`)**, **Malayalam (`മലയാളം`)**, or **English**. Each request walks clearly through translation, generated MongoDB code, real query execution output, voice read-aloud, and persistent query history.

## How It Works

1. **Speak or Type**: Use the built-in microphone recorder or type a question in Tamil, Hindi, Telugu, Malayalam, English, or Auto Detect mode.
2. **English Translation & Summary**: Automatically detects the language, displays a clear English translation, and summarizes the answer in both plain English and the user's native language.
3. **MongoDB Code & Database Output**: Drafts clean, read-only MongoDB `find` or `aggregate` queries matched to the exact schema, executes them safely against the selected dataset, and displays results in **Table** or **JSON** view (with one-click copy and optional audio playback).
4. **Saved History**: Persists each query along with its translation, generated code, matched row count, and output so past questions can be reloaded or deleted anytime.

## Pages

- **Dashboard**: Overview metrics, query volume trends, active database summary, and recent query activity.
- **Query Interface**: Multilingual voice/text query workspace with language switcher, engine selector, database router, sample prompts, audio playback, and saved history panel.
- **Database Explorer**: Interactive schema inspector and document browser across all 6 sample databases and 22 collections with live JSON filtering.
- **Evaluation**: Benchmark dashboard comparing prompting strategies (`Baseline Prompt`, `Schema-Aware`, `Few-Shot Routing`) with accuracy, syntax validity, and latency charts.
- **About**: Architecture flow, implementation roadmap, and project stack overview.

## Built-in Databases

All datasets are bundled locally in `src/data/sampleData.ts` so the app runs immediately without needing an external database server:

| Database ID | Domain | Collections |
| --- | --- | --- |
| `ecommerce_prod` | E-commerce & Retail | `orders`, `customers`, `products`, `invoices`, `promotions` |
| `analytics_warehouse` | Web & Product Telemetry | `events`, `sessions`, `daily_rollups`, `feature_flags` |
| `support_archive` | Customer Support | `tickets`, `agents`, `resolutions`, `articles`, `sla_policies` |
| `healthcare_records` | Hospital & Clinic Data | `patients`, `appointments`, `prescriptions` |
| `fintech_ledger` | Banking & Fraud Risk | `accounts`, `transactions`, `fraud_alerts` |
| `hr_directory` | People & Departments | `employees`, `departments` |

## Query Engine Profiles

Available from the Query Interface selector:

- **MultiMongo Pro** — High-accuracy multilingual routing and complex schema handling
- **MultiMongo Fast** — Low-latency engine for straightforward lookups
- **Pipeline Studio** — Focused on multi-stage aggregation pipelines
- **Standard Query** — Balanced general-purpose query drafting
- **Compact Local** — Lightweight self-hosted profile

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide React
- **Backend**: Node.js (v22+), Express 4, TypeScript (`tsx`)
- **Query Execution**: Safe in-memory read-only MongoDB executor (`src/utils/mongoExecutor.ts`)
- **Persistence**: Local JSON history store (`.multimongo-history.json`)

## Project Structure

```text
├── server.ts                  # Express server & API routes (/api/transcribe, /api/query, /api/speak, /api/history)
├── index.html                 # HTML entry point & fonts
├── metadata.json              # App metadata & microphone capability config
├── src/
│   ├── App.tsx                # App shell, navigation & history state
│   ├── types.ts               # Shared TypeScript interfaces
│   ├── index.css              # Tailwind CSS v4 theme & design tokens
│   ├── components/            # BrandMark, Sidebar, TopBar
│   ├── data/                  # languages.ts & sampleData.ts (6 databases, 22 collections)
│   ├── pages/                 # Dashboard, QueryInterface, DatabaseExplorer, Evaluation, About
│   └── utils/                 # mongoExecutor.ts, queryHelpers.ts & unit tests
```

## Getting Started

### Prerequisites

- **Node.js** 22+
- **npm**

### Installation

```bash
git clone <your-repo-url>
cd <your-repo-folder>
npm install
```

### Environment Configuration

Copy `.env.example` to `.env` and fill in the required environment variable for speech transcription, translation, and audio playback:

```bash
cp .env.example .env
```

See `.env.example` for the expected variable names. Keep `.env` private and never commit real credentials to GitHub.

### Development

Start the full-stack development server (Express + Vite middleware on port `3000`):

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```

### Type Checking & Unit Tests

```bash
npm run lint
npx tsx --test src/utils/queryHelpers.test.ts src/utils/mongoExecutor.test.ts
```

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/history` | Retrieve saved query history |
| `POST` | `/api/history` | Save a query history entry |
| `DELETE` | `/api/history/:id` | Delete a saved history entry |
| `POST` | `/api/transcribe` | Transcribe spoken audio into native-script text |
| `POST` | `/api/query` | Translate prompt, draft MongoDB code, execute query & save history |
| `POST` | `/api/speak` | Synthesize audio playback for the response summary |

## License

This project is open source and available under the Apache-2.0 License.
