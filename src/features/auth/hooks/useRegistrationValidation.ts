import { useCallback, useMemo, useRef, useState } from "react";
import type { RegistrationErrors, RegistrationTouched } from "../types/registration.types";
import { normalizeEmail, validateEmail } from "../utils/loginValidation";
import {
  evaluatePasswordStrength,
  validateConfirmPassword,
  validateNewPassword,
} from "../utils/passwordValidation";
import { normalizeFullName, validateFullName, validateRegistrationForm } from "../utils/registrationValidation";

interface UseRegistrationOptions {
  onValidSubmit: (payload: { name: string; email: string; password: string }) => Promise<void> | void;
}

export function useRegistrationValidation({ onValidSubmit }: UseRegistrationOptions) {
  const [name, setNameState] = useState("");
  const [email, setEmailState] = useState("");
  const [password, setPasswordState] = useState("");
  const [confirmPassword, setConfirmPasswordState] = useState("");
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [touched, setTouched] = useState<RegistrationTouched>({
    name: false,
    email: false,
    password: false,
    confirmPassword: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const onChangeName = useCallback((next: string) => {
    setNameState(next);
    if (touched.name || submitted || errors.name) {
      setErrors((prev) => ({ ...prev, name: validateFullName(next) }));
    }
  }, [errors.name, submitted, touched.name]);

  const onChangeEmail = useCallback((next: string) => {
    setEmailState(next);
    if (touched.email || submitted || errors.email) {
      setErrors((prev) => ({ ...prev, email: validateEmail(next) }));
    }
  }, [errors.email, submitted, touched.email]);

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

  const onBlurName = useCallback(() => {
    const trimmed = normalizeFullName(name);
    if (trimmed !== name) setNameState(trimmed);
    setTouched((prev) => ({ ...prev, name: true }));
    setErrors((prev) => ({ ...prev, name: validateFullName(trimmed) }));
  }, [name]);

  const onBlurEmail = useCallback(() => {
    const trimmed = normalizeEmail(email);
    if (trimmed !== email) setEmailState(trimmed);
    setTouched((prev) => ({ ...prev, email: true }));
    setErrors((prev) => ({ ...prev, email: validateEmail(trimmed) }));
  }, [email]);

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
    setTouched({ name: true, email: true, password: true, confirmPassword: true });

    const validation = validateRegistrationForm({ name, email, password, confirmPassword });
    setErrors(validation.errors);
    if (!validation.isValid) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onValidSubmit({
        name: validation.normalizedName,
        email: validation.normalizedEmail,
        password,
      });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [confirmPassword, email, name, onValidSubmit, password]);

  const hasRequired =
    normalizeFullName(name).length > 0 &&
    normalizeEmail(email).length > 0 &&
    password.length > 0 &&
    confirmPassword.length > 0;
  const hasVisibleErrors = Boolean(errors.name || errors.email || errors.password || errors.confirmPassword);
  const canSubmit = hasRequired && !hasVisibleErrors && !submitting;

  return {
    name,
    email,
    password,
    confirmPassword,
    errors,
    strength,
    submitting,
    canSubmit,
    onChangeName,
    onChangeEmail,
    onChangePassword,
    onChangeConfirmPassword,
    onBlurName,
    onBlurEmail,
    onBlurPassword,
    onBlurConfirmPassword,
    handleSubmit,
  };
}
