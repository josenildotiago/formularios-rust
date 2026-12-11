import { Head, Link } from '@inertiajs/react';

import PublicLayout from '../layouts/PublicLayout';

interface Props {
    forms: { slug: string; title: string; description: string | null; questions: number }[];
}

export default function Home({ forms }: Props) {
    return (
        <PublicLayout>
            <Head title="Formulários" />

            <h1 className="text-2xl font-semibold">Formulários disponíveis</h1>
            <p className="mt-1 text-slate-500">Escolha um formulário para responder.</p>

            {forms.length === 0 ? (
                <p className="mt-10 rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
                    Nenhum formulário aberto no momento.
                </p>
            ) : (
                <ul className="mt-8 grid gap-4">
                    {forms.map((form) => (
                        <li key={form.slug}>
                            <Link
                                href={`/formularios/${form.slug}`}
                                className="block rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
                            >
                                <h2 className="text-lg font-medium">{form.title}</h2>
                                {form.description && (
                                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{form.description}</p>
                                )}
                                <p className="mt-3 text-xs text-slate-400">
                                    {form.questions} {form.questions === 1 ? 'pergunta' : 'perguntas'} · Responder →
                                </p>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </PublicLayout>
    );
}
