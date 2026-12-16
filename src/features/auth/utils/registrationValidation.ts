import type { RegistrationErrors, RegistrationFormValues } from "../types/registration.types";
import { normalizeEmail, validateEmail } from "./loginValidation";
import { validateConfirmPassword, validateNewPassword } from "./passwordValidation";

const VALID_NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s'.-]*$/u;

export function normalizeFullName(rawName: string): string {
  return rawName.trim().replace(/\s+/g, " ");
}

export function validateFullName(rawName: string): string | undefined {
  const name = normalizeFullName(rawName);
  if (!name) {
    return "Full name is required.";
  }
  if (name.length < 2) {
    return "Full name must be at least 2 characters.";
  }
  if (name.length > 80) {
    return "Full name must be 80 characters or fewer.";
  }
  if (!VALID_NAME_PATTERN.test(name)) {
    return "Enter a valid name using letters, spaces, hyphens, or apostrophes.";
  }
  return undefined;
}

export function validateRegistrationForm(values: RegistrationFormValues): {
  isValid: boolean;
  errors: RegistrationErrors;
  normalizedName: string;
  normalizedEmail: string;
} {
  const normalizedName = normalizeFullName(values.name);
  const normalizedEmail = normalizeEmail(values.email);
  const errors: RegistrationErrors = {
    name: validateFullName(normalizedName),
    email: validateEmail(normalizedEmail),
    password: validateNewPassword(values.password),
    confirmPassword: validateConfirmPassword(values.password, values.confirmPassword),
  };

  return {
    isValid: !errors.name && !errors.email && !errors.password && !errors.confirmPassword,
    errors,
    normalizedName,
    normalizedEmail,
  };
}
