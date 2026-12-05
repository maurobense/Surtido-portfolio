"use server";

import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { normalizeUsername, validatePassword, validateUsername } from "../../../lib/auth";
import { createUserWithCatalog } from "../../../lib/services/accounts";
import { getSession } from "../../../lib/session";

export interface RegisterState {
  error?: string;
}

export async function register(_prevState: RegisterState, formData: FormData): Promise<RegisterState> {
  const displayName = String(formData.get("displayName") ?? "").trim();
  const username = normalizeUsername(String(formData.get("username") ?? ""));
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("passwordConfirmation") ?? "");

  if (displayName.length < 2 || displayName.length > 60) {
    return { error: "El nombre debe tener entre 2 y 60 caracteres." };
  }
  const usernameError = validateUsername(username);
  if (usernameError) return { error: usernameError };
  const passwordError = validatePassword(password);
  if (passwordError) return { error: passwordError };
  if (password !== confirmation) return { error: "Las contraseñas no coinciden." };

  const passwordHash = await bcrypt.hash(password, 12);
  let user;
  try {
    user = await createUserWithCatalog({ username, displayName, passwordHash });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Ese nombre de usuario ya está en uso." };
    }
    console.error("No se pudo registrar la cuenta", error);
    return { error: "No pudimos crear la cuenta. Probá de nuevo." };
  }

  const session = await getSession();
  session.isLoggedIn = true;
  session.userId = user.id;
  session.username = user.username;
  session.displayName = user.displayName;
  await session.save();

  redirect("/");
}
