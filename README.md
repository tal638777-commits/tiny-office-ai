# Tiny Office AI

Multi-Agent AI Virtual Office with FastAPI Backend, React/Vite Frontend, Supabase Database, and Arabic RTL Interface.

## Features

- **Multi-Agent AI Office**: Autonomous AI employees with specialized roles (Secretary, Project Manager, Web Developer, Graphic Designer, Content Writer, SEO Specialist, and more)
- **FastAPI Backend**: Python 3.12 with Pydantic models, JWT authentication, and REST API
- **React/Vite Frontend**: React 19 with Tailwind CSS, Three.js 3D office, Radix UI components
- **Supabase Database**: PostgreSQL with full schema for users, agents, tasks, projects, files, and audit events
- **Supabase Storage**: Secure file storage for project files and generated artifacts
- **AI Providers**: OpenAI, Anthropic, Google Gemini, DeepSeek, Qwen, NVIDIA NIM, Sovereign, Ollama
- **Streaming & Tool Calling**: Real-time AI responses with Server-Sent Events and function calling
- **Task Management**: Durable task execution with leases, retries, timeouts, and recovery
- **Arabic-First RTL**: Complete Arabic localization with right-to-left layout
- **Security**: Password hashing (bcrypt), JWT tokens, CSRF protection, credential encryption (AES-256-GCM)
- **Deployment**: Render Web Service ready with health checks

## Architecture

```
Frontend (React/Vite/Three.js) ─────┐
                                     ├─ REST API ── FastAPI ── Supabase PostgreSQL
Backend (FastAPI/Python) ───────────┘                                     └─ Supabase Storage
```

## Quick Start

### Prerequisites

- Node.js 20+
- Python 3.12+
- Supabase account
- Render account (for deployment)

### Backend Setup

```bash
cd /path/to/tiny-office-ai
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your values
uvicorn app:app --host 0.0.0.0 --port 8000
```

### Frontend Setup

```bash
cd "Team Hearth"
npm install
npm run dev
```

### Deployment

See `DEPLOYMENT_AR.md` for complete Render and Supabase deployment guide.

## Project Structure

```
tiny-office-ai/
├── backend/                 # FastAPI backend
│   ├── api_routes/          # API route handlers
│   ├── agents/              # Agent management and task processing
│   ├── ai_providers/        # AI provider integrations
│   ├── models/              # Data models
│   ├── storage/             # JSON storage (fallback)
│   ├── supabase_client.py   # Supabase client
│   ├── credential_encryption.py  # AES-256-GCM encryption
│   ├── main.py              # Application entry point
│   └── migrations/          # Database migrations
├── Team Hearth/             # React frontend
│   ├── src/
│   │   ├── components/      # UI components
│   │   ├── lib/             # API client, i18n, contexts
│   │   └── views/           # Application views
│   └── package.json
├── worker/                  # Cloudflare worker (optional)
├── docs/                    # Documentation
├── render.yaml              # Render deployment config
├── requirements.txt         # Python dependencies
├── .env.example             # Environment variables template
└── ENGINEERING_BASELINE.md  # Engineering baseline document
```

## Environment Variables

See `.env.example` for all required environment variables.

## License

ISC License