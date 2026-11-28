// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
// Traditional associations are paraphrased. The reflection questions are Trikaal editorial material.
const associations: Record<number, [string, string, string, string]> = {
  1: [
    "Initiative",
    "Independence can become impatience.",
    "Starting a project or making a decision",
    "Where could a partner share the decision?",
  ],
  2: [
    "Cooperation",
    "Sensitivity can make disagreement difficult.",
    "Mediating or coordinating people",
    "Can you state a preference before finding a compromise?",
  ],
  3: [
    "Expression",
    "Many ideas can compete for attention.",
    "Writing, speaking or creative collaboration",
    "Which conversation would benefit from more listening?",
  ],
  4: [
    "Structure",
    "A dependable routine can become rigid.",
    "Planning, maintaining or organizing work",
    "Which shared routine would you like to change?",
  ],
  5: [
    "Adaptability",
    "Frequent change can interrupt follow-through.",
    "Exploring options and responding to change",
    "What commitment makes exploration easier for both people?",
  ],
  6: [
    "Responsibility",
    "Offering care can become taking on too much.",
    "Teaching, supporting or improving a shared setting",
    "Where would asking for help be fairer?",
  ],
  7: [
    "Inquiry",
    "Time spent in reflection can become isolation.",
    "Research, observation and specialist study",
    "How do you communicate a need for time alone?",
  ],
  8: [
    "Organization",
    "A focus on results can obscure other priorities.",
    "Managing responsibilities and tangible resources",
    "Which shared goal matters beyond its measurable result?",
  ],
  9: [
    "Service",
    "Broad concern can make boundaries hard to set.",
    "Community work and bringing projects to completion",
    "Which obligation are you ready to bring to a close?",
  ],
  11: [
    "Inspiration",
    "High sensitivity can feel demanding.",
    "Communicating an idea in a form others can use",
    "What helps turn a shared aspiration into a concrete next step?",
  ],
  22: [
    "Practical vision",
    "Ambitious plans can become overwhelming.",
    "Organizing a complex long-term project",
    "How can responsibilities be shared at a manageable scale?",
  ],
  33: [
    "Teaching and service",
    "Responsibility for others can crowd out personal limits.",
    "Mentoring and patient instruction",
    "What would sustainable support look like?",
  ],
};
export function numberTheme(v: number) {
  const r = associations[v];
  return r
    ? { theme: r[0], tension: r[1], work: r[2], reflection: r[3] }
    : null;
}
