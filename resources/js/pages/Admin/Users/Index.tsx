import { Head, Link, router } from '@inertiajs/react';

import { primaryButton } from '../../../components/ui';
import AdminLayout from '../../../layouts/AdminLayout';
import { formatDateTime } from '../../../types/forms';
import type { Admin } from '../../../types/users';

interface Props {
    admins: Admin[];
    currentId: number;
}

export default function Index({ admins, currentId }: Props) {
    function destroy(admin: Admin) {
        if (confirm(`Excluir o administrador ${admin.name}? Ele perde o acesso ao painel na hora.`)) {
            router.delete(`/admin/users/${admin.id}`);
        }
    }

    return (
        <AdminLayout>
            <Head title="Administradores" />

            <div className="flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Administradores</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Quem pode entrar no painel e gerenciar os formulários.
                    </p>
                </div>
                <Link href="/admin/users/create" className={primaryButton}>
                    + Novo administrador
                </Link>
            </div>

            <div className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
                        <tr>
                            <th className="px-6 py-3 font-medium">Nome</th>
                            <th className="px-6 py-3 font-medium">E-mail</th>
                            <th className="px-6 py-3 font-medium">Acesso</th>
                            <th className="px-6 py-3 font-medium">Desde</th>
                            <th className="px-6 py-3" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {admins.map((admin) => (
                            <tr key={admin.id} className="hover:bg-slate-50">
                                <td className="px-6 py-4 font-medium">
                                    {admin.name}
                                    {admin.id === currentId && (
                                        <span className="ml-2 text-xs text-slate-400">(você)</span>
                                    )}
                                </td>
                                <td className="px-6 py-4 text-slate-600">{admin.email}</td>
                                <td className="px-6 py-4">
                                    {admin.is_super_admin ? (
                                        <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                                            Super admin
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                                            Administrador
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-4 text-slate-500">{formatDateTime(admin.created_at)}</td>
                                <td className="px-6 py-4 text-right whitespace-nowrap">
                                    <Link
                                        href={`/admin/users/${admin.id}/edit`}
                                        className="text-indigo-600 hover:underline"
                                    >
                                        Editar
                                    </Link>
                                    {admin.id !== currentId && (
                                        <button
                                            type="button"
                                            onClick={() => destroy(admin)}
                                            className="ml-4 text-red-600 hover:underline"
                                        >
                                            Excluir
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </AdminLayout>
    );
}
