import { Link, router, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import { Toast } from '../components/ui';

interface SharedProps {
    name: string;
    auth: { user: { name: string; email: string; is_super_admin: boolean } | null };
    [key: string]: unknown;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
    const { name, auth } = usePage<SharedProps>().props;

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
                    <div className="flex items-center gap-6">
                        <Link href="/admin/forms" className="text-lg font-semibold text-indigo-600">
                            {name} <span className="text-sm font-normal text-slate-400">· painel</span>
                        </Link>
                        <nav className="flex gap-4 text-sm">
                            <Link href="/admin/forms" className="text-slate-600 hover:text-slate-900">
                                Formulários
                            </Link>
                            {auth.user?.is_super_admin && (
                                <Link href="/admin/users" className="text-slate-600 hover:text-slate-900">
                                    Administradores
                                </Link>
                            )}
                            <Link href="/" className="text-slate-600 hover:text-slate-900">
                                Ver site
                            </Link>
                        </nav>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                        <Link
                            href="/admin/password/edit"
                            title="Alterar minha senha"
                            className="hidden text-slate-500 hover:text-slate-900 sm:inline"
                        >
                            {auth.user?.name}
                        </Link>
                        <button
                            type="button"
                            onClick={() => router.post('/logout')}
                            className="text-slate-600 hover:text-slate-900"
                        >
                            Sair
                        </button>
                    </div>
                </div>
            </header>
            <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
            <Toast />
        </div>
    );
}
