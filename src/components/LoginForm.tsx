"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, type LoginState } from "../app/login/actions";

const initialState: LoginState = {};
const inputClass = "h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-base font-semibold shadow-sm focus:border-tomate-500 focus:outline-none focus:ring-2 focus:ring-tomate-100";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="flex w-full flex-col gap-4">
      <div>
        <label htmlFor="username" className="mb-1 block text-sm font-bold text-stone-700">Usuario</label>
        <input id="username" name="username" required autoFocus autoComplete="username" className={inputClass} />
      </div>

      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-bold text-stone-700">Contraseña</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </div>

      {state.error && (
        <p role="alert" className="rounded-md bg-guindilla-100 px-4 py-3 text-sm font-bold text-guindilla-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex h-12 items-center justify-center gap-2 rounded-md bg-tomate-500 px-4 font-extrabold text-white shadow-sm hover:bg-tomate-600 disabled:opacity-60"
      >
        <i className="ph-bold ph-sign-in text-lg" aria-hidden="true" />
        {pending ? "Entrando..." : "Entrar"}
      </button>

      <p className="text-center text-sm font-semibold text-stone-600">
        ¿Primera vez? <Link href="/registro" className="font-extrabold text-tomate-700">Crear cuenta</Link>
      </p>
    </form>
  );
}