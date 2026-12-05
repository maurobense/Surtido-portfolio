import { getSession } from "./session";

export const LEGACY_PASSWORD_MARKER = "!legacy-app-password!";

export function normalizeUsername(value: string) {
  return value.trim().toLowerCase();
}

export function validateUsername(username: string): string | null {
  if (username.length < 3 || username.length > 30) {
    return "El usuario debe tener entre 3 y 30 caracteres.";
  }
  if (!/^[a-z0-9._-]+$/.test(username)) {
    return "Usá solo letras sin tilde, números, punto, guion o guion bajo.";
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
  if (password.length > 72) return "La contraseña no puede superar los 72 caracteres.";
  return null;
}

export async function requireUserId(): Promise<string> {
  const session = await getSession();
  if (session.isLoggedIn !== true || !session.userId) {
    throw new Error("No autorizado.");
  }
  return session.userId;
}
