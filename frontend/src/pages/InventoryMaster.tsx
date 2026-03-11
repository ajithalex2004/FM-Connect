import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { Plus, Search, AlertTriangle, Package, DollarSign, MapPin, UserPlus, BarChart2, List, RefreshCw, CheckCircle } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

interface InventoryItem {
    id: number;
    sku: string;
    name: string;
    quantity: number;
    unit_price: number;
    category: string;
    reorder_level: number;
    location: string;
}

interface AnalyticsItem {
    inventory_id: number;
    sku: string;
    name: string;
    category: string;
    current_stock: number;
    pending_qty: number;
    accepted_qty: number;
    used_qty: number;
}

interface ReturnRequest {
    id: number;
    technician_id: number;
    inventory_id: number;
    quantity: number;
    status: string;
    created_at: string;
    tech_name: string;
    item_name: string;
}

interface Technician {
    id: number;
    name: string;
}

const InventoryMaster: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'list' | 'analytics' | 'returns'>('list');
    const [items, setItems] = useState<InventoryItem[]>([]);
    const [analytics, setAnalytics] = useState<AnalyticsItem[]>([]);
    const [returns, setReturns] = useState<ReturnRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // Add Item Modal State
    const [showAddModal, setShowAddModal] = useState(false);
    const [newItem, setNewItem] = useState({ sku: '', name: '', quantity: 0, unit_price: 0, category: '', reorder_level: 5, location: '' });

    // Assign Modal State
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
    const [assignQty, setAssignQty] = useState(1);
    const [selectedTech, setSelectedTech] = useState('');
    const [technicians, setTechnicians] = useState<Technician[]>([]);

    useEffect(() => {
        fetchInventory();
        fetchTechnicians();
        fetchAnalytics();
        fetchReturns();
    }, []);

    const fetchInventory = async () => {
        try {
            const res = await api.get('/inventory');
            setItems(res.data || []);
        } catch (error) {
            console.error('Failed to fetch inventory', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchAnalytics = async () => {
        try {
            const res = await api.get('/inventory/analytics');
            setAnalytics(res.data || []);
        } catch (error) {
            console.error('Failed to fetch analytics', error);
        }
    };

    const fetchReturns = async () => {
        try {
            const res = await api.get('/inventory/returns/pending');
            setReturns(res.data || []);
        } catch (error) {
            console.error('Failed to fetch returns', error);
        }
    };

    const fetchTechnicians = async () => {
        try {
            const res = await api.get('/technicians');
            setTechnicians(res.data || []);
        } catch (error) {
            console.error('Failed to fetch technicians', error);
        }
    };

    const handleAddItem = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/inventory', newItem);
            setShowAddModal(false);
            fetchInventory();
            setNewItem({ sku: '', name: '', quantity: 0, unit_price: 0, category: '', reorder_level: 5, location: '' });
        } catch (error) {
            alert('Failed to add item');
        }
    };

    const handleAssign = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedItem || !selectedTech) return;
        try {
            await api.post('/inventory/assign', {
                technician_id: parseInt(selectedTech),
                inventory_id: selectedItem.id,
                quantity: assignQty
            });
            setShowAssignModal(false);
            fetchInventory();
            fetchAnalytics(); // Refresh analytics too
            setAssignQty(1);
            setSelectedTech('');
        } catch (error) {
            alert('Failed to assign inventory');
        }
    };

    const handleApproveReturn = async (returnId: number) => {
        try {
            await api.post(`/inventory/returns/${returnId}/approve`);
            fetchReturns(); // Refresh returns list
            fetchInventory(); // Refresh stock
            fetchAnalytics(); // Refresh analytics
        } catch (error) {
            alert('Failed to approve return');
        }
    };

    const filteredItems = items.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredAnalytics = analytics.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (loading) return <LoadingSpinner message="Loading Inventory..." />;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Inventory Master</h2>
                    <p className="text-sm text-gray-500 mt-1">Manage stock, reordering, and technician assignments.</p>
                </div>
                <div className="flex space-x-3">
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="inline-flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm"
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        New Item
                    </button>
                </div>
            </div>

            {/* Toggle Tabs */}
            <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
                <button
                    onClick={() => setActiveTab('list')}
                    className={`px-4 py-2 rounded-md text-sm font-medium flex items-center transition-all ${activeTab === 'list'
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-500 hover:text-gray-900'
                        }`}
                >
                    <List className="h-4 w-4 mr-2" />
                    List View
                </button>
                <button
                    onClick={() => { setActiveTab('analytics'); fetchAnalytics(); }}
                    className={`px-4 py-2 rounded-md text-sm font-medium flex items-center transition-all ${activeTab === 'analytics'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-500 hover:text-gray-900'
                        }`}
                >
                    <BarChart2 className="h-4 w-4 mr-2" />
                    Analytics
                </button>
                <button
                    onClick={() => { setActiveTab('returns'); fetchReturns(); }}
                    className={`px-4 py-2 rounded-md text-sm font-medium flex items-center transition-all ${activeTab === 'returns'
                        ? 'bg-white text-red-600 shadow-sm'
                        : 'text-gray-500 hover:text-gray-900'
                        }`}
                >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Returns
                    {returns.length > 0 && <span className="ml-2 bg-red-100 text-red-600 text-xs px-2 py-0.5 rounded-full">{returns.length}</span>}
                </button>
            </div>

            {/* Toolbar */}
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div className="relative max-w-sm w-full">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-4 w-4 text-gray-400" />
                    </div>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        placeholder="Search SKU, Name..."
                    />
                </div>
                {activeTab === 'list' && (
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span className="flex items-center"><div className="w-3 h-3 bg-red-100 border border-red-300 rounded-full mr-2"></div> Low Stock</span>
                        <span className="flex items-center"><div className="w-3 h-3 bg-green-100 border border-green-300 rounded-full mr-2"></div> In Stock</span>
                    </div>
                )}
            </div>

            {/* Content Area */}
            {activeTab === 'list' ? (
                // Table List View
                <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SKU / Name</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock Status</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredItems.map((item) => {
                                    const isLowStock = item.quantity <= item.reorder_level;
                                    return (
                                        <tr key={item.id} className={`hover:bg-gray-50 group ${isLowStock ? 'bg-red-50/30' : ''}`}>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="flex-shrink-0 h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center">
                                                        <Package className="h-5 w-5 text-gray-500" />
                                                    </div>
                                                    <div className="ml-4">
                                                        <div className="text-sm font-medium text-gray-900">{item.name}</div>
                                                        <div className="text-xs text-gray-500 font-mono">{item.sku}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{item.category}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                <div className="flex items-center">
                                                    <MapPin className="h-3 w-3 mr-1 text-gray-400" />
                                                    {item.location}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                                AED {item.unit_price.toFixed(2)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex flex-col">
                                                    <div className="flex items-center">
                                                        <span className={`text-sm font-bold mr-2 ${isLowStock ? 'text-red-700' : 'text-green-700'}`}>
                                                            {item.quantity}
                                                        </span>
                                                        {isLowStock && (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                                                                Low Stock
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="text-xs text-gray-400">Reorder Level: {item.reorder_level}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <button
                                                    onClick={() => { setSelectedItem(item); setShowAssignModal(true); }}
                                                    className="text-blue-600 hover:text-blue-900 inline-flex items-center bg-blue-50 px-3 py-1.5 rounded-md hover:bg-blue-100 transition-colors"
                                                >
                                                    <UserPlus className="h-4 w-4 mr-1.5" />
                                                    Assign
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : activeTab === 'analytics' ? (
                // Analytics View
                <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item Details</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-100/50">Warehouse Stock</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-orange-600 uppercase tracking-wider bg-orange-50">Pending Assignment</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-blue-600 uppercase tracking-wider bg-blue-50">Tech On-Hand (Accepted)</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-purple-600 uppercase tracking-wider bg-purple-50">Consumed (Used)</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredAnalytics.map((item) => (
                                    <tr key={item.inventory_id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex flex-col">
                                                <span className="text-sm font-medium text-gray-900">{item.name}</span>
                                                <span className="text-xs text-gray-500 font-mono">{item.sku}</span>
                                                <span className="text-xs text-gray-400 mt-0.5">{item.category}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <span className="text-sm font-bold text-gray-900">{item.current_stock}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center bg-orange-50/30">
                                            <span className={`text-sm font-bold ${item.pending_qty > 0 ? 'text-orange-600' : 'text-gray-300'}`}>
                                                {item.pending_qty || 0}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center bg-blue-50/30">
                                            <span className={`text-sm font-bold ${item.accepted_qty > 0 ? 'text-blue-600' : 'text-gray-300'}`}>
                                                {item.accepted_qty || 0}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center bg-purple-50/30">
                                            <span className={`text-sm font-bold ${item.used_qty > 0 ? 'text-purple-600' : 'text-gray-300'}`}>
                                                {item.used_qty || 0}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                // Returns View
                <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                    {returns.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">
                            <CheckCircle className="h-12 w-12 mx-auto text-gray-300 mb-2" />
                            <p>No pending return requests.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Requested By</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item Details</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {returns.map((req) => (
                                        <tr key={req.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="flex-shrink-0 h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 text-xs font-bold">
                                                        {req.tech_name.charAt(0)}
                                                    </div>
                                                    <div className="ml-3">
                                                        <div className="text-sm font-medium text-gray-900">{req.tech_name}</div>
                                                        <div className="text-xs text-gray-500">Technician</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-gray-900">{req.item_name}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="text-sm font-bold text-gray-900">{req.quantity}</span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {new Date(req.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <button
                                                    onClick={() => handleApproveReturn(req.id)}
                                                    className="bg-green-600 text-white px-3 py-1.5 rounded-md text-sm hover:bg-green-700 transition-colors inline-flex items-center"
                                                >
                                                    <CheckCircle className="h-4 w-4 mr-1.5" />
                                                    Approve Return
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Add Item Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 animate-in zoom-in-95">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Add New Inventory Item</h3>
                        <form onSubmit={handleAddItem} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">SKU</label>
                                    <input type="text" required value={newItem.sku} onChange={e => setNewItem({ ...newItem, sku: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Name</label>
                                    <input type="text" required value={newItem.name} onChange={e => setNewItem({ ...newItem, name: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
                                    <input type="text" list="categories" required value={newItem.category} onChange={e => setNewItem({ ...newItem, category: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" />
                                    <datalist id="categories">
                                        <option value="Parts" />
                                        <option value="Consumables" />
                                        <option value="Materials" />
                                        <option value="Tools" />
                                    </datalist>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Location</label>
                                    <input type="text" value={newItem.location} onChange={e => setNewItem({ ...newItem, location: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Qty</label>
                                    <input type="number" required min="0" value={newItem.quantity} onChange={e => setNewItem({ ...newItem, quantity: parseInt(e.target.value) })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Price</label>
                                    <input type="number" required min="0" step="0.01" value={newItem.unit_price} onChange={e => setNewItem({ ...newItem, unit_price: parseFloat(e.target.value) })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Reorder Level</label>
                                    <input type="number" required min="0" value={newItem.reorder_level} onChange={e => setNewItem({ ...newItem, reorder_level: parseInt(e.target.value) })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" />
                                </div>
                            </div>
                            <div className="flex justify-end space-x-3 pt-4">
                                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg">Cancel</button>
                                <button type="submit" className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add Item</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Assign Modal */}
            {showAssignModal && selectedItem && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 animate-in zoom-in-95">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">Assign Inventory</h3>
                        <p className="text-sm text-gray-500 mb-4">Assign <strong>{selectedItem.name}</strong> to a technician.</p>

                        <form onSubmit={handleAssign} className="space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Select Technician</label>
                                <select required value={selectedTech} onChange={e => setSelectedTech(e.target.value)} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500">
                                    <option value="">Choose...</option>
                                    {technicians.map(t => (
                                        <option key={t.id} value={t.id}>{t.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Quantity to Assign</label>
                                <input type="number" required min="1" max={selectedItem.quantity} value={assignQty} onChange={e => setAssignQty(parseInt(e.target.value))} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" />
                                <p className="text-xs text-gray-500 mt-1">Available in Stock: {selectedItem.quantity}</p>
                            </div>
                            <div className="flex justify-end space-x-3 pt-4">
                                <button type="button" onClick={() => setShowAssignModal(false)} className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg">Cancel</button>
                                <button type="submit" className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Confirm Assignment</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default InventoryMaster;
