// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import { numberTheme } from "./numberThemes";
import { numerology } from "./domain";
export const digitSum = (n: number) =>
  Array.from(String(n), Number).reduce((a, b) => a + b, 0);
export function reduceNumber(n: number, masters = false): number {
  while (n > 9 && !(masters && [11, 22, 33].includes(n))) n = digitSum(n);
  return n;
}
const alphabet = (c: string) => ((c.charCodeAt(0) - 65) % 9) + 1;
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
export interface NumberFinding {
  system: string;
  title: string;
  value: string;
  method: string;
}
export function numberStudy(birth: string, name: string, when: string) {
  const [y, m, d] = birth.slice(0, 10).split("-").map(Number),
    [cy, cm, cd] = when.slice(0, 10).split("-").map(Number);
  const n = numerology(birth.slice(0, 10), name),
    rows: NumberFinding[] = [];
  const add = (
    system: string,
    title: string,
    value: number | string,
    method: string,
  ) => rows.push({ system, title, value: String(value), method });
  const single = (v: number) => reduceNumber(v),
    master = (v: number) => reduceNumber(v, true);
  const addSum = (
    system: string,
    title: string,
    values: number[],
    preserve = false,
  ) => {
    const total = sum(values),
      value = reduceNumber(total, preserve);
    add(
      system,
      title,
      value,
      values.join(" + ") +
        " = " +
        total +
        (total === value ? "" : " → " + value),
    );
    return value;
  };
  addSum("Indian date numbers", "Mulank", Array.from(String(d), Number));
  addSum("Indian date numbers", "Bhagyank", n.digits);
  addSum("Pythagorean", "Life path · whole-date convention", n.digits, true);
  const colors = [
    "",
    "brown, yellow, gold",
    "green, cream, white",
    "mauve, lilac, violet",
    "blue-grey, electric blue",
    "white and pale grey",
    "blue, rose, pink",
    "pastel green and pale gold",
    "charcoal, navy, purple",
    "crimson, rose, red-purple",
  ];
  const lastDay = new Date(Date.UTC(cy, cm, 0)).getUTCDate();
  const dates = Array.from({ length: lastDay }, (_, i) => i + 1).filter(
    (i) => single(i) === n.birth,
  );
  add(
    "Cheiro · birth-day symbolism",
    "Birth-number dates",
    dates.join(", "),
    "Dates in the selected month with the same digit root as the birthday. This is a traditional association.",
  );
  add(
    "Cheiro · birth-day symbolism",
    "Associated colours",
    colors[n.birth],
    "Birth day " +
      d +
      " reduces to " +
      n.birth +
      ". Cheiro’s Book of Numbers, chapter XXVII.",
  );
  const period = [master(m), master(d), master(y)];
  const life = addSum(
    "Pythagorean",
    "Life path · component convention",
    period,
    true,
  );
  add("Pythagorean", "Birthday", d, "Calendar day of birth, before reduction.");
  addSum("Pythagorean", "Attitude", [m, d]);
  if (n.expression !== null) {
    const words = name
      .trim()
      .toUpperCase()
      .split(/[^A-Z]+/)
      .filter(Boolean);
    const letters = words.join("").split(""),
      values = letters.map(alphabet);
    const byLetter = (chars: string[]) =>
      chars.map((c) => c + "=" + alphabet(c)).join(" · ");
    for (const [title, chars] of [
      ["Expression", letters],
      ["Soul urge", letters.filter((c) => "AEIOU".includes(c))],
      ["Personality", letters.filter((c) => !"AEIOU".includes(c))],
    ] as [string, string[]][]) {
      const total = sum(chars.map(alphabet));
      add(
        "Pythagorean",
        title,
        chars.length ? master(total) : "Unavailable",
        chars.length
          ? byLetter(chars) + " · total " + total
          : "No qualifying letters in this spelling.",
      );
    }
    addSum("Pythagorean", "Maturity", [life, n.expression], true);
    addSum(
      "Pythagorean",
      "Balance",
      words.map((w) => alphabet(w[0])),
    );
    addSum("Pythagorean", "Rational thought", [
      d,
      ...words[0].split("").map(alphabet),
    ]);
    const counts = Array.from(
      { length: 9 },
      (_, i) => values.filter((v) => v === i + 1).length,
    );
    const byCount = (f: (n: number) => boolean) =>
      counts.flatMap((v, i) => (f(v) ? [i + 1] : []));
    add(
      "Pythagorean",
      "Hidden passion",
      byCount((v) => v === Math.max(...counts)).join(", "),
      "Most frequent name values, including ties. Frequency " +
        Math.max(...counts) +
        ".",
    );
    add(
      "Pythagorean",
      "Karmic lessons",
      byCount((v) => v === 0).join(", ") || "None",
      "Absent values in the name. Counts for 1–9: " + counts.join(", ") + ".",
    );
    add(
      "Pythagorean",
      "Subconscious self",
      byCount((v) => v > 0).length,
      "Count of distinct values in the name.",
    );
    const rootDifference = (x: number, z: number) =>
      Math.abs(single(x) - single(z));
    add(
      "Pythagorean",
      "Life path–expression bridge",
      rootDifference(life, n.expression),
      "Difference between the digit roots of component life path " +
        life +
        " and expression " +
        n.expression +
        ".",
    );
    if (n.personality && n.soul)
      add(
        "Pythagorean",
        "Heart–personality bridge",
        rootDifference(n.soul, n.personality),
        "Difference between the digit roots of soul urge " +
          n.soul +
          " and personality " +
          n.personality +
          ".",
      );
    const groups = [
      "",
      "AIJQY",
      "BKR",
      "CGLS",
      "DMT",
      "EHNX",
      "UVW",
      "OZ",
      "FP",
    ];
    add(
      "Chaldean",
      "Name compound",
      n.chaldean!,
      letters
        .map((c) => c + "=" + groups.findIndex((s) => s.includes(c)))
        .join(" · ") +
        " · root " +
        single(n.chaldean!),
    );
  }
  const debts = [13, 14, 16, 19];
  const compounds = [
    { label: "birthday", total: d },
    { label: "component life path", total: sum(period) },
  ];
  if (n.expression !== null) {
    const chars = name
      .toUpperCase()
      .replace(/[^A-Z]/g, "")
      .split("");
    for (const [label, set] of [
      ["expression", chars],
      ["soul urge", chars.filter((l) => "AEIOU".includes(l))],
      ["personality", chars.filter((l) => !"AEIOU".includes(l))],
    ] as [string, string[]][])
      compounds.push({ label, total: sum(set.map(alphabet)) });
  }
  const debtHits: string[] = [],
    masterHits: string[] = [];
  for (const { label, total } of compounds) {
    let v = total;
    while (v >= 10) {
      if (debts.includes(v)) debtHits.push(label + " " + v);
      if ([11, 22, 33].includes(v)) {
        masterHits.push(label + " " + v);
        break;
      }
      v = digitSum(v);
    }
  }
  add(
    "Pythagorean",
    "Karmic debt compounds",
    debtHits.join(", ") || "None",
    "Checks 13, 14, 16 and 19 during reduction of the birthday and available core totals. This term describes a numerology convention.",
  );
  add(
    "Pythagorean",
    "Master numbers",
    masterHits.join(", ") || "None",
    "Checks birthday, component life path and available core name totals for retained 11, 22 and 33.",
  );
  const [a, b, c] = period;
  const first = master(a + b),
    second = master(b + c),
    end = 36 - single(life);
  const ranges = [
    "birth–" + end,
    "next 9 years",
    "following 9 years",
    "thereafter",
  ];
  [
    [a, b],
    [b, c],
    [first, second],
    [a, c],
  ].forEach((v, i) =>
    addSum("Pinnacles", "Pinnacle " + (i + 1) + " · " + ranges[i], v, true),
  );
  const [ma, da, yr] = period.map(single);
  const diff1 = Math.abs(ma - da),
    diff2 = Math.abs(da - yr);
  [
    [ma, da],
    [da, yr],
    [diff1, diff2],
    [ma, yr],
  ].forEach(([x, z], i) =>
    add(
      "Challenges",
      "Challenge " + (i + 1),
      Math.abs(x - z),
      "Absolute difference between " + x + " and " + z + ".",
    ),
  );
  period.forEach((v, i) =>
    add(
      "Period cycles",
      "Period " + (i + 1),
      v,
      [
        "Birth month until age " + end,
        "Birth day for the next 27 years",
        "Birth year thereafter",
      ][i],
    ),
  );
  const universal = addSum(
    "Calendar",
    "Universal year",
    Array.from(String(cy), Number),
  );
  const personal = addSum("Calendar", "Personal year", [m, d, universal]);
  const month = addSum("Calendar", "Personal month", [personal, cm]);
  addSum("Calendar", "Personal day", [month, cd]);
  const grid = [4, 9, 2, 3, 5, 7, 8, 1, 6].map((digit) => ({
    digit,
    count: n.digits.filter((v) => v === digit).length,
  }));
  const planes = [
    [4, 9, 2],
    [3, 5, 7],
    [8, 1, 6],
    [4, 3, 8],
    [9, 5, 1],
    [2, 7, 6],
    [4, 5, 6],
    [2, 5, 8],
  ];
  for (const line of planes) {
    const present = line.filter((v) => n.digits.includes(v));
    add(
      "Lo Shu",
      "Line " + line.join("–"),
      present.length === 3
        ? "Complete"
        : present.length === 0
          ? "Empty"
          : "Partial",
      "Present digits: " +
        (present.join(", ") || "none") +
        ". Birth-date zeros are omitted.",
    );
  }
  const core = rows.filter((r) =>
    [
      "Life path · component convention",
      "Expression",
      "Soul urge",
      "Personality",
      "Maturity",
      "Personal year",
    ].includes(r.title),
  );
  const themes = Array.from(new Set(core.map((r) => Number(r.value)))).flatMap(
    (value) => {
      const meaning = numberTheme(value);
      if (!meaning) return [];
      return [
        {
          value,
          factors: core
            .filter((r) => Number(r.value) === value)
            .map((r) => r.title),
          ...meaning,
        },
      ];
    },
  );
  return { rows, grid, themes };
}
