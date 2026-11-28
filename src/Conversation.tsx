// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { exportBytes } from "./Charts";
import type { Evidence } from "./evidence";
export type Reply = { text: string; engine: string; elapsed_ms: number };
export type Turn = {
  question: string;
  reply: Reply;
  evidence: Evidence[];
  scope: string;
  depth: string;
  utc: string;
};
type Item = { id: string; title: string };
export function AnswerText({ text }: { text: string }) {
  return (
    <Markdown
      remarkPlugins={[remarkGfm]}
      components={{
        a: ({ children }) => <span>{children}</span>,
        img: () => null,
      }}
    >
      {text}
    </Markdown>
  );
}
export function useConversation(profile: number | null, scope: string) {
  const [items, setItems] = useState<Item[]>([]),
    [id, setId] = useState(() => crypto.randomUUID() as string);
  const [turns, setTurns] = useState<Turn[]>([]),
    [problem, setProblem] = useState("");
  const epoch = useRef(0);
  const refresh = async () => {
    if (profile)
      setItems(await invoke<Item[]>("conversations", { profile, scope }));
  };
  useEffect(() => {
    refresh().catch(() =>
      setProblem("Conversation history could not be loaded."),
    );
    return () => {
      epoch.current++;
    };
  }, [profile, scope]);
  const fresh = () => {
    epoch.current++;
    setId(crypto.randomUUID());
    setTurns([]);
    setProblem("");
  };
  async function open(next: string) {
    const ticket = ++epoch.current;
    try {
      const rows = await invoke<Turn[]>("conversation_turns", {
        profile,
        scope,
        id: next,
      });
      if (ticket === epoch.current) {
        setId(next);
        setTurns(rows);
        setProblem("");
      }
    } catch {
      setProblem("Conversation could not be opened.");
    }
  }
  async function edit(action: string, title: string, turn?: Turn) {
    if (!profile) return;
    await invoke("edit_conversation", {
      profile,
      scope,
      id,
      action,
      title,
      turn,
    });
    await refresh();
  }
  async function append(turn: Turn) {
    setTurns((old) => [...old, turn]);
    try {
      await edit("append", turn.question.slice(0, 64), turn);
    } catch {
      setProblem(
        "The answer is visible, but could not be saved to conversation history.",
      );
    }
  }
  return { items, id, turns, problem, fresh, open, edit, append, setProblem };
}
export function History({
  chat,
  disabled,
  onSwitch,
}: {
  chat: ReturnType<typeof useConversation>;
  disabled: boolean;
  onSwitch: () => void;
}) {
  const [query, setQuery] = useState(""),
    [title, setTitle] = useState(""),
    [confirm, setConfirm] = useState(false);
  useEffect(() => {
    setTitle(chat.items.find((v) => v.id === chat.id)?.title || "");
    setConfirm(false);
  }, [chat.id, chat.items]);
  const saved = chat.items.some((v) => v.id === chat.id);
  const exportChat = async () => {
    const body = chat.turns
      .map(
        (t) =>
          "## " +
          t.question +
          "\n\n" +
          t.reply.engine +
          " · " +
          t.utc +
          "\n\n" +
          t.reply.text +
          "\n\n" +
          t.evidence
            .map(
              (v, i) =>
                "[E" +
                (i + 1) +
                "] " +
                v.topic +
                " — " +
                v.text +
                " (" +
                v.source +
                ")",
            )
            .join("\n\n"),
      )
      .join("\n\n");
    await exportBytes(
      "md",
      new TextEncoder().encode(
        "# " + (title || "Trikaal consultation") + "\n\n" + body,
      ),
    );
  };
  return (
    <details>
      <summary>Conversations ({chat.items.length})</summary>
      <fieldset disabled={disabled}>
        <label>
          Search conversations
          <input value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className="row">
          <button
            onClick={() => {
              chat.fresh();
              onSwitch();
            }}
          >
            New conversation
          </button>
          {chat.items
            .filter((v) => v.title.toLowerCase().includes(query.toLowerCase()))
            .map((v) => (
              <button
                key={v.id}
                aria-pressed={chat.id === v.id}
                onClick={async () => {
                  await chat.open(v.id);
                  onSwitch();
                }}
              >
                {v.title}
              </button>
            ))}
        </div>
        {saved && (
          <>
            <label>
              Conversation title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
              />
            </label>
            <div className="row">
              <button
                disabled={!title.trim()}
                onClick={() =>
                  chat
                    .edit("rename", title)
                    .catch(() => chat.setProblem("Title could not be saved."))
                }
              >
                Rename
              </button>
              <button onClick={() => setConfirm(!confirm)}>
                Delete conversation
              </button>
              {confirm && (
                <button
                  onClick={async () => {
                    try {
                      await chat.edit("delete", "");
                      chat.fresh();
                      onSwitch();
                    } catch {
                      chat.setProblem("Deletion failed.");
                    }
                  }}
                >
                  Confirm deletion
                </button>
              )}
            </div>
          </>
        )}
        {chat.turns.length > 0 && (
          <button
            onClick={() =>
              exportChat().catch(() => chat.setProblem("Export failed."))
            }
          >
            Export conversation
          </button>
        )}
      </fieldset>
    </details>
  );
}
