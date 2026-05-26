import type { AppState, Contact, Message, Transfer, WalletProfile } from "@/lib/types";
import { seedContacts, seedMessages, seedProfile, seedTransfers } from "@/lib/veemoni/constants";
import { createServerSupabase } from "@/lib/veemoni/supabase";

export function buildState({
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

export async function getAppState(): Promise<AppState> {
  return loadState();
}

export async function loadState(): Promise<AppState> {
  const client = createServerSupabase();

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

    const contacts = mergeSeedContacts((contactsResult.data ?? []).map(normalizeContact));

    return buildState({
      connected: true,
      mode: "supabase",
      profile: normalizeProfile(profileResult.data),
      contacts,
      messages: (messagesResult.data ?? []).map(normalizeMessage),
      transfers: (transfersResult.data ?? []).map(normalizeTransfer)
    });
  } catch {
    return memoryStore.state;
  }
}

export async function persistState(
  state: AppState,
  changes?: {
    newMessages?: Message[];
    newTransfer?: Transfer;
  }
): Promise<AppState> {
  const client = createServerSupabase();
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

export async function updateProfile(updates: { ownerName: string; handle: string }): Promise<AppState> {
  const current = await loadState();
  const ownerName = updates.ownerName.trim() || current.profile.ownerName;
  const handleInput = updates.handle.trim() || current.profile.handle;
  const handle = handleInput.startsWith("@") ? handleInput : `@${handleInput}`;

  return persistState({
    ...current,
    profile: {
      ...current.profile,
      ownerName,
      handle
    }
  });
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

function mergeSeedContacts(contacts: Contact[]) {
  const byHandle = new Map(contacts.map((contact) => [contact.handle.toLowerCase(), contact]));

  for (const contact of seedContacts) {
    if (!byHandle.has(contact.handle.toLowerCase())) {
      byHandle.set(contact.handle.toLowerCase(), contact);
    }
  }

  return [...byHandle.values()].sort((left, right) => left.name.localeCompare(right.name));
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
