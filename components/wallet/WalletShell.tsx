"use client";

import { useEffect, useMemo, useState, type FormEvent, type RefObject } from "react";
import type { AppState, Contact } from "@/lib/types";
import { formatMoney } from "@/lib/format";
// quickPrompts intentionally omitted so users can type freely

type View = "chat" | "send" | "profile";

type WalletShellProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  isPending: boolean;
  message: string;
  notice: { title: string; body: string } | null;
  onMessageChange: (value: string) => void;
  onPromptSelect: (value: string) => void;
  onProfileSave: (ownerName: string, handle: string) => void;
  onSendMoney: (message: string) => void;
  onSignOut: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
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
  onProfileSave,
  onSendMoney,
  onSignOut,
  onSubmit,
  sessionEmail,
  state
}: WalletShellProps) {
  const [activeView, setActiveView] = useState<View>("chat");
  const [activeContactId, setActiveContactId] = useState(state.contacts[0]?.id ?? "");
  const [contactQuery, setContactQuery] = useState("");
  const [friendDraft, setFriendDraft] = useState("");
  const [localChats, setLocalChats] = useState<Record<string, string[]>>({});
  const [sendContactId, setSendContactId] = useState(state.contacts[0]?.id ?? "");
  const [amount, setAmount] = useState("10000");
  const [note, setNote] = useState("presentation demo");
  const [sendPreview, setSendPreview] = useState(false);
  const [profileName, setProfileName] = useState(state.profile.ownerName);
  const [profileHandle, setProfileHandle] = useState(state.profile.handle);
  const [historyQuery, setHistoryQuery] = useState("");

  const activeContact = state.contacts.find((contact) => contact.id === activeContactId) ?? state.contacts[0];
  const sendContact = state.contacts.find((contact) => contact.id === sendContactId) ?? state.contacts[0];
  const filteredContacts = useMemo(() => {
    const query = contactQuery.toLowerCase().replace(/^@/, "").trim();

    if (!query) {
      return state.contacts;
    }

    return state.contacts.filter((contact) => {
      const searchable = `${contact.name} ${contact.handle} ${contact.status}`.toLowerCase().replace(/^@/, "");
      return searchable.includes(query);
    });
  }, [contactQuery, state.contacts]);
  const averageTransfer =
    state.transfers.length === 0 ? 0 : Math.round(state.totals.sentThisSession / state.transfers.length);
  const cleanAmount = Number(amount.replace(/[^\d.]/g, ""));
  const balanceAfter = Number.isFinite(cleanAmount) ? state.profile.balance - cleanAmount : state.profile.balance;
  const historyItems = useMemo(() => {
    const query = historyQuery.toLowerCase().trim();
    const transfers = state.transfers.map((transfer) => ({
      id: transfer.id,
      title: `${transfer.recipientName} ${formatMoney(transfer.amount)}`,
      body: `${transfer.note} ${transfer.reference} ${transfer.recipientHandle}`,
      date: transfer.createdAt
    }));
    const messages = state.messages.map((item) => ({
      id: item.id,
      title: item.label === "receipt" ? "Inline receipt" : item.role === "user" ? "You" : "Veemoni",
      body: item.text,
      date: item.createdAt
    }));

    return [...transfers, ...messages]
      .filter((item) => `${item.title} ${item.body}`.toLowerCase().includes(query))
      .sort((left, right) => right.date.localeCompare(left.date))
      .slice(0, 5);
  }, [historyQuery, state.messages, state.transfers]);

  useEffect(() => {
    setProfileName(state.profile.ownerName);
    setProfileHandle(state.profile.handle);
  }, [state.profile.handle, state.profile.ownerName]);

  const friendMessages = useMemo(() => {
    if (!activeContact) {
      return [];
    }

    return [
      `${activeContact.name.split(" ")[0]} is on Veemoni and ready to receive wallet transfers.`,
      ...(localChats[activeContact.id] ?? [])
    ];
  }, [activeContact, localChats]);

  function handleFriendChat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!activeContact || !friendDraft.trim()) {
      return;
    }

    setLocalChats((current) => ({
      ...current,
      [activeContact.id]: [...(current[activeContact.id] ?? []), friendDraft.trim()]
    }));
    setFriendDraft("");
  }

  function handleSendMoney(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!sendContact || !amount.trim()) {
      return;
    }

    if (!sendPreview) {
      setSendPreview(true);
      return;
    }

    const cleanSendAmount = amount.replace(/[^\d.]/g, "");
    onSendMoney(`confirmed send ${cleanSendAmount} to ${sendContact.name} for ${note.trim() || "wallet transfer"}`);
    setSendPreview(false);
  }

  function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onProfileSave(profileName, profileHandle);
  }

  return (
    <main className="app-shell">
      <div className="app-frame">
        <section className="hero">
          <div className="eyebrow">
            <span className="dot" />
            Veemoni MVP
          </div>
          <h1>Chat with friends. Send money to their Veemoni wallets.</h1>
          <div className="toolbar-row">
            <div className="view-tabs" role="tablist" aria-label="Veemoni sections">
              <button className={activeView === "chat" ? "is-active" : ""} type="button" onClick={() => setActiveView("chat")}>
                Chat
              </button>
              <button className={activeView === "send" ? "is-active" : ""} type="button" onClick={() => setActiveView("send")}>
                Send money
              </button>
              <button className={activeView === "profile" ? "is-active" : ""} type="button" onClick={() => setActiveView("profile")}>
                Profile
              </button>
            </div>
          </div>
        </section>

        <section className="layout">
          {activeView === "chat" ? (
            <ChatView
              activeContact={activeContact}
              contactQuery={contactQuery}
              contacts={filteredContacts}
              friendDraft={friendDraft}
              friendMessages={friendMessages}
              inputRef={inputRef}
              isPending={isPending}
              message={message}
              totalContactCount={state.contacts.length}
              onContactSelect={setActiveContactId}
              onContactSearchChange={setContactQuery}
              onFriendDraftChange={setFriendDraft}
              onFriendSubmit={handleFriendChat}
              onMessageChange={onMessageChange}
              onPromptSelect={onPromptSelect}
              onSubmit={onSubmit}
              state={state}
            />
          ) : activeView === "send" ? (
            <SendMoneyView
              amount={amount}
              contacts={state.contacts}
              isPending={isPending}
              note={note}
              onAmountChange={(value) => {
                setAmount(value);
                setSendPreview(false);
              }}
              onContactChange={(value) => {
                setSendContactId(value);
                setSendPreview(false);
              }}
              onNoteChange={(value) => {
                setNote(value);
                setSendPreview(false);
              }}
              onSubmit={handleSendMoney}
              preview={sendPreview}
              selectedContactId={sendContact?.id ?? ""}
              selectedContact={sendContact}
              balanceAfter={balanceAfter}
              state={state}
            />
          ) : (
            <ProfileView
              handle={profileHandle}
              name={profileName}
              onHandleChange={setProfileHandle}
              onNameChange={setProfileName}
              onSubmit={handleProfileSubmit}
              sessionEmail={sessionEmail}
              state={state}
            />
          )}

          <aside className="sidebar">
            <WalletSnapshot
              averageTransfer={averageTransfer}
              onSignOut={onSignOut}
              profileHandle={state.profile.handle}
              profileName={state.profile.ownerName}
              sessionEmail={sessionEmail}
              state={state}
            />

            <HistorySearch historyItems={historyItems} query={historyQuery} onQueryChange={setHistoryQuery} />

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
                              {transfer.note} - {transfer.reference}
                            </span>
                          </div>
                        </div>
                        <div className="align-right">
                          <div className="amount">-{formatMoney(transfer.amount)}</div>
                          <span>{new Date(transfer.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">No transfers yet. Use Send money to create your first receipt.</div>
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

function ChatView({
  activeContact,
  contacts,
  contactQuery,
  friendDraft,
  friendMessages,
  inputRef,
  isPending,
  message,
  totalContactCount,
  onContactSelect,
  onContactSearchChange,
  onFriendDraftChange,
  onFriendSubmit,
  onMessageChange,
  onPromptSelect,
  onSubmit,
  state
}: {
  activeContact?: Contact;
  contactQuery: string;
  contacts: Contact[];
  friendDraft: string;
  friendMessages: string[];
  inputRef: RefObject<HTMLInputElement | null>;
  isPending: boolean;
  message: string;
  totalContactCount: number;
  onContactSelect: (id: string) => void;
  onContactSearchChange: (value: string) => void;
  onFriendDraftChange: (value: string) => void;
  onFriendSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onMessageChange: (value: string) => void;
  onPromptSelect: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  state: AppState;
}) {
  return (
    <article className="glass chat">
      <header className="chat-head">
        <div>
          <h2>Friend chat</h2>
          <div className="meta-line">
            <span>{activeContact ? `Chatting with ${activeContact.name}` : "Choose a Veemoni contact"}</span>
          </div>
        </div>
        <div className="status-pill">
          <span className="spark" />
          {state.connected ? "Supabase connected" : "Demo mode active"}
        </div>
      </header>

      <div className="chat-grid">
        <div className="contact-rail">
          <label className="field contact-search">
            <span>Find Veemoni contacts</span>
            <input
              value={contactQuery}
              onChange={(event) => onContactSearchChange(event.target.value)}
              placeholder="Search name, @username, or status"
            />
          </label>
          <div className="contact-count">
            {contacts.length} of {totalContactCount} contacts on Veemoni
          </div>
          <div className="contact-results">
            {contacts.length ? (
              contacts.map((contact) => (
                <button
                  className={activeContact?.id === contact.id ? "contact is-active" : "contact"}
                  type="button"
                  key={contact.id}
                  onClick={() => onContactSelect(contact.id)}
                >
                  <div className="contact-main">
                    <div className="avatar">{contact.accent}</div>
                    <div>
                      <strong>{contact.name}</strong>
                      <span>
                        {contact.handle} - {contact.status}
                      </span>
                    </div>
                  </div>
                  <span className="badge transfer">Veemoni</span>
                </button>
              ))
            ) : (
              <div className="empty-state">No Veemoni contact matched that search.</div>
            )}
          </div>
        </div>

        <div className="friend-chat">
          <div className="messages compact">
            {friendMessages.map((item, index) => (
              <div className="message" data-role={index === 0 ? "assistant" : "user"} key={`${item}-${index}`}>
                <div className="bubble">{item}</div>
              </div>
            ))}
          </div>

          <form className="composer friend-composer" onSubmit={onFriendSubmit}>
            <div className="composer-row">
              <input
                type="text"
                value={friendDraft}
                onChange={(event) => onFriendDraftChange(event.target.value)}
                placeholder={activeContact ? `Message ${activeContact.name.split(" ")[0]}` : "Message a friend"}
                aria-label="Friend message input"
              />
              <button type="submit">Chat</button>
            </div>
          </form>
        </div>
      </div>

    </article>
  );
}

function SendMoneyView({
  amount,
  balanceAfter,
  contacts,
  isPending,
  note,
  onAmountChange,
  onContactChange,
  onNoteChange,
  onSubmit,
  preview,
  selectedContact,
  selectedContactId,
  state
}: {
  amount: string;
  balanceAfter: number;
  contacts: Contact[];
  isPending: boolean;
  note: string;
  onAmountChange: (value: string) => void;
  onContactChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  preview: boolean;
  selectedContact?: Contact;
  selectedContactId: string;
  state: AppState;
}) {
  return (
    <article className="glass chat transfer-page">
      <header className="chat-head">
        <div>
          <h2>Send money</h2>
          <div className="meta-line">
            <span>Pick a Veemoni friend and fund their wallet instantly.</span>
          </div>
        </div>
        <div className="badge transfer">Wallet to wallet</div>
      </header>

      <form className="money-form" onSubmit={onSubmit}>
        <label className="field">
          <span>Friend</span>
          <select value={selectedContactId} onChange={(event) => onContactChange(event.target.value)}>
            {contacts.map((contact) => (
              <option key={contact.id} value={contact.id}>
                {contact.name} ({contact.handle})
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Amount</span>
          <input value={amount} onChange={(event) => onAmountChange(event.target.value)} inputMode="decimal" />
        </label>

        <label className="field">
          <span>Note</span>
          <input value={note} onChange={(event) => onNoteChange(event.target.value)} />
        </label>

        <div className="send-summary">
          <div>
            <span>Available balance</span>
            <strong>{formatMoney(state.profile.balance)}</strong>
          </div>
          <div>
            <span>Balance after</span>
            <strong>{formatMoney(balanceAfter)}</strong>
          </div>
        </div>

        {preview && selectedContact ? (
          <div className="confirm-card" role="status">
            <span>Final check</span>
            <strong>
              Send {formatMoney(Number(amount.replace(/[^\d.]/g, "")) || 0)} to {selectedContact.handle}?
            </strong>
            <p>{selectedContact.name} is a saved Veemoni contact. No account number is needed.</p>
          </div>
        ) : null}

        <button className="auth-submit" type="submit" disabled={isPending}>
          {isPending ? "Sending..." : preview ? "Confirm and send" : "Preview transfer"}
        </button>
      </form>
    </article>
  );
}

function ProfileView({
  handle,
  name,
  onHandleChange,
  onNameChange,
  onSubmit,
  sessionEmail,
  state
}: {
  handle: string;
  name: string;
  onHandleChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  sessionEmail: string;
  state: AppState;
}) {
  return (
    <article className="glass chat profile-page">
      <header className="chat-head">
        <div>
          <h2>Edit profile</h2>
          <div className="meta-line">
            <span>Update the presentation wallet identity.</span>
          </div>
        </div>
        <div className="badge">{state.mode}</div>
      </header>

      <form className="money-form" onSubmit={onSubmit}>
        <label className="field">
          <span>Display name</span>
          <input value={name} onChange={(event) => onNameChange(event.target.value)} />
        </label>

        <label className="field">
          <span>Veemoni handle</span>
          <input value={handle} onChange={(event) => onHandleChange(event.target.value)} />
        </label>

        <div className="profile-card">
          <div className="avatar large">{state.profile.ownerName.slice(0, 2).toUpperCase()}</div>
          <div>
            <strong>{state.profile.ownerName}</strong>
            <span>{state.profile.handle}</span>
            <span>{sessionEmail}</span>
          </div>
        </div>

        <button className="auth-submit" type="submit">Save profile</button>
      </form>
    </article>
  );
}

function HistorySearch({
  historyItems,
  onQueryChange,
  query
}: {
  historyItems: Array<{ id: string; title: string; body: string; date: string }>;
  onQueryChange: (value: string) => void;
  query: string;
}) {
  return (
    <section className="glass panel">
      <header className="panel-head">
        <div>
          <h2>Memory search</h2>
          <div className="meta-line">
            <span>Find chats, receipts, names, and references.</span>
          </div>
        </div>
      </header>
      <div className="panel-body">
        <label className="field">
          <span>Search history</span>
          <input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Try @kemi, lunch, or VEE" />
        </label>
        <div className="history-list">
          {historyItems.length ? (
            historyItems.map((item) => (
              <div className="history-item" key={item.id}>
                <strong>{item.title}</strong>
                <span>{item.body}</span>
                <small>{new Date(item.date).toLocaleString()}</small>
              </div>
            ))
          ) : (
            <div className="empty-state">No matching history yet.</div>
          )}
        </div>
      </div>
    </section>
  );
}

function WalletSnapshot({
  averageTransfer,
  onSignOut,
  profileHandle,
  profileName,
  sessionEmail,
  state
}: {
  averageTransfer: number;
  onSignOut: () => void;
  profileHandle: string;
  profileName: string;
  sessionEmail: string;
  state: AppState;
}) {
  return (
    <section className="glass panel">
      <header className="panel-head">
        <div>
          <h2>Wallet snapshot</h2>
          <div className="meta-line">
            <span>{profileName}</span>
            <span>{profileHandle}</span>
          </div>
        </div>
        <button type="button" className="ghost-button" onClick={onSignOut}>
          Sign out
        </button>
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
            <div className="kicker">Signed in</div>
            <strong>{sessionEmail.split("@")[0]}</strong>
          </div>
        </div>
      </div>
    </section>
  );
}
