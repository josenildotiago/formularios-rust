import { usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';

export const inputClass =
    'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none';

export const primaryButton =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60';

export const secondaryButton =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-60';

export const dangerButton =
    'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50';

export function FieldError({ message }: { message?: string }) {
    if (!message) {
        return null;
    }

    return <p className="mt-1 text-sm text-red-600">{message}</p>;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
    return <div className={`rounded-xl border border-slate-200 bg-white p-6 shadow-xs ${className}`}>{children}</div>;
}

export function Toast() {
    const { toast } = usePage().flash;
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (typeof toast !== 'string') {
            return;
        }

        setVisible(true);
        const timer = setTimeout(() => setVisible(false), 3500);

        return () => clearTimeout(timer);
    }, [toast]);

    if (!visible || typeof toast !== 'string') {
        return null;
    }

    return (
        <div
            role="status"
            className="fixed right-6 bottom-6 z-50 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg"
        >
            {toast}
        </div>
    );
}
