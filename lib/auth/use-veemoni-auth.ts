"use client";

import { useEffect, useMemo, useState, useTransition, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import { authCopy, defaultLogin, isDefaultLogin, type AuthFeedback, type AuthMode } from "@/lib/auth/default-login";

export function useVeemoniAuth() {
  const supabase = useMemo(() => createBrowserSupabase(), []);
  const [authMode, setAuthMode] = useState<AuthMode>("sign-in");
  const [authLoading, setAuthLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [authEmail, setAuthEmail] = useState(defaultLogin.email);
  const [authPassword, setAuthPassword] = useState(defaultLogin.password);
  const [authName, setAuthName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [authFeedback, setAuthFeedback] = useState<AuthFeedback>(null);
  const [isAuthPending, startAuthTransition] = useTransition();

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) {
        return;
      }

      if (error) {
        setAuthFeedback({
          title: "Authentication unavailable",
          body: error.message
        });
      }

      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) {
        return;
      }

      setSession(nextSession);
      setAuthLoading(false);

      if (event === "PASSWORD_RECOVERY") {
        setAuthMode("reset");
        setAuthFeedback({
          title: "Recovery confirmed",
          body: "Set your new password below to finish the reset."
        });
      }

      if (event === "SIGNED_OUT") {
        setAuthMode("sign-in");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  function resetAuthFields() {
    setAuthPassword("");
    setNextPassword("");
  }

  function useDefaultLogin() {
    setAuthMode("sign-in");
    setAuthEmail(defaultLogin.email);
    setAuthPassword(defaultLogin.password);
    setAuthName(defaultLogin.name);
    setAuthPhone(defaultLogin.phone);
    setAuthFeedback({
      title: "Demo login ready",
      body: "The default Veemoni login has been filled in for you."
    });
  }

  async function ensureDefaultLogin() {
    if (!supabase) {
      throw new Error("Supabase authentication is not configured.");
    }

    const signInResult = await supabase.auth.signInWithPassword({
      email: defaultLogin.email,
      password: defaultLogin.password
    });

    if (!signInResult.error) {
      return;
    }

    const signInMessage = signInResult.error.message.toLowerCase();
    const existingAccountPatterns = ["already registered", "already been registered"];
    const needsConfirmation = signInMessage.includes("email not confirmed");
    const isUserMissing = signInMessage.includes("invalid login credentials");

    if (needsConfirmation) {
      throw new Error(
        "The demo account exists but its email is not confirmed. Confirm demo@veemoni.app in Supabase Auth, or disable email confirmation for testing."
      );
    }

    if (!isUserMissing) {
      throw signInResult.error;
    }

    const signUpResult = await supabase.auth.signUp({
      email: defaultLogin.email,
      password: defaultLogin.password,
      options: {
        data: {
          full_name: defaultLogin.name,
          phone: defaultLogin.phone
        },
        emailRedirectTo: typeof window === "undefined" ? undefined : `${window.location.origin}/`
      }
    });

    if (signUpResult.error) {
      const message = signUpResult.error.message.toLowerCase();
      const isExistingAccount = existingAccountPatterns.some((pattern) => message.includes(pattern));

      if (!isExistingAccount) {
        throw signUpResult.error;
      }
    }

    const retrySignIn = await supabase.auth.signInWithPassword({
      email: defaultLogin.email,
      password: defaultLogin.password
    });

    if (retrySignIn.error) {
      if (retrySignIn.error.message.toLowerCase().includes("email not confirmed")) {
        throw new Error(
          "The demo account was created, but Supabase is requiring email confirmation before login. Confirm demo@veemoni.app in the Supabase dashboard, or turn off Confirm email for local testing."
        );
      }

      throw retrySignIn.error;
    }
  }

  async function submitAuth() {
    if (!supabase) {
      setAuthFeedback({
        title: "Supabase required",
        body: "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to use authentication."
      });
      return;
    }

    setAuthFeedback(null);

    startAuthTransition(async () => {
      try {
        if (authMode === "sign-in") {
          if (isDefaultLogin(authEmail, authPassword)) {
            await ensureDefaultLogin();
            resetAuthFields();
            setAuthFeedback({
              title: "Signed in",
              body: "The default Veemoni demo account is active."
            });
            return;
          }

          const { error } = await supabase.auth.signInWithPassword({
            email: authEmail.trim(),
            password: authPassword
          });

          if (error) {
            throw error;
          }

          resetAuthFields();
          setAuthFeedback({
            title: "Signed in",
            body: "Your wallet session is active."
          });
          return;
        }

        if (authMode === "sign-up") {
          const phone = authPhone.trim();
          if (!phone) {
            throw new Error("Phone number is required for sign up.");
          }

          const { error } = await supabase.auth.signUp({
            email: authEmail.trim(),
            password: authPassword,
            options: {
              data: {
                full_name: authName.trim(),
                phone
              },
              emailRedirectTo: typeof window === "undefined" ? undefined : `${window.location.origin}/`
            }
          });

          if (error) {
            throw error;
          }

          resetAuthFields();
          setAuthFeedback({
            title: "Account created",
            body: "Check your email for confirmation if your Supabase project requires it."
          });
          setAuthMode("sign-in");
          return;
        }

        if (authMode === "forgot") {
          const { error } = await supabase.auth.resetPasswordForEmail(authEmail.trim(), {
            redirectTo: typeof window === "undefined" ? undefined : `${window.location.origin}/`
          });

          if (error) {
            throw error;
          }

          resetAuthFields();
          setAuthFeedback({
            title: "Reset link sent",
            body: "Check your inbox and open the recovery link to set a new password."
          });
          return;
        }

        const password = nextPassword.trim();
        if (password.length < 6) {
          throw new Error("Use a password that is at least 6 characters long.");
        }

        const { error } = await supabase.auth.updateUser({
          password
        });

        if (error) {
          throw error;
        }

        setNextPassword("");
        setAuthFeedback({
          title: "Password updated",
          body: "Your new password is live. You can continue in the wallet."
        });
      } catch (error) {
        setAuthFeedback({
          title: "Authentication error",
          body: error instanceof Error ? error.message : "Something went wrong."
        });
      }
    });
  }

  function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitAuth();
  }

  function handleDefaultLogin() {
    setAuthFeedback(null);

    startAuthTransition(async () => {
      try {
        await ensureDefaultLogin();
        setAuthFeedback({
          title: "Demo login active",
          body: "You are signed in with the default Veemoni test account."
        });
      } catch (error) {
        setAuthFeedback({
          title: "Default login failed",
          body: error instanceof Error ? error.message : "Unable to create or sign in to the demo account."
        });
      }
    });
  }

  async function signOut() {
    if (!supabase) {
      return { error: null };
    }

    const { error } = await supabase.auth.signOut();
    return { error };
  }

  return {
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
    session,
    setAuthEmail,
    setAuthMode,
    setAuthName,
    setAuthPassword,
    setAuthPhone,
    setNextPassword,
    signOut,
    useDefaultLogin
  };
}
