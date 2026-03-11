import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Package, RotateCcw, Search } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

const MyInventory: React.FC = () => {
    const { user } = useAuth();
    const [items, setItems] = useState<any[]>([]);
    const [pendingItems, setPendingItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Return Modal
    const [showReturnModal, setShowReturnModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState<any | null>(null);
    const [returnQty, setReturnQty] = useState(1);

    useEffect(() => {
        if (user) {
            fetchMyInventory();
            fetchPendingAssignments();
        }
    }, [user]);

    const fetchMyInventory = async () => {
        try {
            const res = await api.get(`/technicians/${user?.id}/inventory`);
            setItems(res.data || []);
        } catch (error) {
            console.error('Failed to fetch inventory', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchPendingAssignments = async () => {
        try {
            const res = await api.get(`/technicians/${user?.id}/inventory/pending`);
            setPendingItems(res.data || []);
        } catch (error) {
            console.error('Failed to fetch pending assignments', error);
        }
    };

    const handleAccept = async (assignmentId: number) => {
        try {
            await api.post(`/inventory/assignments/${assignmentId}/accept`);
            fetchMyInventory();
            fetchPendingAssignments();
            alert('Assignment Accepted!');
        } catch (error) {
            alert('Failed to accept assignment');
        }
    };

    const handleReturn = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedItem || !user) return;
        try {
            await api.post(`/technicians/${user.id}/return-inventory`, {
                inventory_id: selectedItem.inventory_id,
                quantity: returnQty
            });
            setShowReturnModal(false);
            fetchMyInventory();
            setReturnQty(1);
        } catch (error) {
            alert('Failed to return inventory');
        }
    };

    if (loading) return <LoadingSpinner message="Loading your inventory..." />;

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-2xl font-bold text-gray-900 tracking-tight">My Inventory</h2>
                <p className="text-sm text-gray-500 mt-1">Manage your on-hand stock and pending assignments.</p>
            </div>

            {/* Pending Assignments Section */}
            {pendingItems.length > 0 && (
                <div className="bg-orange-50 border border-orange-200 rounded-xl shadow-sm overflow-hidden mb-6">
                    <div className="px-6 py-4 border-b border-orange-100 bg-orange-100/50">
                        <h3 className="text-lg font-semibold text-orange-900 flex items-center">
                            <span className="bg-orange-500 w-2 h-2 rounded-full mr-2"></span>
                            Pending Assignments
                        </h3>
                    </div>
                    <table className="min-w-full divide-y divide-orange-200">
                        <thead className="bg-orange-50/50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-orange-800 uppercase tracking-wider">Item</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-orange-800 uppercase tracking-wider">Quantity</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-orange-800 uppercase tracking-wider">Action</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-orange-100">
                            {pendingItems.map((item) => (
                                <tr key={item.id} className="hover:bg-orange-50/30">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.item_name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-bold">{item.quantity}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button
                                            onClick={() => handleAccept(item.id)}
                                            className="text-white bg-green-600 hover:bg-green-700 px-3 py-1.5 rounded-md text-sm transition-colors shadow-sm"
                                        >
                                            Accept
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 bg-gray-50/50">
                    <h3 className="text-lg font-semibold text-gray-900">On-Hand Inventory</h3>
                </div>
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity On Hand</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {items.length === 0 ? (
                            <tr>
                                <td colSpan={3} className="px-6 py-10 text-center text-gray-500 text-sm">
                                    You have no items in your inventory.
                                </td>
                            </tr>
                        ) : (
                            items.map((item) => (
                                <tr key={item.inventory_id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="flex-shrink-0 h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                                <Package className="h-5 w-5 text-blue-600" />
                                            </div>
                                            <div className="ml-4">
                                                <div className="text-sm font-medium text-gray-900">{item.item_name}</div>
                                                <div className="text-xs text-gray-500">Inventory ID: {item.inventory_id}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-bold">
                                        {item.quantity}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button
                                            onClick={() => { setSelectedItem(item); setShowReturnModal(true); }}
                                            className="text-orange-600 hover:text-orange-900 inline-flex items-center bg-orange-50 px-3 py-1.5 rounded-md hover:bg-orange-100 transition-colors"
                                        >
                                            <RotateCcw className="h-4 w-4 mr-1.5" />
                                            Return
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Return Modal */}
            {showReturnModal && selectedItem && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 animate-in zoom-in-95">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">Return to Store</h3>
                        <p className="text-sm text-gray-500 mb-4">Returning <strong>{selectedItem.item_name}</strong>.</p>

                        <form onSubmit={handleReturn} className="space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Quantity to Return</label>
                                <input type="number" required min="1" max={selectedItem.quantity} value={returnQty} onChange={e => setReturnQty(parseInt(e.target.value))} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" />
                                <p className="text-xs text-gray-500 mt-1">On Hand: {selectedItem.quantity}</p>
                            </div>
                            <div className="flex justify-end space-x-3 pt-4">
                                <button type="button" onClick={() => setShowReturnModal(false)} className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg">Cancel</button>
                                <button type="submit" className="px-4 py-2 text-sm bg-orange-600 text-white rounded-lg hover:bg-orange-700">Confirm Return</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MyInventory;
