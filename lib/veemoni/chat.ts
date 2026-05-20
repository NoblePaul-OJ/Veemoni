import { formatMoney } from "@/lib/format";
import type { ChatResult, Contact, Message, ParsedIntent, Transfer } from "@/lib/types";
import { loadState, persistState } from "@/lib/veemoni/state";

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
    return handleTransferIntent({
      current,
      nextMessages,
      userMessage,
      parsedIntent
    });
  }

  const assistantMessage = assistant(buildFallbackResponse(incoming, current.profile.balance));
  const state = await persistState(
    {
      ...current,
      messages: [...nextMessages, assistantMessage]
    },
    {
      newMessages: [userMessage, assistantMessage]
    }
  );

  return {
    state,
    notice: "Message saved."
  };
}

async function handleTransferIntent({
  current,
  nextMessages,
  userMessage,
  parsedIntent
}: {
  current: Awaited<ReturnType<typeof loadState>>;
  nextMessages: Message[];
  userMessage: Message;
  parsedIntent: NonNullable<ParsedIntent>;
}): Promise<ChatResult> {
  const recipient = current.contacts.find((contact) => contact.id === parsedIntent.recipientId);

  if (!recipient) {
    return createErrorResult({
      current,
      nextMessages,
      userMessage,
      notice: "Recipient not found.",
      error: "I could not match that contact.",
      assistantText: 'I could not find that recipient. Try one of the contacts on the right, or say "send 12,000 to Kemi for lunch".'
    });
  }

  if (parsedIntent.amount > current.profile.balance) {
    return createErrorResult({
      current,
      nextMessages,
      userMessage,
      notice: "Transfer blocked.",
      error: "Insufficient balance.",
      assistantText: `That transfer is above the available balance. Your wallet currently holds ${formatMoney(current.profile.balance)}.`
    });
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

  const state = await persistState(
    {
      ...current,
      profile: { ...current.profile, balance: nextBalance },
      messages: [...nextMessages, assistantMessage],
      transfers: [transfer, ...current.transfers]
    },
    {
      newMessages: [userMessage, assistantMessage],
      newTransfer: transfer
    }
  );

  return {
    state,
    notice: `Sent ${formatMoney(parsedIntent.amount)} to ${recipient.name}.`
  };
}

async function createErrorResult({
  current,
  nextMessages,
  userMessage,
  notice,
  error,
  assistantText
}: {
  current: Awaited<ReturnType<typeof loadState>>;
  nextMessages: Message[];
  userMessage: Message;
  notice: string;
  error: string;
  assistantText: string;
}): Promise<ChatResult> {
  const assistantMessage = assistant(assistantText);
  const state = await persistState(
    {
      ...current,
      messages: [...nextMessages, assistantMessage]
    },
    {
      newMessages: [userMessage, assistantMessage]
    }
  );

  return {
    state,
    notice,
    error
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

function buildFallbackResponse(input: string, balance: number) {
  const normalized = input.toLowerCase();

  if (normalized.includes("balance")) {
    return `You currently have ${formatMoney(balance)} available. Try "send 15,000 to Tola for invoice payment" next.`;
  }

  if (normalized.includes("help")) {
    return 'You can ask for balance, send money, or mention a contact. Example: "send 25,000 to Dami for design sprint".';
  }

  return 'I captured your message. To move money, use a sentence like "send 10,000 to Nuru for lunch".';
}

function formatReference() {
  return `VEE-${Math.floor(10000 + Math.random() * 89999)}`;
}

function parseIntent(text: string, contacts: Contact[]): ParsedIntent {
  const normalized = text.trim().replace(/\s+/g, " ");
  const patterns = [
    /^send\s+(?:\u20a6|ngn\s*)?([\d,]+(?:\.\d{1,2})?)\s+(?:to\s+)?(.+?)(?:\s+for\s+(.+))?$/i,
    /^transfer\s+(?:\u20a6|ngn\s*)?([\d,]+(?:\.\d{1,2})?)\s+(?:to\s+)?(.+?)(?:\s+for\s+(.+))?$/i,
    /^pay\s+(?:\u20a6|ngn\s*)?([\d,]+(?:\.\d{1,2})?)\s+(?:to\s+)?(.+?)(?:\s+for\s+(.+))?$/i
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
