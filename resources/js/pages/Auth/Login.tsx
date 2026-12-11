import { Form, Head, Link } from '@inertiajs/react';

import { FieldError, inputClass, primaryButton } from '../../components/ui';

export default function Login() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 text-slate-900">
            <Head title="Entrar" />

            <div className="w-full max-w-sm">
                <h1 className="text-center text-2xl font-semibold">Acesso ao painel</h1>
                <p className="mt-1 text-center text-sm text-slate-500">Entre para gerenciar os formulários.</p>

                <Form
                    action="/login"
                    method="post"
                    resetOnError={['password']}
                    className="mt-8 grid gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                    {({ errors, processing }) => (
                        <>
                            <div>
                                <label htmlFor="email" className="text-sm font-medium">
                                    E-mail
                                </label>
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="username"
                                    autoFocus
                                    className={`${inputClass} mt-1`}
                                />
                                <FieldError message={errors.email} />
                            </div>

                            <div>
                                <label htmlFor="password" className="text-sm font-medium">
                                    Senha
                                </label>
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    className={`${inputClass} mt-1`}
                                />
                                <FieldError message={errors.password} />
                            </div>

                            <label className="flex items-center gap-2 text-sm text-slate-600">
                                <input type="checkbox" name="remember" value="1" className="accent-indigo-600" />
                                Manter conectado
                            </label>

                            <button type="submit" className={primaryButton} disabled={processing}>
                                {processing ? 'Entrando…' : 'Entrar'}
                            </button>
                        </>
                    )}
                </Form>

                <p className="mt-6 text-center text-sm">
                    <Link href="/" className="text-slate-500 hover:text-slate-900">
                        ← Voltar aos formulários
                    </Link>
                </p>
            </div>
        </div>
    );
}
