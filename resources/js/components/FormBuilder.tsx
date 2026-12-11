import { Link, useForm } from '@inertiajs/react';
import { useState, type DragEvent, type FormEvent } from 'react';

import { fieldKinds, hasOptions, scalePoints, type Field, type FieldKind, type Form } from '../types/forms';
import { Card, FieldError, dangerButton, inputClass, primaryButton, secondaryButton } from './ui';

interface BuilderData {
    title: string;
    description: string;
    success_message: string;
    is_published: boolean;
    closes_at: string;
    fields: Field[];
}

interface Props {
    form?: Form;
}

export default function FormBuilder({ form }: Props) {
    const { data, setData, post, put, processing, errors, transform } = useForm<BuilderData>({
        title: form?.title ?? '',
        description: form?.description ?? '',
        success_message: form?.success_message ?? '',
        is_published: form?.is_published ?? false,
        closes_at: form?.closes_at ? toLocalInput(form.closes_at) : '',
        fields: form?.fields ?? [],
    });

    transform((data) => ({
        ...data,
        closes_at: data.closes_at ? new Date(data.closes_at).toISOString() : null,
    }));
    const fieldErrors = errors as Record<string, string | undefined>;
    const [dragging, setDragging] = useState<number | null>(null);

    function submit(event: FormEvent) {
        event.preventDefault();

        if (form) {
            put(`/admin/forms/${form.id}`, { preserveScroll: true });
        } else {
            post('/admin/forms');
        }
    }

    function updateField(index: number, changes: Partial<Field>) {
        setData(
            'fields',
            data.fields.map((field, current) => (current === index ? { ...field, ...changes } : field)),
        );
    }

    function addField(kind: FieldKind) {
        setData('fields', [...data.fields, newField(kind)]);
    }

    function removeField(index: number) {
        setData(
            'fields',
            data.fields.filter((_, current) => current !== index),
        );
    }

    function duplicateField(index: number) {
        const copy = { ...data.fields[index], id: newId(), options: [...data.fields[index].options] };
        const fields = [...data.fields];
        fields.splice(index + 1, 0, copy);
        setData('fields', fields);
    }

    function moveField(from: number, to: number) {
        if (to < 0 || to >= data.fields.length || from === to) {
            return;
        }

        const fields = [...data.fields];
        const [moved] = fields.splice(from, 1);
        fields.splice(to, 0, moved);
        setData('fields', fields);
    }

    function dragOver(event: DragEvent, index: number) {
        if (dragging === null) {
            return;
        }

        event.preventDefault();

        if (dragging !== index) {
            moveField(dragging, index);
            setDragging(index);
        }
    }

    return (
        <form onSubmit={submit} className="grid gap-6" noValidate>
            <Card className="grid gap-4 border-t-4 border-t-indigo-500">
                <div>
                    <label htmlFor="title" className="text-sm font-medium">
                        Título do formulário
                    </label>
                    <input
                        id="title"
                        className={`${inputClass} mt-1 text-lg`}
                        value={data.title}
                        placeholder="Ex.: Pesquisa de satisfação"
                        onChange={(event) => setData('title', event.target.value)}
                    />
                    <FieldError message={errors.title} />
                </div>

                <div>
                    <label htmlFor="description" className="text-sm font-medium">
                        Descrição <span className="font-normal text-slate-400">(opcional)</span>
                    </label>
                    <textarea
                        id="description"
                        rows={3}
                        className={`${inputClass} mt-1`}
                        value={data.description}
                        placeholder="Explique o objetivo da pesquisa para quem vai responder."
                        onChange={(event) => setData('description', event.target.value)}
                    />
                    <FieldError message={errors.description} />
                </div>

                <div>
                    <label htmlFor="success_message" className="text-sm font-medium">
                        Mensagem após o envio <span className="font-normal text-slate-400">(opcional)</span>
                    </label>
                    <input
                        id="success_message"
                        className={`${inputClass} mt-1`}
                        value={data.success_message}
                        placeholder="Obrigado! Sua resposta foi enviada."
                        onChange={(event) => setData('success_message', event.target.value)}
                    />
                    <FieldError message={errors.success_message} />
                </div>

                <label className="flex items-center gap-3 text-sm">
                    <input
                        type="checkbox"
                        className="h-4 w-4 accent-indigo-600"
                        checked={data.is_published}
                        onChange={(event) => setData('is_published', event.target.checked)}
                    />
                    <span>
                        <span className="font-medium">Publicado</span>
                        <span className="text-slate-500"> — aparece na página inicial e aceita respostas</span>
                    </span>
                </label>

                <div>
                    <label htmlFor="closes_at" className="text-sm font-medium">
                        Encerrar em <span className="font-normal text-slate-400">(opcional)</span>
                    </label>
                    <div className="mt-1 flex flex-wrap items-center gap-3">
                        <input
                            id="closes_at"
                            type="datetime-local"
                            className={`${inputClass} w-auto`}
                            value={data.closes_at}
                            onChange={(event) => setData('closes_at', event.target.value)}
                        />
                        {data.closes_at && (
                            <button
                                type="button"
                                className="text-sm text-slate-500 hover:text-slate-900"
                                onClick={() => setData('closes_at', '')}
                            >
                                Remover data
                            </button>
                        )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                        A partir desse momento o formulário sai da página inicial e para de aceitar respostas.
                    </p>
                    <FieldError message={errors.closes_at} />
                </div>
            </Card>

            {data.fields.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                    Nenhuma pergunta ainda. Escolha um tipo abaixo para adicionar a primeira.
                </p>
            )}

            {data.fields.map((field, index) => (
                <div
                    key={field.id}
                    onDragOver={(event) => dragOver(event, index)}
                    onDrop={(event) => event.preventDefault()}
                    className={dragging === index ? 'opacity-50' : ''}
                >
                    <FieldEditor
                        field={field}
                        index={index}
                        total={data.fields.length}
                        errors={fieldErrors}
                        onChange={(changes) => updateField(index, changes)}
                        onMove={(offset) => moveField(index, index + offset)}
                        onDuplicate={() => duplicateField(index)}
                        onRemove={() => removeField(index)}
                        onDragStart={() => setDragging(index)}
                        onDragEnd={() => setDragging(null)}
                    />
                </div>
            ))}

            <Card>
                <p className="text-sm font-medium">Adicionar pergunta</p>
                <div className="mt-3 flex flex-wrap gap-2">
                    {fieldKinds.map(({ kind, label }) => (
                        <button key={kind} type="button" className={secondaryButton} onClick={() => addField(kind)}>
                            + {label}
                        </button>
                    ))}
                </div>
                <FieldError message={errors.fields} />
            </Card>

            <div className="sticky bottom-0 -mx-6 flex items-center justify-between gap-4 border-t border-slate-200 bg-slate-50/95 px-6 py-4 backdrop-blur">
                <Link href="/admin/forms" className="text-sm text-slate-500 hover:text-slate-900">
                    ← Voltar
                </Link>
                <div className="flex items-center gap-4">
                    {Object.keys(errors).length > 0 && (
                        <p className="text-sm text-red-600">Corrija os campos destacados.</p>
                    )}
                    <button type="submit" className={primaryButton} disabled={processing}>
                        {processing ? 'Salvando…' : form ? 'Salvar alterações' : 'Criar formulário'}
                    </button>
                </div>
            </div>
        </form>
    );
}

