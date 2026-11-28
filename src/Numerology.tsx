// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import { useMemo, useState } from "react";
import { numberStudy, reduceNumber } from "./numbers";
import type { Profile } from "./domain";
import { numberTheme } from "./numberThemes";
export function Numerology({
  birth,
  name,
  now,
  peers = [],
  report = false,
}: {
  peers?: Profile[];
  birth: string;
  name: string;
  now: string;
  report?: boolean;
}) {
  const [spelling, setSpelling] = useState(name),
    [date, setDate] = useState(now.slice(0, 10)),
    [selected, setSelected] = useState(5);
  const [otherId, setOtherId] = useState("");
  const peer = peers.find((p) => String(p.id) === otherId);
  const comparison = peer
    ? numberStudy(peer.input.local, peer.name, date)
    : null;
  const study = useMemo(
    () => numberStudy(birth, spelling, date),
    [birth, spelling, date],
  );
  const original = spelling !== name ? numberStudy(birth, name, date) : null;
  const personalMonth = Number(
    study.rows.find((r) => r.title === "Personal month")?.value,
  );
  const calendarDays = new Date(
    Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)), 0),
  ).getUTCDate();
  const groups = [...new Set(study.rows.map((r) => r.system))];
  return (
    <section className="panel numerology">
      <h2>Numerology · date and name study</h2>
      <p>
        Birth date {birth.slice(0, 10)} · calendar reading for {date}. These
        systems assign traditional meanings to numbers. Their interpretations
        have no established predictive validity.
      </p>
      {!report && (
        <div className="fields">
          <label>
            Compare a Latin spelling
            <input
              value={spelling}
              onChange={(e) => setSpelling(e.target.value)}
            />
          </label>
          <label>
            Calendar date
            <input
              type="date"
              value={date}
              onChange={(e) => {
                if (e.target.value) setDate(e.target.value);
              }}
            />
          </label>
        </div>
      )}
      <div className="tiles">
        {study.rows
          .filter((r) =>
            ["Mulank", "Bhagyank", "Expression", "Personal year"].includes(
              r.title,
            ),
          )
          .map((r) => (
            <div key={r.title} className="record">
              <small>{r.title}</small>
              <h3>{r.value}</h3>
              <span>{numberTheme(Number(r.value))?.theme}</span>
            </div>
          ))}
      </div>
      <h3>Reading the core numbers together</h3>
      <p>
        Each theme below is linked to the measures that produced it. The work
        examples and relationship questions are prompts for reflection.
      </p>
      {study.themes.map((t) => (
        <details key={t.value} open={report || undefined}>
          <summary>
            {t.value} · {t.theme} · {t.factors.join(" / ")}
          </summary>
          <p>
            {t.tension} A work setting to consider is {t.work.toLowerCase()}.{" "}
            {t.reflection}
          </p>
        </details>
      ))}
      <h3>Lo Shu grid</h3>
      <div className="loshu">
        {study.grid.map(({ digit, count }) => (
          <button
            type="button"
            key={digit}
            aria-pressed={selected === digit}
            onClick={() => setSelected(digit)}
          >
            <b>{digit}</b>
            <small>{count === 0 ? "Absent" : count + " ×"}</small>
          </button>
        ))}
      </div>
      <p>
        {selected} occurs {study.grid.find((v) => v.digit === selected)?.count}{" "}
        times in this birth date. Complete lines contain all three digits.
        Repeated digits keep their frequency within a single cell.
      </p>
      {!study.rows.some((r) => r.title === "Expression") && (
        <p>
          A Latin spelling is required for the name study. A–Z letters follow
          the selected system. The vowel calculation uses A, E, I, O and U.
        </p>
      )}
      {groups.map((group) => (
        <details key={group} open={report || undefined}>
          <summary>{group}</summary>
          {study.rows
            .filter((r) => r.system === group)
            .map((r) => (
              <div key={r.title} className="record">
                <h4>
                  {r.title} · {r.value}
                </h4>
                <p>{r.method}</p>
                {numberTheme(Number(r.value))?.theme && (
                  <small>
                    Traditional association ·{" "}
                    {numberTheme(Number(r.value))?.theme}
                  </small>
                )}
              </div>
            ))}
        </details>
      ))}
      {!report && (
        <details>
          <summary>Personal month calendar · {date.slice(0, 7)}</summary>
          <div className="number-calendar">
            {Array.from({ length: calendarDays }, (_, i) => (
              <button
                key={i}
                onClick={() =>
                  setDate(date.slice(0, 8) + String(i + 1).padStart(2, "0"))
                }
                aria-pressed={Number(date.slice(8)) === i + 1}
              >
                {i + 1}
                <small>Cycle {reduceNumber(personalMonth + i + 1)}</small>
              </button>
            ))}
          </div>
        </details>
      )}
      {original && (
        <details open>
          <summary>Name spelling comparison</summary>
          {["Expression", "Soul urge", "Personality", "Name compound"].map(
            (k) => (
              <p key={k}>
                {k} · {name}:{" "}
                {original.rows.find((r) => r.title === k)?.value ||
                  "Unavailable"}{" "}
                · {spelling}:{" "}
                {study.rows.find((r) => r.title === k)?.value || "Unavailable"}
              </p>
            ),
          )}
        </details>
      )}
      {!report && peers.length > 0 && (
        <details>
          <summary>Relationship numerology</summary>
          <label>
            Compare with a profile
            <select
              value={otherId}
              onChange={(e) => setOtherId(e.target.value)}
            >
              <option value="">Choose a profile</option>
              {peers.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          {comparison && peer && (
            <>
              <p>
                Shared values point to a shared theme within this tradition.
                Differences describe separate themes. Relationship outcomes
                cannot be determined from these numbers.
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Measure</th>
                    <th>{name}</th>
                    <th>{peer.name}</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    "Life path · component convention",
                    "Expression",
                    "Soul urge",
                    "Personal year",
                  ].map((k) => (
                    <tr key={k}>
                      <td>{k}</td>
                      {[study, comparison].map((data, i) => {
                        const v = data.rows.find((r) => r.title === k)?.value;
                        return (
                          <td key={i}>
                            {v || "Unavailable"}{" "}
                            {v && numberTheme(Number(v))?.theme}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </details>
      )}
      <small>
        Western name and cycle methods follow Hans Decoz, with the two life-path
        conventions identified separately. The Chaldean column uses a separate
        alphabet. See Calculation sources.
      </small>
    </section>
  );
}
