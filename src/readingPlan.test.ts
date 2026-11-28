import { expect, it } from "vitest";
import { type Chart } from "./domain";
import { asksPartnership, partnershipEvidence } from "./partnership";
import { isFollowup, readingPlan } from "./readingPlan";
const names = [
  "Sun",
  "Moon",
  "Mars",
  "Mercury",
  "Jupiter",
  "Venus",
  "Saturn",
  "Rahu",
  "Ketu",
];
const chart = {
  utc: "2000-01-01T12:00:00Z",
  asc: 61,
  local: "2000-01-01T17:30:00",
  planets: names.map((name, i) => ({
    name,
    longitude: [242, 199, 303, 232, 9, 215, 14, 93, 273][i],
  })),
} as Chart;
const live = {
  ...chart,
  utc: "2026-11-27T06:30:00Z",
  local: "2026-11-27T12:00:00",
};
it("routes dating questions to the correct profile's seventh lord and period windows", () => {
  const rows = partnershipEvidence(chart, live);
  expect(
    rows.find((r) => r.topic === "Partnership seventh house")?.text,
  ).toContain("Sagittarius. Its ruler is Jupiter");
  for (const q of [
    "When will I get a girlfriend?",
    "Meri gf kab banegi?",
    "When will I meet someone?",
    "शादी कब होगी?",
  ]) {
    const plan = readingPlan(chart, rows, q, [], "Detailed Analysis");
    expect(plan.map((r) => r.title)).toEqual([
      "Your relationship question",
      "Relationship timing",
    ]);
    expect(
      plan[1].rows.some((r) => r.text.includes("Jupiter Antardasha")),
    ).toBe(true);
  }
  expect(asksPartnership("What is my birth date?")).toBe(false);
  expect(
    readingPlan(
      chart,
      rows,
      "What is the capital of France?",
      ["D9"],
      "Detailed Analysis",
    )[0].title,
  ).toBe("General conversation");
  expect(isFollowup("When exactly?")).toBe(true);
  expect(isFollowup("What does that mean?")).toBe(true);
  expect(isFollowup("What does photosynthesis mean?")).toBe(false);
  expect(isFollowup("Why is the sky blue?")).toBe(false);
  expect(isFollowup("What about my job?")).toBe(false);
});
it("keeps unrelated questions in general conversation and requires a birth profile for personal timing", () => {
  const unrelated = {
    topic: "Numerology Personal day",
    text: "Day number 4.",
    source: "Calendar",
  };
  expect(
    readingPlan(
      chart,
      [unrelated],
      "What is the capital of France?",
      [],
      "Detailed Analysis",
    )[0].title,
  ).toBe("General conversation");
  expect(
    readingPlan(
      chart,
      [unrelated],
      "When will I get a boyfriend?",
      [],
      "Detailed Analysis",
    )[0].title,
  ).toBe("Birth profile required");
});
