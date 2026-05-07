export type MessageRole = "user" | "assistant" | "system";

export type Contact = {
  id: string;
  name: string;
  handle: string;
  status: string;
  accent: string;
};

export type Message = {
  id: string;
  role: MessageRole;
  text: string;
  createdAt: string;
  label?: string;
};

export type Transfer = {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientHandle: string;
  amount: number;
  note: string;
  reference: string;
  balanceAfter: number;
  createdAt: string;
  status: "completed" | "pending" | "failed";
};

export type WalletProfile = {
  id: string;
  ownerName: string;
  handle: string;
  currency: "NGN";
  balance: number;
};

export type AppState = {
  mode: "demo" | "supabase";
  connected: boolean;
  profile: WalletProfile;
  contacts: Contact[];
  messages: Message[];
  transfers: Transfer[];
  totals: {
    sentThisSession: number;
    transferCount: number;
  };
  lastSyncedAt: string;
};

export type ChatResult = {
  state: AppState;
  notice: string;
  error?: string;
};

export type ParsedIntent = {
  recipientId: string;
  amount: number;
  note: string;
} | null;
