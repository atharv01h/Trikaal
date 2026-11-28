// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import {
  type Chart,
  type Profile,
  aspects,
  dasha,
  subperiods,
  dms,
  division,
  karakas,
  kp,
  mansion,
  mod,
  natalTransits,
  numerology,
  combustion,
  panchang,
  positionHouse,
  sign,
  signs,
  vargas,
} from "./domain";
import {
  avocation,
  classical,
  dignities,
  dayWindows,
  yoginiPeriods,
  formations,
  lords,
  strengths,
} from "./traditions";

import { partnershipEvidence } from "./partnership";
import { numberStudy } from "./numbers";

export interface Evidence {
  topic: string;
  text: string;
  source: string;
}
export interface ExtraCharts {
  kp?: Chart;
  annual?: Chart;
  inception?: Chart;
  year: number;
  errors?: string[];
}

export function chartEvidence(
  p: Profile,
  c: Chart,
  live: Chart,
  extras: ExtraCharts,
) {
  const rows: Evidence[] = [];
  const add = (topic: string, text: string, source: string) =>
    rows.push({ topic, text, source });
  const swiss = "Swiss Ephemeris " + c.version;
  const points = [{ name: "Lagna", longitude: c.asc }, ...c.planets];
  const input = p.input;
  const identity =
    (p.id ? p.name : "Observation chart") +
    " · " +
    p.place +
    " · " +
    c.local +
    " (" +
    input.zone +
    "), " +
    input.lat +
    "°, " +
    input.lon +
    "°. UTC " +
    c.utc +
    ".";
  add(
    "Profile birth details",
    identity,
    "Selected profile or observation site",
  );
  add(
    "Profile calculation settings",
    "Time accuracy " +
      (p.id ? p.accuracy : "observation") +
      "; " +
      input.ayanamsa +
      " ayanamsa " +
      c.ayanamsa.toFixed(5) +
      "°; " +
      input.node +
      " nodes; " +
      input.houses +
      " houses. Julian day " +
      c.jd +
      ". Greenwich sidereal time " +
      c.sidereal_time.toFixed(6) +
      " hours. Midheaven " +
      signs[sign(c.mc)] +
      " " +
      dms(c.mc) +
      ".",
    swiss,
  );
  if (p.id) {
    add(
      "Profile record",
      "Group: " +
        (p.group || "none") +
        ". Favorite: " +
        (p.favorite ? "yes" : "no") +
        ". Recorded birth time: " +
        input.local +
        ". Repeated-hour selection: " +
        (["earlier", "later"][input.fold ?? -1] || "unspecified") +
        ".",
      "Saved profile",
    );
    const notes = Array.from(p.notes);
    for (let i = 0; i < notes.length; i += 350)
      add(
        "Consultation notes",
        notes.slice(i, i + 350).join(""),
        "Recorded by the user",
      );
  }
  const matrix: string[] = [];
  for (const [key, title] of Object.entries(vargas)) {
    const n = Number(key),
      asc = division(c.asc, n);
    const cells = points.map((b) => division(b.longitude, n));
    matrix.push(
      "D" + n + " " + title + " | " + cells.map((s) => s + 1).join(" "),
    );
    add(
      "D" + n + " " + title,
      points
        .map(
          (b, i) =>
            b.name +
            " " +
            signs[cells[i]] +
            " H" +
            (mod(cells[i] - asc, 12) + 1),
        )
        .join(", ") + ".",
      "Parashari division, whole-sign houses from divisional Lagna",
    );
    if (n > 1)
      points.forEach((b, i) => {
        const s = cells[i],
          h = mod(s - asc, 12) + 1;
        add(
          "D" + n + " " + title + " " + b.name,
          b.name +
            " occupies " +
            signs[s] +
            " in D" +
            n +
            ", whole-sign house " +
            h +
            " from " +
            signs[asc] +
            " Lagna. Its D1 sign is " +
            signs[sign(b.longitude)] +
            ".",
          "Parashari division",
        );
      });
  }
  for (const [body, title] of [
    ["Moon", "Chandra Lagna"],
    ["Sun", "Surya Lagna"],
  ]) {
    const origin = sign(c.planets.find((b) => b.name === body)!.longitude);
    add(
      title + " D1",
      title +
        " uses " +
        signs[origin] +
        " as house 1. " +
        points
          .map((b) => b.name + " H" + (mod(sign(b.longitude) - origin, 12) + 1))
          .join(", ") +
        ".",
      "Sudarshana Chakra · Moon and Sun reference signs",
    );
  }
  for (const b of c.planets) {
    const star = mansion(b.longitude),
      s = sign(b.longitude);
    add(
      "D1 " + b.name + " longitude house nakshatra",
      b.name +
        " occupies " +
        signs[s] +
        " " +
        dms(b.longitude) +
        ", house " +
        positionHouse(b.longitude, c.cusps) +
        " by " +
        input.houses +
        " cusps, " +
        star.name +
        " pada " +
        star.pada +
        ". Sidereal " +
        b.longitude.toFixed(5) +
        "°, tropical " +
        b.tropical.toFixed(5) +
        "°, speed " +
        b.speed.toFixed(5) +
        "°/day (" +
        (b.speed < 0 ? "retrograde" : "direct") +
        "), distance " +
        b.distance.toFixed(6) +
        " AU.",
      swiss,
    );
    const d9 = division(b.longitude, 9);
    add(
      "D1 D9 comparison " + b.name + " vargottama",
      b.name +
        " is in " +
        signs[s] +
        " in Rashi and " +
        signs[d9] +
        " in Navamsha. " +
        (s === d9
          ? "The same sign repeats (vargottama)."
          : "The sign changes between these divisions."),
      "Brihat Jataka I.14 · Iyer · scan leaf 50",
    );
  }
  add(
    "Lagna ascendant",
    signs[sign(c.asc)] +
      " rises at " +
      dms(c.asc) +
      ". Its classical sign lord is " +
      lords[sign(c.asc)] +
      ".",
    swiss + " · classical sign lords",
  );
  c.cusps.forEach((v, i) =>
    add(
      "Bhava house " + (i + 1),
      "Cusp " +
        (i + 1) +
        " is " +
        signs[sign(v)] +
        " " +
        dms(v) +
        ", ruled by " +
        lords[sign(v)] +
        ". Occupants: " +
        (c.planets
          .filter((b) => positionHouse(b.longitude, c.cusps) === i + 1)
          .map((b) => b.name)
          .join(", ") || "none") +
        ".",
      swiss + " · " + input.houses,
    ),
  );
  const al = panchang(c);
  add(
    "Panchang tithi yoga karana nakshatra",
    al.paksha +
      " " +
      al.tithi +
      ", " +
      al.nakshatra +
      " pada " +
      al.pada +
      ", " +
      al.yoga +
      " yoga, " +
      al.karana +
      " karana. Moon–Sun elongation " +
      al.phase.toFixed(4) +
      "°.",
    "Panchang · sidereal Sun and Moon",
  );
  c.events.forEach(([k, v]) =>
    add(
      "Horizon and eclipse " + k,
      k + " · " + (v || "No event returned") + ".",
      swiss,
    ),
  );
  for (const w of dayWindows(c))
    add(
      "Muhurta " + w.name,
      w.name +
        " " +
        new Date(w.start).toISOString() +
        " to " +
        new Date(w.end).toISOString() +
        ".",
      "Muhurta · eight equal daylight intervals",
    );
  const periods = dasha(c),
    at = Date.parse(live.utc);
  for (const period of periods) {
    const active = period.start <= at && at < period.end;
    const sub = active
      ? subperiods(period).find((a) => a.start <= at && at < a.end)
      : undefined;
    add(
      "Vimshottari " + (active ? "current dasha antardasha" : "mahadasha"),
      period.lord +
        " Mahadasha " +
        new Date(period.start).toISOString().slice(0, 10) +
        " to " +
        new Date(period.end).toISOString().slice(0, 10) +
        " UTC." +
        (sub
          ? " At " +
            live.utc +
            " the Antardasha is " +
            sub.lord +
            " until " +
            new Date(sub.end).toISOString() +
            "."
          : ""),
      "Vimshottari · birth Moon · 365.25-day years",
    );
  }
  const major = periods.find((v) => v.start <= at && at < v.end);
  if (major) {
    const antar = subperiods(major).find((v) => v.start <= at && at < v.end)!;
    const pratyantar = subperiods(antar).find(
      (v) => v.start <= at && at < v.end,
    )!;
    for (const [index, period] of [major, antar, pratyantar].entries()) {
      const level = ["Mahadasha", "Antardasha", "Pratyantardasha"][index];
      const body = c.planets.find((v) => v.name === period.lord)!;
      add(
        "Active Vimshottari " + level,
        level +
          " lord " +
          period.lord +
          " is active at " +
          live.utc +
          ". Interval [" +
          new Date(period.start).toISOString() +
          ", " +
          new Date(period.end).toISOString() +
          "). In D1 " +
          period.lord +
          " occupies " +
          signs[sign(body.longitude)] +
          ", house " +
          positionHouse(body.longitude, c.cusps) +
          " (" +
          input.houses +
          "). In D9 it occupies " +
          signs[division(body.longitude, 9)] +
          ".",
        "Birth Moon · proportional Vimshottari periods · 365.25-day year",
      );
    }
    if (extras.inception) {
      const begin = extras.inception,
        body = begin.planets.find((v) => v.name === major.lord)!;
      const house = mod(sign(body.longitude) - sign(begin.asc), 12) + 1;
      const dignity = dignities(begin).find((v) => v.name === body.name);
      const helps = [
        ...(house === 1 ? ["occupies Lagna"] : []),
        ...(dignity?.condition.includes("own sign") ? ["in its own sign"] : []),
        ...(dignity?.condition.includes("exaltation")
          ? ["in its exaltation sign"]
          : []),
      ];
      const challenges = [
        ...([6, 8, 12].includes(house) ? ["occupies house " + house] : []),
        ...(dignity?.condition.includes("debilitation")
          ? ["in its debilitation sign"]
          : []),
      ];
      add(
        "Dasha commencement traditional interpretation",
        major.lord +
          " Mahadasha began at " +
          begin.utc +
          ". At the profile location, " +
          major.lord +
          " occupied " +
          signs[sign(body.longitude)] +
          ", whole-sign house " +
          house +
          ". Supportive conditions in this rule: " +
          (helps.join(", ") || "none of the tested conditions") +
          ". Challenging conditions: " +
          (challenges.join(", ") || "none of the tested conditions") +
          ". This is a partial traditional assessment of the opening chart; strength, other factors and birth-time uncertainty affect interpretation.",
        "Brihat Parashara Hora Shastra 47.5–6 · commencement chart",
      );
    }
    if (p.id) {
      const hits = natalTransits(live, c);
      for (const lord of new Set([major.lord, antar.lord, pratyantar.lord])) {
        const matches = hits.filter((a) => a.natal === lord);
        const body = live.planets.find((v) => v.name === lord)!;
        add(
          "Transit and active dasha lord " + lord,
          "At " +
            live.utc +
            ", transiting " +
            lord +
            " occupies " +
            signs[sign(body.longitude)] +
            " and natal house " +
            positionHouse(body.longitude, c.cusps) +
            ". " +
            (matches.length
              ? "Transits to natal " +
                lord +
                " within 3°: " +
                matches
                  .map(
                    (a) =>
                      a.transit +
                      " " +
                      a.angle +
                      "° (orb " +
                      a.orb.toFixed(2) +
                      "°)",
                  )
                  .join(", ") +
                "."
              : "No selected major transit aspect falls within 3° of natal " +
                lord +
                "."),
          swiss + " · natal cusps and longitude aspects",
        );
      }
    }
  } else {
    add(
      "Active Vimshottari unavailable",
      "The observation at " +
        live.utc +
        " falls outside the calculated Vimshottari timeline. No active ruler is assigned.",
      "Vimshottari timeline bounds",
    );
  }
  formations(c).forEach((r) =>
    add(
      "Traditional yoga " + r.name,
      r.name +
        " " +
        (r.formed ? "forms. " : "is absent. ") +
        r.evidence +
        " " +
        r.conditions,
      r.source,
    ),
  );
  const repeats = c.planets
    .filter(
      (b) =>
        classical.includes(b.name) &&
        sign(b.longitude) === division(b.longitude, 9),
    )
    .map((b) => b.name);
  add(
    "Traditional interpretation vargottama",
    repeats.length
      ? repeats.join(", ") +
          " repeat their D1 sign in D9. The text traditionally regards this placement as favorable."
      : "None of the seven classical planets repeats its D1 sign in D9.",
    "Brihat Jataka I.14 · Iyer · scan leaf 50",
  );
  for (const d of dignities(c))
    add(
      "D1 dignity dispositor " + d.name,
      d.name +
        " in " +
        signs[d.s] +
        ": " +
        d.condition +
        ", dispositor " +
        d.dispositor +
        ".",
      "Brihat Jataka I.13–14 · scan leaf 50",
    );
  for (const lord of classical) {
    const owned = Array.from({ length: 12 }, (_, i) => i + 1).filter(
      (h) => lords[(sign(c.asc) + h - 1) % 12] === lord,
    );
    const trines = owned.filter((h) => [1, 5, 9].includes(h)),
      difficult = owned.filter((h) => [3, 6, 11].includes(h));
    add(
      "Functional lordship " + lord,
      lord +
        " rules whole-sign " +
        (owned.length === 1 ? "house " : "houses ") +
        owned.join(" and ") +
        " for " +
        signs[sign(c.asc)] +
        " Lagna. " +
        (trines.length
          ? "Trinal ownership (" +
            trines.join(", ") +
            ") is traditionally supportive. "
          : "") +
        (difficult.length
          ? "Ownership of " +
            difficult.join(", ") +
            " is a challenging functional indication. "
          : "") +
        "Assess other lordships and placement together.",
      "Brihat Parashara Hora Shastra · nature due to lordships, verses 2–7",
    );
  }
  const career = avocation(c);
  for (const r of career.rows)
    add(
      "Career livelihood tenth house " + r.reference,
      "From " +
        r.reference +
        ", the tenth sign is " +
        signs[r.tenth] +
        ". Classical occupants: " +
        (r.occupants.map((b) => b.name).join(", ") || "none") +
        ". Its lord " +
        r.lord +
        " occupies " +
        signs[r.nav] +
        " Navamsha, ruled by " +
        r.navLord +
        ".",
      career.source,
    );
  add(
    "Career livelihood traditional interpretation",
    career.meaning,
    career.source,
  );
  const strength = strengths(c);
  add(
    "Ashtakavarga Sarva strength",
    signs.map((s, i) => s + " " + strength.sav[i]).join(", ") + ".",
    "Sarvashtakavarga",
  );
  classical.forEach((b, i) =>
    add(
      "Ashtakavarga strength " + b,
      b +
        " BAV bindus from Aries through Pisces: " +
        strength.bav[i].join(", ") +
        ". Shodhya Pinda " +
        strength.pinda[i].total +
        ".",
      "Ashtakavarga · alternate Rasimana",
    ),
  );
  for (const eight of [false, true]) {
    const names = eight
      ? [
          "Atma",
          "Amatya",
          "Bhratri",
          "Matri",
          "Pitri",
          "Putra",
          "Gnati",
          "Dara",
        ]
      : ["Atma", "Amatya", "Bhratri", "Matri", "Putra", "Gnati", "Dara"];
    add(
      "Jaimini chara karakas",
      karakas(c, eight)
        .map(
          (v, i) => names[i] + " " + v.name + " " + v.degree.toFixed(4) + "°",
        )
        .join(", ") + ".",
      "Jaimini · " + (eight ? "eight karakas, reversed Rahu" : "seven karakas"),
    );
  }
  for (const body of c.planets) {
    const status = combustion(body, c.planets[0].longitude);
    if (status)
      add(
        "Combustion " + body.name,
        body.name +
          " is " +
          (status.active ? "combust" : "outside the combustion range") +
          ". Solar separation " +
          status.separation.toFixed(3) +
          "°, threshold " +
          status.limit +
          "°.",
        "Natal longitude and motion-specific traditional solar limits",
      );
  }
  for (const period of yoginiPeriods(c)) {
    const start = new Date(period.start).toISOString().slice(0, 10),
      end = new Date(period.end).toISOString().slice(0, 10);
    const active =
      period.start <= Date.parse(live.utc) && Date.parse(live.utc) < period.end;
    add(
      "Yogini " + (active ? "current " : "") + period.lord + " " + start,
      period.lord + " runs from " + start + " to " + end + " UTC.",
      "Brihat Parashara Hora Shastra · Yogini dasha · 365.25-day year",
    );
  }
  const num = numerology(c.local.slice(0, 10), p.name);
  add(
    "Numerology",
    "Life path " +
      num.life +
      ", Mulank " +
      num.birth +
      ". " +
      (num.expression === null
        ? "A Latin name spelling is needed for name numbers."
        : "Expression " +
          num.expression +
          ", soul urge " +
          num.soul +
          ", personality " +
          num.personality +
          ", Chaldean compound " +
          num.chaldean +
          "."),
    "Date digits and Latin name conventions in Numerology",
  );
  const numberProfile = numberStudy(c.local, p.name, live.local);
  for (const t of numberProfile.themes)
    add(
      "Numerology traditional theme " + t.value,
      t.factors.join(", ") +
        " carry " +
        t.value +
        ", traditionally associated with " +
        t.theme +
        ". " +
        t.tension +
        " Reflection: " +
        t.reflection,
      "Western numerology associations and Trikaal reflection questions",
    );
  for (const row of numberProfile.rows) {
    add(
      "Numerology " + row.system + " " + row.title,
      row.title + " is " + row.value + ". " + row.method,
      row.system + " · calculation conventions",
    );
  }
  for (const a of aspects(c))
    add(
      "Natal aspect " + a.pair,
      a.pair +
        " form a " +
        a.angle +
        "° aspect, orb " +
        a.orb.toFixed(3) +
        "°.",
      "Geocentric longitudes · 3° orb",
    );
  add(
    "Live transits natal houses",
    live.utc +
      " · " +
      live.planets
        .map(
          (b) =>
            b.name +
            " " +
            signs[sign(b.longitude)] +
            " " +
            dms(b.longitude) +
            " H" +
            positionHouse(b.longitude, c.cusps),
        )
        .join(", ") +
      ".",
    swiss + " · transit positions against natal cusps",
  );
  if (p.id)
    for (const a of natalTransits(live, c))
      add(
        "Transit to natal " + a.transit + " " + a.natal,
        "Transiting " +
          a.transit +
          " to natal " +
          a.natal +
          ": " +
          a.angle +
          "°, orb " +
          a.orb.toFixed(3) +
          "° at " +
          live.utc +
          ".",
        swiss + " · major aspects, 3° orb",
      );
  if (extras.kp) {
    const chart = extras.kp;
    for (const b of [
      ...chart.planets,
      ...chart.cusps.map((longitude, i) => ({
        name: "Cusp " + (i + 1),
        longitude,
      })),
    ])
      add(
        "KP " + b.name,
        b.name + " star / sub / sub-sub: " + kp(b.longitude).join(" / ") + ".",
        "KP · Krishnamurti ayanamsa and Placidus cusps",
      );
  }
  if (extras.annual) {
    const chart = extras.annual,
      year = extras.year;
    add(
      "Varshaphal solar return " + year,
      chart.local +
        " · Muntha " +
        signs[mod(sign(c.asc) + year - Number(c.local.slice(0, 4)), 12)] +
        ". Lagna " +
        signs[sign(chart.asc)] +
        "; " +
        chart.planets
          .map(
            (b) =>
              b.name + " " + signs[sign(b.longitude)] + " " + dms(b.longitude),
          )
          .join(", ") +
        ".",
      "Tropical solar return · Swiss Ephemeris · sidereal year chart",
    );
  }
  extras.errors?.forEach((t) =>
    add("Calculation unavailable", t, "Native calculation"),
  );
  if (p.id) rows.push(...partnershipEvidence(c, live));
  const overview = [
    identity,
    input.ayanamsa +
      " / " +
      input.houses +
      " / " +
      input.node +
      " nodes / " +
      p.accuracy,
    "Birth record: " +
      input.local +
      ", fold " +
      (input.fold ?? "unspecified") +
      ". Group " +
      (p.group || "none") +
      ", favorite " +
      p.favorite +
      ".",
    "Recorded notes: " +
      (Array.from(p.notes).slice(0, 500).join("") || "none") +
      (Array.from(p.notes).length > 500
        ? " (excerpt; additional passages are indexed)."
        : ""),
    "Natal positions: " +
      c.planets
        .map(
          (b) =>
            b.name +
            " " +
            signs[sign(b.longitude)] +
            " " +
            dms(b.longitude) +
            " H" +
            positionHouse(b.longitude, c.cusps),
        )
        .join(", "),
    "Divisional signs numbered Aries=1 through Pisces=12. Columns: " +
      points.map((b) => b.name).join(" | "),
    ...matrix,
    "Birth Panchang: " +
      [al.paksha, al.tithi, al.nakshatra, al.pada, al.yoga, al.karana].join(
        " / ",
      ),
    "Bhava cusps in degrees: " + c.cusps.map((x) => x.toFixed(3)).join(" "),
    "Vimshottari: " +
      periods
        .map((p) => p.lord + " " + new Date(p.start).toISOString().slice(0, 10))
        .join(", "),
    "Sarva bindus Aries to Pisces: " + strength.sav.join(" "),
    "Transit " +
      live.utc +
      ": " +
      live.planets
        .map(
          (b) =>
            b.name +
            " " +
            signs[sign(b.longitude)] +
            " H" +
            positionHouse(b.longitude, c.cusps),
        )
        .join(", "),
    ...(extras.kp
      ? [
          "KP star/sub/sub-sub: " +
            [
              ...extras.kp.planets,
              ...extras.kp.cusps.map((longitude, i) => ({
                name: "Cusp " + (i + 1),
                longitude,
              })),
            ]
              .map((b) => b.name + " " + kp(b.longitude).join("/"))
              .join(", "),
        ]
      : []),
    ...(extras.annual
      ? [
          "Annual chart " +
            extras.annual.local +
            ": Lagna " +
            signs[sign(extras.annual.asc)] +
            ", " +
            extras.annual.planets
              .map((b) => b.name + " " + signs[sign(b.longitude)])
              .join(", "),
        ]
      : []),
    ...(extras.errors || []),
  ].join("\n");
  return { rows, overview };
}

