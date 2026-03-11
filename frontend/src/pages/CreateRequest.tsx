import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { MapPin, Camera, Map as MapIcon, Crosshair, AlertCircle } from 'lucide-react';
import MapSelector from '../components/MapSelector';
import axios from 'axios';


// --- Helper Component for Multi-Select ---
interface MultiSelectProps {
    label: string;
    options: { id: number | string; name: string }[];
    selected: string[];
    onChange: (selected: string[]) => void;
    placeholder?: string;
    disabled?: boolean;
}

const MultiSelect: React.FC<MultiSelectProps> = ({ label, options, selected, onChange, placeholder, disabled }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = React.useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const toggleOption = (option: string) => {
        if (selected.includes(option)) {
            onChange(selected.filter(item => item !== option));
        } else {
            onChange([...selected, option]);
        }
    };

    const removeOption = (e: React.MouseEvent, option: string) => {
        e.stopPropagation();
        onChange(selected.filter(item => item !== option));
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <label className="block text-sm font-semibold text-gray-700 mb-2">{label}</label>
            <div
                className={`w-full border border-gray-200 rounded-lg px-2 py-2 bg-white text-gray-700 cursor-pointer flex justify-between items-center min-h-[46px] ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <div className="flex flex-wrap gap-1.5 max-w-[90%]">
                    {selected.length > 0 ? (
                        selected.map(item => (
                            <span key={item} className="bg-blue-50 text-blue-700 text-xs font-semibold px-2 py-1 rounded-md flex items-center gap-1">
                                {item}
                                <button
                                    type="button"
                                    onClick={(e) => removeOption(e, item)}
                                    className="hover:text-blue-900 focus:outline-none"
                                >
                                    &times;
                                </button>
                            </span>
                        ))
                    ) : (
                        <span className="text-gray-400 pl-2 text-sm">{placeholder || 'Select...'}</span>
                    )}
                </div>
                <div className="pr-2">
                    <svg className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'transform rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </div>
            </div>

            {isOpen && !disabled && (
                <div className="absolute z-50 w-full bg-white border border-gray-200 rounded-lg shadow-xl mt-1 max-h-60 overflow-y-auto">
                    {options.length > 0 ? (
                        options.map(option => (
                            <div
                                key={option.id}
                                className="px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 cursor-pointer flex items-center gap-3 transition-colors"
                                onClick={() => toggleOption(option.name)}
                            >
                                <div className={`w-4 h-4 border rounded flex items-center justify-center ${selected.includes(option.name) ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`}>
                                    {selected.includes(option.name) && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                </div>
                                <span>{option.name}</span>
                            </div>
                        ))
                    ) : (
                        <div className="p-4 text-center text-gray-500 text-sm">No options available</div>
                    )}
                </div>
            )}
        </div>
    );
};

const CreateRequest: React.FC = () => {
    // Multi-Select State
    const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
    const [selectedSubCategories, setSelectedSubCategories] = useState<string[]>([]);

    // Derived Options Logic
    const [availableCategories, setAvailableCategories] = useState<any[]>([]); // To format for dropdown
    const [availableSubCategories, setAvailableSubCategories] = useState<any[]>([]); // Filtered based on selected cats

    const [priority, setPriority] = useState('Low');

    // Address State
    const [location, setLocation] = useState(''); // READ-ONLY: Concatenated or Map address
    const [addressCity, setAddressCity] = useState('');
    const [addressStreet, setAddressStreet] = useState(''); // Building
    const [addressUnit, setAddressUnit] = useState('');

    // Map State
    const [coordinates, setCoordinates] = useState<{ lat: number, lng: number } | null>(null);
    const [showMap, setShowMap] = useState(false);

    // Service Needed Logic
    const [serviceNeededType, setServiceNeededType] = useState<'now' | 'later'>('now');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [time, setTime] = useState('14:00');

    const [description, setDescription] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [geoLoading, setGeoLoading] = useState(false);

    const navigate = useNavigate();

    // Raw Master Data
    const [serviceMaster, setServiceMaster] = useState<{ id: number; name: string; categories: { id: number; name: string; subs: { id: number; name: string }[] }[] }[]>([]);
    const [isCorporateUser, setIsCorporateUser] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    // Effect: Update Available Sub-Categories when Category Selection changes
    useEffect(() => {
        if (selectedCategories.length === 0) {
            setAvailableSubCategories([]);
            setSelectedSubCategories([]); // Clear subs if no cat
            return;
        }

        // Find all sub-categories belonging to Selected Categories
        const relevantSubs: any[] = [];
        serviceMaster.forEach(type => {
            type.categories.forEach(cat => {
                if (selectedCategories.includes(cat.name)) {
                    cat.subs.forEach(sub => {
                        // Avoid duplicates if needed, though IDs should be unique usually
                        if (!relevantSubs.find(s => s.name === sub.name)) {
                            relevantSubs.push({ id: sub.id, name: sub.name });
                        }
                    });
                }
            });
        });
        setAvailableSubCategories(relevantSubs);

        // Filter out selected subs that are no longer valid?
        // Optional UX choice. Let's keep them or filter. Safer to filter.
        const validSubNames = relevantSubs.map(s => s.name);
        setSelectedSubCategories(prev => prev.filter(name => validSubNames.includes(name)));

    }, [selectedCategories, serviceMaster]);


    const fetchData = async () => {
        try {
            const [typesRes, catsRes, subsRes, meRes] = await Promise.all([
                api.get('/master/service-types'),
                api.get('/master/categories'),
                api.get('/master/sub-categories'),
                api.get('/auth/me')
            ]);

            const types = typesRes.data || [];
            const cats = catsRes.data || [];
            const subs = subsRes.data || [];
            const user = meRes.data || {};

            let allowedCategories: string[] = [];
            let isCorp = false;

            if (user.corporate) {
                isCorp = true;
                setIsCorporateUser(true);
                const allowedStr = user.corporate.allowed_service_categories || "";
                if (allowedStr) {
                    allowedCategories = allowedStr.split(',').map((s: string) => s.trim());
                }
            }

            // Build Hierarchy
            const master = types.map((t: any) => ({
                id: t.id,
                name: t.name,
                categories: cats
                    .filter((c: any) => c.service_type_id === t.id)
                    .filter((c: any) => {
                        if (isCorp && allowedCategories.length > 0) {
                            return allowedCategories.includes(c.name);
                        }
                        return true;
                    })
                    .map((c: any) => ({
                        id: c.id,
                        name: c.name,
                        subs: subs.filter((s: any) => s.category_id === c.id).map((s: any) => ({ id: s.id, name: s.name }))
                    }))
            })).filter((t: any) => t.categories.length > 0);

            setServiceMaster(master);

            // Flatten Categories for the First Dropdown
            const allCats: any[] = [];
            master.forEach(type => {
                type.categories.forEach(cat => {
                    allCats.push({ id: cat.id, name: cat.name });
                })
            });
            setAvailableCategories(allCats);


            if (user.address) {
                setAddressCity(user.address.location || user.address.site_name || "");
                setAddressStreet(user.address.building_name || "");
                setAddressUnit(user.address.unit_name || "");
            }

        } catch (error) {
            console.error("Error fetching data", error);
        }
    };

    const reverseGeocode = async (lat: number, lng: number) => {
        try {
            const response = await axios.get(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
            if (response.data && response.data.display_name) {
                return response.data.display_name;
            }
        } catch (error) {
            console.error("Reverse geocoding failed", error);
        }
        return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    };

    const handleCurrentLocation = () => {
        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser');
            return;
        }
        setGeoLoading(true);
        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;
            setCoordinates({ lat: latitude, lng: longitude });
            const address = await reverseGeocode(latitude, longitude);
            setLocation(address);
            setGeoLoading(false);
            setShowMap(true);
        }, (err) => {
            console.error(err);
            setError('Unable to retrieve your location');
            setGeoLoading(false);
        });
    };

    const handleLocationSelect = async (lat: number, lng: number) => {
        setCoordinates({ lat, lng });
        const address = await reverseGeocode(lat, lng);
        setLocation(address);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        if (selectedCategories.length === 0) {
            setError("Please select at least one service category");
            setLoading(false);
            return;
        }

        let serviceNeededISO = '';
        if (serviceNeededType === 'now') {
            serviceNeededISO = 'now';
        } else {
            const combined = new Date(`${date}T${time}:00`);
            serviceNeededISO = combined.toISOString();
        }

        const addressParts = [];
        if (addressUnit) addressParts.push(`Unit ${addressUnit}`);
        if (addressStreet) addressParts.push(addressStreet);
        if (addressCity) addressParts.push(addressCity);

        let finalLocation = addressParts.join(', ');
        if (location) {
            finalLocation += ` (Pin: ${location})`;
        }

        if (!finalLocation) {
            setError("Please enter an address or select a location on map");
            setLoading(false);
            return;
        }

        const payload = {
            category: selectedCategories.join(', '), // Send CSV
            sub_category: selectedSubCategories.join(', '), // Send CSV
            priority,
            location: finalLocation,
            coordinates,
            serviceNeeded: serviceNeededISO,
            description,
            title: `${selectedCategories[0]} request at ${addressUnit || addressStreet || 'Map Location'}`,
        };

        try {
            await api.post('/requests', payload);
            navigate('/requests');
        } catch (err: any) {
            console.error(err);
            setError(err.response?.data?.message || 'Failed to create request');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-gray-100 font-sans">
            <h2 className="text-xl font-bold text-gray-800 mb-6">Create Service Request</h2>

            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-6 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4" /> {error}
            </div>}

            <form onSubmit={handleSubmit} className="space-y-6">

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Category Multi-Select */}
                    <MultiSelect
                        label="Service Categories"
                        options={availableCategories}
                        selected={selectedCategories}
                        onChange={setSelectedCategories}
                        placeholder="Select Categories..."
                    />

                    {/* Sub-Category Multi-Select */}
                    <MultiSelect
                        label="Sub Categories"
                        options={availableSubCategories}
                        selected={selectedSubCategories}
                        onChange={setSelectedSubCategories}
                        placeholder="Select Sub Categories..."
                        disabled={selectedCategories.length === 0}
                    />

                    {/* Priority */}
                    <div className="md:col-span-2">
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Priority</label>
                        <div className="relative">
                            <select
                                value={priority}
                                onChange={(e) => {
                                    const newPriority = e.target.value;
                                    setPriority(newPriority);
                                    if (newPriority === 'Critical' || newPriority === 'Emergency') {
                                        setServiceNeededType('now');
                                    } else {
                                        setServiceNeededType('later');
                                    }
                                }}
                                className={`w-full appearance-none border border-gray-200 rounded-lg px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors ${priority === 'Critical' ? 'text-red-600 font-medium' :
                                    priority === 'Emergency' ? 'text-orange-600 font-medium' :
                                        priority === 'High' ? 'text-yellow-600 font-medium' : 'text-gray-700'
                                    }`}
                            >
                                <option value="Critical">Critical</option>
                                <option value="Emergency">Emergency</option>
                                <option value="High">High</option>
                                <option value="Low">Low</option>
                            </select>
                            <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none text-gray-500">
                                <AlertCircle className={`w-4 h-4 ${priority === 'Critical' ? 'text-red-500' :
                                    priority === 'Emergency' ? 'text-orange-500' :
                                        priority === 'High' ? 'text-yellow-500' : 'text-gray-400'
                                    }`} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Address Fields */}
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                    <div className="flex justify-between items-center mb-4">
                        <label className="block text-sm font-bold text-gray-800">Address Details</label>
                        <button
                            type="button"
                            onClick={() => setShowMap(!showMap)}
                            className="flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold hover:bg-blue-200 transition-colors"
                        >
                            <MapIcon className="w-3 h-3" />
                            {showMap ? 'Hide Map' : 'Pin on Map'}
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        {/* City/Site */}
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">City / Area / Site</label>
                            <input
                                type="text"
                                value={addressCity}
                                onChange={(e) => setAddressCity(e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                placeholder="City"
                            />
                        </div>
                        {/* Street/Building */}
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Street / Building</label>
                            <input
                                type="text"
                                value={addressStreet}
                                onChange={(e) => setAddressStreet(e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                placeholder="Street or Building Name"
                            />
                        </div>
                        {/* Unit No */}
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Unit No</label>
                            <input
                                type="text"
                                value={addressUnit}
                                onChange={(e) => setAddressUnit(e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                placeholder="Unit No"
                            />
                        </div>
                    </div>

                    {showMap && (
                        <div className="mb-4">
                            <MapSelector
                                onLocationSelect={handleLocationSelect}
                                initialPosition={coordinates ? [coordinates.lat, coordinates.lng] : null}
                            />
                            <div className="flex justify-between items-center mt-2">
                                <p className="text-xs text-gray-500">Pinned Location: {location || "Click map to set"}</p>
                                <button
                                    type="button"
                                    onClick={handleCurrentLocation}
                                    disabled={geoLoading}
                                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
                                >
                                    <Crosshair className="w-3 h-3" />
                                    {geoLoading ? 'Locating...' : 'Use GPS'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Service Needed @ */}
                <div className="border border-gray-200 rounded-xl p-6 bg-gray-50">
                    <h3 className="block text-sm font-bold text-gray-800 mb-4">Service Needed @</h3>
                    <div className="space-y-4">
                        <div className="flex gap-6">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="serviceNeeded"
                                    value="now"
                                    checked={serviceNeededType === 'now'}
                                    onChange={() => setServiceNeededType('now')}
                                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                                />
                                <span className="text-sm font-medium text-gray-700">Now (Critical or Emergency)</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="serviceNeeded"
                                    value="later"
                                    checked={serviceNeededType === 'later'}
                                    onChange={() => setServiceNeededType('later')}
                                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                                />
                                <span className="text-sm font-medium text-gray-700">Schedule for Later</span>
                            </label>
                        </div>

                        {serviceNeededType === 'later' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
                                {/* Date */}
                                <div>
                                    <label className="block text-xs text-gray-500 mb-1.5">Date</label>
                                    <input
                                        type="date"
                                        value={date}
                                        onChange={(e) => setDate(e.target.value)}
                                        className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-gray-700 text-sm focus:outline-none focus:border-blue-500 transition-colors bg-white"
                                    />
                                </div>

                                {/* From Time */}
                                <div>
                                    <label className="block text-xs text-gray-500 mb-1.5">Time</label>
                                    <input
                                        type="time"
                                        value={time}
                                        onChange={(e) => setTime(e.target.value)}
                                        className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-gray-700 text-sm focus:outline-none focus:border-blue-500 transition-colors bg-white"
                                    />
                                </div>
                            </div>
                        )}
                        {serviceNeededType === 'now' && (
                            <p className="text-xs text-gray-500 italic">Technician will be notified immediately.</p>
                        )}
                    </div>
                </div>

                {/* Description */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full border border-gray-200 rounded-lg px-4 py-3 text-gray-700 placeholder-gray-400 h-32 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                        placeholder="Describe the issue..."
                    ></textarea>
                </div>

                {/* Attachments */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Attachments</label>
                    <button type="button" className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-full bg-gray-50 hover:bg-gray-100 text-gray-700 text-sm font-medium transition-colors">
                        <Camera className="w-4 h-4" />
                        Add Media
                    </button>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-4 pt-4">
                    <button
                        type="submit"
                        disabled={loading}
                        className="bg-blue-600 text-white px-6 py-2.5 rounded-full font-semibold hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 transition-colors shadow-sm text-sm min-w-[140px]"
                    >
                        {loading ? 'Submitting...' : 'Submit Request'}
                    </button>
                    <button
                        type="button"
                        onClick={() => { }}
                        className="bg-white text-gray-700 border border-gray-200 px-6 py-2.5 rounded-full font-semibold hover:bg-gray-50 active:bg-gray-100 transition-colors text-sm min-w-[140px]"
                    >
                        Save as Draft
                    </button>
                </div>

            </form>
        </div>
    );
};

export default CreateRequest;
