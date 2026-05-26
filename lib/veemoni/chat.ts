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
  const directIntent = incoming.toLowerCase().startsWith("confirmed ")
    ? parseIntent(incoming.replace(/^confirmed\s+/i, ""), current.contacts)
    : null;

  if (directIntent) {
    return handleTransferIntent({
      current,
      nextMessages,
      userMessage,
      parsedIntent: directIntent
    });
  }

  const pendingIntent = readPendingConfirmation(current.messages, current.contacts);

  if (pendingIntent && isConfirmationResponse(incoming)) {
    return handleTransferIntent({
      current,
      nextMessages,
      userMessage,
      parsedIntent: pendingIntent
    });
  }

  if (pendingIntent && isCancelResponse(incoming)) {
    const assistantMessage = assistant("Transfer cancelled. No money left your wallet.", "cancelled");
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
      notice: "Transfer cancelled."
    };
  }

  const parsedIntent = parseIntent(incoming, current.contacts);

  if (parsedIntent) {
    return createConfirmationResult({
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

async function createConfirmationResult({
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
      assistantText: 'I could not find that recipient. Pick a saved @username, or say "send 12000 to @kemi for lunch".'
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

  const assistantMessage = assistant(
    [
      "Confirm transfer",
      `Recipient: ${recipient.name} (${recipient.handle})`,
      `Amount: ${formatMoney(parsedIntent.amount)}`,
      `Note: ${parsedIntent.note || "No note provided"}`,
      `Balance after: ${formatMoney(current.profile.balance - parsedIntent.amount)}`,
      "Reply yes to send or no to cancel."
    ].join("\n"),
    "confirmation"
  );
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
    notice: "Review the transfer preview before sending."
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
      assistantText: 'I could not find that recipient. Try one of your saved @usernames, or say "send 12k to @kemi for lunch".'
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
    [
      "Receipt",
      `${formatMoney(parsedIntent.amount)} sent to ${recipient.name} (${recipient.handle}).`,
      `Reference: ${transfer.reference}`,
      `Balance: ${formatMoney(nextBalance)}`
    ].join("\n"),
    "receipt"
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

function assistant(text: string, label = "assistant"): Message {
  return {
    id: crypto.randomUUID(),
    role: "assistant",
    text,
    createdAt: new Date().toISOString(),
    label
  };
}

function buildFallbackResponse(input: string, balance: number) {
  const normalized = input.toLowerCase();

  if (normalized.includes("balance")) {
    return `You currently have ${formatMoney(balance)} available. You can send with a saved username, like "send 5k to @tola for invoice payment".`;
  }

  if (normalized.includes("help")) {
    return 'You can ask for balance, send money, search your history, or mention a saved @username. Example: "send 5k to @dami for design sprint".';
  }

  return 'I captured your message. To move money, use a saved contact like "send 10k to @nuru for lunch"; Veemoni will preview it before anything is sent.';
}

function formatReference() {
  return `VEE-${Math.floor(10000 + Math.random() * 89999)}`;
}

function parseIntent(text: string, contacts: Contact[]): ParsedIntent {
  const normalized = text.trim().replace(/\s+/g, " ");
  const amountPattern = "(?:₦|NGN\\s*)?([\\d,]+(?:\\.\\d{1,2})?k?)";
  const patterns = [
    new RegExp(`^send\\s+${amountPattern}\\s+(?:to\\s+)?(.+?)(?:\\s+for\\s+(.+))?$`, "i"),
    new RegExp(`^transfer\\s+${amountPattern}\\s+(?:to\\s+)?(.+?)(?:\\s+for\\s+(.+))?$`, "i"),
    new RegExp(`^pay\\s+${amountPattern}\\s+(?:to\\s+)?(.+?)(?:\\s+for\\s+(.+))?$`, "i")
  ];

  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (!match) {
      continue;
    }

    const amount = parseAmount(match[1]);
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
  const cleaned = input.toLowerCase().replace(/^@/, "").replace(/[?.!,]$/g, "").trim();
  return contacts.find((contact) => {
    const name = contact.name.toLowerCase();
    const handle = contact.handle.toLowerCase().replace(/^@/, "");
    return name === cleaned || handle === cleaned || name.includes(cleaned) || handle.includes(cleaned);
  });
}

function parseAmount(input: string) {
  const normalized = input.toLowerCase().replace(/,/g, "");
  const multiplier = normalized.endsWith("k") ? 1000 : 1;
  return Number(normalized.replace(/k$/, "")) * multiplier;
}

function isConfirmationResponse(input: string) {
  return /^(yes|y|confirm|send|send it|go ahead|okay|ok)$/i.test(input.trim());
}

function isCancelResponse(input: string) {
  return /^(no|n|cancel|stop|do not send|don't send)$/i.test(input.trim());
}

function readPendingConfirmation(messages: Message[], contacts: Contact[]): NonNullable<ParsedIntent> | null {
  const latest = [...messages].reverse().find((message) => message.role === "assistant");

  if (!latest || latest.label !== "confirmation") {
    return null;
  }

  const recipientMatch = latest.text.match(/Recipient:\s+(.+?)\s+\((@[^)]+)\)/i);
  const amountMatch = latest.text.match(/Amount:\s+NGN\s*([\d,]+(?:\.\d{1,2})?)/i);
  const noteMatch = latest.text.match(/Note:\s+(.+)/i);

  if (!recipientMatch || !amountMatch) {
    return null;
  }

  const recipient = findContact(recipientMatch[2], contacts);
  const amount = Number(amountMatch[1].replace(/,/g, ""));

  if (!recipient || !Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return {
    recipientId: recipient.id,
    amount,
    note: noteMatch?.[1] === "No note provided" ? "" : noteMatch?.[1] ?? ""
  };
}
