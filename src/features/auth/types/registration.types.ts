export interface RegistrationFormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface RegistrationErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export interface RegistrationTouched {
  name: boolean;
  email: boolean;
  password: boolean;
  confirmPassword: boolean;
}
