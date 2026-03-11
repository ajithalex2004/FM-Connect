import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Search, Layers, Edit, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Corporate {
    id: number;
    name: string;
    type: string;
    corporate_id_str: string;
    contract_start: string;
    contract_end: string;
    contract_type: string;
    sla_tier: string;
    billing_mode: string;
    billing_type: string;
    cost_center: string;
    contact_name: string;
    contact_phone: string;
    contact_email: string;
    approval_mode: string;
    escalation_matrix: string;
    allowed_domains: string;
    allowed_service_categories: string;
}

const initialForm = {
    name: '', type: 'Business Park', corporate_id_str: '',
    contract_start: '', contract_end: '', contract_type: 'AMC',
    sla_tier: 'Standard', billing_mode: 'Centralized', billing_type: 'Contract',
    cost_center: '', contact_name: '', contact_phone: '', contact_email: '',
    approval_mode: 'Manual', escalation_matrix: '',
    allowed_domains: '', allowed_service_categories: ''
};

const CorporateMaster: React.FC = () => {
    const navigate = useNavigate();
    const [corporates, setCorporates] = useState<Corporate[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState(initialForm);
    const [isEditing, setIsEditing] = useState(false);
    const [currentId, setCurrentId] = useState<number | null>(null);

    const [contractFile, setContractFile] = useState<File | null>(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [validationResult, setValidationResult] = useState<Record<string, { match: boolean; contractValue: string }>>({});

    // Service Master Data
    const [serviceMaster, setServiceMaster] = useState<{ id: number; name: string; categories: { id: number; name: string; subs: { id: number; name: string }[] }[] }[]>([]);
    const [showServiceDropdown, setShowServiceDropdown] = useState(false);

    useEffect(() => {
        fetchCorporates();
        fetchServiceMaster();
    }, []);

    const fetchServiceMaster = async () => {
        try {
            const token = localStorage.getItem('token');
            const [typesRes, catsRes, subsRes] = await Promise.all([
                axios.get('http://localhost:8081/master/service-types', { headers: { Authorization: `Bearer ${token}` } }),
                axios.get('http://localhost:8081/master/categories', { headers: { Authorization: `Bearer ${token}` } }),
                axios.get('http://localhost:8081/master/sub-categories', { headers: { Authorization: `Bearer ${token}` } })
            ]);

            const types = typesRes.data || [];
            const cats = catsRes.data || [];
            const subs = subsRes.data || [];

            const master = types.map((t: any) => ({
                id: t.id,
                name: t.name,
                categories: cats.filter((c: any) => c.service_type_id === t.id).map((c: any) => ({
                    id: c.id,
                    name: c.name,
                    subs: subs.filter((s: any) => s.category_id === c.id).map((s: any) => ({ id: s.id, name: s.name }))
                }))
            }));
            setServiceMaster(master);
        } catch (error) {
            console.error("Error fetching service master", error);
        }
    };

    const handleServiceToggle = (serviceName: string) => {
        const current = formData.allowed_service_categories ? formData.allowed_service_categories.split(',').map(s => s.trim()).filter(Boolean) : [];
        let updated;
        if (current.includes(serviceName)) {
            updated = current.filter(s => s !== serviceName);
        } else {
            updated = [...current, serviceName];
        }
        setFormData({ ...formData, allowed_service_categories: updated.join(', ') });
    };

    const fetchCorporates = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get('http://localhost:8081/corporates', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setCorporates(response.data || []);
            setLoading(false);
        } catch (error) {
            console.error("Error fetching corporates", error);
            setLoading(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setContractFile(e.target.files[0]);
            setValidationResult({});
        }
    };

    const handleValidate = async () => {
        if (!contractFile) return;
        setAnalyzing(true);
        const formDataUpload = new FormData();
        formDataUpload.append('contract', contractFile);

        try {
            const token = localStorage.getItem('token');
            const response = await axios.post('http://localhost:8081/corporates/analyze', formDataUpload, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data.success) {
                const aiData = response.data.data;
                const newValidation: Record<string, { match: boolean; contractValue: string }> = {};

                // Helper to normalize strings for comparison
                const normalize = (val: string) => (val || '').toLowerCase().trim();

                // Compare fields
                const fieldsToValidate: (keyof typeof formData)[] = [
                    'name', 'contract_start', 'contract_end', 'contract_type',
                    'sla_tier', 'billing_mode', 'billing_type', 'cost_center',
                    'contact_name', 'contact_phone', 'contact_email', 'corporate_id_str'
                ];

                fieldsToValidate.forEach(field => {
                    const formVal = normalize(formData[field]);
                    const contractVal = normalize(aiData[field]);

                    // Simple comparison: match if contract value contains form value or vice versa (fuzzy)
                    // or exact match.
                    const isMatch = formVal === contractVal || (formVal && contractVal.includes(formVal)) || (contractVal && contractVal.includes(formVal));

                    newValidation[field] = {
                        match: !!isMatch,
                        contractValue: aiData[field] || 'Not found'
                    };
                });

                setValidationResult(newValidation);
                alert("Validation Complete. Check fields for mismatches.");
            }
        } catch (error) {
            console.error("Error analyzing contract", error);
            alert("Failed to analyze contract.");
        } finally {
            setAnalyzing(false);
        }
    };

    const handleCreateOrUpdate = async () => {
        try {
            const token = localStorage.getItem('token');
            if (isEditing && currentId) {
                await axios.put(`http://localhost:8081/corporates/${currentId}`, formData, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                alert("Corporate Updated");
            } else {
                await axios.post('http://localhost:8081/corporates', formData, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                alert("Corporate Created");
            }
            setShowModal(false);
            setFormData(initialForm);
            setIsEditing(false);
            setCurrentId(null);
            fetchCorporates();
        } catch (error) {
            console.error("Error saving corporate", error);
            alert("Failed to save corporate");
        }
    };

    const handleEdit = (corp: Corporate) => {
        setFormData({
            name: corp.name, type: corp.type, corporate_id_str: corp.corporate_id_str,
            contract_start: corp.contract_start ? corp.contract_start.split('T')[0] : '',
            contract_end: corp.contract_end ? corp.contract_end.split('T')[0] : '',
            contract_type: corp.contract_type, sla_tier: corp.sla_tier,
            billing_mode: corp.billing_mode, billing_type: corp.billing_type,
            cost_center: corp.cost_center, contact_name: corp.contact_name,
            contact_phone: corp.contact_phone, contact_email: corp.contact_email,
            approval_mode: corp.approval_mode, escalation_matrix: corp.escalation_matrix || '',
            allowed_domains: corp.allowed_domains || '', allowed_service_categories: corp.allowed_service_categories || ''
        });
        setCurrentId(corp.id);
        setIsEditing(true);
        setShowModal(true);
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm("Are you sure you want to delete this corporate customer? This action cannot be undone.")) return;
        try {
            const token = localStorage.getItem('token');
            await axios.delete(`http://localhost:8081/corporates/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchCorporates();
        } catch (error) {
            console.error("Error deleting corporate", error);
            alert("Failed to delete corporate");
        }
    };

    const openCreateModal = () => {
        setFormData(initialForm);
        setIsEditing(false);
        setCurrentId(null);
        setShowModal(true);
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Corporate Customers</h1>
                <button
                    onClick={openCreateModal}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                    <Plus className="w-4 h-4 mr-2" /> Onboard Corporate
                </button>
            </div>

            {loading ? <p>Loading...</p> : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {corporates.map(corp => (
                        <div key={corp.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow relative">
                            <div className="absolute top-4 right-4 flex gap-2">
                                <button
                                    onClick={() => handleEdit(corp)}
                                    className="p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                                    title="Edit Corporate"
                                >
                                    <Edit className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => handleDelete(corp.id)}
                                    className="p-1.5 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                                    title="Delete Corporate"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="flex justify-between items-start mb-4">
                                <div className="pr-12">
                                    <h3 className="font-semibold text-lg text-gray-900">{corp.name}</h3>
                                    <span className="text-xs font-medium px-2 py-1 bg-gray-100 text-gray-600 rounded-full">{corp.type}</span>
                                </div>
                                <div className={`px-2 py-1 rounded text-xs font-medium ${corp.sla_tier === 'Gold' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>
                                    {corp.sla_tier} SLA
                                </div>
                            </div>

                            <div className="space-y-2 text-sm text-gray-600 mb-4">
                                <div className="flex justify-between">
                                    <span>ID:</span>
                                    <span className="font-medium">{corp.corporate_id_str || 'N/A'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Contract:</span>
                                    <span className="font-medium">{new Date(corp.contract_start).toLocaleDateString()} - {new Date(corp.contract_end).toLocaleDateString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Type:</span>
                                    <span className="font-medium">{corp.contract_type}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Billing:</span>
                                    <span className="font-medium">{corp.billing_mode} ({corp.billing_type})</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Contact:</span>
                                    <span className="font-medium">{corp.contact_name}</span>
                                </div>
                            </div>

                            <button
                                onClick={() => navigate(`/properties?corporate_id=${corp.id}`)}
                                className="w-full mt-2 py-2 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 flex items-center justify-center"
                            >
                                <Layers className="w-4 h-4 mr-2" /> Manage Properties
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-xl w-full max-w-2xl">
                        <h2 className="text-xl font-bold mb-4">{isEditing ? 'Edit Corporate' : 'Onboard New Corporate'}</h2>

                        {/* Only show contract validation when NOT editing, to keep edit simple */}
                        {!isEditing && (
                            <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-100">
                                <h3 className="text-sm font-semibold text-blue-800 mb-2 flex items-center">
                                    <Search className="w-4 h-4 mr-2" /> Validate Contract
                                </h3>
                                <div className="flex gap-2">
                                    <input
                                        type="file"
                                        className="block w-full text-sm text-gray-500
                                            file:mr-4 file:py-2 file:px-4
                                            file:rounded-full file:border-0
                                            file:text-sm file:font-semibold
                                            file:bg-blue-100 file:text-blue-700
                                            hover:file:bg-blue-200"
                                        onChange={handleFileChange}
                                        accept=".pdf,.png,.jpg,.jpeg"
                                    />
                                    <button
                                        onClick={handleValidate}
                                        disabled={!contractFile || analyzing}
                                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 disabled:opacity-50"
                                    >
                                        {analyzing ? 'Validating...' : 'Validate'}
                                    </button>
                                </div>
                                <p className="text-xs text-blue-600 mt-2">
                                    1. Fill the form below. 2. Upload Contract. 3. Click Validate to check for mismatches.
                                </p>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-4 h-[60vh] overflow-y-auto pr-2">
                            {/* Helper for Validation Display */}
                            {!isEditing && Object.keys(validationResult).length > 0 && (
                                <div className="col-span-2 mb-2 p-2 bg-gray-50 rounded text-xs">
                                    <span className="text-green-600 font-bold">● Match</span> | <span className="text-red-600 font-bold">● Mismatch</span>
                                </div>
                            )}

                            {[
                                { label: 'Corporate ID', key: 'corporate_id_str', placeholder: 'CORP-XXXX' },
                                { label: 'Company Name', key: 'name' },
                                { label: 'Cost Center', key: 'cost_center' },
                                { label: 'Contact Name', key: 'contact_name' },
                                { label: 'Contact Phone', key: 'contact_phone' },
                                { label: 'Contact Email', key: 'contact_email', type: 'email' },
                            ].map((field) => (
                                <div key={field.key}>
                                    <label className="block text-sm font-medium mb-1 flex justify-between">
                                        {field.label}
                                        {!isEditing && validationResult[field.key] && (
                                            validationResult[field.key].match
                                                ? <span className="text-green-600">✓ Match</span>
                                                : <span className="text-red-600 text-xs">⚠ Contract: {validationResult[field.key].contractValue}</span>
                                        )}
                                    </label>
                                    <input
                                        type={field.type || 'text'}
                                        className={`w-full border rounded p-2 ${!isEditing && validationResult[field.key] && !validationResult[field.key].match ? 'border-red-300 bg-red-50' : ''}`}
                                        value={(formData as any)[field.key]}
                                        onChange={e => setFormData({ ...formData, [field.key]: e.target.value })}
                                        placeholder={field.placeholder}
                                    />
                                </div>
                            ))}

                            <div>
                                <label className="block text-sm font-medium mb-1">Type</label>
                                <select className="w-full border rounded p-2" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
                                    {['Business Park', 'Residential', 'Commercial Tower', 'Mall', 'Hospitality', 'Healthcare', 'Education', 'Government', 'Industrial'].map(opt => <option key={opt}>{opt}</option>)}
                                </select>
                            </div>

                            {[
                                { label: 'Contract Start', key: 'contract_start', type: 'date' },
                                { label: 'Contract End', key: 'contract_end', type: 'date' },
                            ].map((field) => (
                                <div key={field.key}>
                                    <label className="block text-sm font-medium mb-1 flex justify-between">
                                        {field.label}
                                        {!isEditing && validationResult[field.key] && (
                                            validationResult[field.key].match
                                                ? <span className="text-green-600">✓ Match</span>
                                                : <span className="text-red-600 text-xs">⚠ Contract: {validationResult[field.key].contractValue}</span>
                                        )}
                                    </label>
                                    <input
                                        type={field.type}
                                        className={`w-full border rounded p-2 ${!isEditing && validationResult[field.key] && !validationResult[field.key].match ? 'border-red-300 bg-red-50' : ''}`}
                                        value={(formData as any)[field.key]}
                                        onChange={e => setFormData({ ...formData, [field.key]: e.target.value })}
                                    />
                                </div>
                            ))}

                            <div>
                                <label className="block text-sm font-medium mb-1 flex justify-between">
                                    Contract Type
                                    {!isEditing && validationResult['contract_type'] && (
                                        validationResult['contract_type'].match ? <span className="text-green-600">✓</span> : <span className="text-red-600 text-xs">⚠ {validationResult['contract_type'].contractValue}</span>
                                    )}
                                </label>
                                <select className="w-full border rounded p-2" value={formData.contract_type} onChange={e => setFormData({ ...formData, contract_type: e.target.value })}>
                                    <option>AMC</option>
                                    <option>SLA</option>
                                    <option>On Demand</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1 flex justify-between">
                                    SLA Tier
                                    {!isEditing && validationResult['sla_tier'] && (
                                        validationResult['sla_tier'].match ? <span className="text-green-600">✓</span> : <span className="text-red-600 text-xs">⚠ {validationResult['sla_tier'].contractValue}</span>
                                    )}
                                </label>
                                <select className="w-full border rounded p-2" value={formData.sla_tier} onChange={e => setFormData({ ...formData, sla_tier: e.target.value })}>
                                    <option>Standard</option>
                                    <option>Gold</option>
                                    <option>Platinum</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Billing Mode</label>
                                <select className="w-full border rounded p-2" value={formData.billing_mode} onChange={e => setFormData({ ...formData, billing_mode: e.target.value })}>
                                    <option>Centralized</option>
                                    <option>Tenant-wise</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Billing Type</label>
                                <select className="w-full border rounded p-2" value={formData.billing_type} onChange={e => setFormData({ ...formData, billing_type: e.target.value })}>
                                    <option>Contract</option>
                                    <option>Chargeable</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Approval Mode</label>
                                <select className="w-full border rounded p-2" value={formData.approval_mode} onChange={e => setFormData({ ...formData, approval_mode: e.target.value })}>
                                    <option>Manual</option>
                                    <option>Auto</option>
                                </select>
                            </div>
                            <div className="col-span-2">
                                <label className="block text-sm font-medium mb-1">Escalation Matrix</label>
                                <input type="text" className="w-full border rounded p-2" value={formData.escalation_matrix} onChange={e => setFormData({ ...formData, escalation_matrix: e.target.value })} placeholder="Fac Manager -> Ops Head" />
                            </div>
                            <div className="col-span-2">
                                <label className="block text-sm font-medium mb-1">Allowed Domains (Registration)</label>
                                <input type="text" className="w-full border rounded p-2" value={formData.allowed_domains} onChange={e => setFormData({ ...formData, allowed_domains: e.target.value })} placeholder="example.com, mycorp.com" />
                                <p className="text-xs text-gray-500 mt-1">Comma separated list of email domains allowed for auto-approval.</p>
                            </div>
                            <div className="col-span-2 relative">
                                <label className="block text-sm font-medium mb-1">Allowed Service Categories</label>
                                <div
                                    className="w-full border rounded p-2 cursor-pointer bg-white flex justify-between items-center"
                                    onClick={() => setShowServiceDropdown(!showServiceDropdown)}
                                >
                                    <span className="truncate">
                                        {formData.allowed_service_categories || "Select Allowed Services"}
                                    </span>
                                    <span className="text-gray-500 text-xs">▼</span>
                                </div>
                                {showServiceDropdown && (
                                    <div className="absolute z-10 w-full bg-white border rounded shadow-lg mt-1 max-h-60 overflow-y-auto p-2">
                                        {serviceMaster.map(type => (
                                            <div key={type.id} className="mb-3 border-b pb-2 last:border-b-0">
                                                <div className="font-bold text-sm text-gray-800 bg-gray-100 p-1 mb-1 rounded">{type.name}</div>
                                                {type.categories.map(cat => (
                                                    <div key={cat.id} className="ml-2 mb-2">
                                                        <div className="font-semibold text-xs text-blue-700 mb-1">{cat.name}</div>
                                                        <div className="ml-2 border-l-2 border-gray-100 pl-2">
                                                            {cat.subs.length > 0 ? (
                                                                cat.subs.map(sub => (
                                                                    <label key={sub.id} className="flex items-center p-1 hover:bg-gray-50 cursor-pointer text-sm">
                                                                        <input
                                                                            type="checkbox"
                                                                            className="mr-2"
                                                                            checked={(formData.allowed_service_categories || '').includes(sub.name)}
                                                                            onChange={() => handleServiceToggle(sub.name)}
                                                                        />
                                                                        {sub.name}
                                                                    </label>
                                                                ))
                                                            ) : (
                                                                <label className="flex items-center p-1 hover:bg-gray-50 cursor-pointer text-sm">
                                                                    <input
                                                                        type="checkbox"
                                                                        className="mr-2"
                                                                        checked={(formData.allowed_service_categories || '').includes(cat.name)}
                                                                        onChange={() => handleServiceToggle(cat.name)}
                                                                    />
                                                                    {cat.name}
                                                                </label>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ))}
                                        {serviceMaster.length === 0 && <p className="text-xs text-gray-500 p-2">No services found in Master.</p>}
                                    </div>
                                )}
                                <p className="text-xs text-gray-500 mt-1">Select the services this corporate is entitled to.</p>
                            </div>
                        </div>
                        <div className="flex justify-end mt-6 gap-2">
                            <button onClick={() => setShowModal(false)} className="px-4 py-2 border rounded hover:bg-gray-50">Cancel</button>
                            <button onClick={handleCreateOrUpdate} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
                                {isEditing ? 'Update Corporate' : 'Onboard'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CorporateMaster;
