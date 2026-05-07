import { createClient } from "@supabase/supabase-js";
import { formatMoney } from "@/lib/format";
import type {
  AppState,
  ChatResult,
  Contact,
  Message,
  ParsedIntent,
  Transfer,
  WalletProfile
} from "@/lib/types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const HAS_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const seedContacts: Contact[] = [
  { id: "kemi", name: "Kemi Afolabi", handle: "@kemi", status: "Available now", accent: "KA" },
  { id: "tola", name: "Tola Mensah", handle: "@tola", status: "Banking at 9am", accent: "TM" },
  { id: "dami", name: "Dami Bello", handle: "@dami", status: "Freelance payout", accent: "DB" },
  { id: "nuru", name: "Nuru Hassan", handle: "@nuru", status: "On the move", accent: "NH" }
];

const seedProfile: WalletProfile = {
  id: "wallet-demo",
  ownerName: "Ayo Okonkwo",
  handle: "@ay0",
  currency: "NGN",
  balance: 1245000
};

const seedMessages: Message[] = [
  {
    id: "msg-1",
    role: "assistant",
    text: "Welcome to Veemoni. Type a payment like “send 25,000 to Kemi for lunch” and I’ll handle the transfer inside chat.",
    createdAt: iso(12, 25),
    label: "system"
  },
  {
    id: "msg-2",
    role: "user",
    text: "Show my balance and recent activity.",
    createdAt: iso(11, 50)
  },
  {
    id: "msg-3",
    role: "assistant",
    text: "Your wallet is ready. You have enough balance for another feature demo, and your recent transfers are synced below.",
    createdAt: iso(11, 40)
  }
];

const seedTransfers: Transfer[] = [
  {
    id: "tx-1",
    recipientId: "kemi",
    recipientName: "Kemi Afolabi",
    recipientHandle: "@kemi",
    amount: 25000,
    note: "Lunch for roadmap session",
    reference: "VEE-84219",
    balanceAfter: 1220000,
    createdAt: iso(2, 15),
    status: "completed"
  },
  {
    id: "tx-2",
    recipientId: "dami",
    recipientName: "Dami Bello",
    recipientHandle: "@dami",
    amount: 95000,
    note: "Design sprint deposit",
    reference: "VEE-84205",
    balanceAfter: 1245000 - 25000 - 95000,
    createdAt: iso(1, 10),
    status: "completed"
  }
];

const memoryStore = {
  state: buildState({
    connected: false,
    mode: "demo",
    profile: seedProfile,
    contacts: seedContacts,
    messages: seedMessages,
    transfers: seedTransfers
  })
};

function iso(hoursAgo: number, minutesAgo: number) {
  return new Date(Date.now() - (hoursAgo * 60 + minutesAgo) * 60 * 1000).toISOString();
}

function buildState({
  connected,
  mode,
  profile,
  contacts,
  messages,
  transfers
}: {
  connected: boolean;
  mode: "demo" | "supabase";
  profile: WalletProfile;
  contacts: Contact[];
  messages: Message[];
  transfers: Transfer[];
}): AppState {
  return {
    mode,
    connected,
    profile,
    contacts: [...contacts],
    messages: [...messages].sort((left, right) => left.createdAt.localeCompare(right.createdAt)),
    transfers: [...transfers].sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    totals: {
      sentThisSession: transfers.reduce((sum, transfer) => sum + transfer.amount, 0),
      transferCount: transfers.length
    },
    lastSyncedAt: new Date().toISOString()
  };
}

function createSupabase() {
  if (!HAS_SUPABASE) {
    return null;
  }

  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

function formatReference() {
  return `VEE-${Math.floor(10000 + Math.random() * 89999)}`;
}

function formatTextAmount(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0
  }).format(amount);
}

export async function getAppState(): Promise<AppState> {
  const state = await loadState();
  return state;
}