interface FieldEditorProps {
    field: Field;
    index: number;
    total: number;
    errors: Record<string, string | undefined>;
    onChange: (changes: Partial<Field>) => void;
    onMove: (offset: number) => void;
    onDuplicate: () => void;
    onRemove: () => void;
    onDragStart: () => void;
    onDragEnd: () => void;
}

function FieldEditor({
    field,
    index,
    total,
    errors,
    onChange,
    onMove,
    onDuplicate,
    onRemove,
    onDragStart,
    onDragEnd,
}: FieldEditorProps) {
    const [showHelp, setShowHelp] = useState(Boolean(field.help));
    const [draggable, setDraggable] = useState(false);
    const error = (key: string) => errors[`fields.${index}.${key}`];
    const isTyped =
        field.kind === 'text' || field.kind === 'textarea' || field.kind === 'email' || field.kind === 'number';

    function changeKind(kind: FieldKind) {
        onChange({ kind, options: hasOptions(kind) && field.options.length === 0 ? ['Opção 1'] : field.options });
    }

    function toggleHelp(enabled: boolean) {
        setShowHelp(enabled);

        if (!enabled) {
            onChange({ help: null });
        }
    }

    return (
        <div
            draggable={draggable}
            onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move';
                onDragStart();
            }}
            onDragEnd={() => {
                setDraggable(false);
                onDragEnd();
            }}
            className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
        >
            <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2">
                    <span
                        title="Arraste para reordenar"
                        aria-hidden
                        onMouseDown={() => setDraggable(true)}
                        onMouseUp={() => setDraggable(false)}
                        className="cursor-grab rounded px-1 text-lg leading-none text-slate-400 select-none hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing"
                    >
                        ⠿
                    </span>
                    <span className="text-xs font-medium tracking-wide text-slate-400 uppercase">
                        Pergunta {index + 1}
                    </span>
                </div>
                <div className="flex gap-1">
                    <IconButton label="Mover para cima" disabled={index === 0} onClick={() => onMove(-1)}>
                        ↑
                    </IconButton>
                    <IconButton label="Mover para baixo" disabled={index === total - 1} onClick={() => onMove(1)}>
                        ↓
                    </IconButton>
                    <IconButton label="Duplicar" onClick={onDuplicate}>
                        ⧉
                    </IconButton>
                    <button type="button" className={dangerButton} onClick={onRemove}>
                        Remover
                    </button>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-[1fr_16rem]">
                <div>
                    <input
                        aria-label="Pergunta"
                        className={inputClass}
                        value={field.label}
                        placeholder="Escreva a pergunta"
                        onChange={(event) => onChange({ label: event.target.value })}
                    />
                    <FieldError message={error('label')} />
                </div>
                <select
                    aria-label="Tipo de resposta"
                    className={inputClass}
                    value={field.kind}
                    onChange={(event) => changeKind(event.target.value as FieldKind)}
                >
                    {fieldKinds.map(({ kind, label }) => (
                        <option key={kind} value={kind}>
                            {label}
                        </option>
                    ))}
                </select>
            </div>

            {field.kind === 'scale' && <ScaleEditor field={field} errors={errors} index={index} onChange={onChange} />}

            {hasOptions(field.kind) && (
                <OptionsEditor
                    kind={field.kind}
                    options={field.options}
                    errors={errors}
                    index={index}
                    onChange={(options) => onChange({ options })}
                />
            )}

            {isTyped && (
                <div>
                    <input
                        aria-label="Texto de exemplo"
                        className={inputClass}
                        value={field.placeholder ?? ''}
                        placeholder="Texto de exemplo dentro do campo (opcional)"
                        onChange={(event) => onChange({ placeholder: event.target.value })}
                    />
                    <FieldError message={error('placeholder')} />
                </div>
            )}

            {showHelp && (
                <div>
                    <textarea
                        aria-label="Texto de ajuda"
                        rows={2}
                        className={inputClass}
                        value={field.help ?? ''}
                        placeholder="Texto de ajuda exibido abaixo da pergunta"
                        onChange={(event) => onChange({ help: event.target.value })}
                    />
                    <FieldError message={error('help')} />
                </div>
            )}

            <div className="flex flex-wrap items-center gap-6 border-t border-slate-100 pt-4 text-sm">
                <label className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        className="h-4 w-4 accent-indigo-600"
                        checked={showHelp}
                        onChange={(event) => toggleHelp(event.target.checked)}
                    />
                    Texto de ajuda
                </label>
                <label className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        className="h-4 w-4 accent-indigo-600"
                        checked={field.required}
                        onChange={(event) => onChange({ required: event.target.checked })}
                    />
                    Obrigatória
                </label>
            </div>
        </div>
    );
}

