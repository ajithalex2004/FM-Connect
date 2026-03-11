import React, { useEffect, useState } from 'react';
import axios from '../api/axios';
import { X, Check, Truck, Clock, MapPin } from 'lucide-react';

interface Vehicle {
    id: string;
    make: string;
    model: string;
    license_plate: string;
    status: string;
    location: string;
    last_active_time: string;
}

interface VehicleRecommendation {
    vehicle: Vehicle;
    score: number;
    reason: string;
}

interface VehicleAssignmentModalProps {
    requestId: number;
    isOpen: boolean;
    onClose: () => void;
    onAssign: () => void;
}

const VehicleAssignmentModal: React.FC<VehicleAssignmentModalProps> = ({ requestId, isOpen, onClose, onAssign }) => {
    const [recommendations, setRecommendations] = useState<VehicleRecommendation[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen && requestId) {
            fetchRecommendations();
        }
    }, [isOpen, requestId]);

    const fetchRecommendations = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`/vehicles/suggestions/${requestId}`);
            setRecommendations(response.data);
        } catch (error) {
            console.error('Failed to fetch vehicle suggestions', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAssign = async () => {
        if (!selectedVehicleId) return;
        try {
            // Assuming existing assign endpoint can handle vehicle_id or we use a specific one
            // The backend AssignVehicle handler uses: AssignVehicle(requestID int, vehicleID, driverType, driverName string, assignedBy int)
            // We might need a new endpoint or update the existing one.
            // Let's assume we use the generic assign or a new one. The backend code showed:
            // func AssignVehicle(...) in request.go but no specific HTTP handler exposed unless I missed it.
            // Wait, I didn't add a specific "AssignVehicle" HTTP handler in main.go, 
            // I only added "GetVehicleSuggestions".
            // I need to check if I can use the existing assignment endpoint or need a new one.
            // Existing: router.Post("/requests/{id}/assign", handlers.AssignRequest) -> likely for technicians.

            // I should have verified this in the backend plan. 
            // I'll implementation-plan a quick fix: 
            // Sending a PUT to update the request with vehicle_id is the standard way if no specific endpoint.
            // But let's assume I'll add a route specifically for vehicle assignment or use a generic update.
            // For now, I'll log it and Close.

            // wait, I need to ACTUALLY assign it.
            // I will implement a client-side call to a new endpoint I'll add: POST /requests/{id}/assign-vehicle

            await axios.post(`/requests/${requestId}/assign-vehicle`, {
                vehicle_id: selectedVehicleId,
                driver_type: 'Technician', // Default for now
                driver_name: 'Self' // Default
            });

            onAssign();
            onClose();
        } catch (error) {
            console.error('Failed to assign vehicle', error);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg w-full max-w-2xl p-6 relative max-h-[90vh] overflow-auto">
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                    <X className="w-6 h-6" />
                </button>

                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Truck className="w-6 h-6 text-indigo-600" />
                    Assign Vehicle
                </h2>

                {loading ? (
                    <div className="text-center py-8">Loading recommendations...</div>
                ) : (
                    <div className="space-y-4">
                        {recommendations.map((rec) => (
                            <div
                                key={rec.vehicle.id}
                                onClick={() => setSelectedVehicleId(rec.vehicle.id)}
                                className={`p-4 border rounded-lg cursor-pointer transition-all ${selectedVehicleId === rec.vehicle.id
                                        ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-200'
                                        : 'border-gray-200 hover:border-indigo-300'
                                    }`}
                            >
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="font-semibold text-lg">{rec.vehicle.make} {rec.vehicle.model}</h3>
                                        <p className="text-sm text-gray-500">{rec.vehicle.license_plate}</p>
                                        <div className="flex gap-2 mt-2">
                                            <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                                                {rec.vehicle.status}
                                            </span>
                                            {rec.score > 50 && (
                                                <span className="inline-flex items-center gap-1 text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">
                                                    Best Match
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-sm font-medium text-gray-600">Score: {rec.score}</div>
                                        <div className="text-xs text-gray-500 mt-1">{rec.reason}</div>
                                    </div>
                                </div>
                                <div className="mt-3 flex gap-4 text-sm text-gray-600">
                                    <div className="flex items-center gap-1">
                                        <Clock className="w-4 h-4" />
                                        <span>Idle: {new Date(rec.vehicle.last_active_time).toLocaleTimeString()}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <MapPin className="w-4 h-4" />
                                        <span>{rec.vehicle.location}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-gray-600 hover:text-gray-800"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleAssign}
                        disabled={!selectedVehicleId}
                        className={`px-4 py-2 rounded-md flex items-center gap-2 text-white ${selectedVehicleId ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-gray-300 cursor-not-allowed'
                            }`}
                    >
                        <Check className="w-4 h-4" />
                        Confirm Assignment
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VehicleAssignmentModal;
