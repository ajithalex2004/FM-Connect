import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { ArrowLeft, Calendar, MapPin, User, Clock, CheckCircle, Package, Users, DollarSign, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import VehicleAssignmentModal from '../components/VehicleAssignmentModal';

interface ServiceRequest {
    id: number;
    reference_id?: string;
    title: string;
    description: string;
    category: string;
    priority: string;
    location: string;
    status: string;
    service_needed: string;
    requester_name?: string;
    requester_contact?: string;
    created_at: string;
    vehicle_id?: number;
}

interface Technician {
    id: number;
    name: string;
    skill_set: string[];
    availability_status: string;
}

interface InventoryItem {
    id: number;
    name: string;
    quantity: number;
}

const RequestDetails: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [request, setRequest] = useState<ServiceRequest | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Modals
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [showVehicleModal, setShowVehicleModal] = useState(false);
    const [showUsePartModal, setShowUsePartModal] = useState(false);

    // Data for modals
    // technicians state removed as unused
    const [inventory, setInventory] = useState<InventoryItem[]>([]);

    // Form States
    const [assignLoading, setAssignLoading] = useState(false);
    const [selectedTech, setSelectedTech] = useState<string>('');

    const [selectedPart, setSelectedPart] = useState<string>('');
    const [partQty, setPartQty] = useState<number>(1);

    useEffect(() => {
        fetchRequest();
        fetchInventory();
    }, [id, user]);

    const fetchRequest = async () => {
        try {
            const res = await api.get(`/requests/${id}`);
            setRequest(res.data);
        } catch (err) {
            setError('Failed to load request details');
        } finally {
            setLoading(false);
        }
    };

    // AI Suggestion State
    const [suggestions, setSuggestions] = useState<{ technician: Technician, score: number, reason: string }[]>([]);

    // Vehicle State
    interface Vehicle {
        id: number;
        make: string;
        model: string;
        plate_number: string;
        status: string;
    }
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [selectedVehicle, setSelectedVehicle] = useState<string>("");

    const fetchSuggestions = async () => {
        try {
            const res = await api.get(`/requests/${id}/suggestions`);
            console.log("Suggestions API Response:", res.data); // Debugging
            if (res.data && res.data.length > 0) {
                setSuggestions(res.data);
            } else {
                // If AI returns empty, force fallback
                throw new Error("Empty AI suggestions");
            }
        } catch (e) {
            console.error("Failed to fetch suggestions", e);
            // Fallback to basic list if AI fails
            try {
                const res = await api.get('/technicians');
                const basicTechs: Technician[] = res.data || [];
                // Map to suggestion format with default score
                const fallbackSuggestions = basicTechs.map(t => ({
                    technician: t,
                    score: 0,
                    reason: 'Basic List (AI Unavailable)'
                }));
                setSuggestions(fallbackSuggestions);
            } catch (err: any) {
                console.error("Failed to load technician list", err);
                const errMsg = err.response?.data?.error || err.message;
                alert(`Debug: Fallback failed. Reason: ${errMsg}`);
            }
        }
    };

    const fetchVehicles = async () => {
        try {
            const res = await api.get('/vehicles');
            // Filter only available vehicles or currently selected one? For now show all or available.
            // Assumption: Backend /vehicles returns all.
            // Filter available:
            const available = res.data.filter((v: Vehicle) => v.status === 'Available');
            setVehicles(available);
        } catch (e) {
            console.error("Failed to fetch vehicles", e);
        }
    };

    const openAssignModal = () => {
        setShowAssignModal(true);
        fetchSuggestions();
        fetchVehicles();
        setSelectedVehicle(""); // Reset selection
    };

    // fetchTechnicians removed as part of refactor to usage suggestions only
    // If needed, it should return data, not set missing state.
    /*
    const fetchTechnicians = async () => {
        try {
            const res = await api.get('/technicians');
            // setTechnicians(res.data || []); // Removed state
        } catch (e) {
            console.error(e);
        }
    };
    */

    const fetchInventory = async () => {
        try {
            // Fetch my inventory (van stock) or main inventory depending on role
            // using main inventory for now to simpler usage
            const res = await api.get('/inventory');
            setInventory(res.data || []);
        } catch (e) {
            console.error(e);
        }
    };

    const handleAssign = async (e: React.FormEvent) => {
        e.preventDefault();
        setAssignLoading(true);
        try {
            await api.post(`/requests/${id}/assign`, {
                technician_id: parseInt(selectedTech),
                vehicle_id: selectedVehicle ? parseInt(selectedVehicle) : null
            });
            setShowAssignModal(false);
            fetchRequest();
        } catch (error) {
            alert('Failed to assign technician');
        } finally {
            setAssignLoading(false);
        }
    };

    const handleUsePart = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post(`/requests/${id}/parts`, {
                inventory_id: parseInt(selectedPart),
                quantity: partQty
            });
            setShowUsePartModal(false);
            alert('Part used successfully');
        } catch (error) {
            alert('Failed to record part usage');
        }
    };

    const handleStatusUpdate = async (newStatus: string) => {
        try {
            await api.put(`/requests/${id}/status`, { status: newStatus });
            fetchRequest();
        } catch (error) {
            alert('Failed to update status');
        }
    };

    const handleGenerateInvoice = async () => {
        if (!request) return;
        try {
            await api.post(`/requests/${request.id}/invoice`);
            alert('Invoice Generated Successfully');
            navigate('/invoices');
        } catch (error) {
            alert('Failed to generate invoice');
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'New': return 'bg-blue-100 text-blue-800';
            case 'Pending': return 'bg-yellow-100 text-yellow-800';
            case 'Assigned': return 'bg-purple-100 text-purple-800';
            case 'Job Started': return 'bg-orange-100 text-orange-800';
            case 'Completed': return 'bg-green-100 text-green-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case 'Critical': return 'bg-red-100 text-red-800';
            case 'High': return 'bg-orange-100 text-orange-800';
            case 'Medium': return 'bg-yellow-100 text-yellow-800';
            default: return 'bg-green-100 text-green-800';
        }
    };


    if (loading || !request) return <LoadingSpinner message="Loading Request Details..." />;

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <button onClick={() => navigate('/requests')} className="flex items-center text-sm text-gray-500 hover:text-gray-900 transition-colors">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back to Requests
            </button>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {/* Header */}
                <div className="p-6 border-b border-gray-100 flex justify-between items-start bg-gray-50">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                                {request.reference_id || `SR25${1000 + request.id}`}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(request.status)}`}>
                                {request.status}
                            </span>
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900">{request.title}</h1>
                    </div>
                </div>
                <div className="flex gap-2">
                    {request.status === 'Completed' && (user?.role === 'manager' || user?.role === 'admin') && (
                        <button
                            onClick={handleGenerateInvoice}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-sm font-medium text-sm"
                        >
                            <DollarSign className="w-4 h-4" />
                            Generate Invoice
                        </button>
                    )}
                    {(user?.role === 'manager' || user?.role === 'admin') && request.status !== 'Completed' && (
                        <button
                            onClick={openAssignModal}
                            className={`flex items-center gap-2 px-4 py-2 text-white rounded-lg transition-colors shadow-sm font-medium text-sm ${(request.status === 'Assigned' || request.status === 'Job Started' || request.status === 'Vehicle Assigned')
                                ? 'bg-orange-600 hover:bg-orange-700'
                                : 'bg-blue-600 hover:bg-blue-700'
                                }`}
                        >
                            <Users className="w-4 h-4" />
                            {(request.status === 'Assigned' || request.status === 'Job Started' || request.status === 'Vehicle Assigned') ? 'Re-assign Tech' : 'Assign Tech'}
                        </button>
                    )}
                    {request.status !== 'Completed' && request.status !== 'New' && (
                        <button
                            onClick={() => setShowUsePartModal(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors shadow-sm font-medium text-sm"
                        >
                            <Package className="w-4 h-4" />
                            Use Part
                        </button>
                    )}
                    {request.status === 'Job Started' && (
                        <button
                            onClick={() => handleStatusUpdate('Completed')}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-sm font-medium text-sm"
                        >
                            <CheckCircle className="w-4 h-4" />
                            Complete Job
                        </button>
                    )}
                    {request.status !== 'Completed' && request.status !== 'Job Started' && (
                        <button
                            onClick={() => handleStatusUpdate('Job Started')}
                            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm font-medium text-sm"
                        >
                            <Clock className="w-4 h-4" />
                            Start Job
                        </button>
                    )}

                    {/* Technician Vehicle Selection */}
                    {user?.role === 'technician' && !request.vehicle_id && (
                        <button
                            onClick={() => setShowVehicleModal(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors shadow-sm font-medium text-sm"
                        >
                            <Truck className="w-4 h-4" />
                            Select Vehicle
                        </button>
                    )}
                </div>
            </div>

            {/* Content */}
            <div className="p-6 grid grid-cols-3 gap-8">
                <div className="col-span-2 space-y-6">
                    <div>
                        <h3 className="text-sm font-medium text-gray-500 mb-2">Description</h3>
                        <p className="text-gray-900 leading-relaxed">{request.description}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div className="flex items-start gap-3">
                            <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                                <MapPin className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Location</p>
                                <p className="font-medium text-gray-900">{request.location}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <div className="p-2 bg-purple-50 rounded-lg text-purple-600">
                                <User className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Requester</p>
                                <p className="font-medium text-gray-900">{request.requester_name || 'N/A'}</p>
                                <p className="text-xs text-gray-500">{request.requester_contact}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <div className="p-2 bg-orange-50 rounded-lg text-orange-600">
                                <Calendar className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Service Needed</p>
                                <p className="font-medium text-gray-900">{request.service_needed ? new Date(request.service_needed).toLocaleString() : 'ASAP'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="space-y-6">
                    {/* Timeline / Updates could go here */}
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                        <h4 className="font-medium text-gray-900 mb-4">Request Info</h4>
                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Category</span>
                                <span className="font-medium">{request.category}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Created</span>
                                <span className="font-medium">{new Date(request.created_at).toLocaleDateString()}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Assign Modal */}
            {
                showAssignModal && (
                    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 max-h-[80vh] overflow-y-auto">
                            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <span className="bg-purple-100 text-purple-700 p-1 rounded">✨</span>
                                AI Smart Dispatch
                            </h3>
                            <div className="mb-2 text-xs text-gray-400 font-mono bg-gray-50 p-1 rounded border">
                                DEBUG: Role={user?.role} | ID={id} | Suggestions={suggestions.length}
                            </div>
                            {(user?.role !== 'manager' && user?.role !== 'admin') && (
                                <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm font-bold border border-red-200">
                                    ⚠️ Permission Denied: You are logged in as '{user?.role}'.
                                    <br />Please Sign Out and Sign In again to update your permissions.
                                </div>
                            )}
                            <p className="text-sm text-gray-500 mb-4">Technicians are ranked by skill match, availability, and current workload.</p>

                            <form onSubmit={handleAssign} className="space-y-4">
                                <div className="grid grid-cols-1 gap-4 max-h-60 overflow-y-auto">
                                    {suggestions && suggestions.length > 0 ? (
                                        suggestions.map((s) => (
                                            <div
                                                key={s.technician.id}
                                                onClick={() => setSelectedTech(s.technician.id.toString())}
                                                className={`p-3 rounded-lg border cursor-pointer transition-all flex justify-between items-center ${selectedTech === s.technician.id.toString() ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}`}
                                            >
                                                <div>
                                                    <div className="font-bold text-gray-900">{s.technician.name}</div>
                                                    <div className="text-xs text-gray-500">
                                                        {(s.technician.skill_set && Array.isArray(s.technician.skill_set))
                                                            ? s.technician.skill_set.join(", ")
                                                            : 'No Skills'}
                                                    </div>
                                                    <div className="text-xs text-blue-600 mt-1 font-medium">
                                                        match: {s.reason}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className={`text-lg font-bold ${s.score > 80 ? 'text-green-600' : s.score > 50 ? 'text-yellow-600' : 'text-gray-500'}`}>
                                                        {s.score}%
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="p-4 text-center text-gray-500 border border-dashed rounded bg-gray-50">
                                            No suggestions found. Check backend connection.
                                        </div>
                                    )}
                                </div>

                                {/* Vehicle Selection */}
                                <div className="mt-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Assign Vehicle (Optional)</label>
                                    <select
                                        value={selectedVehicle}
                                        onChange={(e) => setSelectedVehicle(e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                                    >
                                        <option value="">-- No Vehicle --</option>
                                        {vehicles.map(v => (
                                            <option key={v.id} value={v.id}>
                                                {v.make} {v.model} ({v.plate_number}) - {v.status}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Selecting a vehicle will mark it as "In Use" for the duration of this job.
                                    </p>
                                </div>

                                <div className="flex justify-end gap-3 mt-4">
                                    <button type="button" onClick={() => setShowAssignModal(false)} className="px-4 py-2 border rounded-lg hover:bg-gray-50 text-gray-700">Cancel</button>
                                    <button type="submit" disabled={assignLoading || !selectedTech} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                                        {assignLoading ? 'Assigning...' : 'Confirm Assignment'}
                                    </button>
                                </div>
                            </form>
                        </div >
                    </div >
                )
            }

            {/* Use Part Modal */}
            {
                showUsePartModal && (
                    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
                            <h3 className="text-lg font-bold text-gray-900 mb-4">Record Part Usage</h3>
                            <form onSubmit={handleUsePart} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Select Part</label>
                                    <select
                                        required
                                        className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                                        value={selectedPart}
                                        onChange={e => setSelectedPart(e.target.value)}
                                    >
                                        <option value="">Choose...</option>
                                        {inventory.map(i => (
                                            <option key={i.id} value={i.id}>
                                                {i.name} (Stock: {i.quantity})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        value={partQty}
                                        onChange={e => setPartQty(parseInt(e.target.value))}
                                        className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                                <div className="flex justify-end space-x-3 pt-4">
                                    <button type="button" onClick={() => setShowUsePartModal(false)} className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg">Cancel</button>
                                    <button type="submit" className="px-4 py-2 text-sm bg-amber-600 text-white rounded-lg hover:bg-amber-700">
                                        Record Usage
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }

            {/* Vehicle Modal - Moved outside UsePartModal */}
            <VehicleAssignmentModal
                isOpen={showVehicleModal}
                onClose={() => setShowVehicleModal(false)}
                requestId={request.id}
                onAssign={() => {
                    fetchRequest(); // Refresh data
                    setShowVehicleModal(false);
                }}
            />
        </div >
    );
};

export default RequestDetails;
