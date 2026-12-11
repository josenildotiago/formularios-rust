import { Form, Link } from '@inertiajs/react';

import type { Admin } from '../types/users';
import { Card, FieldError, inputClass, primaryButton } from './ui';

interface Props {
    admin?: Admin;
    isSelf?: boolean;
}

export default function AdminForm({ admin, isSelf = false }: Props) {
    return (
        <Form
            action={admin ? `/admin/users/${admin.id}` : '/admin/users'}
            method={admin ? 'put' : 'post'}
            resetOnError={['password', 'password_confirmation']}
        >
            {({ errors, processing }) => (
                <Card className="grid max-w-xl gap-4">
                    <div>
                        <label htmlFor="name" className="text-sm font-medium">
                            Nome
                        </label>
                        <input id="name" name="name" defaultValue={admin?.name} className={`${inputClass} mt-1`} />
                        <FieldError message={errors.name} />
                    </div>

                    <div>
                        <label htmlFor="email" className="text-sm font-medium">
                            E-mail
                        </label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            defaultValue={admin?.email}
                            autoComplete="off"
                            className={`${inputClass} mt-1`}
                        />
                        <FieldError message={errors.email} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="password" className="text-sm font-medium">
                                {admin ? 'Nova senha' : 'Senha'}
                            </label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                className={`${inputClass} mt-1`}
                            />
                            <FieldError message={errors.password} />
                        </div>
                        <div>
                            <label htmlFor="password_confirmation" className="text-sm font-medium">
                                Confirmar senha
                            </label>
                            <input
                                id="password_confirmation"
                                name="password_confirmation"
                                type="password"
                                autoComplete="new-password"
                                className={`${inputClass} mt-1`}
                            />
                        </div>
                    </div>
                    {admin && (
                        <p className="-mt-2 text-xs text-slate-500">Deixe em branco para manter a senha atual.</p>
                    )}

                    <label className="flex items-start gap-3 text-sm">
                        <input
                            type="checkbox"
                            name="is_super_admin"
                            value="1"
                            defaultChecked={admin?.is_super_admin ?? false}
                            disabled={isSelf}
                            className="mt-0.5 h-4 w-4 accent-indigo-600"
                        />
                        {isSelf && <input type="hidden" name="is_super_admin" value="1" />}
                        <span>
                            <span className="font-medium">Super admin</span>
                            <span className="block text-slate-500">
                                {isSelf
                                    ? 'Você não pode remover o seu próprio acesso de super admin.'
                                    : 'Pode criar, editar e excluir outros administradores.'}
                            </span>
                        </span>
                    </label>
                    <FieldError message={errors.is_super_admin} />

                    <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                        <Link href="/admin/users" className="text-sm text-slate-500 hover:text-slate-900">
                            ← Voltar
                        </Link>
                        <button type="submit" className={primaryButton} disabled={processing}>
                            {processing ? 'Salvando…' : admin ? 'Salvar alterações' : 'Criar administrador'}
                        </button>
                    </div>
                </Card>
            )}
        </Form>
    );
}
