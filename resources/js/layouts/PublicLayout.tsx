import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

interface SharedProps {
    name: string;
    auth: { user: { name: string } | null };
    [key: string]: unknown;
}

export default function PublicLayout({ children }: { children: ReactNode }) {
    const { name, auth } = usePage<SharedProps>().props;

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
                    <Link href="/" className="text-lg font-semibold text-indigo-600">
                        {name}
                    </Link>
                    <Link
                        href={auth.user ? '/admin/forms' : '/login'}
                        className="text-sm text-slate-500 hover:text-slate-900"
                    >
                        {auth.user ? 'Painel' : 'Entrar'}
                    </Link>
                </div>
            </header>
            <main className="mx-auto max-w-3xl px-6 py-10">{children}</main>
        </div>
    );
}
