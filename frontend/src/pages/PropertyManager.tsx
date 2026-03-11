import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ChevronRight, ChevronDown, Plus, Building, MapPin, Home } from 'lucide-react';

interface Corporate { id: number; name: string; }
interface Site { id: number; name: string; location: string; }
interface BuildingObj { id: number; name: string; }
interface Floor { id: number; name: string; }
interface Unit { id: number; name: string; type: string; status: string; }

const PropertyManager: React.FC = () => {
    const [corporates, setCorporates] = useState<Corporate[]>([]);
    const [selectedCorp, setSelectedCorp] = useState<number | null>(null);
    const [sites, setSites] = useState<Site[]>([]);
    const [selectedSite, setSelectedSite] = useState<number | null>(null);
    const [buildings, setBuildings] = useState<BuildingObj[]>([]);
    const [selectedBuilding, setSelectedBuilding] = useState<number | null>(null);
    const [floors, setFloors] = useState<Floor[]>([]);
    const [selectedFloor, setSelectedFloor] = useState<number | null>(null);
    const [units, setUnits] = useState<Unit[]>([]);

    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };

    useEffect(() => {
        axios.get('http://localhost:8081/corporates', { headers }).then(res => setCorporates(res.data || []));
    }, []);

    useEffect(() => {
        if (selectedCorp) {
            axios.get(`http://localhost:8081/corporates/${selectedCorp}/sites`, { headers }).then(res => setSites(res.data || []));
            setSites([]); setBuildings([]); setFloors([]); setUnits([]);
        }
    }, [selectedCorp]);

    useEffect(() => {
        if (selectedSite) {
            axios.get(`http://localhost:8081/sites/${selectedSite}/buildings`, { headers }).then(res => setBuildings(res.data || []));
            setBuildings([]); setFloors([]); setUnits([]);
        }
    }, [selectedSite]);

    useEffect(() => {
        if (selectedBuilding) {
            axios.get(`http://localhost:8081/buildings/${selectedBuilding}/floors`, { headers }).then(res => setFloors(res.data || []));
            setFloors([]); setUnits([]);
        }
    }, [selectedBuilding]);

    useEffect(() => {
        if (selectedFloor) {
            axios.get(`http://localhost:8081/floors/${selectedFloor}/units`, { headers }).then(res => setUnits(res.data || []));
        }
    }, [selectedFloor]);

    // Generic Add/Edit Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
    const [modalType, setModalType] = useState<'site' | 'building' | 'floor' | 'unit'>('site');
    const [editId, setEditId] = useState<number | null>(null);

    const [newItemName, setNewItemName] = useState('');
    const [newItemLocation, setNewItemLocation] = useState(''); // Only for Site
    const [newItemType, setNewItemType] = useState('Residential'); // Only for Unit
    const [newItemStatus, setNewItemStatus] = useState('Vacant'); // Only for Unit

    const handleAddClick = (type: 'site' | 'building' | 'floor' | 'unit') => {
        setModalMode('create');
        setModalType(type);
        setNewItemName('');
        setNewItemLocation('');
        setNewItemType('Residential');
        setNewItemStatus('Vacant');
        setIsModalOpen(true);
    };

    const handleEditClick = (type: 'site' | 'building' | 'floor' | 'unit', item: any) => {
        setModalMode('edit');
        setModalType(type);
        setEditId(item.id);
        setNewItemName(item.name);
        if (type === 'site') setNewItemLocation(item.location || '');
        if (type === 'unit') {
            setNewItemType(item.type || 'Residential');
            setNewItemStatus(item.status || 'Vacant');
        }
        setIsModalOpen(true);
    };

    const handleDeleteClick = async (type: 'site' | 'building' | 'floor' | 'unit', id: number) => {
        if (!window.confirm("Are you sure you want to delete this item?")) return;
        try {
            await axios.delete(`http://localhost:8081/${type}s/${id}`, { headers });
            // Refresh
            if (type === 'site' && selectedCorp) axios.get(`http://localhost:8081/corporates/${selectedCorp}/sites`, { headers }).then(res => setSites(res.data || []));
            if (type === 'building' && selectedSite) axios.get(`http://localhost:8081/sites/${selectedSite}/buildings`, { headers }).then(res => setBuildings(res.data || []));
            if (type === 'floor' && selectedBuilding) axios.get(`http://localhost:8081/buildings/${selectedBuilding}/floors`, { headers }).then(res => setFloors(res.data || []));
            if (type === 'unit' && selectedFloor) axios.get(`http://localhost:8081/floors/${selectedFloor}/units`, { headers }).then(res => setUnits(res.data || []));
        } catch (error) {
            console.error(`Error deleting ${type}`, error);
            alert(`Failed to delete ${type}`);
        }
    };

    const handleSave = async () => {
        try {
            const payload: any = { name: newItemName };
            if (modalType === 'site') payload.location = newItemLocation;
            if (modalType === 'unit') { payload.type = newItemType; payload.status = newItemStatus; }

            // Create Context
            if (modalMode === 'create') {
                if (modalType === 'site') payload.corporate_id = selectedCorp;
                if (modalType === 'building') payload.site_id = selectedSite;
                if (modalType === 'floor') payload.building_id = selectedBuilding;
                if (modalType === 'unit') payload.floor_id = selectedFloor;

                await axios.post(`http://localhost:8081/${modalType}s`, payload, { headers });
            } else {
                // Edit
                await axios.put(`http://localhost:8081/${modalType}s/${editId}`, payload, { headers });
            }

            // Refresh
            if (modalType === 'site' && selectedCorp) axios.get(`http://localhost:8081/corporates/${selectedCorp}/sites`, { headers }).then(res => setSites(res.data || []));
            if (modalType === 'building' && selectedSite) axios.get(`http://localhost:8081/sites/${selectedSite}/buildings`, { headers }).then(res => setBuildings(res.data || []));
            if (modalType === 'floor' && selectedBuilding) axios.get(`http://localhost:8081/buildings/${selectedBuilding}/floors`, { headers }).then(res => setFloors(res.data || []));
            if (modalType === 'unit' && selectedFloor) axios.get(`http://localhost:8081/floors/${selectedFloor}/units`, { headers }).then(res => setUnits(res.data || []));

            setIsModalOpen(false);
        } catch (error) {
            console.error(`Error saving ${modalType}`, error);
            alert(`Failed to save ${modalType}`);
        }
    };

    // Helper for Edit/Delete Buttons
    const ActionButtons = ({ type, item }: { type: 'site' | 'building' | 'floor' | 'unit', item: any }) => (
        <div className="flex gap-1">
            <button
                onClick={(e) => { e.stopPropagation(); handleEditClick(type, item); }}
                className="text-xs text-blue-600 hover:bg-blue-50 p-1 rounded">Edit</button>
            <button
                onClick={(e) => { e.stopPropagation(); handleDeleteClick(type, item.id); }}
                className="text-xs text-red-600 hover:bg-red-50 p-1 rounded">Del</button>
        </div>
    );

    return (
        <div className="p-6 h-full flex flex-col relative">
            <h1 className="text-2xl font-bold mb-6 text-gray-800">Property Hierarchy Manager</h1>

            <div className="flex gap-4 h-full overflow-hidden">
                {/* 1. Corporate Selection */}
                <div className="w-1/5 bg-white border rounded-lg p-4 flex flex-col">
                    <h3 className="font-semibold mb-2 flex items-center"><Building className="w-4 h-4 mr-2" /> Corporates</h3>
                    <div className="overflow-auto flex-1 space-y-2">
                        {corporates.map(c => (
                            <div key={c.id}
                                onClick={() => setSelectedCorp(c.id)}
                                className={`p-2 rounded cursor-pointer ${selectedCorp === c.id ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-50'}`}>
                                {c.name}
                            </div>
                        ))}
                    </div>
                </div>

                {/* 2. Sites */}
                {selectedCorp && (
                    <div className="w-1/5 bg-white border rounded-lg p-4 flex flex-col animate-in fade-in slide-in-from-left-4">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="font-semibold flex items-center"><MapPin className="w-4 h-4 mr-2" /> Sites</h3>
                            <button onClick={() => handleAddClick('site')} className="text-blue-600 hover:bg-blue-50 rounded p-1"><Plus className="w-4 h-4" /></button>
                        </div>
                        <div className="overflow-auto flex-1 space-y-2">
                            {sites.map(s => (
                                <div key={s.id}
                                    onClick={() => setSelectedSite(s.id)}
                                    className={`p-2 rounded cursor-pointer border border-transparent ${selectedSite === s.id ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-50'}`}>
                                    <div className="flex justify-between items-start">
                                        <div className="font-medium">{s.name}</div>
                                        <ActionButtons type="site" item={s} />
                                    </div>
                                    <div className="text-xs text-gray-500">{s.location}</div>
                                </div>
                            ))}
                            {sites.length === 0 && <span className="text-sm text-gray-400 italic">No sites found</span>}
                        </div>
                    </div>
                )}

                {/* 3. Buildings */}
                {selectedSite && (
                    <div className="w-1/5 bg-white border rounded-lg p-4 flex flex-col animate-in fade-in slide-in-from-left-4">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="font-semibold flex items-center"><Building className="w-4 h-4 mr-2" /> Buildings</h3>
                            <button onClick={() => handleAddClick('building')} className="text-blue-600 hover:bg-blue-50 rounded p-1"><Plus className="w-4 h-4" /></button>
                        </div>
                        <div className="overflow-auto flex-1 space-y-2">
                            {buildings.map(b => (
                                <div key={b.id}
                                    onClick={() => setSelectedBuilding(b.id)}
                                    className={`p-2 rounded cursor-pointer border border-transparent ${selectedBuilding === b.id ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-50'}`}>
                                    <div className="flex justify-between items-center">
                                        {b.name}
                                        <ActionButtons type="building" item={b} />
                                    </div>
                                </div>
                            ))}
                            {buildings.length === 0 && <span className="text-sm text-gray-400 italic">No buildings</span>}
                        </div>
                    </div>
                )}

                {/* 4. Floors */}
                {selectedBuilding && (
                    <div className="w-1/5 bg-white border rounded-lg p-4 flex flex-col animate-in fade-in slide-in-from-left-4">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="font-semibold flex items-center"><ChevronRight className="w-4 h-4 mr-2" /> Floors</h3>
                            <button onClick={() => handleAddClick('floor')} className="text-blue-600 hover:bg-blue-50 rounded p-1"><Plus className="w-4 h-4" /></button>
                        </div>
                        <div className="overflow-auto flex-1 space-y-2">
                            {floors.map(f => (
                                <div key={f.id}
                                    onClick={() => setSelectedFloor(f.id)}
                                    className={`p-2 rounded cursor-pointer border border-transparent ${selectedFloor === f.id ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-50'}`}>
                                    <div className="flex justify-between items-center">
                                        {f.name}
                                        <ActionButtons type="floor" item={f} />
                                    </div>
                                </div>
                            ))}
                            {floors.length === 0 && <span className="text-sm text-gray-400 italic">No floors</span>}
                        </div>
                    </div>
                )}

                {/* 5. Units */}
                {selectedFloor && (
                    <div className="w-1/5 bg-white border rounded-lg p-4 flex flex-col animate-in fade-in slide-in-from-left-4">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="font-semibold flex items-center"><Home className="w-4 h-4 mr-2" /> Units</h3>
                            <button onClick={() => handleAddClick('unit')} className="text-blue-600 hover:bg-blue-50 rounded p-1"><Plus className="w-4 h-4" /></button>
                        </div>
                        <div className="overflow-auto flex-1 space-y-2">
                            {units.map(u => (
                                <div key={u.id} className="p-2 border rounded hover:shadow-sm bg-gray-50">
                                    <div className="font-medium flex justify-between">
                                        {u.name}
                                        <ActionButtons type="unit" item={u} />
                                    </div>
                                    <div className="flex justify-between items-center mt-1">
                                        <span className={`text-[10px] px-1 rounded ${u.status === 'Occupied' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}>{u.status}</span>
                                        <div className="text-xs text-gray-500">{u.type}</div>
                                    </div>
                                </div>
                            ))}
                            {units.length === 0 && <span className="text-sm text-gray-400 italic">No units</span>}
                        </div>
                    </div>
                )}
            </div>

            {/* Add/Edit Item Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-96 shadow-xl">
                        <h2 className="text-xl font-bold mb-4 capitalize">{modalMode} {modalType}</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Name</label>
                                <input
                                    className="w-full border rounded p-2"
                                    value={newItemName}
                                    onChange={e => setNewItemName(e.target.value)}
                                    placeholder={`Enter ${modalType} name`}
                                    autoFocus
                                />
                            </div>

                            {modalType === 'site' && (
                                <div>
                                    <label className="block text-sm font-medium mb-1">Location</label>
                                    <input
                                        className="w-full border rounded p-2"
                                        value={newItemLocation}
                                        onChange={e => setNewItemLocation(e.target.value)}
                                        placeholder="City, District"
                                    />
                                </div>
                            )}

                            {modalType === 'unit' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Type</label>
                                        <select className="w-full border rounded p-2" value={newItemType} onChange={e => setNewItemType(e.target.value)}>
                                            <option>Residential</option>
                                            <option>Commercial</option>
                                            <option>Retail</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Status</label>
                                        <select className="w-full border rounded p-2" value={newItemStatus} onChange={e => setNewItemStatus(e.target.value)}>
                                            <option>Vacant</option>
                                            <option>Occupied</option>
                                            <option>Under Maintenance</option>
                                        </select>
                                    </div>
                                </>
                            )}
                        </div>
                        <div className="flex justify-end mt-6 gap-2">
                            <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded">Cancel</button>
                            <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
                                {modalMode === 'create' ? 'Create' : 'Update'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PropertyManager;