interface ScaleEditorProps {
    field: Field;
    errors: Record<string, string | undefined>;
    index: number;
    onChange: (changes: Partial<Field>) => void;
}

function ScaleEditor({ field, errors, index, onChange }: ScaleEditorProps) {
    return (
        <div className="grid gap-3">
            <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-4 py-3">
                {scalePoints.map((point) => (
                    <span
                        key={point}
                        className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-slate-300 text-sm text-slate-500"
                    >
                        {point}
                    </span>
                ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <input
                        aria-label="Rótulo do 1"
                        className={inputClass}
                        value={field.min_label ?? ''}
                        placeholder="Rótulo do 1 (ex.: Muito insatisfeito)"
                        onChange={(event) => onChange({ min_label: event.target.value })}
                    />
                    <FieldError message={errors[`fields.${index}.min_label`]} />
                </div>
                <div>
                    <input
                        aria-label="Rótulo do 5"
                        className={inputClass}
                        value={field.max_label ?? ''}
                        placeholder="Rótulo do 5 (ex.: Muito satisfeito)"
                        onChange={(event) => onChange({ max_label: event.target.value })}
                    />
                    <FieldError message={errors[`fields.${index}.max_label`]} />
                </div>
            </div>
        </div>
    );
}

interface OptionsEditorProps {
    kind: FieldKind;
    options: string[];
    errors: Record<string, string | undefined>;
    index: number;
    onChange: (options: string[]) => void;
}

function OptionsEditor({ kind, options, errors, index, onChange }: OptionsEditorProps) {
    const marker = kind === 'radio' ? 'rounded-full' : kind === 'checkbox' ? 'rounded-sm' : '';

    return (
        <div className="grid gap-2">
            {options.map((option, position) => (
                <div key={position}>
                    <div className="flex items-center gap-3">
                        {kind === 'select' ? (
                            <span className="w-4 text-right text-sm text-slate-400">{position + 1}.</span>
                        ) : (
                            <span className={`h-4 w-4 shrink-0 border-2 border-slate-300 ${marker}`} />
                        )}
                        <input
                            aria-label={`Opção ${position + 1}`}
                            className={inputClass}
                            value={option}
                            onChange={(event) =>
                                onChange(
                                    options.map((item, current) => (current === position ? event.target.value : item)),
                                )
                            }
                        />
                        <button
                            type="button"
                            aria-label="Remover opção"
                            className="px-2 text-slate-400 hover:text-red-600"
                            onClick={() => onChange(options.filter((_, current) => current !== position))}
                        >
                            ✕
                        </button>
                    </div>
                    <FieldError message={errors[`fields.${index}.options.${position}`]} />
                </div>
            ))}
            <button
                type="button"
                className="justify-self-start text-sm font-medium text-indigo-600 hover:underline"
                onClick={() => onChange([...options, `Opção ${options.length + 1}`])}
            >
                + Adicionar opção
            </button>
            <FieldError message={errors[`fields.${index}.options`]} />
        </div>
    );
}

function IconButton({
    label,
    disabled,
    onClick,
    children,
}: {
    label: string;
    disabled?: boolean;
    onClick: () => void;
    children: string;
}) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
            className="h-9 w-9 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
        >
            {children}
        </button>
    );
}

function newField(kind: FieldKind): Field {
    return {
        id: newId(),
        kind,
        label: '',
        help: null,
        placeholder: null,
        required: false,
        options: hasOptions(kind) ? ['Opção 1', 'Opção 2'] : [],
        min_label: null,
        max_label: null,
    };
}

function toLocalInput(value: string): string {
    const date = new Date(value);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());

    return date.toISOString().slice(0, 16);
}

function newId(): string {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
