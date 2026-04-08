# InterviewBot — screening evaluation (NLU + LLM)

Enterprise-style **post-interview** evaluation for the coding exercise: after five adaptive questions, the system produces a **structured report object** (`InterviewReportPayload`) from **CV**, **job description**, **questions**, and **answers**.

- **NLU** (`src/nlu.js`): sentiment scoring + JD–answer keyword overlap (deterministic features for auditability).
- **LLM** (`src/llmReport.js`): OpenAI-compatible chat completion with **JSON mode**, validated by **Zod**. Without `OPENAI_API_KEY`, a **mock** report is returned so the repo runs offline.

## High-level system structure (product context)

| Area | Notes |
|------|--------|
| **Identity** | Hiring manager uploads JD + CV mappings; interviewee joins via PSTN or web after auth. |
| **Context retrieval** | After authentication, backend loads the correct CV + JD (not implemented in this exercise repo). |
| **Adaptive loop** | Five questions, dynamically chosen (orchestration not in this repo — inputs are the final Q&A list). |
| **Evaluation** | This repo: NLU → LLM → `InterviewReportPayload` for hiring advice. |
| **Data residency** | Host **app**, **storage**, **NLU**, and **LLM** in the same compliance region (e.g. Azure OpenAI in **West Europe** / **North Europe** for EU tenants; no cross-border model calls for EU data). Voice streams should be processed in-region and minimized (retention policies, DPIA). |

## Workflow diagram

```mermaid
flowchart LR
  subgraph ingest["Ingest (authenticated)"]
    CV[CV text]
    JD[Job description]
    Q[Five questions]
    A[Five answers]
  end

  subgraph nlu["NLU layer (regional worker)"]
    VADER[VADER sentiment]
    KW[JD keyword overlap]
    NER[Optional spaCy NER]
    FEAT[PerAnswerNLUFeatures]
    VADER --> FEAT
    KW --> FEAT
    NER --> FEAT
  end

  subgraph llm["LLM layer (same residency)"]
    PROMPT[Structured JSON prompt]
    GEN[Model generates profile + role fit]
    PROMPT --> GEN
  end

  subgraph out["Output"]
    REP[InterviewReportPayload]
    PDF[Report / ATS UI]
    REP --> PDF
  end

  CV --> PROMPT
  JD --> KW
  JD --> PROMPT
  Q --> PROMPT
  A --> VADER
  A --> KW
  A --> NER
  FEAT --> PROMPT
  GEN --> REP
```

Source: [`docs/workflow.mmd`](docs/workflow.mmd).

## Output data structure (exercise contract)

Top-level type: **`InterviewReportPayload`** — see [`src/models.js`](src/models.js).

- **`profile`**: `CandidateProfile` (summary, strengths, gaps, communication scores).
- **`role_fit`**: `RoleFitEvaluation` (scores, `proceed` / `maybe` / `reject`, rationale, risks, competency breakdown).
- **`per_turn`**: enriched `QuestionAnswerBundle` list (includes **NLU** per answer).
- **`provenance`**: NLU backend label and whether the LLM was mocked.

## Quick start

```bash
cd chatbot-assessment
npm install
npm run start
npm run start:json
```

Copy `.env.example` to `.env` and set `OPENAI_API_KEY` (and optional `OPENAI_BASE_URL` for Azure OpenAI) for real LLM output.

## Git

```bash
git init
git add .
git commit -m "Initial InterviewBot evaluation pipeline (NLU + LLM)"
git remote add origin <your-repo-url>
git push -u origin main
```

## License

MIT — adjust for your employer if needed.
