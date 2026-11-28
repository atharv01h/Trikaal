// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import { useEffect, useMemo, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { type Chart, type Profile, vargas, dasha } from "./domain";
import { chartEvidence, type Evidence } from "./evidence";
import { type Installed } from "./Intelligence";

import { isFollowup, readingPlan, retrievalTopics } from "./readingPlan";
import {
  History,
  AnswerText,
  useConversation,
  type Reply,
} from "./Conversation";
type Props = {
  dossier: ReturnType<typeof chartEvidence> | null;
  year: number;
  setYear: (year: number) => void;
  c: Chart;
  live: Chart;
  p: Profile;
  selected: string;
  threads: number;
  layers: number;
  focus: string;
  onFocus: (v: string) => void;
};
const describe = (row: Evidence) =>
  row.topic + " — " + row.text + " [" + row.source + "]";

export function Assistant({
  c,
  dossier,
  live,
  year,
  setYear,
  p,
  selected,
  threads,
  layers,
  focus,
  onFocus,
}: Props) {
  const [question, setQuestion] = useState(""),
    [reply, setReply] = useState<Reply | null>(null);
  const [evidence, setEvidence] = useState<Evidence[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [engine, setEngine] = useState("");
  const [search, setSearch] = useState("");
  const [inspect, setInspect] = useState(false),
    [limit, setLimit] = useState(35);

  const mounted = useRef(true);
  const cancelled = useRef(false);
  const [stage, setStage] = useState("");
  const pending = useRef<string | null>(null);
  const chat = useConversation(p.id, JSON.stringify([p.input, c.version]));
  const [depth, setDepth] = useState("Detailed Analysis");
  const [sections, setSections] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const resetOutput = () => {
    setReply(null);
    setEvidence([]);
    setQuestion("");
    setError("");
    setCopied(false);
  };
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (pending.current)
        void invoke("stop_generation", { requestId: pending.current }).catch(
          () => {},
        );
    };
  }, []);

  useEffect(() => {
    let active = true;
    invoke<Installed[]>("models")
      .then((models) => {
        if (active)
          setEngine(
            selected === "Auto"
              ? ["Maharishi", "Shruti", "Medha", "Prajna"].find((n) =>
                  models.some((m) => m.installed && m.model.name === n),
                ) || "Sutra"
              : selected,
          );
      })
      .catch((e) => {
        if (active) setError(String(e));
      });
    return () => {
      active = false;
    };
  }, [selected]);
  const matches = useMemo(
    () =>
      inspect && dossier
        ? dossier.rows.filter((r) =>
            describe(r).toLowerCase().includes(search.trim().toLowerCase()),
          )
        : [],
    [dossier, inspect, search],
  );
  async function ask(text: string) {
    if (!text.trim() || !dossier || !engine || busy) return;
    setQuestion(text);
    setReply(null);
    setBusy(true);
    setError("");
    const requestId = crypto.randomUUID();
    pending.current = requestId;
    const previous = chat.turns.at(-1);
    const followup = previous && isFollowup(text);
    const request = followup
      ? "Previous question: " +
        previous.question.slice(0, 120) +
        "\nFollow-up: " +
        text
      : text;
    const scopes = Array.from(new Set([focus, ...sections].filter(Boolean)));
    const scope = scopes.join(", ") || "Automatic";
    const history =
      previous && followup
        ? "\nPrior question: " +
          previous.question.slice(0, 140) +
          "\nPrior answer (historical): " +
          previous.reply.text.slice(0, 380)
        : "";
    const selectedDate = text.match(
      /(?:as of|transits? (?:on|for)|dashas? (?:on|for)|reading for|period on)\s+(\d{4}-\d{2}-\d{2})\b/i,
    )?.[1];
    cancelled.current = false;
    setStage("Preparing chart evidence");
    setEvidence([]);
    try {
      let knowledge = dossier,
        observation = live;
      if (selectedDate && p.id) {
        const input = {
          ...p.input,
          local: selectedDate + "T12:00:00",
          fold: null,
        };
        observation = await invoke<Chart>("calculate", { input });
        const targetYear = Number(selectedDate.slice(0, 4));
        const major = dasha(c).find(
          (v) =>
            v.start <= Date.parse(observation.utc) &&
            Date.parse(observation.utc) < v.end,
        );
        const [kp, annual, beginning] = await Promise.allSettled([
          invoke<Chart>("calculate_live", {
            input: { ...p.input, ayanamsa: "Krishnamurti", houses: "Placidus" },
            utc: c.utc,
          }),
          invoke<Chart>("solar_return", {
            input: p.input,
            birthUtc: c.utc,
            year: targetYear,
          }),
          major
            ? invoke<Chart>("calculate_live", {
                input: p.input,
                utc: new Date(major.start).toISOString(),
              })
            : Promise.resolve(undefined),
        ]);
        knowledge = chartEvidence(p, c, observation, {
          year: targetYear,
          inception:
            beginning.status === "fulfilled" ? beginning.value : undefined,
          kp: kp.status === "fulfilled" ? kp.value : undefined,
          annual: annual.status === "fulfilled" ? annual.value : undefined,
        });
      }
      let groups = readingPlan(c, knowledge.rows, request, scopes, depth);
      if (
        groups[0]?.title === "General conversation" &&
        engine !== "Sutra" &&
        /\b(my|mine|i|mera|meri|mujhe)\b|मुझे|मेरी|माझ/i.test(text)
      ) {
        setStage("Matching the question to a chart topic");
        const match = await invoke<Reply>("ask", {
          name: engine,
          question: text,
          facts: retrievalTopics.map((t) => t.label),
          threads,
          layers,
          requestId,
        });
        if (!mounted.current || cancelled.current) return;
        const topic = retrievalTopics.find((t) => t.label === match.text);
        if (topic?.query && match.engine.includes("evidence selection"))
          groups = readingPlan(
            c,
            knowledge.rows,
            text + " " + topic.query,
            scopes,
            depth,
          );
      }
      const all: Evidence[] = [],
        parts: string[] = [],
        routes = new Set<string>();
      let elapsed = 0;
      for (const [i, section] of groups.entries()) {
        if (cancelled.current || !mounted.current) break;
        setStage(section.title + " · " + (i + 1) + " of " + groups.length);
        const rows = section.rows.slice(0, 8);
        const indices = rows.map((r) => {
          const found = all.findIndex(
            (a) => a.text === r.text && a.topic === r.topic,
          );
          if (found !== -1) return found + 1;
          all.push(r);
          return all.length;
        });
        setEvidence([...all]);
        const result = await invoke<Reply>("ask", {
          name: engine,
          generalConversation: section.title === "General conversation",
          question:
            request.slice(0, 890) +
            (groups.length > 1 ? "\nSection: " + section.title : ""),
          depth,
          facts: rows.map(describe),
          overview: (
            "Profile: " +
            (p.name || p.place) +
            ". Birth epoch " +
            c.utc +
            " at " +
            p.place +
            ". Recorded accuracy: " +
            p.accuracy +
            ". " +
            p.input.ayanamsa +
            " ayanamsa, " +
            p.input.node +
            " nodes, " +
            p.input.houses +
            " houses. Observation " +
            observation.local +
            " (" +
            p.input.zone +
            "). Focus: " +
            scope +
            ". " +
            section.title +
            "." +
            history
          ).slice(0, 1800),
          threads,
          layers,
          requestId,
        });
        if (!mounted.current || cancelled.current) break;
        routes.add(result.engine);
        elapsed += result.elapsed_ms;
        const cited = result.text.replace(
          /\[E(\d+)\]/g,
          (_, n) => "[E" + (indices[Number(n) - 1] ?? n) + "]",
        );
        const label = groups.length > 1 ? "### " + section.title + "\n\n" : "";
        const detailed = groups.length > 1 && depth !== "Quick Answer";
        const fallback =
          result.engine.includes("fallback") ||
          result.engine.includes("deterministic");
        const observations = rows
          .flatMap((r, j) =>
            r.topic === "Partnership question scope" &&
            section.title === "Your relationship question"
              ? []
              : ["- " + r.text + " [E" + indices[j] + "]"],
          )
          .join("\n");
        const sectionText = detailed
          ? fallback
            ? "**Calculated findings**\n\n" + observations
            : "**Model interpretation**\n\n" +
              cited +
              "\n\n**Supporting calculations**\n\n" +
              observations
          : cited;
        const scopeNote =
          section.title === "Your relationship question"
            ? rows.find((r) => r.topic === "Partnership question scope")?.text
            : undefined;
        parts.push(
          (scopeNote ? "**Direct answer**\n\n" + scopeNote + "\n\n" : "") +
            label +
            sectionText,
        );
        setReply({
          text: parts.join("\n\n"),
          engine: [...routes].join(" / "),
          elapsed_ms: elapsed,
        });
      }
      if (!mounted.current || !parts.length || cancelled.current) return;
      const answer = {
        text: parts.join("\n\n"),
        engine: [...routes].join(" / "),
        elapsed_ms: elapsed,
      };
      setCopied(false);
      await chat.append({
        question: text,
        reply: answer,
        evidence: all,
        scope,
        depth,
        utc: observation.utc,
      });
    } catch (e) {
      if (mounted.current)
        setError(cancelled.current ? "Reading stopped." : String(e));
    } finally {
      pending.current = null;
      setBusy(false);
      setStage("");
    }
  }
  return (
    <section className="panel">
      <h2>Read {p.id ? p.name + "’s chart" : "the observation chart"}</h2>
      <p>
        {p.place} · {c.local} · {p.input.ayanamsa} ·{" "}
        {engine || "Loading intelligence…"}
      </p>
      <small>
        Readings use the selected record, all 16 divisional charts and passages
        matched to the question. Inspect the calculations and consultation notes
        below.
      </small>
      {p.id && <History chat={chat} disabled={busy} onSwitch={resetOutput} />}
      {chat.problem && <p role="alert">{chat.problem}</p>}
      <label>
        Response depth
        <select
          disabled={busy}
          value={depth}
          onChange={(e) => setDepth(e.target.value)}
        >
          {["Quick Answer", "Detailed Analysis", "Comprehensive Research"].map(
            (v) => (
              <option key={v}>{v}</option>
            ),
          )}
        </select>
      </label>
      <details>
        <summary>
          Include additional charts and sections{" "}
          {sections.length ? "(" + sections.length + ")" : ""}
        </summary>
        <button
          disabled={busy}
          onClick={() =>
            setSections((old) =>
              Object.keys(vargas).every((n) => old.includes("D" + n))
                ? old.filter((v) => !/^D\\d+$/.test(v))
                : Array.from(
                    new Set([
                      ...old,
                      ...Object.keys(vargas).map((n) => "D" + n),
                    ]),
                  ),
            )
          }
        >
          Toggle all divisional charts
        </button>
        <fieldset disabled={busy} className="fields">
          {[
            ...Object.keys(vargas).map((n) => "D" + n),
            "Vimshottari",
            "Yogini",
            "Live transits",
            "Traditional yoga",
            "Ashtakavarga",
            "Numerology",
            "Jaimini",
            "Dignity",
            "KP",
            "Varshaphal",
          ].map((v) => (
            <label key={v}>
              <input
                type="checkbox"
                checked={sections.includes(v)}
                onChange={(e) =>
                  setSections(
                    e.target.checked
                      ? [...sections, v]
                      : sections.filter((s) => s !== v),
                  )
                }
              />
              {v}
            </label>
          ))}
        </fieldset>
      </details>
      <label>
        Reading focus
        <select
          disabled={busy}
          value={focus}
          onChange={(e) => {
            onFocus(e.target.value);

            setReply(null);
            setEvidence([]);
            setError("");
          }}
        >
          <option value="">Whole chart</option>
          {Object.entries(vargas).map(([n, title]) => (
            <option key={n} value={"D" + n}>
              {"D" + n + " · " + title}
            </option>
          ))}
          {[
            "Chandra Lagna",
            "Surya Lagna",
            "Profile",
            "Consultation notes",
            "Vimshottari",
            "Yogini",
            "KP",
            "Jaimini",
            "Ashtakavarga",
            "Varshaphal",
            "Live transits",
            "Traditional yoga",
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      {(focus === "Varshaphal" || sections.includes("Varshaphal")) && p.id && (
        <label>
          Solar-return year
          <input
            type="number"
            disabled={busy}
            min={1801}
            max={2398}
            value={year}
            onChange={(e) => {
              setYear(+e.target.value);
              setReply(null);
              setEvidence([]);
            }}
          />
        </label>
      )}
      <div className="row">
        {[
          "Give me a chart overview",
          "Compare my Moon in D1 and D9",
          "Which dasha is active?",
          "Explain my active dasha and transits together",
          "When will I get a girlfriend?",
          "Explain my career indicators",
          "Explain my numerology cycles",
          "Compare my D9 and D10 Lagna",
          "Who developed TRIKAAL?",
        ].map((s) => (
          <button
            disabled={busy || !dossier || !engine}
            key={s}
            onClick={() => ask(s)}
          >
            {s}
          </button>
        ))}
      </div>
      {(reply ? chat.turns.slice(0, -1) : chat.turns).map((t, i) => (
        <details key={i}>
          <summary>{t.question}</summary>
          <small>
            {t.reply.engine} · {t.depth} · {t.scope}
          </small>
          <AnswerText text={t.reply.text} />
          <details>
            <summary>Supporting calculations</summary>
            {t.evidence.map((v, j) => (
              <p key={j}>
                [E{j + 1}] {describe(v)}
              </p>
            ))}
          </details>
        </details>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
      >
        <label>
          Question
          <textarea
            aria-label="Question"
            required
            maxLength={750}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
        </label>
        <button className="primary" disabled={busy || !engine || !dossier}>
          {busy
            ? stage || "Reading chart…"
            : "Ask " + (engine || "intelligence")}
        </button>
        {busy && engine !== "Sutra" && (
          <button
            type="button"
            onClick={() => {
              cancelled.current = true;
              void invoke("stop_generation", { requestId: pending.current });
            }}
          >
            Stop
          </button>
        )}
      </form>
      {error && <p role="alert">{error}</p>}
      {evidence.length > 0 && evidence.length <= 3 && (
        <div className="record">
          <h3>Chart findings</h3>
          {evidence.map((row, i) => (
            <p key={i}>
              {row.text} <small>[E{i + 1}]</small>
            </p>
          ))}
        </div>
      )}
      {reply && (
        <article aria-live="polite" className="record">
          <small>
            {reply.engine} · {(reply.elapsed_ms / 1000).toFixed(1)} s
          </small>
          <div className="reading-text">
            <AnswerText text={reply.text} />
          </div>
          <div className="row">
            <button
              onClick={() =>
                navigator.clipboard
                  .writeText(reply.text)
                  .then(() => setCopied(true))
                  .catch(() => setError("Copy is unavailable."))
              }
            >
              {copied ? "Copied" : "Copy response"}
            </button>
            <button
              disabled={busy}
              onClick={() => ask(chat.turns.at(-1)?.question || question)}
            >
              Regenerate response
            </button>
          </div>
        </article>
      )}
      {evidence.length > 0 && (
        <details open>
          <summary>Evidence for this answer ({evidence.length})</summary>
          {evidence.map((v, i) => (
            <div className="record" key={i}>
              <b>
                [E{i + 1}] {v.topic}
              </b>
              <p>{v.text}</p>
              <small>{v.source}</small>
            </div>
          ))}
        </details>
      )}
      {dossier && (
        <details onToggle={(e) => setInspect(e.currentTarget.open)}>
          <summary>
            Inspect all profile and chart evidence ({dossier.rows.length}{" "}
            entries)
          </summary>
          <label>
            Find a chart, planet or detail
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setLimit(35);
              }}
            />
          </label>
          <div className="evidence-list">
            {matches.slice(0, limit).map((v, i) => (
              <div key={i} className="record">
                <b>{v.topic}</b>
                <p>{v.text}</p>
                <small>{v.source}</small>
              </div>
            ))}
          </div>
          {matches.length > limit && (
            <button onClick={() => setLimit(limit + 35)}>
              Show more entries
            </button>
          )}
        </details>
      )}
    </section>
  );
}
