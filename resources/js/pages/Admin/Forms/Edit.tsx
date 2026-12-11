import { Head, Link, router } from '@inertiajs/react';

import FormBuilder from '../../../components/FormBuilder';
import { dangerButton } from '../../../components/ui';
import AdminLayout from '../../../layouts/AdminLayout';
import type { Form } from '../../../types/forms';

interface Props {
    form: Form;
}

export default function Edit({ form }: Props) {
    function destroy() {
        if (confirm(`Excluir "${form.title}" e todas as respostas? Essa ação não pode ser desfeita.`)) {
            router.delete(`/admin/forms/${form.id}`);
        }
    }

    return (
        <AdminLayout>
            <Head title={`Editar · ${form.title}`} />

            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold">Editar formulário</h1>
                <div className="flex items-center gap-4 text-sm">
                    {form.is_published && (
                        <a
                            href={`/formularios/${form.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-slate-600 hover:underline"
                        >
                            Abrir página pública ↗
                        </a>
                    )}
                    <Link href={`/admin/forms/${form.id}`} className="text-indigo-600 hover:underline">
                        Ver resultados
                    </Link>
                    <button type="button" className={dangerButton} onClick={destroy}>
                        Excluir
                    </button>
                </div>
            </div>

            <FormBuilder key={form.updated_at} form={form} />
        </AdminLayout>
    );
}
