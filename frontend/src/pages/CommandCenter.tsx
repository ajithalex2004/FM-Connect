import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import MarkerClusterGroup from 'react-leaflet-cluster';
import api from '../api/axios';
import { Siren, Ambulance, CheckCircle, AlertTriangle, Clock, MapPin, Crosshair, Search, ChevronLeft, ChevronRight, Table as TableIcon, Map as MapIcon, MoreVertical, Sparkles, Copy, BadgeAlert, Activity, Timer, Calendar } from 'lucide-react';
import L from 'leaflet';

// Fix Leaflet Marker Icons
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});

interface Incident {
    id: number;
    title: string;
    description: string;
    status: string; // New, Dispatched, On Scene
    severity: string; // Code Red, Code Yellow
    location: string;
    patient_name?: string;
    patient_condition?: string;
    eta?: string;
    vehicle_location?: string; // "Lat,Long"
    assigned_vehicle_id?: string;
    assigned_vehicle_plate?: string;
    assigned_vehicle_model?: string;
    created_at?: string;
    dispatched_at?: string;
}

interface IncidentLog {
    id: number;
    status: string;
    message: string;
    created_at: string;
    changed_by: number;
}

interface DispatchCandidate {
    vehicle: {
        id: string;
        make: string;
        model: string;
        license_plate: string;
        status: string;
    };
    score: number;
    eta: string;
    distance: string;
}

