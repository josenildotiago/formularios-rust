import { Head } from '@inertiajs/react';

import AdminForm from '../../../components/AdminForm';
import AdminLayout from '../../../layouts/AdminLayout';
import type { Admin } from '../../../types/users';

interface Props {
    admin: Admin;
    isSelf: boolean;
}

export default function Edit({ admin, isSelf }: Props) {
    return (
        <AdminLayout>
            <Head title={`Editar · ${admin.name}`} />
            <h1 className="mb-6 text-2xl font-semibold">Editar administrador</h1>
            <AdminForm admin={admin} isSelf={isSelf} />
        </AdminLayout>
    );
}
