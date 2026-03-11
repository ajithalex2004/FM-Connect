import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import LoadingSpinner from '../components/LoadingSpinner';
import { Box, Plus, Settings, Calendar, MapPin, Tag, QrCode, Globe, Radio } from 'lucide-react';
import QRCode from "react-qr-code";

interface Asset {
    id: number;
    name: string;
    category: string;
    location: string;
    serial_number: string;
    status: string;
    purchase_date: string;
    warranty_expiry: string;
    latitude: number;
    longitude: number;
    geofence_radius: number;
    qr_code: string;
    rfid_tag: string;
    ble_tag: string;
}

const AssetMaster: React.FC = () => {
    const [assets, setAssets] = useState<Asset[]>([]);
    const [loading, setLoading] = useState(true);

    // Modal State
    const [showAddModal, setShowAddModal] = useState(false);
    const [formData, setFormData] = useState({
        name: '', category: '', location: '', serial_number: '',
        status: 'Active', purchase_date: '', warranty_expiry: '',
        latitude: '', longitude: '', geofence_radius: 50, qr_code: '', rfid_tag: ''
    });

    // QR Modal State
    const [selectedQRAsset, setSelectedQRAsset] = useState<Asset | null>(null);

    useEffect(() => {
        fetchAssets();
    }, []);

    const fetchAssets = async () => {
        try {
            const res = await api.get('/assets');
            setAssets(res.data || []);
        } catch (error) {
            console.error('Failed to fetch assets', error);
        } finally {
            setLoading(false);
        }
    };

    // Edit State
    const [editingId, setEditingId] = useState<number | null>(null);

    const handleEdit = (asset: Asset) => {
        setEditingId(asset.id);
        setFormData({
            name: asset.name,
            category: asset.category,
            location: asset.location,
            serial_number: asset.serial_number,
            status: asset.status,
            purchase_date: asset.purchase_date ? asset.purchase_date.split('T')[0] : '', // Format date
            warranty_expiry: asset.warranty_expiry ? asset.warranty_expiry.split('T')[0] : '',
            latitude: asset.latitude.toString(),
            longitude: asset.longitude.toString(),
            geofence_radius: asset.geofence_radius,
            qr_code: asset.qr_code,
            rfid_tag: asset.rfid_tag
        });
        setShowAddModal(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const payload = {
                ...formData,
                latitude: parseFloat(formData.latitude) || 0,
                longitude: parseFloat(formData.longitude) || 0,
                // Generate QR code content if empty (e.g., Asset-{Random})
                qr_code: formData.qr_code || `ASSET-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
            };

            if (editingId) {
                // Update existing asset
                await api.put(`/assets/${editingId}`, payload);
            } else {
                // Create new asset
                await api.post('/assets', payload);
            }

            setShowAddModal(false);
            setEditingId(null);
            setFormData({
                name: '', category: '', location: '', serial_number: '',
                status: 'Active', purchase_date: '', warranty_expiry: '',
                latitude: '', longitude: '', geofence_radius: 50, qr_code: '', rfid_tag: ''
            });
            fetchAssets();
        } catch (error) {
            alert(editingId ? 'Failed to update asset' : 'Failed to create asset');
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Active': return 'bg-green-100 text-green-800';
            case 'Maintenance': return 'bg-yellow-100 text-yellow-800';
            case 'Down': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    if (loading) return <LoadingSpinner message="Loading Assets..." />;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Asset Management</h2>
                    <p className="text-sm text-gray-500 mt-1">Track equipment, warranties, and geo-location.</p>
                </div>
                <button
                    onClick={() => {
                        setEditingId(null);
                        setFormData({
                            name: '', category: '', location: '', serial_number: '',
                            status: 'Active', purchase_date: '', warranty_expiry: '',
                            latitude: '', longitude: '', geofence_radius: 50, qr_code: '', rfid_tag: ''
                        });
                        setShowAddModal(true);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm font-medium text-sm"
                >
                    <Plus className="w-4 h-4" />
                    Add Asset
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {assets.map(asset => (
                    <div key={asset.id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                        <div className="p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                                        <Box className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-900">{asset.name}</h3>
                                        <span className="text-xs text-gray-500">{asset.serial_number}</span>
                                    </div>
                                </div>
                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(asset.status)}`}>
                                    {asset.status}
                                </span>
                            </div>

                            <div className="space-y-3 mb-6">
                                <div className="flex items-center text-sm text-gray-600">
                                    <Tag className="w-4 h-4 mr-2 text-gray-400" />
                                    {asset.category}
                                </div>
                                <div className="flex items-center text-sm text-gray-600">
                                    <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                                    {asset.location}
                                </div>
                                {asset.latitude !== 0 && (
                                    <div className="flex items-center text-sm text-gray-600">
                                        <Globe className="w-4 h-4 mr-2 text-blue-400" />
                                        <span className="text-xs">
                                            {asset.latitude.toFixed(6)}, {asset.longitude.toFixed(6)} ({asset.geofence_radius}m)
                                        </span>
                                    </div>
                                )}
                                {asset.qr_code && (
                                    <div className="flex items-center text-sm text-gray-600">
                                        <QrCode className="w-4 h-4 mr-2 text-gray-400" />
                                        <span>QR: {asset.qr_code}</span>
                                    </div>
                                )}
                                <div className="flex items-center text-sm text-gray-600">
                                    <Radio className="w-4 h-4 mr-2 text-purple-400" />
                                    <span>RFID: {asset.rfid_tag || <span className="text-gray-400 italic">N/A</span>}</span>
                                </div>
                                <div className="flex items-center text-sm text-gray-600">
                                    <Radio className="w-4 h-4 mr-2 text-blue-400" />
                                    <span>BLE: {asset.ble_tag || <span className="text-gray-400 italic">N/A</span>}</span>
                                </div>
                            </div>
                        </div>
                        <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 flex justify-end gap-2">
                            <button
                                onClick={() => setSelectedQRAsset(asset)}
                                className="text-xs flex items-center gap-1 text-gray-600 hover:text-gray-900"
                            >
                                <QrCode className="w-3 h-3" /> View QR
                            </button>
                            <button
                                onClick={() => handleEdit(asset)}
                                className="text-xs flex items-center gap-1 text-blue-600 hover:text-blue-900 ml-4"
                            >
                                <Settings className="w-3 h-3" /> Manage
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* QR Modal */}
            {selectedQRAsset && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50" onClick={() => setSelectedQRAsset(null)}>
                    <div className="bg-white rounded-xl shadow-xl p-8 animate-in zoom-in-95 flex flex-col items-center" onClick={e => e.stopPropagation()}>
                        <h3 className="text-lg font-bold text-gray-900 mb-4">{selectedQRAsset.name}</h3>
                        <div style={{ height: "auto", margin: "0 auto", maxWidth: 200, width: "100%" }}>
                            <QRCode
                                size={256}
                                style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                                value={selectedQRAsset.qr_code || `ASSET-${selectedQRAsset.id}`}
                                viewBox={`0 0 256 256`}
                            />
                        </div>
                        <p className="text-xs text-gray-500 mt-4 font-mono">{selectedQRAsset.qr_code || `ASSET-${selectedQRAsset.id}`}</p>
                        {selectedQRAsset.rfid_tag && <p className="text-xs text-purple-600 mt-1 font-mono">RFID: {selectedQRAsset.rfid_tag}</p>}
                    </div>
                </div>
            )}

            {/* Add/Edit Asset Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 animate-in zoom-in-95 overflow-y-auto max-h-[90vh]">
                        <h3 className="text-lg font-bold text-gray-900 mb-6">{editingId ? 'Edit Asset' : 'Add New Asset'}</h3>
                        <form onSubmit={handleSave} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Asset Name</label>
                                    <input required type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" placeholder="e.g. Roof AC Unit 1" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Serial Number</label>
                                    <input required type="text" value={formData.serial_number} onChange={e => setFormData({ ...formData, serial_number: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" placeholder="Serial No." />
                                </div>
                            </div>

                            <h4 className="text-sm font-semibold text-gray-800 pt-2 border-b border-gray-100 pb-1">Categorization & Status</h4>
                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
                                    <select required value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500">
                                        <option value="">Select Category</option>
                                        <option value="HVAC">HVAC</option>
                                        <option value="Electrical">Electrical</option>
                                        <option value="Plumbing">Plumbing</option>
                                        <option value="Fire Safety">Fire Safety</option>
                                        <option value="Lifts">Lifts</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Location</label>
                                    <input required type="text" value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" placeholder="e.g. Building A - Roof" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
                                    <select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500">
                                        <option value="Active">Active</option>
                                        <option value="Maintenance">Maintenance</option>
                                        <option value="Down">Down (Broken)</option>
                                        <option value="Disposed">Disposed</option>
                                    </select>
                                </div>
                            </div>

                            <h4 className="text-sm font-semibold text-gray-800 pt-2 border-b border-gray-100 pb-1">Tracking & Geo-fencing</h4>
                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Latitude</label>
                                    <input type="number" step="any" value={formData.latitude} onChange={e => setFormData({ ...formData, latitude: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" placeholder="0.000000" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Longitude</label>
                                    <input type="number" step="any" value={formData.longitude} onChange={e => setFormData({ ...formData, longitude: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" placeholder="0.000000" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Geofence Radius (m)</label>
                                    <input type="number" value={formData.geofence_radius} onChange={e => setFormData({ ...formData, geofence_radius: parseInt(e.target.value) })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Custom RFID Tag</label>
                                    <input type="text" value={formData.rfid_tag} onChange={e => setFormData({ ...formData, rfid_tag: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" placeholder="Optional" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Custom BLE Tag</label>
                                    <input type="text" value={formData.ble_tag} onChange={e => setFormData({ ...formData, ble_tag: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" placeholder="Optional" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Custom QR Code</label>
                                    <input type="text" value={formData.qr_code} onChange={e => setFormData({ ...formData, qr_code: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" placeholder="Leave empty to auto-generate" />
                                </div>
                            </div>

                            <h4 className="text-sm font-semibold text-gray-800 pt-2 border-b border-gray-100 pb-1">Warranty</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Purchase Date</label>
                                    <input required type="date" value={formData.purchase_date} onChange={e => setFormData({ ...formData, purchase_date: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Warranty Expiry</label>
                                    <input required type="date" value={formData.warranty_expiry} onChange={e => setFormData({ ...formData, warranty_expiry: e.target.value })} className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500" />
                                </div>
                            </div>

                            <div className="flex justify-end space-x-3 pt-4 font-medium">
                                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg">Cancel</button>
                                <button type="submit" className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">{editingId ? 'Update Asset' : 'Add Asset'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AssetMaster;
