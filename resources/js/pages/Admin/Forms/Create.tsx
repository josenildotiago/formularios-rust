import { Head } from '@inertiajs/react';

import FormBuilder from '../../../components/FormBuilder';
import AdminLayout from '../../../layouts/AdminLayout';

export default function Create() {
    return (
        <AdminLayout>
            <Head title="Novo formulário" />
            <h1 className="mb-6 text-2xl font-semibold">Novo formulário</h1>
            <FormBuilder />
        </AdminLayout>
    );
}
