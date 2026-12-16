export interface LoginFormValues {
  email: string;
  password: string;
}

export type LoginField = keyof LoginFormValues;

export interface LoginFieldErrors {
  email?: string;
  password?: string;
}

export interface LoginTouchedState {
  email: boolean;
  password: boolean;
}

export interface LoginValidationResult {
  isValid: boolean;
  errors: LoginFieldErrors;
  normalizedEmail: string;
}