const common = new Set(
  "a an the what which is are of has give where me my in of on for at to this chart charts please about read analyse analyze compare and with when will i get how can do does did would could should to a an it be am was were any tell give for have has us you mine some more of in next ever like".split(
    " ",
  ),
);
const aliases: Record<string, string> = {
  birthday: "birth",
  born: "birth",
  birthplace: "birth",
  location: "place",
  name: "profile",
  time: "time",
  timing: "dasha",
  lagnesh: "lagna",
  dashamsa: "dashamsha",
  dasamsa: "dashamsha",
  navamsa: "navamsha",
  dashamamsha: "dashamsha",
  shani: "saturn",
  sani: "saturn",
  guru: "jupiter",
  chandra: "moon",
  surya: "sun",
  mangal: "mars",
  budh: "mercury",
  shukra: "venus",
  lagna: "lagna",
  naukri: "career",
  job: "career",
  profession: "career",
  tenth: "10",
  karm: "career",
  shaniwar: "saturn",
  चंद्र: "moon",
  चन्द्र: "moon",
  शनि: "saturn",
  गुरु: "jupiter",
  मंगल: "mars",
  शुक्र: "venus",
  सूर्य: "sun",
  बुध: "mercury",
  राहु: "rahu",
  केतु: "ketu",
  लग्न: "lagna",
  नौकरी: "career",
  दशा: "dasha",
};
function tokens(s: string) {
  return s
    .toLowerCase()
    .replace(/d[ -]+(\d+)/g, "d$1")
    .replace(/navam[sc]a|navamsa/g, "navamsha")
    .replace(/kundli|rasi\b/g, "rashi")
    .replace(/ascendant/g, "lagna")
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .map((t) => aliases[t] || t)
    .filter((t) => t && !common.has(t));
}
export function relevantEvidence(
  rows: Evidence[],
  question: string,
  focus: string,
) {
  const terms = [...new Set(tokens(question + " " + focus))];
  const requested = terms.filter((t) => /^d\d+$/.test(t));
  const bodies = terms.filter((t) =>
    [
      "lagna",
      "sun",
      "moon",
      "mars",
      "mercury",
      "jupiter",
      "venus",
      "saturn",
      "rahu",
      "ketu",
      "uranus",
      "neptune",
      "pluto",
    ].includes(t),
  );
  const tag = (row: Evidence) => tokens(row.topic);
  const ranked = rows
    .map((row, i) => {
      const title = tag(row),
        body = tokens(row.text);
      const matchesScope = requested.some((t) => title.includes(t));
      const specific = matchesScope && bodies.some((t) => title.includes(t));
      const score =
        (specific ? 18 : 0) +
        (matchesScope ? 5 : 0) +
        terms.reduce(
          (s, t) =>
            s + (title.includes(t) ? 8 : 0) + (body.includes(t) ? 1 : 0),
          0,
        );
      return { row, i, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i);
  const defaults = [
    "Lagna ascendant",
    "D1 Rashi",
    "D9 Navamsha",
    "Vimshottari current",
    "Traditional interpretation",
    "Panchang",
    "Ashtakavarga Sarva",
  ];
  const general =
    /overview|summar|full|complete|reading|overall|analy[sz]e|kundli/i.test(
      question,
    ) || !terms.length;
  const chosen =
    general && !focus
      ? defaults
          .map((k) => rows.find((r) => r.topic.startsWith(k)))
          .filter((v): v is Evidence => !!v)
      : [];
  return [...new Set([...chosen, ...ranked.map((r) => r.row)])].slice(0, 8);
}

export function readingEvidence(
  c: Chart,
  rows: Evidence[],
  question: string,
  focus: string,
) {
  const words = tokens(question + " " + focus);
  const divisions = Object.entries(vargas)
    .filter(
      ([key, name]) =>
        words.includes("d" + key) || words.includes(name.toLowerCase()),
    )
    .map(([key]) => Number(key));
  const bodies = [{ name: "Lagna", longitude: c.asc }, ...c.planets].filter(
    (b) => words.includes(b.name.toLowerCase()),
  );
  if (divisions.length > 1 && bodies.length) {
    return bodies.map((b) => {
      const entries = divisions.map((n) => {
        const s = division(b.longitude, n);
        return { n, s, h: mod(s - division(c.asc, n), 12) + 1 };
      });
      const placement = entries
        .map(
          (v) =>
            "D" +
            v.n +
            " " +
            vargas[v.n] +
            ": " +
            signs[v.s] +
            ", whole-sign house " +
            v.h,
        )
        .join("; ");
      const same = entries.every((v) => v.s === entries[0].s);
      const comparison =
        divisions.length === 2 && divisions.includes(1) && divisions.includes(9)
          ? same
            ? "The repeated sign meets the D1/D9 vargottama criterion."
            : "The two signs differ, so the D1/D9 vargottama criterion is unmet."
          : same
            ? "The sign stays the same across these divisions."
            : "The placement changes sign across these divisions.";
      return {
        topic:
          b.name + " across " + divisions.map((n) => "D" + n).join(" and "),
        text: b.name + " — " + placement + ". " + comparison,
        source:
          "Parashari divisions" +
          (divisions.includes(9) && divisions.includes(1)
            ? " · Brihat Jataka I.14, scan leaf 50"
            : ""),
      };
    });
  }
  if (divisions.length === 1 && bodies.length) {
    const n = divisions[0];
    const exact = bodies
      .map((b) =>
        rows.find(
          (r) =>
            r.topic ===
            (n === 1
              ? b.name === "Lagna"
                ? "Lagna ascendant"
                : "D1 " + b.name + " longitude house nakshatra"
              : "D" + n + " " + vargas[n] + " " + b.name),
        ),
      )
      .filter((r): r is Evidence => !!r);
    if (exact.length) return exact;
  }
  return relevantEvidence(rows, question, focus);
}
