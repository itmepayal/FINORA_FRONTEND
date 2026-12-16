import { getApiBaseUrl } from "../../../services/apiClient";
import type { PasswordRecoveryResult } from "../types/recovery.types";

function resolveRecoveryBaseUrl(): string {
  return getApiBaseUrl();
}

export async function requestPasswordReset(
  normalizedEmail: string,
): Promise<PasswordRecoveryResult> {
  const apiUrl = resolveRecoveryBaseUrl();

  try {
    const response = await fetch(`${apiUrl}/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: normalizedEmail }),
    });
    if (response.status === 429) {
      return {
        status: "error",
        message:
          "Too many recovery requests. Please wait a moment and try again.",
      };
    }
    if (!response.ok) {
      return {
        status: "error",
        message: "Unable to process your request right now. Please try again.",
      };
    }
    return {
      status: "success",
      message:
        "If an account is associated with that email, recovery instructions have been sent.",
    };
  } catch {
    return {
      status: "error",
      message:
        "Unable to connect. Check your internet connection and try again.",
    };
  }
}

export async function confirmPasswordReset(
  token: string,
  newPassword: string,
): Promise<PasswordRecoveryResult> {
  const apiUrl = resolveRecoveryBaseUrl();
  if (!token.trim()) {
    return {
      status: "expired_token",
      message: "This reset link is invalid or missing a token.",
    };
  }

  try {
    const response = await fetch(`${apiUrl}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password: newPassword }),
    });
    if (
      response.status === 400 ||
      response.status === 401 ||
      response.status === 410
    ) {
      return {
        status: "expired_token",
        message:
          "This password reset link has expired or has already been used. Request a new one.",
      };
    }
    if (response.status === 429) {
      return {
        status: "error",
        message: "Too many attempts. Please wait a moment and try again.",
      };
    }
    if (!response.ok) {
      return {
        status: "error",
        message: "Could not reset your password right now. Please try again.",
      };
    }
    return {
      status: "success",
      message:
        "Your password has been updated. You can now sign in with your new password.",
    };
  } catch {
    return {
      status: "error",
      message:
        "Unable to connect. Check your internet connection and try again.",
    };
  }
}
