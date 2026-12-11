import { Head } from '@inertiajs/react';

import AdminForm from '../../../components/AdminForm';
import AdminLayout from '../../../layouts/AdminLayout';

export default function Create() {
    return (
        <AdminLayout>
            <Head title="Novo administrador" />
            <h1 className="mb-6 text-2xl font-semibold">Novo administrador</h1>
            <AdminForm />
        </AdminLayout>
    );
}
