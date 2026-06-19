# Aegis Mentor - Personal AI Sounding Board

Aegis Mentor is an intelligent, empathetic, and professional AI-powered mentor application. It acts as your personal sounding board—allowing you to talk through tough problems, get feedback on key goals, mathematically rank decisions, and drill down to the root causes of systemic issues.

---

## Technical Stack

Aegis Mentor is built as a TypeScript monorepo utilizing npm workspaces:

### Frontend
- **Framework**: [React 19](https://react.dev/) scaffolded with [Vite](https://vite.dev/) for fast hot module reloading (HMR) and optimized production assets.
- **Language**: [TypeScript](https://www.typescriptlang.org/) for compiler-checked component props and API structures.
- **Styling**: Modern **Vanilla CSS** utilising CSS nesting, cascade layers (`@layer`), responsive CSS Grid layout panels, and browser-native custom scrollbars. 
- **Theming**: Native light and dark mode toggling using the modern `light-dark()` function and `:root` computed `color-scheme` controls.
- **Voice Capabilities**: 
  - **Web Speech API (`SpeechRecognition`)** for client-side dictation input.
  - **Web SpeechSynthesis API** for text-to-speech output, featuring custom voice selection and speed rate adjustments.
- **Icons**: [Lucide React](https://lucide.dev/) for clean, responsive vector symbols.

### Backend
- **Server Framework**: [Express](https://expressjs.com/) in Node.js for structured API endpoints.
- **Database**: [SQLite](https://www.sqlite.org/) (via `sqlite3` package) with write-ahead logging (WAL) activated. All chat logs, user profile details, decisions, and problem solver states are persisted in a local database file (`mentor.db`).
- **AI Engine**: [Google Gen AI SDK (`@google/genai`)](https://github.com/googleapis/js-genai) connecting to the `gemini-2.5-flash` model for prompt execution and frameworks review.
- **Dev Tooling**: `ts-node-dev` for fast backend compilation and live-reloading.

---

## Core Features

1. **Conversational Sounding Board**: Chat with the mentor to talk through your thoughts. Toggle between 4 distinct AI personalities:
   - *Empathetic Listener*: Validates feelings and uses reflective listening.
   - *Socratic Challenger*: Asks probing, open-ended questions to guide you.
   - *Action Coach*: Focuses on milestones, checklists, and accountability.
   - *Stoic Philosopher*: Offers resilience advice and separates control zones.
2. **Speech Integration**: Speak directly into the chat input, and listen to the mentor read responses aloud (fully client-side and free).
3. **Weighted Decision Matrix**: Enter options, define evaluation criteria with weights (1-5), and score them. Aegis Mentor calculates weighted totals in real-time, displays the winning option, and queries Gemini to highlight trade-offs and potential cognitive biases.
4. **Structured Problem Solver**: Walk through structured mental models:
   - *5 Whys*: Answer why a problem occurred 5 times sequentially to extract root causes.
   - *SWOT Matrix*: Chart Strengths, Weaknesses, Opportunities, and Threats.
   - *AI Feedback*: Request an AI analysis to turn your framework data into specific, actionable steps.
5. **Dashboard HUD**: The right sidebar displays your current goals, active unresolved decisions, and open problem sheets at a glance.

---

## Project Structure

```text
mentor/
├── package.json               # Monorepo workspaces & dev concurrency
├── backend/
│   ├── src/
│   │   ├── index.ts           # Server setup & REST routes
│   │   ├── db.ts              # Promise-based SQLite controller
│   │   └── gemini.ts          # Gemini SDK & persona instructions
│   ├── package.json
│   ├── tsconfig.json
│   └── .env                   # Local env (GEMINI_API_KEY)
└── frontend/
    ├── index.html             # Entry page (supports FOUC prevention)
    ├── src/
    │   ├── main.tsx           # React mounting
    │   ├── App.tsx            # App controller & HUD layout
    │   ├── index.css          # Color design tokens & resets
    │   ├── components/        # Sidebar, ChatWindow, VoiceController, DecisionMatrix, ProblemSolver
    │   ├── hooks/             # useSpeechToText, useSpeechSynthesis speech wrappers
    │   └── services/          # api.ts fetch endpoints client
    ├── package.json
    └── tsconfig.json
```

---

## Setup & Running

### Prerequisites
- [Node.js](https://nodejs.org/) (v20 or higher recommended)
- `npm` (packaged with Node.js)

### Installation
1. Clone the project repository and navigate to the directory.
2. Install all monorepo dependencies in one command from the root:
   ```bash
   npm install --legacy-peer-deps
   ```

### Set Up Gemini Key (Optional)
To enable real AI responses, create a `.env` file inside the `backend/` directory and add your Google AI Studio API key:
```bash
GEMINI_API_KEY=your_gemini_api_key_here
```
*Note: If no key is provided, the application automatically runs in a Mock Mode, displaying mock text in the chat bubble and generating preset insights in the matrices so that the UI can still be fully tested.*

### Start Development Mode
To boot the Express server and the Vite dev server concurrently, run from the root directory:
```bash
npm run dev
```
- **Frontend** will be hosted on: `http://localhost:5173` (or the printed port)
- **Backend** will be hosted on: `http://localhost:5000`

### Build Production Bundle
To compile TypeScript and bundle assets for deployment:
```bash
npm run build
```
The compiled server code will sit in `backend/dist/` and the static frontend website assets in `frontend/dist/`.
