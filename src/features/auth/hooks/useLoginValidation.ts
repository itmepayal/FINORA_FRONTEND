import { useCallback, useRef, useState } from "react";
import type { LoginFieldErrors, LoginTouchedState } from "../types/login.types";
import { normalizeEmail, validateEmail, validateLoginForm, validatePassword } from "../utils/loginValidation";

interface UseLoginValidationOptions {
  onAuthenticatedSubmit: (normalizedEmail: string, password: string) => Promise<void> | void;
}

export function useLoginValidation({ onAuthenticatedSubmit }: UseLoginValidationOptions) {
  const [email, setEmailState] = useState("");
  const [password, setPasswordState] = useState("");
  const [errors, setErrors] = useState<LoginFieldErrors>({});
  const [touched, setTouched] = useState<LoginTouchedState>({ email: false, password: false });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const onChangeEmail = useCallback((next: string) => {
    setEmailState(next);
    if (touched.email || submitted || errors.email) {
      setErrors((prev) => ({ ...prev, email: validateEmail(next) }));
    }
  }, [errors.email, submitted, touched.email]);

  const onChangePassword = useCallback((next: string) => {
    setPasswordState(next);
    if (touched.password || submitted || errors.password) {
      setErrors((prev) => ({ ...prev, password: validatePassword(next) }));
    }
  }, [errors.password, submitted, touched.password]);

  const onBlurEmail = useCallback(() => {
    const trimmed = normalizeEmail(email);
    if (trimmed !== email) setEmailState(trimmed);
    setTouched((prev) => ({ ...prev, email: true }));
    setErrors((prev) => ({ ...prev, email: validateEmail(trimmed) }));
  }, [email]);

  const onBlurPassword = useCallback(() => {
    setTouched((prev) => ({ ...prev, password: true }));
    setErrors((prev) => ({ ...prev, password: validatePassword(password) }));
  }, [password]);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    setSubmitted(true);
    setTouched({ email: true, password: true });

    const validation = validateLoginForm({ email, password });
    setErrors(validation.errors);
    if (!validation.isValid) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onAuthenticatedSubmit(validation.normalizedEmail, password);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [email, onAuthenticatedSubmit, password]);

  const hasRequiredFields = normalizeEmail(email).length > 0 && password.trim().length > 0;
  const hasVisibleErrors = Boolean(errors.email || errors.password);
  const canSubmit = hasRequiredFields && !hasVisibleErrors && !submitting;

  return {
    email,
    password,
    errors,
    submitting,
    canSubmit,
    onChangeEmail,
    onChangePassword,
    onBlurEmail,
    onBlurPassword,
    handleSubmit,
  };
}
