"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { LEGACY_PASSWORD_MARKER, normalizeUsername } from "../../../lib/auth";
import { prisma } from "../../../lib/db";
import { getSession } from "../../../lib/session";

export interface LoginState {
  error?: string;
}

export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const username = normalizeUsername(String(formData.get("username") ?? ""));
  const password = String(formData.get("password") ?? "");
  if (!username || !password) return { error: "Ingresá usuario y contraseña." };

  const user = await prisma.user.findUnique({ where: { username } });
  let valid = false;
  let upgradedHash: string | null = null;

  if (user?.passwordHash === LEGACY_PASSWORD_MARKER) {
    const legacyHash = process.env.APP_PASSWORD_HASH;
    if (!legacyHash) return { error: "APP_PASSWORD_HASH no está configurada en el servidor." };
    valid = await bcrypt.compare(password, legacyHash);
    if (valid) upgradedHash = legacyHash;
  } else if (user) {
    valid = await bcrypt.compare(password, user.passwordHash);
  }

  if (!user || !valid) return { error: "Usuario o contraseña incorrectos." };
  if (upgradedHash) {
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: upgradedHash } });
  }

  const session = await getSession();
  session.isLoggedIn = true;
  session.userId = user.id;
  session.username = user.username;
  session.displayName = user.displayName;
  await session.save();

  redirect("/");
}

export async function logout() {
  const session = await getSession();
  session.destroy();
  redirect("/login");
}