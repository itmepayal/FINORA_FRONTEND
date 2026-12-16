import { useCallback, useMemo, useRef, useState } from "react";
import type { ResetPasswordErrors } from "../types/recovery.types";
import { evaluatePasswordStrength } from "../utils/passwordValidation";
import {
  validateConfirmPassword,
  validateCreatePasswordForm,
  validateNewPassword,
  validateResetToken,
} from "../utils/recoveryValidation";

interface UseResetPasswordOptions {
  token?: string;
  onValidSubmit: (token: string, password: string) => Promise<boolean> | boolean;
}

export function useResetPasswordValidation({ token, onValidSubmit }: UseResetPasswordOptions) {
  const [password, setPasswordState] = useState("");
  const [confirmPassword, setConfirmPasswordState] = useState("");
  const [errors, setErrors] = useState<ResetPasswordErrors>({});
  const [touched, setTouched] = useState({ password: false, confirmPassword: false });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [consumed, setConsumed] = useState(false);
  const submittingRef = useRef(false);

  const tokenError = useMemo(() => validateResetToken(token), [token]);
  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const onChangePassword = useCallback((next: string) => {
    setPasswordState(next);
    setErrors((prev) => ({
      ...prev,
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
    if (submittingRef.current || consumed || tokenError) return;
    setSubmitted(true);
    setTouched({ password: true, confirmPassword: true });

    const validation = validateCreatePasswordForm(password, confirmPassword);
    setErrors(validation.errors);
    if (!validation.isValid) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const ok = await onValidSubmit(token!.trim(), password);
      if (ok) setConsumed(true);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [confirmPassword, consumed, onValidSubmit, password, token, tokenError]);

  const hasFields = password.length > 0 && confirmPassword.length > 0;
  const hasErrors = Boolean(errors.password || errors.confirmPassword || tokenError);
  const canSubmit = hasFields && !hasErrors && !submitting && !consumed;

  return {
    password,
    confirmPassword,
    errors,
    tokenError,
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
