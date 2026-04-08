import OpenAI from "openai";
import {
  CandidateProfileSchema,
  InterviewReportPayloadSchema,
  RoleFitEvaluationSchema
} from "./models.js";

function nluBackendLabel() {
  return "sentiment + jd_keyword_overlap (NER optional)";
}

function buildSystemPrompt() {
  return `You are an expert technical recruiter and hiring manager assistant.
You receive a candidate CV, a job description, five interview Q&A items, and
per-answer NLU features (sentiment, JD keyword overlap, optional entities).

Return strictly JSON object (no markdown fences):
{
  "profile": {
    "executive_summary": string,
    "top_strengths": string[],
    "development_areas": string[],
    "communication": {
      "clarity_score_0_to_100": number,
      "structure_notes": string,
      "red_flags": string[]
    }
  },
  "role_fit": {
    "overall_fit_score_0_to_100": number,
    "recommendation": "proceed" | "maybe" | "reject",
    "confidence_0_to_1": number,
    "primary_rationale": string,
    "risk_factors": string[],
    "competency_breakdown": [
      { "name": string, "score_0_to_100": number, "evidence": string }
    ]
  }
}

Rules:
- Ground every score and bullet in CV, JD, or answers.
- Use NLU signals as auxiliary evidence only.
- Keep recommendation consistent with overall_fit_score.
- Include 3-6 competency items.`;
}

function userContent(inputs) {
  return JSON.stringify({
    cv_text: inputs.cv_text.slice(0, 12000),
    job_description_text: inputs.job_description_text.slice(0, 12000),
    turns: inputs.turns
  });
}

function mockReport(inputs) {
  const avgOverlap =
    inputs.turns.reduce((sum, t) => sum + ((t.nlu?.key_phrases_matched_from_jd || []).length), 0) /
    Math.max(inputs.turns.length, 1);
  const base = Math.min(88, 58 + avgOverlap * 2);

  return {
    profile: {
      executive_summary:
        "Mock mode (no LLM key): candidate discussed themes overlapping JD keywords. Use live model for production narrative.",
      top_strengths: ["Demonstrates role-relevant keyword coverage in interview responses."],
      development_areas: ["Needs deeper evidence on system design trade-offs."],
      communication: {
        clarity_score_0_to_100: Number(base.toFixed(1)),
        structure_notes: "Answers were concise and generally well-structured.",
        red_flags: []
      }
    },
    role_fit: {
      overall_fit_score_0_to_100: Number(base.toFixed(1)),
      recommendation: "maybe",
      confidence_0_to_1: 0.45,
      primary_rationale: "Mock evaluation only—configure OPENAI_API_KEY or Azure OpenAI for live advice.",
      risk_factors: ["LLM not invoked; narrative quality is placeholder-level."],
      competency_breakdown: [
        {
          name: "Role knowledge",
          score_0_to_100: Number(base.toFixed(1)),
          evidence: "Keyword overlap between answers and JD requirements."
        },
        {
          name: "Communication",
          score_0_to_100: 72,
          evidence: "Sentence coherence and answer completeness from NLU heuristics."
        }
      ]
    }
  };
}

function assemblePayload(data, turns, provenance) {
  const profile = CandidateProfileSchema.parse(data.profile);
  const roleFit = RoleFitEvaluationSchema.parse(data.role_fit);
  return InterviewReportPayloadSchema.parse({
    profile,
    role_fit: roleFit,
    per_turn: turns,
    provenance
  });
}

export async function generateReportLlm(inputs) {
  const apiKey = process.env.OPENAI_API_KEY || process.env.AZURE_OPENAI_API_KEY;
  const baseUrl = process.env.OPENAI_BASE_URL;
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  let provenance = {
    nlu_backend: nluBackendLabel(),
    llm_model: model,
    llm_mocked: false
  };

  if (!apiKey) {
    provenance = { ...provenance, llm_model: null, llm_mocked: true };
    return assemblePayload(mockReport(inputs), inputs.turns, provenance);
  }

  const client = baseUrl ? new OpenAI({ apiKey, baseURL: baseUrl }) : new OpenAI({ apiKey });
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;
  const modelName = deployment || model;

  const completion = await client.chat.completions.create({
    model: modelName,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: buildSystemPrompt() },
      { role: "user", content: userContent(inputs) }
    ],
    temperature: 0.35
  });

  const raw = completion.choices?.[0]?.message?.content || "{}";
  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    throw new Error(`LLM returned non-JSON: ${String(raw).slice(0, 500)}`);
  }

  return assemblePayload(data, inputs.turns, provenance);
}

