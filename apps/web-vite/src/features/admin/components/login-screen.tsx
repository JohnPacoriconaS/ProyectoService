'use client';

import { useState, type FormEvent } from 'react';
import type { Admin } from '../types';
import { loginAdmin } from '@/features/auth/session-client';
import { Button, Field, TextInput, getErrorMessage } from './admin-ui';

export function LoginScreen({ onLogin, theme }: { onLogin: (admin: Admin) => void; theme: "light" | "dark" }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const administrator = await loginAdmin(email, password);
      onLogin(administrator);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-[var(--admin-bg)] px-5 py-10 font-sans text-[var(--admin-ink)]">
    <section className="w-full max-w-[390px]">
      <img src={theme === "dark" ? "/sistsat_b.png" : "/sistsat.png"} alt="Sistema de Satisfacción UPEA" width={1536} height={1024} className="mx-auto mb-7 h-auto w-[190px] object-contain" />
      <h1 className="font-display text-[30px] font-medium leading-tight text-[var(--admin-ink)]">Iniciar sesión</h1>
      <p className="mb-7 mt-2 text-sm leading-relaxed text-[var(--admin-muted)]">Ingresa tus credenciales para continuar.</p>
      <form className="grid gap-5 [&_.field]:grid [&_.field]:gap-2 [&_.field-label]:font-mono [&_.field-label]:text-xs [&_.field-label]:font-semibold [&_.field-label]:text-[var(--admin-ink)]" onSubmit={submit}>
        <Field label="Correo electrónico"><TextInput className="h-12 rounded-[10px] border-[var(--admin-line)] bg-[var(--admin-surface)] px-3.5 text-[13px] text-[var(--admin-ink)] placeholder:text-[var(--admin-muted)] focus-visible:border-[var(--admin-green)] focus-visible:ring-[var(--admin-green)]/20" autoComplete="username" type="email" placeholder="nombre@universidad.edu.bo" value={email} onChange={(event) => setEmail(event.target.value)} required /></Field>
        <Field label="Contraseña"><TextInput className="h-12 rounded-[10px] border-[var(--admin-line)] bg-[var(--admin-surface)] px-3.5 text-[13px] text-[var(--admin-ink)] placeholder:text-[var(--admin-muted)] focus-visible:border-[var(--admin-green)] focus-visible:ring-[var(--admin-green)]/20" autoComplete="current-password" type="password" placeholder="Tu contraseña" value={password} onChange={(event) => setPassword(event.target.value)} required /></Field>
        {error && <div className="rounded-[9px] border border-[var(--admin-danger-line)] bg-[var(--admin-danger-soft)] px-3 py-2.5 text-xs leading-relaxed text-[var(--admin-danger)]" role="alert">{error}</div>}
        <Button className="mt-1 flex min-h-[48px] w-full items-center justify-center rounded-[10px] bg-[var(--admin-green)] text-sm font-semibold text-[var(--admin-on-accent)] transition hover:bg-[var(--admin-green-hover)] active:translate-y-px disabled:cursor-wait disabled:opacity-70" disabled={loading}>{loading ? 'Validando acceso…' : 'Iniciar sesión'}</Button>
      </form>
      <p className="mt-5 text-center text-[11px] text-[var(--admin-muted)]">Acceso exclusivo para administradores</p>
    </section>
  </main>;
}
