import type { Contact, Message, Transfer, WalletProfile } from "@/lib/types";

export const quickPrompts = [
  "send 25,000 to Kemi for lunch",
  "send 15,000 to Tola for invoice payment",
  "send 50,000 to Dami for the sprint",
  "show my balance"
];

export function iso(hoursAgo: number, minutesAgo: number) {
  return new Date(Date.now() - (hoursAgo * 60 + minutesAgo) * 60 * 1000).toISOString();
}

export const seedContacts: Contact[] = [
  { id: "kemi", name: "Kemi Afolabi", handle: "@kemi", status: "Available now", accent: "KA" },
  { id: "tola", name: "Tola Mensah", handle: "@tola", status: "Banking at 9am", accent: "TM" },
  { id: "dami", name: "Dami Bello", handle: "@dami", status: "Freelance payout", accent: "DB" },
  { id: "nuru", name: "Nuru Hassan", handle: "@nuru", status: "On the move", accent: "NH" }
];

export const seedProfile: WalletProfile = {
  id: "wallet-demo",
  ownerName: "Ayo Okonkwo",
  handle: "@ay0",
  currency: "NGN",
  balance: 1245000
};

export const seedMessages: Message[] = [
  {
    id: "msg-1",
    role: "assistant",
    text: 'Welcome to Veemoni. Type a payment like "send 25,000 to Kemi for lunch" and I\'ll handle the transfer inside chat.',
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

export const seedTransfers: Transfer[] = [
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
    balanceAfter: 1125000,
    createdAt: iso(1, 10),
    status: "completed"
  }
];
