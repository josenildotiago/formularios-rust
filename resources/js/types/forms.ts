export type FieldKind = 'text' | 'textarea' | 'email' | 'number' | 'date' | 'radio' | 'select' | 'checkbox' | 'scale';

export interface Field {
    id: string;
    kind: FieldKind;
    label: string;
    help: string | null;
    placeholder: string | null;
    required: boolean;
    options: string[];
    min_label: string | null;
    max_label: string | null;
}

export interface Form {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    success_message: string | null;
    fields: Field[];
    is_published: boolean;
    closes_at: string | null;
    created_at: string;
    updated_at: string;
}

export type Answer = string | string[];

export interface FormResponse {
    id: number;
    form_id: number;
    answers: Record<string, Answer>;
    created_at: string;
}

export const fieldKinds: { kind: FieldKind; label: string }[] = [
    { kind: 'text', label: 'Texto curto' },
    { kind: 'textarea', label: 'Texto longo' },
    { kind: 'email', label: 'E-mail' },
    { kind: 'number', label: 'Número' },
    { kind: 'date', label: 'Data' },
    { kind: 'radio', label: 'Múltipla escolha (uma)' },
    { kind: 'checkbox', label: 'Caixas de seleção (várias)' },
    { kind: 'select', label: 'Lista suspensa' },
    { kind: 'scale', label: 'Escala de 1 a 5' },
];

export function kindLabel(kind: FieldKind): string {
    return fieldKinds.find((item) => item.kind === kind)?.label ?? kind;
}

export function hasOptions(kind: FieldKind): boolean {
    return kind === 'radio' || kind === 'select' || kind === 'checkbox';
}

export const scalePoints = ['1', '2', '3', '4', '5'];

export function isClosed(form: Pick<Form, 'closes_at'>): boolean {
    return form.closes_at !== null && new Date(form.closes_at).getTime() <= Date.now();
}

export function formatDateTime(value: string): string {
    return new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function formatAnswer(answer: Answer | undefined): string {
    if (answer === undefined) {
        return '';
    }

    return Array.isArray(answer) ? answer.join(', ') : answer;
}
