// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import {
  type Chart,
  dasha,
  subperiods,
  division,
  signs,
  sign,
  mod,
} from "./domain";
import { classical, lords } from "./traditions";
import type { Evidence } from "./evidence";

export function asksPartnership(text: string) {
  return /\b(girl\s?friend|boy\s?friend|gf|bf|dating|romance|romantic|crush|marry|married|marriage|wife|husband|partner(?:ship)?|spouse|relationship|soul\s?mate|love life|fall in love|find love|meet someone|find someone|start seeing someone|shaadi|shadi|pyaar|pyar)\b|शादी|प्रेम|जीवनसाथी|गर्लफ्रेंड|प्रेयसी|विवाह|लग्न कधी/i.test(
    text,
  );
}
export function partnershipEvidence(natal: Chart, live: Chart): Evidence[] {
  const seventh = (sign(natal.asc) + 6) % 12,
    ruler = lords[seventh],
    ascLord = lords[sign(natal.asc)];
  const residents = natal.planets.filter(
    (b) => classical.includes(b.name) && sign(b.longitude) === seventh,
  );
  const lord = natal.planets.find((b) => b.name === ruler)!;
  const candidates = new Set([ruler, ...residents.map((b) => b.name)]);
  const at = Date.parse(live.utc),
    periods = dasha(natal);
  const date = (t: number) => new Date(t).toISOString().slice(0, 10);
  const reason = (name: string) =>
    [
      name === ruler ? "rules the seventh sign" : "",
      residents.some((b) => b.name === name) ? "occupies the seventh sign" : "",
    ]
      .filter(Boolean)
      .join(" and ");
  const source =
    "Mantreswara · Phaladeepika X.13 · seventh-house ruler and occupant branches, whole-sign convention";
  const windows = periods
    .filter((v) => v.end > at && candidates.has(v.lord))
    .slice(0, 2);
  const sub = periods
    .flatMap((m) => subperiods(m).map((s) => ({ ...s, major: m.lord })))
    .find((s) => s.end > at && s.lord === ruler);
  const transit = live.planets.find((b) => b.name === ascLord)!;
  const nav = division(lord.longitude, 9),
    navHouse = mod(nav - division(natal.asc, 9), 12) + 1;
  return [
    {
      topic: "Partnership question scope",
      text: "A birth chart cannot determine when someone will become your girlfriend, boyfriend or partner. Dating depends on meeting someone and on mutual interest. The classical rule here concerns marriage. Its calendar intervals are a traditional comparison for a relationship question, with no established probability of meeting someone.",
      source: "Interpretive scope of Phaladeepika X.13",
    },
    {
      topic: "Partnership seventh house",
      text:
        "The seventh sign from Lagna is " +
        signs[seventh] +
        ". Its ruler is " +
        ruler +
        ", placed in " +
        signs[sign(lord.longitude)] +
        " in natal D1. Classical planets in the seventh sign: " +
        (residents.map((v) => v.name).join(", ") || "none") +
        ". These facts identify which period rulers can be compared under the selected rule.",
      source,
    },
    {
      topic: "Partnership Navamsha",
      text:
        ruler +
        ", the natal seventh lord, occupies " +
        signs[nav] +
        " in D9 Navamsha, whole-sign house " +
        navHouse +
        ". D9 is derived from ninth-parts of each sign and depends on the recorded birth time, especially for its rising sign.",
      source: "Parashari Navamsha and whole-sign houses",
    },
    {
      topic: "Partnership period windows",
      text: windows.length
        ? windows
            .map(
              (v) =>
                (v.start <= at ? "Active" : "Upcoming") +
                " " +
                v.lord +
                " Mahadasha: " +
                date(v.start) +
                " to " +
                date(v.end) +
                " UTC. " +
                v.lord +
                " " +
                reason(v.lord) +
                ".",
            )
            .join(" ") +
          " These are broad dasha intervals in the marriage text. They do not date a first meeting."
        : "No remaining major period in the computed natal timeline meets the tested seventh-ruler or occupant conditions.",
      source,
    },
    {
      topic: "Partnership subperiod comparison",
      text: sub
        ? (sub.start <= at ? "Current" : "Next") +
          " " +
          ruler +
          " Antardasha within " +
          sub.major +
          " Mahadasha: " +
          date(sub.start) +
          " to " +
          date(sub.end) +
          " UTC. The shorter interval identifies when the seventh lord runs as a subperiod. It cannot establish a date or guarantee a partner."
        : "No remaining seventh-lord Antardasha was found in the computed Vimshottari timeline.",
      source: "Vimshottari proportional subperiods · contextual comparison",
    },
    {
      topic: "Partnership transit check",
      text:
        "At " +
        live.local +
        ", " +
        ascLord +
        " (the natal Lagna lord) transits " +
        signs[sign(transit.longitude)] +
        ". The natal seventh sign is " +
        signs[seventh] +
        ". The Lagna-lord transit condition in the marriage text is " +
        (sign(transit.longitude) === seventh ? "present" : "absent") +
        " at this observation. This checks one moment, and gives no probability for a dating outcome.",
      source,
    },
  ];
}