export async function processMessage(messageText: string): Promise<ChatResult> {
  const incoming = messageText.trim();
  const current = await loadState();

  if (!incoming) {
    return {
      state: current,
      notice: "Type a transfer request to continue."
    };
  }

  const userMessage: Message = {
    id: crypto.randomUUID(),
    role: "user",
    text: incoming,
    createdAt: new Date().toISOString()
  };

  const nextMessages = [...current.messages, userMessage];
  const parsedIntent = parseIntent(incoming, current.contacts);

  if (parsedIntent) {
    const recipient = current.contacts.find((contact) => contact.id === parsedIntent.recipientId);

    if (!recipient) {
      const assistantMessage = assistant(
        `I could not find that recipient. Try one of the contacts on the right, or say “send 12,000 to Kemi for lunch”.`
      );

      const state = await persistState({
        ...current,
        messages: [...nextMessages, assistantMessage]
      }, {
        newMessages: [userMessage, assistantMessage]
      });

      return {
        state,
        notice: "Recipient not found.",
        error: "I could not match that contact."
      };
    }

    if (parsedIntent.amount > current.profile.balance) {
      const assistantMessage = assistant(
        `That transfer is above the available balance. Your wallet currently holds ${formatMoney(current.profile.balance)}.`
      );

      const state = await persistState({
        ...current,
        messages: [...nextMessages, assistantMessage]
      }, {
        newMessages: [userMessage, assistantMessage]
      });

      return {
        state,
        notice: "Transfer blocked.",
        error: "Insufficient balance."
      };
    }

    const nextBalance = current.profile.balance - parsedIntent.amount;
    const transfer: Transfer = {
      id: crypto.randomUUID(),
      recipientId: recipient.id,
      recipientName: recipient.name,
      recipientHandle: recipient.handle,
      amount: parsedIntent.amount,
      note: parsedIntent.note || "No note provided",
      reference: formatReference(),
      balanceAfter: nextBalance,
      createdAt: new Date().toISOString(),
      status: "completed"
    };

    const assistantMessage = assistant(
      `Transfer complete. ${formatMoney(parsedIntent.amount)} was sent to ${recipient.name}. Reference ${transfer.reference}. Your new balance is ${formatMoney(nextBalance)}.`
    );

    const state = await persistState({
      ...current,
      profile: { ...current.profile, balance: nextBalance },
      messages: [...nextMessages, assistantMessage],
      transfers: [transfer, ...current.transfers]
    }, {
      newMessages: [userMessage, assistantMessage],
      newTransfer: transfer
    });

    return {
      state,
      notice: `Sent ${formatMoney(parsedIntent.amount)} to ${recipient.name}.`
    };
  }

  const assistantMessage = assistant(
    incoming.toLowerCase().includes("balance")
      ? `You currently have ${formatMoney(current.profile.balance)} available. Try “send 15,000 to Tola for invoice payment” next.`
      : incoming.toLowerCase().includes("help")
        ? `You can ask for balance, send money, or mention a contact. Example: “send 25,000 to Dami for design sprint”.`
        : `I captured your message. To move money, use a sentence like “send 10,000 to Nuru for lunch”.`
  );

  const state = await persistState({
    ...current,
    messages: [...nextMessages, assistantMessage]
  }, {
    newMessages: [userMessage, assistantMessage]
  });

  return {
    state,
    notice: "Message saved."
  };
}

function assistant(text: string): Message {
  return {
    id: crypto.randomUUID(),
    role: "assistant",
    text,
    createdAt: new Date().toISOString(),
    label: "assistant"
  };
}

function parseIntent(text: string, contacts: Contact[]): ParsedIntent {
  const normalized = text.trim().replace(/\s+/g, " ");
  const patterns = [
    /^send\s+(?:₦|ngn\s*)?([\d,]+(?:\.\d{1,2})?)\s+(?:to\s+)?(.+?)(?:\s+for\s+(.+))?$/i,
    /^transfer\s+(?:₦|ngn\s*)?([\d,]+(?:\.\d{1,2})?)\s+(?:to\s+)?(.+?)(?:\s+for\s+(.+))?$/i,
    /^pay\s+(?:₦|ngn\s*)?([\d,]+(?:\.\d{1,2})?)\s+(?:to\s+)?(.+?)(?:\s+for\s+(.+))?$/i
  ];

  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (!match) {
      continue;
    }

    const amount = Number(match[1].replace(/,/g, ""));
    const recipientText = match[2].trim();
    const note = (match[3] ?? "").trim();
    const recipient = findContact(recipientText, contacts);

    if (!recipient || !Number.isFinite(amount) || amount <= 0) {
      return null;
    }

    return {
      recipientId: recipient.id,
      amount,
      note
    };
  }

  return null;
}

function findContact(input: string, contacts: Contact[]) {
  const cleaned = input.toLowerCase().replace(/^@/, "").trim();
  return contacts.find((contact) => {
    const name = contact.name.toLowerCase();
    const handle = contact.handle.toLowerCase().replace(/^@/, "");
    return name === cleaned || handle === cleaned || name.includes(cleaned) || handle.includes(cleaned);
  });
}

