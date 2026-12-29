# briefready
# BriefReady — From Vague Requests to Verified Project Briefs

> **Clarify Before You Code. Verify Before You Build.**

BriefReady is an AI-powered project requirement verification tool that transforms informal, vague client messages into structured, evidence-linked project briefs. Instead of blindly trusting LLM summaries, every extracted requirement is deterministically verified against the original client text using Python rules.

---

## Live Demo & Links

- **Live App (Vercel):** `[TBD — add after deployment]`
- **Backend API (Render):** `[TBD — add after deployment]`
- **Updated Project PDF:** `[TBD — add link if hosted]`

---

## Key Features

- **Evidence-First AI Extraction:** Links every extracted requirement back to exact quotes from the original request.
- **Deterministic Validation:** Python rules verify each LLM claim against the source text—unsupported claims are flagged instead of assumed confirmed.
- **Classification & Risk Checks:** Separates items into **Confirmed**, **Unclear**, and **Missing**, while flagging vague terms (e.g., *"modern"*, *"ASAP"*) and conflicting goals.
- **Client Clarification Questions:** Generates prioritized questions to resolve gaps before development starts.
- **Editable Brief & Checklist:** Review, edit, and copy the final project brief and deliverables checklist.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React.js, Tailwind CSS (Hosted on Vercel) |
| **Backend API** | Python, FastAPI, Pydantic (Hosted on Render) |
| **AI & Validation** | LLM Structured JSON + Deterministic Python Evidence Matching |
| **Database** | SQLite (Optional brief logs) |

---

## Project Structure

```text
briefready/
├── frontend/          # React + Tailwind CSS web app
├── backend/           # FastAPI service, Pydantic schemas, Python validator
├── test_requests.md   # 12-request evaluation dataset (vague, contradictory, clear)
└── README.md
