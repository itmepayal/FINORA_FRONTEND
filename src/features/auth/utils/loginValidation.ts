import type { LoginFieldErrors, LoginFormValues, LoginValidationResult } from "../types/login.types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

/** Trims accidental leading/trailing whitespace without altering local-part casing. */
export function normalizeEmail(email: string): string {
  return email.trim();
}

/** Validates email format only; format checks do not verify mailbox existence. */
export function validateEmail(rawEmail: string): string | undefined {
  const email = normalizeEmail(rawEmail);
  if (!email) {
    return "Email address is required.";
  }
  if (/\s/.test(email)) {
    return "Email address cannot contain spaces.";
  }
  const parts = email.split("@");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return "Enter a valid email address (e.g. name@example.com).";
  }
  const [local, domain] = parts;
  if (
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    domain.startsWith(".") ||
    domain.endsWith(".") ||
    domain.includes("..") ||
    !EMAIL_PATTERN.test(email)
  ) {
    return "Enter a valid email address (e.g. name@example.com).";
  }
  return undefined;
}

/** Validates login password presence without trimming or mutating the entered secret. */
export function validatePassword(password: string): string | undefined {
  if (!password || password.trim().length === 0) {
    return "Password is required.";
  }
  return undefined;
}

export function validateLoginForm(values: LoginFormValues): LoginValidationResult {
  const normalizedEmail = normalizeEmail(values.email);
  const errors: LoginFieldErrors = {
    email: validateEmail(normalizedEmail),
    password: validatePassword(values.password),
  };
  return {
    isValid: !errors.email && !errors.password,
    errors,
    normalizedEmail,
  };
}

/** Maps backend/network failures to safe, non-exposing fintech auth messages. */
export function mapAuthError(error: unknown): string {
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status?: unknown }).status)
      : undefined;
  if (status === 401 || status === 404) {
    return "Invalid email or password. Please check your credentials and try again.";
  }
  if (status === 403) {
    return "This account cannot sign in right now. Please contact support or verify your account.";
  }
  if (status === 429) {
    return "Too many sign-in attempts. Please wait a moment before trying again.";
  }
  if (status && status >= 500) {
    return "Sign in is temporarily unavailable. Please try again shortly.";
  }
  if (error instanceof Error && /network|timeout|fetch/i.test(error.message)) {
    return "Unable to connect. Check your internet connection and try again.";
  }
  return "Unable to sign in right now. Please try again.";
}
