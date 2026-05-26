"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import type { AppState, ChatResult } from "@/lib/types";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { WalletShell } from "@/components/wallet/WalletShell";
import { useVeemoniAuth } from "@/lib/auth/use-veemoni-auth";

type Props = {
  initialState: AppState;
};

export function VeemoniApp({ initialState }: Props) {
  const auth = useVeemoniAuth();
  const [state, setState] = useState(initialState);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [auth.session]);

  async function submitMessage(payload: string) {
    const cleanPayload = payload.trim();
    if (!cleanPayload) {
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch("/api/veemoni", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: cleanPayload })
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitMessage(message);
  }

  async function handleProfileSave(ownerName: string, handle: string) {
    startTransition(async () => {
      try {
        const response = await fetch("/api/veemoni", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ownerName, handle })
        });
        const result = (await response.json()) as ChatResult;

        if (!response.ok) {
          throw new Error(result.error ?? "Unable to update profile.");
        }

        setState(result.state);
        setNotice({ title: "Profile saved", body: result.notice });
      } catch (error) {
        const body = error instanceof Error ? error.message : "Unable to update profile.";
        setNotice({ title: "Profile error", body });
      }
    });
  }

  function handlePromptSelect(value: string) {
    setMessage(value);
    inputRef.current?.focus();
  }

  async function handleSignOut() {
    const { error } = await auth.signOut();

    if (error) {
      setNotice({
        title: "Sign out failed",
        body: error.message
      });
      return;
    }

    setNotice({
      title: "Signed out",
      body: "Your wallet session has ended."
    });
  }

  if (!auth.session) {
    return <AuthScreen {...auth} />;
  }

  return (
    <WalletShell
      inputRef={inputRef}
      isPending={isPending}
      message={message}
      notice={notice}
      onMessageChange={setMessage}
      onPromptSelect={handlePromptSelect}
      onProfileSave={handleProfileSave}
      onSendMoney={submitMessage}
      onSignOut={handleSignOut}
      onSubmit={handleSubmit}
      sessionEmail={auth.session.user.email ?? "unknown@veemoni.app"}
      state={state}
    />
  );
}
