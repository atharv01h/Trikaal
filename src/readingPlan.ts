// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import { asksPartnership } from "./partnership";
import { type Chart } from "./domain";
import { readingEvidence, type Evidence } from "./evidence";

export function isFollowup(text: string) {
  const q = text.trim();
  if (
    asksPartnership(q) ||
    /\b(job|money|career|numerology|school|education|dasha|transit|sun|moon|mars|d\d+)\b/i.test(
      q,
    )
  )
    return false;
  return /^(why(?:\s+(?:is (?:that|it)|would (?:that|it)|do you say|does (?:that|this)))?\s*[?.! ]*$|how so|when(?: exactly| roughly| then)?[?.! ]*$|what (?:month|year|timeframe)|how (?:soon|long)|is (?:that|it)|will (?:that|it)|can you elaborate|explain (that|this|more)|tell me more|more detail|what (?:about (?:that|this|it|me|next (?:month|year))|does (?:that|this|it) mean)|and (?:then|after that|what about (?:that|this|me))|aur bata|kab tak)/i.test(
    q,
  );
}
// Only ambiguous personal questions use the local model to choose a retrieval topic.
// These labels are never shown as an answer or saved as profile evidence.
export const retrievalTopics = [
  {
    label: "Dating, romance, marriage or finding a partner",
    query: "relationship",
  },
  { label: "Finding work, promotion, profession or business", query: "career" },
  { label: "Saving, earnings or financial resources", query: "income" },
  { label: "Study, school, exams or higher education", query: "education" },
  { label: "Living abroad or changing residence", query: "relocation" },
  { label: "Children, parents or family", query: "family" },
  {
    label: "Personal numbers, name spelling or calendar cycles",
    query: "numerology",
  },
  { label: "Personality, character or temperament", query: "personality" },
  {
    label: "Current astrological periods and transits",
    query: "dasha and transits",
  },
  {
    label: "General conversation, practical advice or another subject",
    query: "",
  },
];
export interface ReadingSection {
  title: string;
  rows: Evidence[];
}
export function readingPlan(
  c: Chart,
  rows: Evidence[],
  question: string,
  scopes: string[],
  depth: string,
): ReadingSection[] {
  const plain = question.toLowerCase();
  if (
    /\b(capital of|translate|write (?:a|an) (?:poem|letter|story)|recipe|programming|debug (?:this|my) code)\b/.test(
      plain,
    )
  )
    return [{ title: "General conversation", rows: [] }];
  const query = [question, ...scopes].join(" ");
  const broad =
    /overview|complete (kund|chart|profile)|full (kund|chart|reading)|comprehensive (chart|reading)/i.test(
      query,
    );
  const requestedTiming = /when|how soon|how long|kab|कब|कधी/i.test(question);
  const forecastTopic =
    /job|career|work|new role|promot|interview|business|educat|exam|wealth|income|money|abroad|children|family/i.test(
      query,
    );
  const timing =
    /dasha|dasa|दशा|period lord|antardasha/i.test(query) ||
    (requestedTiming && forecastTopic);
  const transits = /transit|trasist|gochar|गोचर/i.test(query);
  const career =
    /career|profession|livelihood|occupation|job|promot|interview|employment|business|naukri|नौकरी|काम/i.test(
      query,
    );
  const groups: ReadingSection[] = [];
  const find = (regex: RegExp) => rows.filter((r) => regex.test(r.topic));
  const add = (title: string, items: Evidence[]) => {
    const unique = Array.from(
      new Map(items.map((r) => [r.topic + "\n" + r.text, r])).values(),
    );
    if (unique.length) groups.push({ title, rows: unique });
  };
  const unavailable = query.match(
    /shad[ -]?bala|bhava[ -]?bala|kala[ -]?sarpa|manglik|mangal[ -]?dosha/i,
  );
  if (unavailable)
    add("Calculation coverage", [
      {
        topic: "Calculation unavailable",
        text:
          unavailable[0] +
          " is outside the implemented calculation set. This profile has no verified result for it.",
        source: "Trikaal feature coverage",
      },
    ]);
  if (career)
    add(
      "Career and the tenth house",
      [
        ...find(/^Traditional interpretation career|^Career livelihood/),
        ...find(/^D10 Dashamsha$/),
      ].slice(0, 6),
    );
  const romance = asksPartnership(query);
  if (romance) {
    const facts = find(/^Partnership /);
    if (facts.length) {
      add(
        "Your relationship question",
        facts.filter((r) => /scope|seventh house|Navamsha/.test(r.topic)),
      );
      add(
        "Relationship timing",
        facts.filter((r) =>
          /period windows|subperiod|transit check/.test(r.topic),
        ),
      );
    } else {
      add("Birth profile required", [
        {
          topic: "Profile selection",
          text: "Select a saved birth profile to calculate its seventh lord, Navamsha and dasha periods. The observation-site chart describes this moment in the sky.",
          source: "Chart context",
        },
      ]);
    }
  }
  const subjects: [RegExp, string, number[], string][] = [
    [
      /educat|study|learning|exam|school|college|university|padhai/i,
      "Education indicators",
      [4, 5],
      "D24 Chaturvimshamsha",
    ],
    [
      /financ|income|wealth|money|savings|paisa|पैसे/i,
      "Resources and income",
      [2, 11],
      "D2 Hora",
    ],
    [
      /spiritual|devotion|religio/i,
      "Spiritual practice",
      [9, 12],
      "D20 Vimshamsha",
    ],
    [
      /abroad|overseas|immigra|relocat/i,
      "Home and travel",
      [4, 9, 12],
      "D4 Chaturthamsha",
    ],
    [/children|family|parenthood/i, "Family indicators", [5], "D7 Saptamsha"],
    [/personality|temperament/i, "Lagna and the Moon", [1], "Lagna ascendant"],
  ];
  for (const [pattern, title, houses, division] of subjects)
    if (pattern.test(query)) {
      const relevant = rows.filter(
        (r) =>
          houses.some((h) => r.topic === "Bhava house " + h) ||
          r.topic === division ||
          r.topic === "D1 Moon longitude house nakshatra",
      );
      if (relevant.length) add(title, relevant);
    }
  const dates = find(/^Active Vimshottari/);
  if (/yogini/i.test(query)) add("Yogini timing", find(/^Yogini current/));
  if (
    (timing && !/yogini/i.test(query)) ||
    broad ||
    scopes.includes("Vimshottari")
  )
    add("Dasha timing", [
      ...dates,
      ...find(/^Dasha commencement traditional interpretation/),
    ]);
  if (transits || broad || (requestedTiming && forecastTopic))
    add(
      "Transits to the natal chart",
      [
        ...find(/^Transit and active dasha lord/),
        ...find(/^Transit to natal/).slice(0, 2),
        ...find(/^Live transits natal houses/),
      ].slice(0, 6),
    );
  const explicit = scopes.flatMap((v) => {
    if (v === "Vimshottari" || v === "Live transits") return [];
    const scoped = rows.filter(
      (r) => r.topic === v || r.topic.startsWith(v + " "),
    );
    return scoped.length
      ? [
          {
            title: v,
            rows: readingEvidence(c, scoped, question, v).slice(0, 4),
          },
        ]
      : [{ title: v, rows: readingEvidence(c, rows, question, v).slice(0, 4) }];
  });
  for (const s of explicit) add(s.title, s.rows);
  if (broad)
    add("Natal and divisional context", [
      ...find(/^Lagna ascendant$/),
      ...find(/^D1 Moon longitude/),
      ...find(/^Traditional interpretation vargottama/),
      ...find(/^D9 Navamsha$/),
    ]);
  const chartTerms =
    /\b(planets?|rashi|kundali|kundli|horoscope|moon|sun|mars|mercury|jupiter|venus|saturn|rahu|ketu|lagna|ascendant|houses?|nakshatra|yogas?|doshas?|sunrise|sunset|panchang|muhurta|birth|profile|notes?|numerology|ashtakavarga|ayanamsa|longitude|varga|jaimini|kp|karaka|dignity|d\d+)\b|जन्म|कुंडली|चंद्र|शनि|गुरु|दशा/i;
  if (!groups.length && !scopes.length && !chartTerms.test(query))
    return [{ title: "General conversation", rows: [] }];
  const other = readingEvidence(c, rows, question, "");
  if (
    !groups.length ||
    (/D\s*\d+|navamsha|numerology|yogini/i.test(question) && !scopes.length)
  )
    add("Chart findings", other);
  if (!groups.length) return [{ title: "Available evidence", rows: [] }];
  if (depth === "Quick Answer") {
    const answers = groups.flatMap((g) => g.rows.slice(0, 2));
    return [{ title: "Answer", rows: answers.slice(0, 6) }];
  }
  return groups;
}
