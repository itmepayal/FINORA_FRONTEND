import type {
  CreatePasswordErrors,
  PasswordRequirementCheck,
  PasswordStrengthLevel,
  PasswordStrengthResult,
} from "../types/password.types";

export const MIN_PASSWORD_LENGTH = 8;

export function getPasswordChecks(password: string): PasswordRequirementCheck[] {
  return [
    { id: "length", label: `At least ${MIN_PASSWORD_LENGTH} characters`, met: password.length >= MIN_PASSWORD_LENGTH, required: true },
    { id: "uppercase", label: "Uppercase letter (A-Z)", met: /[A-Z]/.test(password), required: false },
    { id: "lowercase", label: "Lowercase letter (a-z)", met: /[a-z]/.test(password), required: false },
    { id: "number", label: "Number (0-9)", met: /\d/.test(password), required: false },
    { id: "special", label: "Special character (!@#$…)", met: /[^A-Za-z0-9\s]/.test(password), required: false },
  ];
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = getPasswordChecks(password);
  const metCount = checks.filter((item) => item.met).length;

  let level: PasswordStrengthLevel = "weak";
  let label = "Weak";
  let score = 1;

  if (password.length >= MIN_PASSWORD_LENGTH) {
    if (metCount >= 5) {
      level = "strong";
      label = "Strong";
      score = 4;
    } else if (metCount >= 4) {
      level = "good";
      label = "Good";
      score = 3;
    } else if (metCount >= 2) {
      level = "fair";
      label = "Fair";
      score = 2;
    }
  }

  return { level, label, score: password.length === 0 ? 0 : score, checks };
}

/** Validates new password against Finora's minimum 8-char policy without altering input. */
export function validateNewPassword(password: string): string | undefined {
  if (!password || password.trim().length === 0) {
    return "Password is required.";
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return undefined;
}

export function validateConfirmPassword(password: string, confirmPassword: string): string | undefined {
  if (!confirmPassword || confirmPassword.trim().length === 0) {
    return "Please confirm your password.";
  }
  if (confirmPassword !== password) {
    return "Passwords do not match.";
  }
  return undefined;
}

export function validateCreatePasswordForm(password: string, confirmPassword: string): {
  isValid: boolean;
  errors: CreatePasswordErrors;
} {
  const errors: CreatePasswordErrors = {
    password: validateNewPassword(password),
    confirmPassword: validateConfirmPassword(password, confirmPassword),
  };
  return { isValid: !errors.password && !errors.confirmPassword, errors };
}
