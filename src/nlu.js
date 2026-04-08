import Sentiment from "sentiment";

const sentiment = new Sentiment();

function tokenizeForOverlap(text) {
  return (text.toLowerCase().match(/[a-z0-9]+/g) || []);
}

function jdTermCandidates(jdText, minLen = 4, topN = 80) {
  const tokens = tokenizeForOverlap(jdText).filter((t) => t.length >= minLen);
  const common = new Set(["with", "from", "that", "this", "your", "will", "have", "work", "team"]);
  const counts = new Map();

  for (const token of tokens) {
    if (common.has(token)) continue;
    counts.set(token, (counts.get(token) || 0) + 1);
  }

  return new Set(
    [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([word]) => word)
  );
}

function normalizeSentiment(score) {
  const normalized = Math.max(-1, Math.min(1, score / 5));
  if (normalized >= 0.05) return { compound: normalized, label: "positive" };
  if (normalized <= -0.05) return { compound: normalized, label: "negative" };
  return { compound: normalized, label: "neutral" };
}

export function enrichTurnWithNlu(turn, jdText) {
  const answer = (turn.answer_text || "").trim();
  const sentimentResult = answer ? sentiment.analyze(answer) : { score: 0 };
  const { compound, label } = normalizeSentiment(sentimentResult.score);
  const tokensAnswer = new Set(tokenizeForOverlap(answer));
  const jdVocab = jdTermCandidates(jdText);
  const matched = [...tokensAnswer].filter((t) => jdVocab.has(t)).sort();

  return {
    ...turn,
    nlu: {
      sentiment_compound: compound,
      sentiment_label: label,
      word_count: answer ? answer.split(/\s+/).filter(Boolean).length : 0,
      key_phrases_matched_from_jd: matched.slice(0, 40),
      entities: [],
      extras: { ner_backend: "none" }
    }
  };
}

export function enrichAllTurns(turns, jdText) {
  return turns.map((turn) => enrichTurnWithNlu(turn, jdText));
}