const CommandCenter: React.FC = () => {
    const [incidents, setIncidents] = useState<Incident[]>([]);
    const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
    const [candidates, setCandidates] = useState<DispatchCandidate[]>([]);

    const [loadingCandidates, setLoadingCandidates] = useState(false);
    const [incidentLogs, setIncidentLogs] = useState<IncidentLog[]>([]);

    // KPI Helper
    const calculateDuration = (start?: string, end?: string) => {
        if (!start || !end) return "-";
        const diff = new Date(end).getTime() - new Date(start).getTime();
        const minutes = Math.floor(diff / 60000);
        return `${minutes} mins`;
    };

    // Create Incident Form State
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        severity: 'Medium',
        type: 'Medical',
        location: '', // GPS Coords
        address: '', // Text Address
        channel: 'Call Center',
        caller_name: '',
        caller_phone: '',
        country_code: '+971', // Default UAE
        caller_language: 'English',
        patient_count: 1,
        special_notes: '',
        patient_name: '',
        patient_age: 0,
        patient_gender: 'Male',
        patient_condition: ''
    });

    // 1. Fetch Incidents (Mock Polling)
    useEffect(() => {
        // In real app, use WebSockets
        const interval = setInterval(() => {
            fetchIncidents();
        }, 5000);
        fetchIncidents();
        return () => clearInterval(interval);
    }, []);

    const fetchIncidents = async () => {
        try {
            const res = await api.get('/aims/incidents');
            setIncidents(res.data);
        } catch (error) {
            console.error("Failed to fetch incidents", error);
        }
    };

    // 2. Fetch Dispatch Candidates when Incident Selected
    const handleSelectIncident = async (incident: Incident) => {
        setSelectedIncident(incident);
        if (incident.status === 'New') {
            setLoadingCandidates(true);
            try {
                const res = await api.get(`/aims/incidents/${incident.id}/candidates`);
                setCandidates(res.data);
            } catch (err) {
                console.error("Failed to load candidates", err);
            } finally {
                setLoadingCandidates(false);
            }
        } else {
            setCandidates([]); // Clear if already dispatched
            setLoadingCandidates(false);
            // Fetch Logs for KPIs
            try {
                const res = await api.get(`/aims/incidents/${incident.id}/logs`);
                setIncidentLogs(res.data || []);
            } catch (e) {
                console.error("Failed to fetch logs", e);
                setIncidentLogs([]);
            }
        }
    };

    // 3. Dispatch Action
    const handleDispatch = async (vehicleId: string) => {
        if (!selectedIncident) return;
        try {
            await api.post(`/aims/incidents/${selectedIncident.id}/assign`, {
                vehicle_id: vehicleId,
                crew_ids: "1,2" // Hardcoded active crew for MVP
            });
            alert("Unit Dispatched Successfully!");
            fetchIncidents(); // Refresh
            setSelectedIncident(null);
        } catch (err) {
            alert("Dispatch Failed");
        }
    };

    // 4. Mark On Scene
    const handleMarkOnScene = async () => {
        if (!selectedIncident) return;
        try {
            await api.put(`/aims/incidents/${selectedIncident.id}/status`, {
                status: 'On Scene'
            });
            alert("Status Updated: Unit On Scene");
            fetchIncidents();
            // Close panel or update local state
            setSelectedIncident(prev => prev ? ({ ...prev, status: 'On Scene' }) : null);
        } catch (err) {
            alert("Failed to update status");
        }
    };

    // --- SMART LOGIC FEATURES ---
    const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
    const [smartMatch, setSmartMatch] = useState<{ field: string, value: string } | null>(null);

    // Helper: Haversine Distance (in meters)
    const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371e3; // metres
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    };

    // 1. SMART: Duplicate Detection
    useEffect(() => {
        const checkDuplicates = () => {
            if (!formData.location) return;
            const [currentLat, currentLng] = formData.location.split(',').map(Number);
            if (!currentLat || !currentLng) return;

            const existing = incidents.find(inc => {
                if (inc.status === 'Closed') return false; // Ignore closed
                const [incLat, incLng] = inc.location.split(',').map(Number);
                if (!incLat || !incLng) return false;

                const dist = getDistance(currentLat, currentLng, incLat, incLng);
                return dist < 500; // Within 500 meters
            });

            if (existing) {
                setDuplicateWarning(`Possible Duplicate: #${existing.id} "${existing.title}" is ${existing.status} nearby (~500m).`);
            } else {
                setDuplicateWarning(null);
            }
        };

        const timer = setTimeout(checkDuplicates, 1000); // 1s debounce
        return () => clearTimeout(timer);
    }, [formData.location, incidents]);

    // 2. SMART: Auto-Priority & Classification
    useEffect(() => {
        const textToAnalyze = (formData.description + " " + formData.patient_condition + " " + formData.special_notes).toLowerCase();

        // Priority/Severity Logic
        if (textToAnalyze.includes('fire') || textToAnalyze.includes('explosion') || textToAnalyze.includes('unconscious') || textToAnalyze.includes('cardiac') || textToAnalyze.includes('trapped')) {
            if (formData.severity !== 'Critical') {
                setFormData(prev => ({ ...prev, severity: 'Critical' }));
                setSmartMatch({ field: 'Severity', value: 'Critical (Keywords Detected)' });
                setTimeout(() => setSmartMatch(null), 3000);
            }
        } else if (textToAnalyze.includes('accident') || textToAnalyze.includes('crash') || textToAnalyze.includes('blood')) {
            if (formData.severity !== 'High') {
                setFormData(prev => ({ ...prev, severity: 'High' }));
                setSmartMatch({ field: 'Severity', value: 'High (Keywords Detected)' });
                setTimeout(() => setSmartMatch(null), 3000);
            }
        }

        // Incident Type Logic
        if (textToAnalyze.includes('fire') && formData.type !== 'Fire assist') {
            setFormData(prev => ({ ...prev, type: 'Fire assist' }));
        } else if (textToAnalyze.includes('heart') || textToAnalyze.includes('chest pain')) {
            setFormData(prev => ({ ...prev, type: 'Cardiac' }));
        } else if (textToAnalyze.includes('accident') || textToAnalyze.includes('collision')) {
            setFormData(prev => ({ ...prev, type: 'Accident' }));
        }

    }, [formData.description, formData.patient_condition, formData.special_notes]);

    const [isPickingLocation, setIsPickingLocation] = useState(false);

    // Location Logic
    const handleCurrentLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(async pos => {
                const { latitude, longitude } = pos.coords;
                setFormData(prev => ({ ...prev, location: `${latitude},${longitude}` }));

                // Reverse Geocode
                try {
                    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
                    const data = await res.json();
                    if (data && data.display_name) {
                        setFormData(prev => ({ ...prev, address: data.display_name }));
                    }
                } catch (e) {/* ignore */ }

            }, err => alert("Location access denied or unavailable"));
        }
    };

    const handlePOISearch = async () => {
        // Search using Address field if available, else Location field (legacy)
        const query = formData.address || formData.location;
        if (!query) return;

        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`);
            const data = await res.json();
            if (data && data.length > 0) {
                const { lat, lon, display_name } = data[0];
                setFormData(prev => ({
                    ...prev,
                    location: `${lat},${lon}`,
                    address: display_name
                }));
            } else {
                alert("Place not found");
            }
        } catch (e) {
            alert("Search failed");
        }
    };

    // Map Click Handler
    // Map Click & Right Click Handler
    const MapClickHandler = () => {
        useMapEvents({
            click(e) {
                if (isPickingLocation) {
                    const lat = e.latlng.lat;
                    const lng = e.latlng.lng;

                    // Update Location
                    setFormData(prev => ({ ...prev, location: `${lat},${lng}` }));

                    // Try Reverse Geocode
                    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
                        .then(res => res.json())
                        .then(data => {
                            if (data && data.display_name) {
                                setFormData(prev => ({ ...prev, address: data.display_name }));
                            }
                        })
                        .catch(() => { });

                    setIsPickingLocation(false);
                    setShowCreateForm(true); // Re-open form
                }
            },
            contextmenu(e) {
                // Right Click to Report Incident Here
                const lat = e.latlng.lat;
                const lng = e.latlng.lng;

                // Set location and open form
                setFormData(prev => ({ ...prev, location: `${lat},${lng}`, address: 'Fetching address...' }));

                // Reverse Geocode
                fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
                    .then(res => res.json())
                    .then(data => {
                        if (data && data.display_name) {
                            setFormData(prev => ({ ...prev, address: data.display_name }));
                        } else {
                            setFormData(prev => ({ ...prev, address: '' }));
                        }
                    })
                    .catch(() => setFormData(prev => ({ ...prev, address: '' })));

                setShowCreateForm(true);
            }
        });
        return null;
    };

    // 4. Create Incident
    const handleCreateIncident = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            // Auto-generate Title and Description from structured fields
            // Auto-generate Title and Description from structured fields
            const generatedTitle = `${formData.type} Incident - ${formData.severity}`;
            const generatedDesc = `Address: ${formData.address}. Caller: ${formData.caller_name} (${formData.country_code} ${formData.caller_phone}). Condition: ${formData.patient_condition}. Notes: ${formData.special_notes}`;

            const payload = {
                ...formData,
                title: generatedTitle,
                description: generatedDesc
            };

            await api.post('/aims/incidents', payload);
            setShowCreateForm(false);
            fetchIncidents();
        } catch (err) {
            alert("Failed to report incident");
        }
    };

    // Sidebar Toggle
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [viewMode, setViewMode] = useState<'map' | 'list'>('map');

    // Filter State
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState({
        status: 'All',
        severity: 'All'
    });

    const filteredIncidents = incidents.filter(inc => {
        if (filters.status !== 'All' && inc.status !== filters.status) return false;
        if (filters.severity !== 'All' && inc.severity !== filters.severity) return false;
        return true;
    });

    const [openMenuId, setOpenMenuId] = useState<number | null>(null);

    return (
        <div className="flex h-screen bg-gray-900 text-white overflow-hidden">
            {/* LEFT SIDEBAR: Incident List */}
            <div className={`${isSidebarOpen ? 'w-1/4 p-4 opacity-100' : 'w-0 p-0 opacity-0 overflow-hidden'} bg-gray-800 border-r border-gray-700 flex flex-col transition-all duration-300 ease-in-out`}>
                <div className="flex justify-between items-center mb-6 min-w-[250px]">
                    <h1 className="text-xl font-bold flex items-center gap-2">
                        <Siren className="text-red-500 animate-pulse" />
                        Command & Control Centre
                    </h1>
                </div>

                {/* View Toggles & Report Button */}
                <div className="flex gap-2 mb-4 bg-gray-700 p-1 rounded min-w-[250px]">
                    <button
                        onClick={() => setViewMode('map')}
                        className={`flex-1 flex items-center justify-center gap-2 py-1.5 rounded text-sm font-bold transition-colors ${viewMode === 'map' ? 'bg-gray-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                    >
                        <MapIcon size={16} /> Map
                    </button>
                    <button
                        onClick={() => setViewMode('list')}
                        className={`flex-1 flex items-center justify-center gap-2 py-1.5 rounded text-sm font-bold transition-colors ${viewMode === 'list' ? 'bg-gray-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                    >
                        <TableIcon size={16} /> List
                    </button>
                </div>

                <button
                    onClick={() => setShowCreateForm(true)}
                    className="w-full bg-red-600 hover:bg-red-700 py-2 rounded text-sm font-bold mb-4 min-w-[250px]"
                >
                    + Report New Incident
                </button>

                <div className="flex-1 overflow-y-auto space-y-3 min-w-[250px]">
                    {incidents.map(inc => (
                        <div
                            key={inc.id}
                            onClick={() => handleSelectIncident(inc)}
                            className={`p-4 rounded-lg cursor-pointer border-l-4 transition-all ${selectedIncident?.id === inc.id ? 'bg-gray-700 border-blue-500' : 'bg-gray-800 border-transparent hover:bg-gray-700'
                                } ${inc.severity === 'Code Red' ? 'border-l-red-500' :
                                    inc.severity === 'Code Yellow' ? 'border-l-yellow-500' : 'border-l-green-500'
                                }`}
                        >
                            <div className="flex justify-between items-start mb-2">
                                <span className={`text-xs font-bold px-2 py-0.5 rounded ${inc.status === 'New' ? 'bg-red-900 text-red-200' :
                                    inc.status === 'Dispatched' ? 'bg-blue-900 text-blue-200' : 'bg-green-900 text-green-200'
                                    }`}>
                                    {inc.status.toUpperCase()}
                                </span>
                                <span className="text-xs text-gray-400">
                                    {inc.id}
                                </span>
                            </div>
                            <h3 className="font-bold text-lg mb-1">{inc.title}</h3>
                            <p className="text-sm text-gray-400 truncate">{inc.description}</p>
                            {inc.patient_condition && (
                                <div className="mt-2 flex items-center gap-1 text-xs text-yellow-500">
                                    <AlertTriangle size={12} />
                                    {inc.patient_condition}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* CENTER: Content Area (Map or List) */}
            <div className="flex-1 relative z-0 flex flex-col bg-gray-900">
                {/* Sidebar Toggle Button (Only on Map for now, or always?) Always valid */}
                <button
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="absolute top-4 left-16 z-[5000] bg-gray-800 p-2 rounded shadow-lg hover:bg-gray-700 text-white border border-gray-600"
                    title={isSidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
                >
                    {isSidebarOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
                </button>

                {viewMode === 'map' ? (
                    <MapContainer center={[25.2048, 55.2708]} zoom={11} className="h-full w-full">
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://cartodb-basemaps-{s}.global.ssl.fastly.net/dark_all/{z}/{x}/{y}.png"
                        />
                        <MapClickHandler />
                        {showCreateForm && isMinimized && (
                            <div className="absolute bottom-6 right-6 z-[1000]">
                                <button
                                    onClick={() => setIsMinimized(false)}
                                    className="bg-red-600 hover:bg-red-700 text-white p-3 rounded-full shadow-lg flex items-center gap-2 animate-bounce"
                                >
                                    <Siren size={20} />
                                    <span className="font-bold text-sm">Finish Report</span>
                                </button>
                            </div>
                        )}
                        <MarkerClusterGroup chunkedLoading>
                            {incidents.map(inc => {
                                const [lat, lng] = inc.location.split(',').map(Number);
                                if (!lat || !lng) return null;
                                return (
                                    <Marker key={inc.id} position={[lat, lng]}>
                                        <Popup>
                                            <div className="text-black min-w-[200px]">
                                                <h3 className="font-bold text-lg mb-1">{inc.title}</h3>
                                                <div className="text-sm space-y-1">
                                                    <p><span className="font-semibold">Status:</span>
                                                        <span className={`ml-1 px-2 py-0.5 rounded-full text-xs font-bold ${inc.status === 'New' || inc.status === 'Incident Created' ? 'bg-red-500/20 text-red-500' :
                                                            inc.status === 'Assigned' ? 'bg-indigo-500/20 text-indigo-400' :
                                                                inc.status === 'En-route' ? 'bg-blue-500/20 text-blue-400' :
                                                                    inc.status === 'On-Scene' ? 'bg-yellow-500/20 text-yellow-500' :
                                                                        inc.status === 'Depart Scene' || inc.status === 'At Destination' ? 'bg-purple-500/20 text-purple-400' :
                                                                            inc.status === 'Handover Complete' ? 'bg-teal-500/20 text-teal-400' :
                                                                                'bg-green-500/20 text-green-400'
                                                            }`}>
                                                            {inc.status}
                                                        </span>
                                                    </p>
                                                    <p><span className="font-semibold">Type:</span> {inc.type}</p>
                                                    <p><span className="font-semibold">Severity:</span> {inc.severity}</p>
                                                    <p className="text-gray-600">{inc.description}</p>
                                                    {inc.patient_condition && (
                                                        <p className="bg-yellow-100 p-1 rounded text-xs mt-1">
                                                            <span className="font-bold text-yellow-700">Condition:</span> {inc.patient_condition}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </Popup>
                                    </Marker>
                                )
                            })}
                        </MarkerClusterGroup>
                    </MapContainer>
                ) : (
                    // LIST VIEW (Table)
                    <div className="p-8 h-full overflow-y-auto">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold">Incident Log</h2>
                            <div className="flex gap-2 relative">
                                <button className="bg-gray-800 border border-gray-700 px-4 py-2 rounded text-sm hover:bg-gray-700">Export CSV</button>
                                <button
                                    onClick={() => setShowFilters(!showFilters)}
                                    className={`border border-gray-700 px-4 py-2 rounded text-sm hover:bg-gray-700 ${showFilters ? 'bg-blue-600 border-blue-600' : 'bg-gray-800'}`}
                                >
                                    Filter
                                </button>
                                {showFilters && (
                                    <div className="absolute top-12 right-0 bg-gray-800 border border-gray-700 p-4 rounded shadow-xl z-50 w-64 flex flex-col gap-3">
                                        <div>
                                            <label className="text-xs text-gray-400 font-bold block mb-1">Status</label>
                                            <select
                                                className="w-full bg-gray-900 border border-gray-700 rounded p-2 text-sm"
                                                value={filters.status}
                                                onChange={e => setFilters({ ...filters, status: e.target.value })}
                                            >
                                                <option value="All">All Statuses</option>
                                                <option value="New">New Incident</option>
                                                <option value="Assigned & Dispatched">Assigned & Dispatched</option>
                                                <option value="En Route">En Route</option>
                                                <option value="On Scene">On Scene</option>
                                                <option value="Cleared & Moving to Destination">Cleared & Moving to Destination</option>
                                                <option value="Task Completed - Closed">Task Completed - Closed</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-xs text-gray-400 font-bold block mb-1">Severity</label>
                                            <select
                                                className="w-full bg-gray-900 border border-gray-700 rounded p-2 text-sm"
                                                value={filters.severity}
                                                onChange={e => setFilters({ ...filters, severity: e.target.value })}
                                            >
                                                <option value="All">All Levels</option>
                                                <option value="Critical">Critical</option>
                                                <option value="High">High</option>
                                                <option value="Medium">Medium</option>
                                                <option value="Low">Low</option>
                                            </select>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="bg-gray-800 rounded-lg shadow border border-gray-700 overflow-hidden">
                            <table className="w-full text-left">
                                <thead className="bg-gray-700 text-gray-300 text-xs uppercase font-bold">
                                    <tr>
                                        <th className="p-4">ID</th>
                                        <th className="p-4">Time</th>
                                        <th className="p-4">Type</th>
                                        <th className="p-4">Severity</th>
                                        <th className="p-4">Location</th>
                                        <th className="p-4">Caller</th>
                                        <th className="p-4">Condition</th>
                                        <th className="p-4">Assigned Unit</th>
                                        <th className="p-4 text-center">Status</th>
                                        <th className="p-4 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-700">
                                    {incidents.map(inc => (
                                        <tr key={inc.id} className="hover:bg-gray-750 transition-colors">
                                            <td className="p-4 font-mono text-sm text-gray-400">#{inc.id}</td>
                                            <td className="p-4 text-sm text-gray-400">Now</td>
                                            <td className="p-4 font-bold">{inc.type}</td>
                                            <td className="p-4">
                                                <span className={`px-2 py-1 rounded text-xs font-bold ${inc.severity === 'Critical' || inc.severity === 'Code Red' ? 'bg-red-900 text-red-200' :
                                                    inc.severity === 'High' ? 'bg-orange-900 text-orange-200' : 'bg-gray-700 text-gray-300'
                                                    }`}>{inc.severity}</span>
                                            </td>
                                            <td className="p-4 text-sm text-gray-400 truncate max-w-[200px]" title={inc.location}>{inc.location}</td>
                                            <td className="p-4 text-sm">{inc.caller_name || 'Anonymous'}</td>
                                            <td className="p-4 text-sm text-yellow-500">{inc.patient_condition || '-'}</td>
                                            <td className="p-4 text-sm font-mono">
                                                {inc.assigned_vehicle_id ? (
                                                    <span className="text-blue-400">{inc.assigned_vehicle_id}</span>
                                                ) : <span className="text-gray-600">-</span>}
                                            </td>
                                            <td className="p-4 text-center">
                                                <span className={`px-2 py-1 rounded-full text-xs font-bold whitespace-nowrap ${inc.status === 'New' ? 'bg-red-500/20 text-red-400' :
                                                    inc.status === 'Assigned & Dispatched' ? 'bg-indigo-500/20 text-indigo-400' :
                                                        inc.status === 'En Route' ? 'bg-blue-500/20 text-blue-400' :
                                                            inc.status === 'On Scene' ? 'bg-yellow-500/20 text-yellow-400' :
                                                                inc.status === 'Cleared & Moving to Destination' ? 'bg-purple-500/20 text-purple-400' :
                                                                    'bg-green-500/20 text-green-400'
                                                    }`}>{inc.status === 'New' ? 'New Incident' : inc.status}</span>
                                            </td>
                                            <td className="p-4 text-right relative">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === inc.id ? null : inc.id); }}
                                                    className={`p-2 rounded-full hover:bg-gray-600 transition-colors ${openMenuId === inc.id ? 'bg-gray-600 text-white' : 'text-gray-400'}`}
                                                >
                                                    <MoreVertical size={18} />
                                                </button>

                                                {openMenuId === inc.id && (
                                                    <div className="absolute right-8 top-8 bg-gray-800 border border-gray-600 rounded-lg shadow-2xl z-[50] w-64 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setViewMode('map'); handleSelectIncident(inc); setOpenMenuId(null); }}
                                                            className="text-left px-4 py-3 hover:bg-gray-700 text-sm flex items-center gap-3 border-b border-gray-700"
                                                        >
                                                            <MapIcon size={16} className="text-gray-400" />
                                                            View On Map
                                                        </button>

                                                        {inc.status === 'New' && (
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); setViewMode('map'); handleSelectIncident(inc); setOpenMenuId(null); }}
                                                                className="text-left px-4 py-3 hover:bg-gray-700 text-sm flex items-center gap-3 text-blue-400 font-bold"
                                                            >
                                                                <CheckCircle size={16} />
                                                                Assign & Dispatch
                                                            </button>
                                                        )}

                                                        {inc.status === 'Assigned & Dispatched' && (
                                                            <button
                                                                onClick={async (e) => {
                                                                    e.stopPropagation();
                                                                    try { await api.put(`/aims/incidents/${inc.id}/status`, { status: 'En Route' }); alert("Status Updated: En Route"); fetchIncidents(); } catch (e) { alert("Failed"); }
                                                                    setOpenMenuId(null);
                                                                }}
                                                                className="text-left px-4 py-3 hover:bg-gray-700 text-sm flex items-center gap-3 text-blue-400 font-bold"
                                                            >
                                                                <Clock size={16} />
                                                                Update: En Route
                                                            </button>
                                                        )}

                                                        {inc.status === 'En Route' && (
                                                            <button
                                                                onClick={async (e) => {
                                                                    e.stopPropagation();
                                                                    try { await api.put(`/aims/incidents/${inc.id}/status`, { status: 'On Scene' }); alert("Status Updated: On Scene"); fetchIncidents(); } catch (e) { alert("Failed"); }
                                                                    setOpenMenuId(null);
                                                                }}
                                                                className="text-left px-4 py-3 hover:bg-gray-700 text-sm flex items-center gap-3 text-yellow-400 font-bold"
                                                            >
                                                                <MapPin size={16} />
                                                                Update: On Scene
                                                            </button>
                                                        )}

                                                        {inc.status === 'On Scene' && (
                                                            <button
                                                                onClick={async (e) => {
                                                                    e.stopPropagation();
                                                                    try { await api.put(`/aims/incidents/${inc.id}/status`, { status: 'Cleared & Moving to Destination' }); alert("Status Updated"); fetchIncidents(); } catch (e) { alert("Failed"); }
                                                                    setOpenMenuId(null);
                                                                }}
                                                                className="text-left px-4 py-3 hover:bg-gray-700 text-sm flex items-center gap-3 text-purple-400 font-bold"
                                                            >
                                                                <Ambulance size={16} />
                                                                Update: Cleared & Moving
                                                            </button>
                                                        )}

                                                        {inc.status === 'Cleared & Moving to Destination' && (
                                                            <button
                                                                onClick={async (e) => {
                                                                    e.stopPropagation();
                                                                    try { await api.put(`/aims/incidents/${inc.id}/status`, { status: 'Task Completed - Closed' }); alert("Incident Closed"); fetchIncidents(); } catch (e) { alert("Failed"); }
                                                                    setOpenMenuId(null);
                                                                }}
                                                                className="text-left px-4 py-3 hover:bg-gray-700 text-sm flex items-center gap-3 text-teal-400 font-bold"
                                                            >
                                                                <CheckCircle size={16} />
                                                                Close Case
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {incidents.length === 0 && (
                                <div className="p-8 text-center text-gray-500">No incidents found.</div>
                            )}
                        </div>
                    </div>
                )}

                {/* ... Modal and Sidebar remain ... */}

                {/* CREATE INCIDENT MODAL (Overlay) */}
                {showCreateForm && !isMinimized && (
                    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-[1000]">
                        <div className="bg-gray-800 p-6 rounded-lg w-full max-w-2xl text-white border border-gray-700 relative">
                            {/* Header Buttons */}
                            <div className="absolute top-4 right-4 flex gap-2">
                                <button
                                    onClick={() => setIsMinimized(true)}
                                    className="text-gray-400 hover:text-white"
                                    title="Minimize"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                                </button>
                                <button
                                    onClick={() => setShowCreateForm(false)}
                                    className="text-gray-400 hover:text-white"
                                    title="Close"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                                </button>
                            </div>


                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                Report New Incident
                                <span className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded-full flex items-center gap-1 font-normal">
                                    <Sparkles size={12} /> AI Assisted
                                </span>
                            </h2>

                            {/* SMART ALERTS */}
                            {duplicateWarning && (
                                <div className="mb-4 bg-yellow-900/50 border border-yellow-600 p-3 rounded flex items-center gap-3 text-yellow-200 animate-in fade-in slide-in-from-top-2">
                                    <Copy size={20} />
                                    <div className="text-sm">
                                        <div className="font-bold">Duplicate Detection Alert</div>
                                        {duplicateWarning}
                                    </div>
                                </div>
                            )}

                            {smartMatch && (
                                <div className="absolute top-16 right-6 bg-purple-600 text-white text-xs px-3 py-1 rounded-full shadow-lg flex items-center gap-1 animate-bounce z-[1001]">
                                    <Sparkles size={12} />
                                    Stats Auto-Updated: {smartMatch.value}
                                </div>
                            )}

                            <form onSubmit={handleCreateIncident} className="space-y-3">

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 mb-1">Incident Type</label>
                                        <select className="w-full bg-gray-700 p-2 rounded" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
                                            <option value="Medical">Medical</option>
                                            <option value="Trauma">Trauma</option>
                                            <option value="Accident">Accident</option>
                                            <option value="Cardiac">Cardiac</option>
                                            <option value="Fire assist">Fire assist</option>
                                            <option value="Disaster">Disaster</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 mb-1">Severity Level</label>
                                        <select className="w-full bg-gray-700 p-2 rounded" value={formData.severity} onChange={e => setFormData({ ...formData, severity: e.target.value })}>
                                            <option value="Critical">Critical</option>
                                            <option value="High">High</option>
                                            <option value="Medium">Medium</option>
                                            <option value="Low">Low</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 mb-1">Incident Location</label>
                                        <div className="relative mb-2">
                                            <input
                                                className="w-full bg-gray-700 p-2 rounded text-sm pr-8"
                                                placeholder="Address / POI Search"
                                                value={formData.address}
                                                onChange={e => setFormData({ ...formData, address: e.target.value })}
                                            />
                                            {formData.address && (
                                                <button
                                                    type="button"
                                                    onClick={() => setFormData({ ...formData, address: '' })}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                                                    title="Clear Address"
                                                >
                                                    ✕
                                                </button>
                                            )}
                                        </div>

                                        <div className="flex gap-1">
                                            <input readOnly className="flex-1 bg-gray-800 p-2 rounded text-xs text-gray-400" placeholder="GPS Coords (Auto)" value={formData.location} />
                                            <button type="button" onClick={handlePOISearch} className="bg-blue-600 p-2 rounded hover:bg-blue-500" title="Search by Address">
                                                <Search size={14} />
                                            </button>
                                            <button type="button" onClick={handleCurrentLocation} className="bg-green-600 p-2 rounded hover:bg-green-500" title="Current Location">
                                                <Crosshair size={14} />
                                            </button>
                                            <button type="button" onClick={() => { setIsPickingLocation(true); setShowCreateForm(false); }} className="bg-yellow-600 p-2 rounded hover:bg-yellow-500" title="Pick on Map">
                                                <MapPin size={14} />
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 mb-1">Channel</label>
                                        <select className="w-full bg-gray-700 p-2 rounded" value={formData.channel} onChange={e => setFormData({ ...formData, channel: e.target.value })}>
                                            <option value="Call Center">Call Center (Emergency)</option>
                                            <option value="Mobile App">Mobile App</option>
                                            <option value="IoT">IoT / Panic Button</option>
                                            <option value="System">Third-party System</option>
                                        </select>
                                    </div>
                                </div>

                                <h3 className="text-sm font-bold text-red-500 mt-2 border-b border-gray-700 pb-1">Caller Details</h3>
                                <div className="grid grid-cols-3 gap-2">
                                    <div>
                                        <label className="block text-xs text-gray-400 mb-1">Name</label>
                                        <input className="w-full bg-gray-700 p-2 rounded" placeholder="Caller Name" value={formData.caller_name} onChange={e => setFormData({ ...formData, caller_name: e.target.value })} />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-gray-400 mb-1">Phone</label>
                                        <div className="flex gap-1">
                                            <select className="w-16 bg-gray-700 p-2 rounded text-xs" value={formData.country_code} onChange={e => setFormData({ ...formData, country_code: e.target.value })}>
                                                <option value="+971">+971 (UAE)</option>
                                                <option value="+966">+966 (KSA)</option>
                                                <option value="+1">+1 (US)</option>
                                                <option value="+44">+44 (UK)</option>
                                                <option value="+91">+91 (IN)</option>
                                            </select>
                                            <input className="flex-1 bg-gray-700 p-2 rounded" placeholder="50xxxxxxx" value={formData.caller_phone} onChange={e => setFormData({ ...formData, caller_phone: e.target.value })} />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs text-gray-400 mb-1">Language</label>
                                        <select className="w-full bg-gray-700 p-2 rounded" value={formData.caller_language} onChange={e => setFormData({ ...formData, caller_language: e.target.value })}>
                                            <option value="English">English</option>
                                            <option value="Arabic">Arabic</option>
                                            <option value="Hindi">Hindi</option>
                                            <option value="Urdu">Urdu</option>
                                        </select>
                                    </div>
                                </div>

                                <h3 className="text-sm font-bold text-red-500 mt-2 border-b border-gray-700 pb-1">Affected Count & Status</h3>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-xs text-gray-400 mb-1">Count</label>
                                        <input className="w-full bg-gray-700 p-2 rounded" type="number" placeholder="Number of people" value={formData.patient_count} onChange={e => setFormData({ ...formData, patient_count: parseInt(e.target.value) })} />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-gray-400 mb-1">Name / Lead</label>
                                        <input className="w-full bg-gray-700 p-2 rounded" placeholder="Name (Optional)" value={formData.patient_name} onChange={e => setFormData({ ...formData, patient_name: e.target.value })} />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 mb-1">Condition / Impact</label>
                                    <input className="w-full bg-gray-700 p-2 rounded" placeholder="e.g. Unconscious, Fire Spreading, Trapped..." value={formData.patient_condition} onChange={e => setFormData({ ...formData, patient_condition: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 mb-1">Special Notes</label>
                                    <textarea className="w-full bg-gray-700 p-2 rounded" placeholder="Hazmat, Child, Pregnant, Violence..." value={formData.special_notes} onChange={e => setFormData({ ...formData, special_notes: e.target.value })} />
                                </div>

                                <div className="flex gap-2 mt-4">
                                    <button type="button" onClick={() => setShowCreateForm(false)} className="flex-1 bg-gray-600 p-2 rounded">Cancel</button>
                                    <button type="submit" className="flex-1 bg-red-600 p-2 rounded font-bold">Report Now</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}


                {/* RIGHT SIDEBAR: Dispatch Panel (Conditional) */}
                {
                    selectedIncident && (
                        <div className="w-96 bg-gray-800 border-l border-gray-700 p-4 flex flex-col shadow-2xl z-10 transition-all duration-300">
                            <div className="flex justify-between items-start mb-4">
                                <h2 className="text-xl font-bold flex items-center gap-2">
                                    {selectedIncident.status === 'New' ? 'Dispatch Unit' : 'Mission Control'}
                                </h2>
                                <button onClick={() => setSelectedIncident(null)} className="text-gray-400 hover:text-white">✕</button>
                            </div>

                            {/* --- KPI DASHBOARD (For Active/Closed Incidents) --- */}
                            {selectedIncident.status !== 'New' && (
                                <div className="space-y-6 overflow-y-auto">
                                    {/* Status Timeline Header */}
                                    <div className="bg-gray-700/50 p-4 rounded-lg border border-gray-600">
                                        <div className="text-sm text-gray-400 mb-1">Current Status</div>
                                        <div className="text-2xl font-bold text-blue-400">{selectedIncident.status}</div>
                                        <div className="text-xs text-gray-400 mt-2 flex items-center gap-2">
                                            <Clock size={12} />
                                            Last Update: {incidentLogs.length > 0 ? new Date(incidentLogs[incidentLogs.length - 1].created_at).toLocaleTimeString() : '-'}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="bg-gray-900 p-3 rounded-lg border border-gray-700">
                                            <div className="flex items-center gap-2 text-gray-400 text-xs font-bold mb-1">
                                                <Activity size={14} className="text-blue-500" /> Dispatch KPI
                                            </div>
                                            <div className="text-lg font-mono font-bold">
                                                {calculateDuration(selectedIncident.created_at, selectedIncident.dispatched_at)}
                                            </div>
                                            <div className="text-[10px] text-gray-500">Created → Dispatched</div>
                                        </div>
                                        <div className="bg-gray-900 p-3 rounded-lg border border-gray-700">
                                            <div className="flex items-center gap-2 text-gray-400 text-xs font-bold mb-1">
                                                <Ambulance size={14} className="text-yellow-500" /> Response KPI
                                            </div>
                                            <div className="text-lg font-mono font-bold">
                                                {calculateDuration(
                                                    selectedIncident.dispatched_at,
                                                    incidentLogs.find(l => l.status === 'On Scene' || l.status === 'On-Scene')?.created_at
                                                )}
                                            </div>
                                            <div className="text-[10px] text-gray-500">Dispatched → On Scene</div>
                                        </div>
                                        <div className="bg-gray-900 p-3 rounded-lg border border-gray-700">
                                            <div className="flex items-center gap-2 text-gray-400 text-xs font-bold mb-1">
                                                <Timer size={14} className="text-orange-500" /> Clearance KPI
                                            </div>
                                            <div className="text-lg font-mono font-bold">
                                                {calculateDuration(
                                                    incidentLogs.find(l => l.status === 'On Scene' || l.status === 'On-Scene')?.created_at,
                                                    incidentLogs.find(l => l.status === 'Cleared & Moving to Destination')?.created_at
                                                )}
                                            </div>
                                            <div className="text-[10px] text-gray-500">Scene → Cleared</div>
                                        </div>
                                        <div className="bg-gray-900 p-3 rounded-lg border border-gray-700">
                                            <div className="flex items-center gap-2 text-gray-400 text-xs font-bold mb-1">
                                                <CheckCircle size={14} className="text-green-500" /> Completion KPI
                                            </div>
                                            <div className="text-lg font-mono font-bold">
                                                {calculateDuration(
                                                    incidentLogs.find(l => l.status === 'Cleared & Moving to Destination')?.created_at,
                                                    incidentLogs.find(l => l.status === 'Closed' || l.status === 'Task Completed - Closed')?.created_at
                                                )}
                                            </div>
                                            <div className="text-[10px] text-gray-500">Cleared → Completed</div>
                                        </div>
                                    </div>

                                    {/* TIMELINE List */}
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wider">Mission Timeline</h3>
                                        <div className="space-y-4 border-l-2 border-gray-700 ml-2 pl-4 relative">
                                            {/* Created Node */}
                                            <div className="relative">
                                                <div className="absolute -left-[21px] top-1 w-3 h-3 bg-red-500 rounded-full border-2 border-gray-900"></div>
                                                <div className="text-xs text-gray-500">{selectedIncident.created_at ? new Date(selectedIncident.created_at).toLocaleTimeString() : '-'}</div>
                                                <div className="font-bold text-sm text-gray-200">Incident Reported</div>
                                            </div>

                                            {incidentLogs.map((log, idx) => (
                                                <div key={idx} className="relative animate-in fade-in slide-in-from-left-2" style={{ animationDelay: `${idx * 100}ms` }}>
                                                    <div className={`absolute -left-[21px] top-1 w-3 h-3 rounded-full border-2 border-gray-900 ${log.status.includes('Dispatched') ? 'bg-blue-500' :
                                                        log.status.includes('On') ? 'bg-yellow-500' :
                                                            log.status === 'Closed' ? 'bg-green-500' : 'bg-gray-500'
                                                        }`}></div>
                                                    <div className="text-xs text-gray-500">{new Date(log.created_at).toLocaleTimeString()}</div>
                                                    <div className="font-bold text-sm text-gray-200">{log.status}</div>
                                                    <div className="text-xs text-gray-400 italic">{log.message}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                </div>
                            )}


                            {/* Dispatch Panel: NEW Incident */}
                            {selectedIncident.status === 'New' && (
                                <div className="flex flex-col h-full">
                                    <h3 className="font-bold mb-2 text-gray-300 border-b border-gray-700 pb-2">Incident Details</h3>
                                    <Ambulance className="text-blue-400" />
                                    Dispatch Resources


                                    <div className="bg-gray-700 p-3 rounded mb-4">
                                        <h3 className="font-bold text-red-400">Incident Details</h3>
                                        <p className="text-sm">Priority: {selectedIncident.severity}</p>
                                        <p className="text-sm">Condition: {selectedIncident.patient_condition}</p>
                                    </div>

                                    <h3 className="font-bold text-gray-400 mb-2">Recommended Units (AI Match)</h3>

                                    {loadingCandidates ? <p>Calculating best routes...</p> : (
                                        <div className="space-y-2 flex-1 overflow-y-auto">
                                            {candidates.length === 0 ? (
                                                <p className="text-red-400 text-sm">No available units found!</p>
                                            ) : (
                                                candidates.map((cand, idx) => (
                                                    <div key={cand.vehicle.id} className="bg-gray-700 p-3 rounded hover:bg-gray-600 transition-colors">
                                                        <div className="flex justify-between items-center mb-1">
                                                            <span className="font-bold text-blue-300">{cand.vehicle.id}</span>
                                                            <span className="text-xs bg-blue-900 px-2 rounded">{cand.score}% Match</span>
                                                        </div>
                                                        <p className="text-xs text-gray-300">{cand.vehicle.make} {cand.vehicle.model}</p>
                                                        <div className="flex gap-3 text-xs text-gray-400 mt-2">
                                                            <span className="flex items-center gap-1"><Clock size={10} /> {cand.eta}</span>
                                                            <span>{cand.distance} away</span>
                                                        </div>
                                                        <button
                                                            onClick={() => handleDispatch(cand.vehicle.id)}
                                                            className="w-full mt-3 bg-blue-600 hover:bg-blue-700 py-1.5 rounded text-sm font-bold flex items-center justify-center gap-2"
                                                        >
                                                            <CheckCircle size={14} /> Assign Unit
                                                        </button>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    )}
                                </div>
                            )
                            }

                            {/* Mission Panel: DISPATCHED Incident */}
                            {
                                selectedIncident && selectedIncident.status === 'Dispatched' && (
                                    <div className="w-96 bg-gray-800 border-l border-gray-700 p-4 flex flex-col shadow-2xl z-10">
                                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-green-400">
                                            <Siren className="animate-pulse" />
                                            Mission Active
                                        </h2>

                                        <div className="bg-gray-700 p-4 rounded mb-4 border border-blue-500">
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <h3 className="text-2xl font-bold text-white">{selectedIncident.assigned_vehicle_id || 'N/A'}</h3>
                                                    <p className="text-gray-400 text-sm">{selectedIncident.assigned_vehicle_model}</p>
                                                </div>
                                                <div className="bg-white text-black font-mono font-bold px-2 py-1 rounded border-2 border-black">
                                                    {selectedIncident.assigned_vehicle_plate || '---'}
                                                </div>
                                            </div>
                                            <div className="h-px bg-gray-600 my-3"></div>
                                            <div className="space-y-2">
                                                <p className="text-sm flex justify-between">
                                                    <span className="text-gray-400">Status:</span>
                                                    <span className="font-bold text-blue-400">En Route</span>
                                                </p>
                                                <p className="text-sm flex justify-between">
                                                    <span className="text-gray-400">Driver (Crew):</span>
                                                    <span className="font-bold">Ahmed Al Mansouri (Lead)</span>
                                                </p>
                                                <p className="text-sm flex justify-between">
                                                    <span className="text-gray-400">ETA:</span>
                                                    <span className="font-bold text-green-400">4 mins</span>
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            onClick={handleMarkOnScene}
                                            className="w-full bg-green-600 hover:bg-green-700 py-3 rounded font-bold shadow-lg mb-2"
                                        >
                                            Mark On Scene
                                        </button>
                                        <button className="w-full bg-gray-700 hover:bg-gray-600 py-2 rounded text-sm text-gray-300">
                                            View Live Telemetry
                                        </button>
                                    </div>
                                )
                            }
                        </div >
                    )}
            </div>
        </div>
    );
};

export default CommandCenter;
