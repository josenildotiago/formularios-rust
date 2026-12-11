import { Head, Link } from '@inertiajs/react';

import { primaryButton } from '../../../components/ui';
import AdminLayout from '../../../layouts/AdminLayout';
import { formatDateTime, isClosed, type Form } from '../../../types/forms';

interface Props {
    forms: (Form & { responses_count: number })[];
}

export default function Index({ forms }: Props) {
    return (
        <AdminLayout>
            <Head title="Formulários" />

            <div className="flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Formulários</h1>
                    <p className="mt-1 text-sm text-slate-500">Crie pesquisas e acompanhe as respostas.</p>
                </div>
                <Link href="/admin/forms/create" className={primaryButton}>
                    + Novo formulário
                </Link>
            </div>

            {forms.length === 0 ? (
                <div className="mt-10 rounded-xl border border-dashed border-slate-300 p-12 text-center">
                    <p className="text-slate-600">Você ainda não criou nenhum formulário.</p>
                    <Link href="/admin/forms/create" className={`${primaryButton} mt-4`}>
                        Criar o primeiro
                    </Link>
                </div>
            ) : (
                <div className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
                            <tr>
                                <th className="px-6 py-3 font-medium">Título</th>
                                <th className="px-6 py-3 font-medium">Situação</th>
                                <th className="px-6 py-3 font-medium">Perguntas</th>
                                <th className="px-6 py-3 font-medium">Respostas</th>
                                <th className="px-6 py-3 font-medium">Atualizado</th>
                                <th className="px-6 py-3" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {forms.map((form) => (
                                <tr key={form.id} className="hover:bg-slate-50">
                                    <td className="px-6 py-4 font-medium">
                                        <Link href={`/admin/forms/${form.id}/edit`} className="hover:text-indigo-600">
                                            {form.title}
                                        </Link>
                                    </td>
                                    <td className="px-6 py-4">
                                        <StatusBadge published={form.is_published} closed={isClosed(form)} />
                                    </td>
                                    <td className="px-6 py-4 text-slate-600">{form.fields.length}</td>
                                    <td className="px-6 py-4 text-slate-600">{form.responses_count}</td>
                                    <td className="px-6 py-4 text-slate-500">{formatDateTime(form.updated_at)}</td>
                                    <td className="px-6 py-4 text-right whitespace-nowrap">
                                        <Link
                                            href={`/admin/forms/${form.id}`}
                                            className="text-indigo-600 hover:underline"
                                        >
                                            Resultados
                                        </Link>
                                        <Link
                                            href={`/admin/forms/${form.id}/edit`}
                                            className="ml-4 text-slate-600 hover:underline"
                                        >
                                            Editar
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </AdminLayout>
    );
}

export function StatusBadge({ published, closed = false }: { published: boolean; closed?: boolean }) {
    if (published && closed) {
        return (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                Encerrado
            </span>
        );
    }

    return published ? (
        <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700">Publicado</span>
    ) : (
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">Rascunho</span>
    );
}
