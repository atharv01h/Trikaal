import { it, expect } from "vitest";
import { combustion } from "./domain";
import { numberStudy } from "./numbers";
it("reproduces the four May 15 1949 Pinnacles in the published example", () => {
  const study = numberStudy("1949-05-15", "Alice Anne", "2026-11-27");
  expect(
    study.rows.filter((r) => r.system === "Pinnacles").map((r) => r.value),
  ).toEqual(["11", "11", "22", "1"]);
  expect(
    study.rows.filter((r) => r.system === "Challenges").map((r) => r.value),
  ).toEqual(["1", "1", "0", "0"]);
  expect(
    study.rows.filter((r) => r.system === "Calendar").map((r) => r.value),
  ).toEqual(["1", "3", "5", "5"]);
});
it("keeps unsupported spellings unavailable and preserves tied hidden passions", () => {
  expect(
    numberStudy("2000-01-01", "अजय", "2026-01-01").rows.some(
      (r) => r.title === "Expression",
    ),
  ).toBe(false);
  const rows = numberStudy("2000-01-01", "ABC", "2026-01-01").rows;
  expect(rows.find((r) => r.title === "Hidden passion")?.value).toBe("1, 2, 3");
  expect(rows.find((r) => r.title === "Subconscious self")?.value).toBe("3");
});
it("uses shortest solar separation and motion-specific inclusive limits", () => {
  expect(
    combustion({ name: "Mercury", longitude: 12, speed: -1 }, 359)?.active,
  ).toBe(false);
  expect(
    combustion({ name: "Mercury", longitude: 11, speed: -1 }, 359)?.active,
  ).toBe(true);
  expect(
    combustion({ name: "Mercury", longitude: 12, speed: 1 }, 359)?.active,
  ).toBe(true);
  expect(combustion({ name: "Rahu", longitude: 0, speed: -1 }, 0)).toBeNull();
});

import { yoginiPeriods } from "./traditions";
import type { Chart } from "./domain";
it("begins half-way through Bhramari in mid-Ashwini and spans three 36-year cycles", () => {
  const chart = {
    utc: "2000-01-01T12:00:00Z",
    planets: [{}, { longitude: 360 / 54 }],
  } as Chart;
  const ps = yoginiPeriods(chart);
  expect(ps[0].lord).toBe("Bhramari · Mars");
  expect((Date.parse(chart.utc) - ps[0].start) / 86400000).toBeCloseTo(
    2 * 365.25,
    6,
  );
  expect(ps[23].end - ps[0].start).toBe(108 * 365.25 * 86400000);
});
