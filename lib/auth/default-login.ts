export type AuthMode = "sign-in" | "sign-up" | "forgot" | "reset";

export type AuthFeedback = {
  title: string;
  body: string;
} | null;

export type DefaultLogin = {
  name: string;
  email: string;
  password: string;
  phone: string;
};

export const defaultLogin: DefaultLogin = {
  name: "Veemoni Demo",
  email: "demo@veemoni.app",
  password: "Veemoni123!",
  phone: "+2348000000000"
};

export const authCopy: Record<AuthMode, { title: string; body: string; action: string }> = {
  "sign-in": {
    title: "Sign in to Veemoni",
    body: "Use your account to unlock wallet chat, transfers, and your recovery options.",
    action: "Sign in"
  },
  "sign-up": {
    title: "Create your Veemoni account",
    body: "Start with email and password, then we'll keep the wallet experience behind your session.",
    action: "Create account"
  },
  forgot: {
    title: "Reset your password",
    body: "Enter your email and we'll send you a reset link that brings you back here.",
    action: "Send reset link"
  },
  reset: {
    title: "Choose a new password",
    body: "Your recovery link is active. Set a fresh password to finish the reset.",
    action: "Update password"
  }
};

export function isDefaultLogin(email: string, password: string) {
  return email.trim().toLowerCase() === defaultLogin.email.toLowerCase() && password === defaultLogin.password;
}
