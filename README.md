# AI-Powered Customer Support Ticket Management System (SupportIQ)

A full-stack Generative AI CA4 starter project. It includes a React/Vite interface, FastAPI backend, SQLite persistence, an AI provider gateway for Gemini/Groq/OpenAI, JSON validation, a second-model verification attempt, business-rule checks, usage estimates, audit/model logs, and an evaluation scenario page.

## Important before submission
This ZIP is a runnable starter implementation, not a claim that every CA4 requirement is fully proven. The evaluation endpoint currently records scenario demonstrations; it does not perform real provider fault injection for every case. The local rule-check verifier is explicitly marked demo mode when no second provider is available. You must configure real provider keys, test and improve each scenario, capture evidence, and deploy on ByteXL Nimbus as required by the course.

## Run locally (Windows PowerShell)

### Backend
```powershell
cd backend
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Add your own Gemini/Groq/OpenAI keys to backend/.env
uvicorn app.main:app --reload
```
Backend docs: http://127.0.0.1:8000/docs

If no provider keys are configured, the backend uses a clearly labelled local demo fallback so you can test the UI and database. It is not a live multi-model run.

### Frontend (new terminal)
```powershell
cd frontend
npm install
npm run dev
```
Open the Vite URL shown in the terminal (normally http://localhost:5173).

For a deployed backend, create `frontend/.env` with:
```
VITE_API_URL=https://YOUR-BACKEND-URL
```
Then rebuild the frontend using `npm run build`.

## AI providers
- Gemini: `GEMINI_API_KEY`
- Groq: `GROQ_API_KEY`
- OpenAI: `OPENAI_API_KEY`

The gateway tries Gemini, Groq, then OpenAI for primary analysis. Verification tries a different configured provider. Check provider model availability and pricing before use. Approximate token/cost tracking is included as a teaching example; replace it with provider-reported usage and current pricing for accurate accounting.

## Current capabilities
- Create and persist support tickets
- Basic complaint category, priority and sentiment extraction
- Structured output schema checks
- Second provider verification when configured
- Duplicate order-linked ticket guard
- Ticket listing and dashboard counts
- Status update API
- Model usage and audit log endpoints
- Ten evaluation scenario records

## CA4 completion checklist
- [ ] Obtain title approval before development/submission.
- [ ] Configure and demonstrate all three real providers.
- [ ] Implement robust retries, timeout/rate-limit handling and provider-specific error logging.
- [ ] Add real authentication/authorization and role-protected admin actions before public deployment.
- [ ] Implement true incomplete-input clarification and contradiction detection.
- [ ] Implement bounded JSON repair/retry and fail-safe behaviour.
- [ ] Implement actual prompt-injection test cases.
- [ ] Demonstrate real two-model structured comparison and human review on disagreement.
- [ ] Add actual chunking/summarization for long inputs.
- [ ] Use provider-reported token usage and enforce per-user/project budget.
- [ ] Add automated tests and evidence for all ten evaluation tasks.
- [ ] Deploy frontend, backend and database-compatible persistence on ByteXL Nimbus; verify deployed end-to-end workflow.
- [ ] Complete report, screenshots, model comparison and viva preparation.

## Notes
SQLite is suitable for local development. Confirm ByteXL Nimbus persistent-storage support before using SQLite in deployment; if storage is ephemeral, migrate to a managed PostgreSQL database. Do not expose `.env` or API keys in Git.
