import { useCallback, useRef, useState } from "react";
import type { ForgotPasswordErrors } from "../types/recovery.types";
import { normalizeEmail, validateEmail } from "../utils/recoveryValidation";

interface UseForgotPasswordOptions {
  onValidSubmit: (normalizedEmail: string) => Promise<void> | void;
}

export function useForgotPasswordValidation({ onValidSubmit }: UseForgotPasswordOptions) {
  const [email, setEmailState] = useState("");
  const [errors, setErrors] = useState<ForgotPasswordErrors>({});
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const onChangeEmail = useCallback((next: string) => {
    setEmailState(next);
    if (touched || submitted || errors.email) {
      setErrors({ email: validateEmail(next) });
    }
  }, [errors.email, submitted, touched]);

  const onBlurEmail = useCallback(() => {
    const trimmed = normalizeEmail(email);
    if (trimmed !== email) setEmailState(trimmed);
    setTouched(true);
    setErrors({ email: validateEmail(trimmed) });
  }, [email]);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    setSubmitted(true);
    setTouched(true);

    const normalized = normalizeEmail(email);
    const emailError = validateEmail(normalized);
    setErrors({ email: emailError });
    if (emailError) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onValidSubmit(normalized);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [email, onValidSubmit]);

  const canSubmit = normalizeEmail(email).length > 0 && !errors.email && !submitting;

  return { email, errors, submitting, canSubmit, onChangeEmail, onBlurEmail, handleSubmit };
}
