"use client";

import type { FormEvent } from "react";
import type { AuthFeedback, AuthMode } from "@/lib/auth/default-login";

type AuthScreenProps = {
  authCopy: Record<AuthMode, { title: string; body: string; action: string }>;
  authEmail: string;
  authFeedback: AuthFeedback;
  authLoading: boolean;
  authMode: AuthMode;
  authName: string;
  authPassword: string;
  authPhone: string;
  handleAuthSubmit: (event: FormEvent<HTMLFormElement>) => void;
  handleDefaultLogin: () => void;
  isAuthPending: boolean;
  nextPassword: string;
  setAuthEmail: (value: string) => void;
  setAuthMode: (value: AuthMode) => void;
  setAuthName: (value: string) => void;
  setAuthPassword: (value: string) => void;
  setAuthPhone: (value: string) => void;
  setNextPassword: (value: string) => void;
  useDefaultLogin: () => void;
};

export function AuthScreen({
  authCopy,
  authEmail,
  authFeedback,
  authLoading,
  authMode,
  authName,
  authPassword,
  authPhone,
  handleAuthSubmit,
  handleDefaultLogin,
  isAuthPending,
  nextPassword,
  setAuthEmail,
  setAuthMode,
  setAuthName,
  setAuthPassword,
  setAuthPhone,
  setNextPassword,
  useDefaultLogin
}: AuthScreenProps) {
  if (authLoading) {
    return (
      <main className="app-shell">
        <div className="auth-screen">
          <section className="glass auth-card auth-card-center">
            <div className="eyebrow">
              <span className="dot" />
              Veemoni auth
            </div>
            <h1>Checking your secure session...</h1>
            <p>We&apos;re syncing your Supabase authentication state before opening the wallet.</p>
          </section>
        </div>
      </main>
    );
  }

  const copy = authCopy[authMode];

  return (
    <main className="app-shell">
      <div className="auth-screen">
        <section className="glass auth-card">
          <div className="auth-hero">
            <div className="eyebrow">
              <span className="dot" />
              Veemoni secure access
            </div>
            <h1>{copy.title}</h1>
            <p>{copy.body}</p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Authentication modes">
            <button
              type="button"
              className={`auth-tab ${authMode === "sign-in" ? "is-active" : ""}`}
              onClick={() => setAuthMode("sign-in")}
            >
              Login
            </button>
            <button
              type="button"
              className={`auth-tab ${authMode === "sign-up" ? "is-active" : ""}`}
              onClick={() => setAuthMode("sign-up")}
            >
              Sign up
            </button>
            <button
              type="button"
              className={`auth-tab ${authMode === "forgot" ? "is-active" : ""}`}
              onClick={() => setAuthMode("forgot")}
            >
              Forgot password
            </button>
          </div>

          <form className="auth-form" onSubmit={handleAuthSubmit}>
            {authMode === "sign-up" ? (
              <>
                <label className="field">
                  <span>Full name</span>
                  <input
                    type="text"
                    value={authName}
                    onChange={(event) => setAuthName(event.target.value)}
                    placeholder="Ayo Okonkwo"
                    autoComplete="name"
                  />
                </label>

                <label className="field">
                  <span>Phone number</span>
                  <input
                    type="tel"
                    value={authPhone}
                    onChange={(event) => setAuthPhone(event.target.value)}
                    placeholder="+2348012345678"
                    autoComplete="tel"
                    required
                  />
                </label>
              </>
            ) : null}

            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                value={authEmail}
                onChange={(event) => setAuthEmail(event.target.value)}
                placeholder="ayo@veemoni.app"
                autoComplete="email"
                required
              />
            </label>

            {authMode !== "forgot" ? (
              <label className="field">
                <span>{authMode === "reset" ? "New password" : "Password"}</span>
                <input
                  type="password"
                  value={authMode === "reset" ? nextPassword : authPassword}
                  onChange={(event) =>
                    authMode === "reset"
                      ? setNextPassword(event.target.value)
                      : setAuthPassword(event.target.value)
                  }
                  placeholder={authMode === "reset" ? "Choose a new password" : "Enter your password"}
                  autoComplete={
                    authMode === "reset" ? "new-password" : authMode === "sign-up" ? "new-password" : "current-password"
                  }
                  required
                />
              </label>
            ) : null}

            <button className="auth-submit" type="submit" disabled={isAuthPending}>
              {isAuthPending ? "Working..." : copy.action}
            </button>
          </form>

          <div className="auth-switches">
            <button type="button" className="auth-link" onClick={useDefaultLogin} disabled={isAuthPending}>
              Fill default login
            </button>
            <button type="button" className="auth-link" onClick={handleDefaultLogin} disabled={isAuthPending}>
              {isAuthPending ? "Opening demo..." : "Use default login"}
            </button>
          </div>

          {authFeedback ? (
            <aside className="toast" role="status" aria-live="polite">
              <strong>{authFeedback.title}</strong>
              <p>{authFeedback.body}</p>
            </aside>
          ) : null}
        </section>
      </div>
    </main>
  );
}
