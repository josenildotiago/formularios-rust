import { Form, Head } from '@inertiajs/react';

import { Card, FieldError, inputClass, primaryButton } from '../../../components/ui';
import AdminLayout from '../../../layouts/AdminLayout';

const fields = [
    { name: 'current_password', label: 'Senha atual', autoComplete: 'current-password' },
    { name: 'password', label: 'Nova senha', autoComplete: 'new-password' },
    { name: 'password_confirmation', label: 'Confirmar nova senha', autoComplete: 'new-password' },
] as const;

export default function Edit() {
    return (
        <AdminLayout>
            <Head title="Minha senha" />
            <h1 className="text-2xl font-semibold">Minha senha</h1>
            <p className="mt-1 mb-6 text-sm text-slate-500">
                Ao trocar a senha, as suas outras sessões abertas são desconectadas.
            </p>

            <Form action="/admin/password" method="put" resetOnSuccess resetOnError>
                {({ errors, processing }) => (
                    <Card className="grid max-w-md gap-4">
                        {fields.map((field) => (
                            <div key={field.name}>
                                <label htmlFor={field.name} className="text-sm font-medium">
                                    {field.label}
                                </label>
                                <input
                                    id={field.name}
                                    name={field.name}
                                    type="password"
                                    autoComplete={field.autoComplete}
                                    className={`${inputClass} mt-1`}
                                />
                                <FieldError message={errors[field.name]} />
                            </div>
                        ))}
                        <button type="submit" className={`${primaryButton} justify-self-start`} disabled={processing}>
                            {processing ? 'Salvando…' : 'Alterar senha'}
                        </button>
                    </Card>
                )}
            </Form>
        </AdminLayout>
    );
}
