import { Head, Link, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { Card, FieldError, inputClass, primaryButton } from '../../components/ui';
import PublicLayout from '../../layouts/PublicLayout';
import { formatDateTime, scalePoints, type Answer, type Field, type Form } from '../../types/forms';

interface Props {
    form: Form;
    closed: boolean;
}

export default function Show({ form, closed }: Props) {
    const { submitted } = usePage().flash;
    const { data, setData, post, processing, errors, reset } = useForm<{ answers: Record<string, Answer> }>({
        answers: {},
    });
    const fieldErrors = errors as Record<string, string | undefined>;

    function setAnswer(id: string, value: Answer) {
        setData('answers', { ...data.answers, [id]: value });
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        post(`/formularios/${form.slug}/respostas`, {
            preserveScroll: (page) => Object.keys(page.props.errors).length > 0,
            onSuccess: () => reset(),
        });
    }

    if (closed) {
        return (
            <PublicLayout>
                <Head title={form.title} />
                <Card className="text-center">
                    <h1 className="text-xl font-semibold">{form.title}</h1>
                    <p className="mt-2 text-slate-600">Este formulário foi encerrado e não aceita mais respostas.</p>
                    <Link href="/" className="mt-6 inline-block text-sm text-indigo-600 hover:underline">
                        Ver outros formulários
                    </Link>
                </Card>
            </PublicLayout>
        );
    }

    if (submitted === true) {
        return (
            <PublicLayout>
                <Head title={form.title} />
                <Card className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-2xl text-green-600">
                        ✓
                    </div>
                    <h1 className="mt-4 text-xl font-semibold">{form.title}</h1>
                    <p className="mt-2 whitespace-pre-line text-slate-600">
                        {form.success_message || 'Obrigado! Sua resposta foi enviada.'}
                    </p>
                    <div className="mt-6 flex justify-center gap-4 text-sm">
                        <Link href={`/formularios/${form.slug}`} className="text-indigo-600 hover:underline">
                            Enviar outra resposta
                        </Link>
                        <Link href="/" className="text-slate-500 hover:underline">
                            Ver outros formulários
                        </Link>
                    </div>
                </Card>
            </PublicLayout>
        );
    }

    return (
        <PublicLayout>
            <Head title={form.title} />

            <form onSubmit={submit} className="grid gap-4" noValidate>
                <Card className="border-t-4 border-t-indigo-500">
                    <h1 className="text-2xl font-semibold">{form.title}</h1>
                    {form.description && <p className="mt-2 whitespace-pre-line text-slate-600">{form.description}</p>}
                    {form.closes_at && (
                        <p className="mt-4 text-sm text-slate-500">
                            Aceita respostas até {formatDateTime(form.closes_at)}.
                        </p>
                    )}
                    {form.fields.some((field) => field.required) && (
                        <p className="mt-4 text-xs text-red-600">* Obrigatório</p>
                    )}
                </Card>

                {form.fields.map((field) => (
                    <Card key={field.id}>
                        <Question
                            field={field}
                            value={data.answers[field.id]}
                            error={fieldErrors[`answers.${field.id}`]}
                            onChange={(value) => setAnswer(field.id, value)}
                        />
                    </Card>
                ))}

                <div className="flex items-center justify-between">
                    <button type="submit" className={primaryButton} disabled={processing}>
                        {processing ? 'Enviando…' : 'Enviar respostas'}
                    </button>
                    <FieldError message={fieldErrors.form} />
                    {Object.keys(errors).length > 0 && !fieldErrors.form && (
                        <p className="text-sm text-red-600">Revise as perguntas destacadas.</p>
                    )}
                </div>
            </form>
        </PublicLayout>
    );
}

interface QuestionProps {
    field: Field;
    value: Answer | undefined;
    error?: string;
    onChange: (value: Answer) => void;
}

function Question({ field, value, error, onChange }: QuestionProps) {
    const id = `field-${field.id}`;
    const text = typeof value === 'string' ? value : '';
    const checked = Array.isArray(value) ? value : [];

    return (
        <fieldset>
            <legend className="font-medium">
                {field.label}
                {field.required && <span className="ml-1 text-red-600">*</span>}
            </legend>
            {field.help && <p className="mt-1 text-sm whitespace-pre-line text-slate-500">{field.help}</p>}

            <div className="mt-3">
                {field.kind === 'textarea' && (
                    <textarea
                        id={id}
                        rows={4}
                        className={inputClass}
                        value={text}
                        placeholder={field.placeholder ?? ''}
                        onChange={(event) => onChange(event.target.value)}
                    />
                )}

                {(field.kind === 'text' ||
                    field.kind === 'email' ||
                    field.kind === 'number' ||
                    field.kind === 'date') && (
                    <input
                        id={id}
                        type={field.kind}
                        className={inputClass}
                        value={text}
                        placeholder={field.placeholder ?? ''}
                        step={field.kind === 'number' ? 'any' : undefined}
                        onChange={(event) => onChange(event.target.value)}
                    />
                )}

                {field.kind === 'select' && (
                    <select
                        id={id}
                        className={inputClass}
                        value={text}
                        onChange={(event) => onChange(event.target.value)}
                    >
                        <option value="">Selecione…</option>
                        {field.options.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                )}

                {field.kind === 'radio' && (
                    <div className="grid gap-2">
                        {field.options.map((option) => (
                            <label key={option} className="flex cursor-pointer items-center gap-3 text-sm">
                                <input
                                    type="radio"
                                    name={id}
                                    className="h-4 w-4 accent-indigo-600"
                                    checked={text === option}
                                    onChange={() => onChange(option)}
                                />
                                {option}
                            </label>
                        ))}
                    </div>
                )}

                {field.kind === 'scale' && (
                    <div>
                        <div className="flex flex-wrap gap-2">
                            {scalePoints.map((point) => (
                                <button
                                    key={point}
                                    type="button"
                                    aria-pressed={text === point}
                                    onClick={() => onChange(point)}
                                    className={`h-11 w-11 rounded-full border-2 text-sm font-medium transition ${
                                        text === point
                                            ? 'border-indigo-600 bg-indigo-600 text-white'
                                            : 'border-slate-300 text-slate-700 hover:border-indigo-400'
                                    }`}
                                >
                                    {point}
                                </button>
                            ))}
                        </div>
                        {(field.min_label || field.max_label) && (
                            <div className="mt-2 flex max-w-[15.5rem] justify-between gap-4 text-xs text-slate-500">
                                <span>{field.min_label && `1 = ${field.min_label}`}</span>
                                <span className="text-right">{field.max_label && `5 = ${field.max_label}`}</span>
                            </div>
                        )}
                    </div>
                )}

                {field.kind === 'checkbox' && (
                    <div className="grid gap-2">
                        {field.options.map((option) => (
                            <label key={option} className="flex cursor-pointer items-center gap-3 text-sm">
                                <input
                                    type="checkbox"
                                    className="h-4 w-4 rounded accent-indigo-600"
                                    checked={checked.includes(option)}
                                    onChange={(event) =>
                                        onChange(
                                            event.target.checked
                                                ? [...checked, option]
                                                : checked.filter((item) => item !== option),
                                        )
                                    }
                                />
                                {option}
                            </label>
                        ))}
                    </div>
                )}
            </div>

            <FieldError message={error} />
        </fieldset>
    );
}
