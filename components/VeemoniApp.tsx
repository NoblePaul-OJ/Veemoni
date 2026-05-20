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

  const profileName =
    auth.session.user.user_metadata.full_name ||
    auth.session.user.email?.split("@")[0] ||
    state.profile.ownerName;

  const profileHandle = auth.session.user.email
    ? `@${auth.session.user.email.split("@")[0]}`
    : state.profile.handle;

  return (
    <WalletShell
      inputRef={inputRef}
      isPending={isPending}
      message={message}
      notice={notice}
      onMessageChange={setMessage}
      onPromptSelect={handlePromptSelect}
      onSignOut={handleSignOut}
      onSubmit={handleSubmit}
      profileHandle={profileHandle}
      profileName={profileName}
      sessionEmail={auth.session.user.email ?? "unknown@veemoni.app"}
      state={state}
    />
  );
}
