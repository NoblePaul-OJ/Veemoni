"use client";

import type { FormEvent, RefObject } from "react";
import type { AppState } from "@/lib/types";
import { formatMoney } from "@/lib/format";
import { quickPrompts } from "@/lib/veemoni/constants";

type WalletShellProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  isPending: boolean;
  message: string;
  notice: { title: string; body: string } | null;
  onMessageChange: (value: string) => void;
  onPromptSelect: (value: string) => void;
  onSignOut: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  profileHandle: string;
  profileName: string;
  sessionEmail: string;
  state: AppState;
};

export function WalletShell({
  inputRef,
  isPending,
  message,
  notice,
  onMessageChange,
  onPromptSelect,
  onSignOut,
  onSubmit,
  profileHandle,
  profileName,
  sessionEmail,
  state
}: WalletShellProps) {
  const averageTransfer =
    state.transfers.length === 0 ? 0 : Math.round(state.totals.sentThisSession / state.transfers.length);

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
            Your wallet is now protected by Supabase authentication, so login, sign up, and
            recovery all happen before the transfer experience opens. Once you&apos;re inside, the
            demo wallet works exactly the same.
          </p>
        </section>

        <section className="layout">
          <article className="glass chat">
            <header className="chat-head">
              <div>
                <h2>Wallet chat</h2>
                <div className="meta-line">
                  <span>Signed in as {sessionEmail}</span>
                </div>
              </div>
              <div className="chat-actions">
                <div className="status-pill">
                  <span className="spark" />
                  {state.connected ? "Supabase connected" : "Demo mode active"}
                </div>
                <button type="button" className="ghost-button" onClick={onSignOut}>
                  Sign out
                </button>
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
            </div>

            <form className="composer" onSubmit={onSubmit}>
              <div className="quick-actions">
                {quickPrompts.map((prompt) => (
                  <button className="chip" type="button" key={prompt} onClick={() => onPromptSelect(prompt)}>
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="composer-row">
                <input
                  ref={inputRef}
                  type="text"
                  value={message}
                  onChange={(event) => onMessageChange(event.target.value)}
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
                    <span>{profileName}</span>
                    <span>{profileHandle}</span>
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
                    <strong>{averageTransfer === 0 ? "-" : formatMoney(averageTransfer)}</strong>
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
                      onClick={() => onPromptSelect(`send 10,000 to ${contact.name.split(" ")[0]} for `)}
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
                  <div className="empty-state">
                    No transfers yet. Send a payment from the chat pane to generate one.
                  </div>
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
