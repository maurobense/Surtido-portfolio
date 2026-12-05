"use client";

import Link from "next/link";
import { useActionState } from "react";
import { register, type RegisterState } from "../app/registro/actions";

const initialState: RegisterState = {};
const inputClass = "h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-base font-semibold shadow-sm focus:border-tomate-500 focus:outline-none focus:ring-2 focus:ring-tomate-100";

export default function RegisterForm() {
  const [state, formAction, pending] = useActionState(register, initialState);

  return (
    <form action={formAction} className="flex w-full flex-col gap-4">
      <div>
        <label htmlFor="displayName" className="mb-1 block text-sm font-bold text-stone-700">Nombre</label>
        <input id="displayName" name="displayName" required autoFocus autoComplete="name" maxLength={60} className={inputClass} />
      </div>

      <div>
        <label htmlFor="username" className="mb-1 block text-sm font-bold text-stone-700">Usuario</label>
        <input
          id="username"
          name="username"
          required
          autoComplete="username"
          minLength={3}
          maxLength={30}
          pattern="[A-Za-z0-9._\-]+"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-bold text-stone-700">Contraseña</label>
        <input id="password" name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={inputClass} />
      </div>

      <div>
        <label htmlFor="passwordConfirmation" className="mb-1 block text-sm font-bold text-stone-700">Repetir contraseña</label>
        <input id="passwordConfirmation" name="passwordConfirmation" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={inputClass} />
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
        <i className="ph-bold ph-user-plus text-lg" aria-hidden="true" />
        {pending ? "Creando cuenta..." : "Crear cuenta"}
      </button>

      <p className="text-center text-sm font-semibold text-stone-600">
        ¿Ya tenés cuenta? <Link href="/login" className="font-extrabold text-tomate-700">Entrar</Link>
      </p>
    </form>
  );
}