async function loadState(): Promise<AppState> {
  const client = createSupabase();

  if (!client) {
    return memoryStore.state;
  }

  try {
    const [profileResult, contactsResult, messagesResult, transfersResult] = await Promise.all([
      client.from("veemoni_wallets").select("*").eq("id", "wallet-demo").single(),
      client.from("veemoni_contacts").select("*").order("created_at", { ascending: true }),
      client.from("veemoni_messages").select("*").order("created_at", { ascending: true }),
      client.from("veemoni_transfers").select("*").order("created_at", { ascending: false })
    ]);

    if (profileResult.error || contactsResult.error || messagesResult.error || transfersResult.error) {
      throw profileResult.error ?? contactsResult.error ?? messagesResult.error ?? transfersResult.error;
    }

    return buildState({
      connected: true,
      mode: "supabase",
      profile: normalizeProfile(profileResult.data),
      contacts: (contactsResult.data ?? []).map(normalizeContact),
      messages: (messagesResult.data ?? []).map(normalizeMessage),
      transfers: (transfersResult.data ?? []).map(normalizeTransfer)
    });
  } catch {
    return memoryStore.state;
  }
}

async function persistState(
  state: AppState,
  changes?: {
    newMessages?: Message[];
    newTransfer?: Transfer;
  }
): Promise<AppState> {
  const client = createSupabase();
  const nextState = buildState({
    connected: state.connected,
    mode: state.mode,
    profile: state.profile,
    contacts: state.contacts,
    messages: state.messages,
    transfers: state.transfers
  });

  if (!client || state.mode === "demo") {
    memoryStore.state = nextState;
    return nextState;
  }

  try {
    const ops = [
      client.from("veemoni_wallets").upsert({
        id: state.profile.id,
        owner_name: state.profile.ownerName,
        handle: state.profile.handle,
        currency: state.profile.currency,
        balance: state.profile.balance
      })
    ];

    for (const message of changes?.newMessages ?? []) {
      ops.push(
        client.from("veemoni_messages").insert({
          id: message.id,
          role: message.role,
          text: message.text,
          label: message.label ?? null,
          created_at: message.createdAt
        })
      );
    }

    if (changes?.newTransfer) {
      ops.push(
        client.from("veemoni_transfers").insert({
          id: changes.newTransfer.id,
          recipient_id: changes.newTransfer.recipientId,
          recipient_name: changes.newTransfer.recipientName,
          recipient_handle: changes.newTransfer.recipientHandle,
          amount: changes.newTransfer.amount,
          note: changes.newTransfer.note,
          reference: changes.newTransfer.reference,
          balance_after: changes.newTransfer.balanceAfter,
          created_at: changes.newTransfer.createdAt,
          status: changes.newTransfer.status
        })
      );
    }

    const results = await Promise.all(ops);
    const hasError = results.some((result) => result.error);

    if (hasError) {
      throw results.find((result) => result.error)?.error;
    }

    memoryStore.state = nextState;
    return nextState;
  } catch {
    memoryStore.state = nextState;
    return nextState;
  }
}

function normalizeProfile(data: Record<string, unknown>): WalletProfile {
  return {
    id: String(data.id ?? "wallet-demo"),
    ownerName: String(data.owner_name ?? "Ayo Okonkwo"),
    handle: String(data.handle ?? "@ay0"),
    currency: "NGN",
    balance: Number(data.balance ?? 0)
  };
}

function normalizeContact(data: Record<string, unknown>): Contact {
  return {
    id: String(data.id ?? crypto.randomUUID()),
    name: String(data.name ?? "Contact"),
    handle: String(data.handle ?? "@contact"),
    status: String(data.status ?? ""),
    accent: String(data.accent ?? "CT")
  };
}

function normalizeMessage(data: Record<string, unknown>): Message {
  return {
    id: String(data.id ?? crypto.randomUUID()),
    role: (data.role as Message["role"]) ?? "assistant",
    text: String(data.text ?? ""),
    createdAt: String(data.created_at ?? new Date().toISOString()),
    label: data.label ? String(data.label) : undefined
  };
}

function normalizeTransfer(data: Record<string, unknown>): Transfer {
  return {
    id: String(data.id ?? crypto.randomUUID()),
    recipientId: String(data.recipient_id ?? ""),
    recipientName: String(data.recipient_name ?? ""),
    recipientHandle: String(data.recipient_handle ?? ""),
    amount: Number(data.amount ?? 0),
    note: String(data.note ?? ""),
    reference: String(data.reference ?? ""),
    balanceAfter: Number(data.balance_after ?? 0),
    createdAt: String(data.created_at ?? new Date().toISOString()),
    status: (data.status as Transfer["status"]) ?? "completed"
  };
}
