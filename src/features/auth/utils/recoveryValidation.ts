import { normalizeEmail, validateEmail } from "./loginValidation";
import { validateConfirmPassword, validateCreatePasswordForm, validateNewPassword } from "./passwordValidation";

export { normalizeEmail, validateEmail, validateConfirmPassword, validateCreatePasswordForm, validateNewPassword };

export function validateResetToken(rawToken?: string): string | undefined {
  const token = rawToken?.trim() ?? "";
  if (!token) {
    return "This password reset link is missing a valid recovery token.";
  }
  return undefined;
}
