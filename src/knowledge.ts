// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { type Profile, type Chart, dasha } from "./domain";
import { chartEvidence, type ExtraCharts } from "./evidence";

export function useKnowledge(
  profile: Profile,
  effective: Profile,
  chart: Chart | null,
  live: Chart | null,
  year: number,
) {
  const [aux, setAux] = useState<{ key: string; data: ExtraCharts } | null>(
    null,
  );
  const [warning, setWarning] = useState("");
  const at = Date.parse(live?.utc || "");
  const start =
    chart && profile.id
      ? dasha(chart).find((v) => v.start <= at && at < v.end)?.start
      : undefined;
  const key = JSON.stringify([effective, chart?.utc, year, start]);
  const utc = chart?.utc;
  useEffect(() => {
    if (!utc) return;
    let active = true;
    const jobs = [
      invoke<Chart>("calculate_live", {
        input: {
          ...effective.input,
          ayanamsa: "Krishnamurti",
          houses: "Placidus",
        },
        utc,
      }),
      effective.id
        ? invoke<Chart>("solar_return", {
            input: effective.input,
            birthUtc: utc,
            year,
          })
        : Promise.resolve(undefined),
      start !== undefined
        ? invoke<Chart>("calculate_live", {
            input: effective.input,
            utc: new Date(start).toISOString(),
          })
        : Promise.resolve(undefined),
    ];
    Promise.allSettled(jobs).then(([kp, annual, beginning]) => {
      if (!active) return;
      const data: ExtraCharts = { year, errors: [] };
      if (kp.status === "fulfilled") data.kp = kp.value;
      else
        data.errors!.push("The KP chart is unavailable for these coordinates.");
      if (annual.status === "fulfilled") data.annual = annual.value;
      else data.errors!.push("The solar return is unavailable for this year.");
      if (beginning.status === "fulfilled") data.inception = beginning.value;
      else
        data.errors!.push(
          "The major-period commencement chart is unavailable.",
        );
      setAux({ key, data });
    });
    return () => {
      active = false;
    };
  }, [key, effective, utc, year]);
  const dossier = useMemo(
    () =>
      chart && live && aux?.key === key
        ? chartEvidence(effective, chart, live, aux.data)
        : null,
    [effective, chart, live, aux, key],
  );
  useEffect(() => {
    let active = true;
    setWarning("");
    if (profile.id && chart && live && dossier && aux) {
      const document = {
        schema: 1,
        profile,
        settings: effective.input,
        engine: chart.version,
        natal: chart,
        observation: live,
        additional: aux.data,
        sections: dossier.rows,
      };
      const markdown = [
        "# " + profile.name,
        "Calculated " + live.utc,
        dossier.overview,
        ...dossier.rows.map(
          (r) => "## " + r.topic + "\n" + r.text + "\n\n" + r.source,
        ),
      ].join("\n\n");
      invoke("save_knowledge", { profile, document, markdown }).catch(() => {
        if (active)
          setWarning(
            "Profile knowledge could not be saved. This reading uses the current calculations.",
          );
      });
    }
    return () => {
      active = false;
    };
  }, [profile, effective, chart, live, aux, dossier]);
  return { dossier, warning };
}
