import { InterviewInputsSchema } from "./models.js";
import { generateReportLlm } from "./llmReport.js";
import { enrichAllTurns } from "./nlu.js";

export class InterviewEvaluator {
  async evaluate(inputs) {
    const parsed = InterviewInputsSchema.parse(inputs);
    const enrichedTurns = enrichAllTurns(parsed.turns, parsed.job_description_text);
    const enriched = {
      cv_text: parsed.cv_text,
      job_description_text: parsed.job_description_text,
      turns: enrichedTurns
    };
    return generateReportLlm(enriched);
  }
}

