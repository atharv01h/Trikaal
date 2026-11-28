// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import { useState } from "react";
import {
  type Chart,
  division,
  signs,
  vargas,
  dms,
  mansion,
  positionHouse,
  mod,
} from "./domain";
import { avocation, dignities, lords } from "./traditions";

export function placements(chart: Chart, n: number) {
  const asc = division(chart.asc, n);
  return [{ name: "Ascendant", longitude: chart.asc }, ...chart.planets].map(
    (body) => {
      const s = division(body.longitude, n);
      return { ...body, sign: s, house: mod(s - asc, 12) + 1 };
    },
  );
}

export function HouseStudy({
  chart,
  system,
}: {
  chart: Chart;
  system: string;
}) {
  return (
    <details className="panel" open>
      <summary>Bhava cusps and house lords</summary>
      <p>
        Each house begins at its listed sidereal cusp and extends to the next
        cusp. Rulers follow the classical sign ownerships used in Planetary
        strength.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {["House", "Cusp", "Cusp sign lord", "Occupants"].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chart.cusps.map((lon, i) => (
              <tr key={i}>
                <th>{i + 1}</th>
                <td>
                  {signs[division(lon, 1)]} {dms(lon)}
                </td>
                <td>{lords[division(lon, 1)]}</td>
                <td>
                  {chart.planets
                    .filter(
                      (p) => positionHouse(p.longitude, chart.cusps) === i + 1,
                    )
                    .map((p) => p.name)
                    .join(", ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>{system} · Swiss Ephemeris, sidereal house cusps</small>
    </details>
  );
}

export function DivisionTable({ chart, n }: { chart: Chart; n: number }) {
  return (
    <details>
      <summary>D{n} placements and whole-sign houses</summary>
      <table>
        <thead>
          <tr>
            <th>Point</th>
            <th>Sign</th>
            <th>House</th>
          </tr>
        </thead>
        <tbody>
          {placements(chart, n).map((p) => (
            <tr key={p.name}>
              <td>{p.name}</td>
              <td>{signs[p.sign]}</td>
              <td>{p.house}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function VargaStudy({ chart }: { chart: Chart }) {
  const [body, setBody] = useState("Moon");
  const lon =
    body === "Ascendant"
      ? chart.asc
      : chart.planets.find((p) => p.name === body)!.longitude;
  const d1 = division(lon, 1),
    star = mansion(lon);
  return (
    <section className="panel">
      <h2>Shodashavarga · one point across 16 charts</h2>
      <label>
        Graha or Lagna
        <select value={body} onChange={(e) => setBody(e.target.value)}>
          {["Ascendant", ...chart.planets.map((p) => p.name)].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <p>
        {body} in D1 · {signs[d1]} {dms(lon)} · {star.name}, pada {star.pada}.
      </p>
      <table>
        <thead>
          <tr>
            <th>Division</th>
            <th>Divisional Lagna</th>
            <th>{body}</th>
            <th>House</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(vargas).map(([key, title]) => {
            const n = Number(key),
              asc = division(chart.asc, n),
              s = division(lon, n);
            return (
              <tr key={n}>
                <th>
                  D{n} · {title}
                </th>
                <td>{signs[asc]}</td>
                <td>{signs[s]}</td>
                <td>{mod(s - asc, 12) + 1}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>
        D1 and D9{" "}
        {division(lon, 9) === d1
          ? "agree in " + signs[d1] + " (vargottama)"
          : "differ: " + signs[d1] + " and " + signs[division(lon, 9)]}
        . The comparison uses the same sidereal longitude in both divisions.
      </p>
      <small>
        Parashari division methods. Vargottama ·
        Brihat Jataka I.14, Iyer translation, scan leaf 50 in Classical library.
      </small>
    </section>
  );
}

export function TraditionalStudy({ chart }: { chart: Chart }) {
  const reading = avocation(chart);
  return (
    <section className="panel">
      <h2>Traditional chart reading</h2>
      <h3>Sign dignity and dispositors</h3>
      <p>
        The dispositor rules the sign occupied by the graha. Exaltation and
        debilitation here describe the whole sign. Exact peak degrees form a
        separate test.
      </p>
      <table>
        <thead>
          <tr>
            <th>Graha</th>
            <th>Natal sign</th>
            <th>Dispositor</th>
            <th>Dignity</th>
          </tr>
        </thead>
        <tbody>
          {dignities(chart).map((r) => (
            <tr key={r.name}>
              <td>{r.name}</td>
              <td>{signs[r.s]}</td>
              <td>{r.dispositor}</td>
              <td>{r.condition}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <small>
        Brihat Jataka I.13–14 · scan leaf 50 · classical sign ownership
      </small>
      <h3>Livelihood in Brihat Jataka</h3>
      <p>
        The text first examines the tenth sign from Lagna and Moon. If both are
        empty of classical grahas, it traces the tenth lords from Lagna, Moon
        and Sun into Navamsha.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Origin</th>
              <th>Tenth sign</th>
              <th>Classical occupants</th>
              <th>Tenth lord → D9 sign → ruler</th>
            </tr>
          </thead>
          <tbody>
            {reading.rows.map((r) => (
              <tr key={r.reference}>
                <td>{r.reference}</td>
                <td>{signs[r.tenth]}</td>
                <td>{r.occupants.map((b) => b.name).join(", ") || "None"}</td>
                <td>
                  {r.lord} → {signs[r.nav]} → {r.navLord}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <b>Traditional interpretation.</b> {reading.meaning}
      </p>
      <small>{reading.source}</small>
    </section>
  );
}

export function VargaMatrix({ chart }: { chart: Chart }) {
  const divisions = Object.keys(vargas).map(Number);
  const points = [{ name: "Lagna", longitude: chart.asc }, ...chart.planets];
  return (
    <>
      {[divisions.slice(0, 8), divisions.slice(8)].map((group) => (
        <div key={group[0]} className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Point</th>
                {group.map((n) => (
                  <th key={n}>D{n}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {points.map((b) => (
                <tr key={b.name}>
                  <th>{b.name}</th>
                  {group.map((n) => (
                    <td key={n}>{signs[division(b.longitude, n)]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
