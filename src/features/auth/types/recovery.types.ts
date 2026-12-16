export interface ForgotPasswordErrors {
  email?: string;
}

export interface ResetPasswordErrors {
  token?: string;
  password?: string;
  confirmPassword?: string;
}

export type PasswordRecoveryResult =
  | { status: "success"; message: string }
  | { status: "unavailable"; message: string }
  | { status: "expired_token"; message: string }
  | { status: "error"; message: string };
