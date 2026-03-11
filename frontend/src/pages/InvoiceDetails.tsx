import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import LoadingSpinner from '../components/LoadingSpinner';
import { ArrowLeft, FileText, Calendar, DollarSign, Clock, CheckCircle } from 'lucide-react';

interface Invoice {
    id: number;
    request_id: number;
    invoice_number: string;
    labor_cost: number;
    material_cost: number;
    total_amount: number;
    status: string;
    generated_at: string;
}

const InvoiceDetails: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [invoice, setInvoice] = useState<Invoice | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchInvoiceDetail();
    }, [id]);

    const fetchInvoiceDetail = async () => {
        try {
            const res = await api.get(`/invoices/${id}`);
            setInvoice(res.data);
        } catch (error) {
            console.error('Failed to fetch invoice details', error);
        } finally {
            setLoading(false);
        }
    };

    const handleMarkAsPaid = async () => {
        if (!invoice) return;
        setLoading(true);
        try {
            await api.put(`/invoices/${invoice.id}/status`, { status: 'Paid' });
            setInvoice({ ...invoice, status: 'Paid' });
        } catch (error) {
            console.error('Failed to mark invoice as paid', error);
            alert('Failed to update status');
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <LoadingSpinner message="Loading Invoice Details..." />;
    if (!invoice) return (
        <div className="flex flex-col items-center justify-center h-64">
            <p className="text-gray-500">Invoice not found.</p>
            <button onClick={() => navigate('/invoices')} className="mt-4 text-blue-600 hover:underline">Back to Invoices</button>
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <button onClick={() => navigate('/invoices')} className="flex items-center text-sm text-gray-500 hover:text-gray-900 transition-colors">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back to Invoices
            </button>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                {/* Header */}
                <div className="p-8 border-b border-gray-100 bg-gray-50/50">
                    <div className="flex justify-between items-start">
                        <div className="space-y-1">
                            <div className="flex items-center gap-3">
                                <span className="bg-blue-100 text-blue-700 p-2 rounded-lg">
                                    <FileText className="w-6 h-6" />
                                </span>
                                <h1 className="text-2xl font-bold text-gray-900">{invoice.invoice_number}</h1>
                            </div>
                            <p className="text-gray-500">Related to Service Request #{invoice.request_id}</p>
                        </div>
                        <div className="text-right">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${invoice.status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                                }`}>
                                {invoice.status === 'Paid' ? <CheckCircle className="w-4 h-4 mr-1" /> : <Clock className="w-4 h-4 mr-1" />}
                                {invoice.status}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-12">
                    <div className="space-y-6">
                        <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Billing Information</h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <p className="text-sm text-gray-500 uppercase tracking-wider font-semibold">Invoice Date</p>
                                <div className="flex items-center text-gray-900">
                                    <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                                    {new Date(invoice.generated_at).toLocaleDateString()}
                                </div>
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm text-gray-500 uppercase tracking-wider font-semibold">Payment Method</p>
                                <p className="text-gray-900">N/A</p>
                            </div>
                        </div>

                        <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                            <h4 className="text-sm font-semibold text-blue-900 mb-2">Technical Note</h4>
                            <p className="text-sm text-blue-800 leading-relaxed">
                                This invoice was automatically generated upon job completion. Total amount includes labor and verified material usage.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Summary</h3>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center text-sm py-2">
                                <span className="text-gray-600">Labor Cost</span>
                                <span className="font-medium text-gray-900">AED {invoice.labor_cost.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm py-2">
                                <span className="text-gray-600">Material Cost</span>
                                <span className="font-medium text-gray-900">AED {invoice.material_cost.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center pt-4 border-t text-lg">
                                <span className="font-bold text-gray-900">Total Amount</span>
                                <span className="font-extrabold text-blue-600">
                                    AED {invoice.total_amount.toFixed(2)}
                                </span>
                            </div>
                        </div>

                        <button
                            onClick={handleMarkAsPaid}
                            disabled={invoice.status === 'Paid' || loading}
                            className={`w-full py-3 rounded-xl font-bold transition-colors flex items-center justify-center gap-2 ${invoice.status === 'Paid'
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-gray-900 text-white hover:bg-gray-800'
                                }`}
                        >
                            {invoice.status === 'Paid' ? <CheckCircle className="w-5 h-5" /> : <DollarSign className="w-5 h-5" />}
                            {invoice.status === 'Paid' ? 'Paid' : 'Mark as Paid'}
                        </button>
                    </div>
                </div>

                <div className="px-8 py-4 bg-gray-50 border-t border-gray-100 text-center">
                    <p className="text-xs text-gray-400">
                        Invoice ID: {invoice.id} • Generated via FM Connect Pro
                    </p>
                </div>
            </div>
        </div>
    );
};

export default InvoiceDetails;
