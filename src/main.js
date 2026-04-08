import "dotenv/config";
import { InterviewEvaluator } from "./evaluator.js";

function sampleInputs() {
  const cv = `
Jane Doe — Software Engineer
8 years backend development, Python, FastAPI, PostgreSQL, Kubernetes.
Led migration of monolith to microservices; mentored 3 juniors.
  `.trim();

  const jd = `
Senior Backend Engineer — EU Remote
Requirements: Python, REST API design, Docker/Kubernetes, PostgreSQL,
experience with event-driven architecture and GDPR-aware systems.
  `.trim();

  const turns = [
    {
      question_id: "q1",
      question_text: "Describe a complex backend system you owned end-to-end.",
      answer_text:
        "I owned the order service at Acme. We used Python FastAPI, PostgreSQL, and Kubernetes. I introduced event-driven updates with a message broker so downstream services stayed in sync."
    },
    {
      question_id: "q2",
      question_text: "How do you approach data protection in distributed systems?",
      answer_text:
        "We minimized PII in logs, encrypted data at rest, and used regional clusters so EU customer data never left the EU. Access was role-based and audited."
    },
    {
      question_id: "q3",
      question_text: "Tell me about a production incident you resolved.",
      answer_text:
        "A memory leak in a worker caused elevated latency. I added profiling, patched the leak, and added SLO alerts tied to Kubernetes pod restarts."
    },
    {
      question_id: "q4",
      question_text: "How do you mentor less experienced engineers?",
      answer_text:
        "I pair on design docs, review code with a growth mindset, and assign incrementally harder tasks with clear success criteria."
    },
    {
      question_id: "q5",
      question_text: "Why this role and what do you want to learn next?",
      answer_text:
        "I want deeper ownership of GDPR-heavy systems at scale and to sharpen reliability engineering across multi-region Kubernetes."
    }
  ];

  return { cv_text: cv, job_description_text: jd, turns };
}

async function main() {
  const jsonMode = process.argv.includes("--json");
  const evaluator = new InterviewEvaluator();
  const report = await evaluator.evaluate(sampleInputs());

  if (jsonMode) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    return;
  }

  console.log("InterviewBot — sample run complete.\n");
  console.log("Provenance:", report.provenance);
  console.log("\n--- Executive summary (excerpt) ---\n");
  console.log(report.profile.executive_summary);
  console.log("\n--- Recommendation ---\n");
  console.log(`${report.role_fit.recommendation} - ${report.role_fit.primary_rationale}`);
  console.log("\nFull JSON available via: npm run start:json");
}

main().catch((err) => {
  console.error("Execution failed:", err.message);
  process.exit(1);
});

