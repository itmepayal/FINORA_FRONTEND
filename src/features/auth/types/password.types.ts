export type PasswordStrengthLevel = "weak" | "fair" | "good" | "strong";

export interface PasswordRequirementCheck {
  id: "length" | "uppercase" | "lowercase" | "number" | "special";
  label: string;
  met: boolean;
  required: boolean;
}

export interface PasswordStrengthResult {
  level: PasswordStrengthLevel;
  label: string;
  score: number;
  checks: PasswordRequirementCheck[];
}

export interface CreatePasswordErrors {
  password?: string;
  confirmPassword?: string;
}

export interface CreatePasswordTouched {
  password: boolean;
  confirmPassword: boolean;
}
