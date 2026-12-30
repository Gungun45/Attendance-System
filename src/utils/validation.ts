import type {
  FieldErrors,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
} from '../types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9_-]{3,23}$/;
const PHONE_ALLOWED_REGEX = /^[+]?[0-9\s()-]+$/;
const HAS_LETTER_REGEX = /[A-Za-z]/;
const HAS_DIGIT_REGEX = /[0-9]/;

export function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Enter a valid email address.';
  }
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (!password) {
    return 'Password is required.';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!HAS_LETTER_REGEX.test(password) || !HAS_DIGIT_REGEX.test(password)) {
    return 'Include at least one letter and one number.';
  }
  return undefined;
}

export function validateConfirmPassword(
  password: string,
  confirmPassword: string,
): string | undefined {
  if (!confirmPassword) {
    return 'Please confirm your password.';
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match.';
  }
  return undefined;
}

export function validateFullName(fullName: string): string | undefined {
  const trimmed = fullName.trim();
  if (!trimmed) {
    return 'Full name is required.';
  }
  if (trimmed.length < 2) {
    return 'Enter your full name.';
  }
  return undefined;
}

export function validateStudentId(studentId: string): string | undefined {
  const trimmed = studentId.trim();
  if (!trimmed) {
    return 'Student ID is required.';
  }
  if (!STUDENT_ID_REGEX.test(trimmed)) {
    return 'Use 4–24 letters, numbers, hyphens, or underscores.';
  }
  return undefined;
}

export function validatePhoneNumber(phoneNumber: string): string | undefined {
  const trimmed = phoneNumber.trim();
  if (!trimmed) {
    return 'Phone number is required.';
  }
  if (!PHONE_ALLOWED_REGEX.test(trimmed)) {
    return 'Enter a valid phone number.';
  }
  const digitCount = trimmed.replace(/\D/g, '').length;
  if (digitCount < 7 || digitCount > 15) {
    return 'Phone number must contain 7 to 15 digits.';
  }
  return undefined;
}

export function validateLoginForm(
  values: LoginRequest,
): FieldErrors<keyof LoginRequest> {
  const errors: FieldErrors<keyof LoginRequest> = {};
  const emailError = validateEmail(values.email);
  if (emailError) {
    errors.email = emailError;
  }
  if (!values.password) {
    errors.password = 'Password is required.';
  }
  return errors;
}

export function validateRegisterForm(
  values: RegisterRequest,
): FieldErrors<keyof RegisterRequest> {
  const errors: FieldErrors<keyof RegisterRequest> = {};

  const fullNameError = validateFullName(values.fullName);
  if (fullNameError) {
    errors.fullName = fullNameError;
  }

  const studentIdError = validateStudentId(values.studentId);
  if (studentIdError) {
    errors.studentId = studentIdError;
  }

  const emailError = validateEmail(values.email);
  if (emailError) {
    errors.email = emailError;
  }

  const phoneError = validatePhoneNumber(values.phoneNumber);
  if (phoneError) {
    errors.phoneNumber = phoneError;
  }

  if (!values.department.trim()) {
    errors.department = 'Please select your department.';
  }

  if (!values.course.trim()) {
    errors.course = 'Please select your course.';
  }

  const passwordError = validatePassword(values.password);
  if (passwordError) {
    errors.password = passwordError;
  }

  const confirmError = validateConfirmPassword(
    values.password,
    values.confirmPassword,
  );
  if (confirmError) {
    errors.confirmPassword = confirmError;
  }

  return errors;
}

export function validateForgotPasswordForm(
  values: ForgotPasswordRequest,
): FieldErrors<keyof ForgotPasswordRequest> {
  const errors: FieldErrors<keyof ForgotPasswordRequest> = {};
  const emailError = validateEmail(values.email);
  if (emailError) {
    errors.email = emailError;
  }
  return errors;
}

export function hasFieldErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}
