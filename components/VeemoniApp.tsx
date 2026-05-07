"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import type { AppState, ChatResult } from "@/lib/types";
import { formatMoney } from "@/lib/format";

type Props = {
  initialState: AppState;
};

const quickPrompts = [
  "send 25,000 to Kemi for lunch",
  "send 15,000 to Tola for invoice payment",
  "send 50,000 to Dami for the sprint",
  "show my balance"
];

export function VeemoniApp({ initialState }: Props) {
  const [state, setState] = useState(initialState);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [state.messages.length]);

  const stats = useMemo(() => {
    return {
      averageTransfer:
        state.transfers.length === 0
          ? 0
          : Math.round(state.totals.sentThisSession / state.transfers.length)
    };
  }, [state.totals.sentThisSession, state.transfers.length]);

  function usePrompt(value: string) {
    setMessage(value);
    inputRef.current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = message.trim();
    if (!payload) {
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch("/api/veemoni", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: payload })
        });

        const result = (await response.json()) as ChatResult;

        if (!response.ok) {
          throw new Error(result.error ?? "Something went wrong.");
        }

        setState(result.state);
        setMessage("");
        setNotice({ title: "Veemoni updated", body: result.notice });
      } catch (error) {
        const body = error instanceof Error ? error.message : "Unable to reach the demo engine.";
        setNotice({ title: "Transfer error", body });
      }
    });
  }

  return (
    <main className="app-shell">
      <div className="app-frame">
        <section className="hero">
          <div className="eyebrow">
            <span className="dot" />
            Veemoni MVP
          </div>
          <h1>Chat your way to a money transfer.</h1>
          <p>
            This is a minimal full-stack demo for a pitch deck: a conversational wallet where a
            transfer request, balance check, and receipt all live in the same interface. If
            Supabase is configured, the state persists there; otherwise the app runs in a demo
            mode so the experience still works locally.
          </p>
        </section>

        <section className="layout">
          <article className="glass chat">
            <header className="chat-head">
              <div>
                <h2>Wallet chat</h2>
                <div className="meta-line">
                  <span>Talk to Veemoni like a person.</span>
                </div>
              </div>
              <div className="status-pill">
                <span className="spark" />
                {state.connected ? "Supabase connected" : "Demo mode active"}
              </div>
            </header>

            <div className="messages">
              {state.messages.map((item) => (
                <div className="message" data-role={item.role} key={item.id}>
                  <div className="meta-line">
                    <strong>{item.role === "user" ? "You" : "Veemoni"}</strong>
                    <span>{new Date(item.createdAt).toLocaleString()}</span>
                    {item.label ? <span className="badge">{item.label}</span> : null}
                  </div>
                  <div className="bubble">{item.text}</div>
                </div>
              ))}
              <div ref={endRef} />
            </div>

            <form className="composer" onSubmit={handleSubmit}>
              <div className="quick-actions">
                {quickPrompts.map((prompt) => (
                  <button className="chip" type="button" key={prompt} onClick={() => usePrompt(prompt)}>
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="composer-row">
                <input
                  ref={inputRef}
                  type="text"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Type: send 25,000 to Kemi for lunch"
                  aria-label="Message input"
                />
                <button type="submit" disabled={isPending}>
                  {isPending ? "Sending..." : "Send money"}
                </button>
              </div>
            </form>
          </article>

          <aside className="sidebar">
            <section className="glass panel">
              <header className="panel-head">
                <div>
                  <h2>Wallet snapshot</h2>
                  <div className="meta-line">
                    <span>{state.profile.ownerName}</span>
                    <span>{state.profile.handle}</span>
                  </div>
                </div>
                <div className="badge transfer">Live</div>
              </header>

              <div className="panel-body">
                <div className="wallet-card">
                  <div className="label">Available balance</div>
                  <p className="amount">{formatMoney(state.profile.balance)}</p>
                  <div className="subline">
                    <span>Session sent: {formatMoney(state.totals.sentThisSession)}</span>
                    <span>Transfers: {state.totals.transferCount}</span>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat">
                    <div className="kicker">Average transfer</div>
                    <strong>{stats.averageTransfer === 0 ? "—" : formatMoney(stats.averageTransfer)}</strong>
                  </div>
                  <div className="stat">
                    <div className="kicker">Mode</div>
                    <strong>{state.connected ? "Supabase" : "Demo fallback"}</strong>
                  </div>
                </div>
              </div>
            </section>

            <section className="glass panel">
              <header className="panel-head">
                <div>
                  <h2>Trusted contacts</h2>
                  <div className="meta-line">
                    <span>Tap a name before you send.</span>
                  </div>
                </div>
              </header>
              <div className="panel-body">
                <div className="contact-list">
                  {state.contacts.map((contact) => (
                    <button
                      className="contact"
                      type="button"
                      key={contact.id}
                    onClick={() => usePrompt(`send 10,000 to ${contact.name.split(" ")[0]} for `)}
                  >
                      <div className="contact-main">
                        <div className="avatar">{contact.accent}</div>
                        <div>
                          <strong>{contact.name}</strong>
                          <span>
                            {contact.handle} · {contact.status}
                          </span>
                        </div>
                      </div>
                      <span className="badge">Ready</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="glass panel">
              <header className="panel-head">
                <div>
                  <h2>Recent transfers</h2>
                  <div className="meta-line">
                    <span>Latest receipts from the demo wallet.</span>
                  </div>
                </div>
              </header>
              <div className="panel-body">
                {state.transfers.length ? (
                  <div className="transfer-list">
                    {state.transfers.slice(0, 4).map((transfer) => (
                      <div className="transfer" key={transfer.id}>
                        <div className="transfer-main">
                          <div className="avatar">{transfer.recipientName.slice(0, 2).toUpperCase()}</div>
                          <div>
                            <strong>{transfer.recipientName}</strong>
                            <span>
                              {transfer.note} · {transfer.reference}
                            </span>
                          </div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div className="amount">-{formatMoney(transfer.amount)}</div>
                          <span>{new Date(transfer.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">No transfers yet. Send a payment from the chat pane to generate one.</div>
                )}
              </div>
            </section>
          </aside>
        </section>
      </div>

      {notice ? (
        <aside className="toast" role="status" aria-live="polite">
          <strong>{notice.title}</strong>
          <p>{notice.body}</p>
        </aside>
      ) : null}
    </main>
  );
}
