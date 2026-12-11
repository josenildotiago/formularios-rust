import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';

import { Card, secondaryButton } from '../../../components/ui';
import AdminLayout from '../../../layouts/AdminLayout';
import {
    formatAnswer,
    formatDateTime,
    hasOptions,
    isClosed,
    kindLabel,
    scalePoints,
    type Answer,
    type Field,
    type Form,
    type FormResponse,
} from '../../../types/forms';
import { StatusBadge } from './Index';

interface Props {
    form: Form;
    responses: FormResponse[];
}

export default function Show({ form, responses }: Props) {
    const [tab, setTab] = useState<'summary' | 'responses'>('summary');

    return (
        <AdminLayout>
            <Head title={`Resultados · ${form.title}`} />

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-3">
                        <h1 className="text-2xl font-semibold">{form.title}</h1>
                        <StatusBadge published={form.is_published} closed={isClosed(form)} />
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                        {responses.length} {responses.length === 1 ? 'resposta' : 'respostas'}
                    </p>
                </div>
                <div className="flex gap-2">
                    <Link href={`/admin/forms/${form.id}/edit`} className={secondaryButton}>
                        Editar perguntas
                    </Link>
                    <a href={`/admin/forms/${form.id}/export`} className={secondaryButton}>
                        Exportar CSV
                    </a>
                </div>
            </div>

            <div className="mt-6 flex gap-1 border-b border-slate-200">
                <TabButton active={tab === 'summary'} onClick={() => setTab('summary')}>
                    Resumo
                </TabButton>
                <TabButton active={tab === 'responses'} onClick={() => setTab('responses')}>
                    Respostas individuais
                </TabButton>
            </div>

            {responses.length === 0 ? (
                <p className="mt-8 rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
                    Ainda não há respostas.
                    {form.is_published
                        ? ' Compartilhe o link do formulário.'
                        : ' Publique o formulário para receber respostas.'}
                </p>
            ) : tab === 'summary' ? (
                <div className="mt-6 grid gap-4">
                    {form.fields.map((field) => (
                        <FieldSummary key={field.id} field={field} responses={responses} />
                    ))}
                </div>
            ) : (
                <ResponseList form={form} responses={responses} />
            )}
        </AdminLayout>
    );
}

function FieldSummary({ field, responses }: { field: Field; responses: FormResponse[] }) {
    const answers = responses.map((response) => response.answers[field.id]).filter((answer) => answer !== undefined);

    return (
        <Card>
            <div className="flex items-start justify-between gap-4">
                <h2 className="font-medium">{field.label}</h2>
                <span className="shrink-0 text-xs text-slate-400">{kindLabel(field.kind)}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
                {answers.length} de {responses.length} responderam
            </p>

            {field.kind === 'scale' ? (
                <ScaleSummary field={field} answers={answers} />
            ) : hasOptions(field.kind) ? (
                <OptionBars field={field} answers={answers} />
            ) : (
                <ul className="mt-4 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg bg-slate-50 text-sm">
                    {answers.slice(0, 50).map((answer, index) => (
                        <li key={index} className="px-4 py-2 whitespace-pre-line">
                            {formatAnswer(answer)}
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}

function ScaleSummary({ field, answers }: { field: Field; answers: Answer[] }) {
    const points = answers.map(Number).filter((point) => point >= 1 && point <= 5);
    const average = points.length ? points.reduce((sum, point) => sum + point, 0) / points.length : 0;
    const labeled = { ...field, options: scalePoints };

    return (
        <div>
            <p className="mt-4 text-3xl font-semibold text-indigo-600 tabular-nums">
                {average.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
                <span className="ml-1 text-sm font-normal text-slate-500">média de 5</span>
            </p>
            {(field.min_label || field.max_label) && (
                <p className="mt-1 text-xs text-slate-500">
                    {field.min_label && `1 = ${field.min_label}`}
                    {field.min_label && field.max_label && ' · '}
                    {field.max_label && `5 = ${field.max_label}`}
                </p>
            )}
            <OptionBars field={labeled} answers={answers} />
        </div>
    );
}

function OptionBars({ field, answers }: { field: Field; answers: Answer[] }) {
    const counts = field.options.map((option) => ({
        option,
        count: answers.filter((answer) => (Array.isArray(answer) ? answer.includes(option) : answer === option)).length,
    }));
    const total = answers.length || 1;

    return (
        <div className="mt-4 grid gap-3">
            {counts.map(({ option, count }) => {
                const percent = Math.round((count / total) * 100);

                return (
                    <div key={option}>
                        <div className="flex justify-between text-sm">
                            <span>{option}</span>
                            <span className="text-slate-500 tabular-nums">
                                {count} · {percent}%
                            </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-indigo-500" style={{ width: `${percent}%` }} />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function ResponseList({ form, responses }: Props) {
    function destroy(response: FormResponse) {
        if (confirm('Excluir esta resposta?')) {
            router.delete(`/admin/forms/${form.id}/form-responses/${response.id}`, { preserveScroll: true });
        }
    }

    return (
        <div className="mt-6 grid gap-4">
            {responses.map((response, index) => (
                <Card key={response.id}>
                    <div className="flex items-center justify-between gap-4">
                        <p className="text-sm font-medium">
                            #{responses.length - index}{' '}
                            <span className="font-normal text-slate-500">· {formatDateTime(response.created_at)}</span>
                        </p>
                        <button
                            type="button"
                            className="text-sm text-red-600 hover:underline"
                            onClick={() => destroy(response)}
                        >
                            Excluir
                        </button>
                    </div>
                    <dl className="mt-4 grid gap-3 text-sm">
                        {form.fields.map((field) => (
                            <div key={field.id}>
                                <dt className="text-slate-500">{field.label}</dt>
                                <dd className="whitespace-pre-line">
                                    {formatAnswer(response.answers[field.id]) || (
                                        <span className="text-slate-400">—</span>
                                    )}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </Card>
            ))}
        </div>
    );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${
                active ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
        >
            {children}
        </button>
    );
}
