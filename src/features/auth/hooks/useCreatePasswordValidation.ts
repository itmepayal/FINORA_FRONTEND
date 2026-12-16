import { useCallback, useMemo, useRef, useState } from "react";
import type { CreatePasswordErrors, CreatePasswordTouched } from "../types/password.types";
import {
  evaluatePasswordStrength,
  validateConfirmPassword,
  validateCreatePasswordForm,
  validateNewPassword,
} from "../utils/passwordValidation";

interface UseCreatePasswordOptions {
  onValidSubmit: (password: string) => Promise<void> | void;
}

export function useCreatePasswordValidation({ onValidSubmit }: UseCreatePasswordOptions) {
  const [password, setPasswordState] = useState("");
  const [confirmPassword, setConfirmPasswordState] = useState("");
  const [errors, setErrors] = useState<CreatePasswordErrors>({});
  const [touched, setTouched] = useState<CreatePasswordTouched>({ password: false, confirmPassword: false });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const onChangePassword = useCallback((next: string) => {
    setPasswordState(next);
    setErrors((prev) => ({
      password: touched.password || submitted || prev.password ? validateNewPassword(next) : prev.password,
      confirmPassword:
        touched.confirmPassword || submitted || prev.confirmPassword
          ? validateConfirmPassword(next, confirmPassword)
          : prev.confirmPassword,
    }));
  }, [confirmPassword, submitted, touched.confirmPassword, touched.password]);

  const onChangeConfirmPassword = useCallback((next: string) => {
    setConfirmPasswordState(next);
    if (touched.confirmPassword || submitted || errors.confirmPassword) {
      setErrors((prev) => ({ ...prev, confirmPassword: validateConfirmPassword(password, next) }));
    }
  }, [errors.confirmPassword, password, submitted, touched.confirmPassword]);

  const onBlurPassword = useCallback(() => {
    setTouched((prev) => ({ ...prev, password: true }));
    setErrors((prev) => ({ ...prev, password: validateNewPassword(password) }));
  }, [password]);

  const onBlurConfirmPassword = useCallback(() => {
    setTouched((prev) => ({ ...prev, confirmPassword: true }));
    setErrors((prev) => ({ ...prev, confirmPassword: validateConfirmPassword(password, confirmPassword) }));
  }, [confirmPassword, password]);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    setSubmitted(true);
    setTouched({ password: true, confirmPassword: true });

    const validation = validateCreatePasswordForm(password, confirmPassword);
    setErrors(validation.errors);
    if (!validation.isValid) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onValidSubmit(password);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [confirmPassword, onValidSubmit, password]);

  const hasFields = password.length > 0 && confirmPassword.length > 0;
  const hasVisibleErrors = Boolean(errors.password || errors.confirmPassword);
  const canSubmit = hasFields && !hasVisibleErrors && !submitting;

  return {
    password,
    confirmPassword,
    errors,
    strength,
    submitting,
    canSubmit,
    onChangePassword,
    onChangeConfirmPassword,
    onBlurPassword,
    onBlurConfirmPassword,
    handleSubmit,
  };
}
