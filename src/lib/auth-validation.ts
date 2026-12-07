export type AuthMode = "signin" | "signup" | "forgot";
export function validateAuth(
  mode: AuthMode,
  fields: { name: string; email: string; password: string; confirm: string; consent: boolean },
) {
  const errors: Record<string, string> = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()))
    errors["email"] = "Enter a valid email address.";
  if (
    mode !== "forgot" &&
    (fields.password.length < 8 ||
      !/[a-z]/i.test(fields.password) ||
      !/[0-9]/.test(fields.password))
  )
    errors["password"] = "Use at least 8 characters, with a letter and a number.";
  if (mode === "signup") {
    if (!fields.name.trim()) errors["name"] = "Enter your full name.";
    if (fields.confirm !== fields.password) errors["confirm"] = "Passwords don't match.";
    if (!fields.consent)
      errors["consent"] = "Please agree to the Terms and Privacy Policy to continue.";
  }
  return errors;
}
