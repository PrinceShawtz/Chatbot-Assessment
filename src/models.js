import { z } from "zod";

export const HiringRecommendationSchema = z.enum(["proceed", "maybe", "reject"]);

export const ExtractedEntitySchema = z.object({
  text: z.string(),
  label: z.string(),
  start_char: z.number().int().nullable().optional(),
  end_char: z.number().int().nullable().optional()
});

export const PerAnswerNLUFeaturesSchema = z.object({
  sentiment_compound: z.number().min(-1).max(1),
  sentiment_label: z.enum(["positive", "neutral", "negative"]),
  word_count: z.number().int().min(0),
  key_phrases_matched_from_jd: z.array(z.string()).default([]),
  entities: z.array(ExtractedEntitySchema).default([]),
  extras: z.record(z.any()).default({})
});

export const QuestionAnswerBundleSchema = z.object({
  question_id: z.string(),
  question_text: z.string(),
  answer_text: z.string(),
  nlu: PerAnswerNLUFeaturesSchema.nullish()
});

export const InterviewInputsSchema = z.object({
  cv_text: z.string(),
  job_description_text: z.string(),
  turns: z.array(QuestionAnswerBundleSchema).min(1)
});

export const CompetencyScoreSchema = z.object({
  name: z.string(),
  score_0_to_100: z.number().min(0).max(100),
  evidence: z.string()
});

export const CommunicationAssessmentSchema = z.object({
  clarity_score_0_to_100: z.number().min(0).max(100),
  structure_notes: z.string(),
  red_flags: z.array(z.string()).default([])
});

export const CandidateProfileSchema = z.object({
  executive_summary: z.string(),
  top_strengths: z.array(z.string()),
  development_areas: z.array(z.string()),
  communication: CommunicationAssessmentSchema
});

export const RoleFitEvaluationSchema = z.object({
  overall_fit_score_0_to_100: z.number().min(0).max(100),
  recommendation: HiringRecommendationSchema,
  confidence_0_to_1: z.number().min(0).max(1),
  primary_rationale: z.string(),
  risk_factors: z.array(z.string()).default([]),
  competency_breakdown: z.array(CompetencyScoreSchema)
});

export const ReportProvenanceSchema = z.object({
  nlu_backend: z.string(),
  llm_model: z.string().nullable().optional(),
  llm_mocked: z.boolean().default(false)
});

export const InterviewReportPayloadSchema = z.object({
  profile: CandidateProfileSchema,
  role_fit: RoleFitEvaluationSchema,
  per_turn: z.array(QuestionAnswerBundleSchema),
  provenance: ReportProvenanceSchema
});

