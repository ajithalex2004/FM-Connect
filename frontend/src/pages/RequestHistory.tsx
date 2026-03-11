import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { ClipboardList, Search } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

interface ServiceRequest {
    id: number;
    reference_id?: string;
    title: string;
    category: string;
    priority: string;
    location: string;
    status: string;
    service_needed: string;
    requester_name?: string;
    requester_contact?: string;
    created_at: string;
}

const RequestHistory: React.FC = () => {
    const [requests, setRequests] = useState<ServiceRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);

    const allStatuses = ['Job Completed', 'Completed', 'Closed', 'Rejected', 'Cancelled'];

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        try {
            const response = await api.get('/requests');
            // Filter only completed/archived statuses
            const archivedStatus = ['Job Completed', 'Completed', 'Closed', 'Rejected', 'Cancelled'];
            const allRequests: ServiceRequest[] = response.data || [];
            const history = allRequests.filter(r => archivedStatus.includes(r.status));
            setRequests(history);
        } catch (err) {
            setError('Failed to load history');
        } finally {
            setLoading(false);
        }
    };

    const toggleStatus = (status: string) => {
        setSelectedStatuses(prev =>
            prev.includes(status)
                ? prev.filter(s => s !== status)
                : [...prev, status]
        );
    };

    const filteredRequests = requests.filter(req => {
        const searchLower = searchQuery.toLowerCase();

        // 1. Search Query
        const matchesSearch =
            req.title.toLowerCase().includes(searchLower) ||
            (req.reference_id || req.id.toString()).toLowerCase().includes(searchLower) ||
            (req.location && req.location.toLowerCase().includes(searchLower));

        if (!matchesSearch) return false;

        // 2. Status Filter
        if (selectedStatuses.length > 0) {
            // Case insensitive check
            if (!selectedStatuses.some(s => s.toLowerCase() === req.status.toLowerCase())) {
                return false;
            }
        }

        return true;
    });

    const statusBadge = (status: string) => {
        const s = status.toLowerCase();
        let classes = "bg-gray-100 text-gray-800";
        if (s === 'job completed' || s === 'completed') classes = "bg-green-50 text-green-700 ring-1 ring-green-600/20";
        if (s === 'cancelled' || s === 'rejected') classes = "bg-red-50 text-red-700 ring-1 ring-red-600/20";
        return (
            <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${classes}`}>
                {status}
            </span>
        );
    };

    if (loading) return <LoadingSpinner message="Loading History..." />;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Service Request History</h2>
                    <p className="text-sm text-gray-500 mt-1">View past and completed maintenance jobs.</p>
                </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                <div className="p-4 border-b border-gray-200">
                    <div className="relative max-w-sm w-full">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search className="h-4 w-4 text-gray-400" />
                        </div>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:border-blue-500 sm:text-sm"
                            placeholder="Search history..."
                        />
                    </div>

                    <div className="flex items-center space-x-2 mt-4 sm:mt-0">
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className={`inline-flex items-center rounded-xl transition-colors border-0 focus:outline-none ${showFilters || selectedStatuses.length > 0
                                ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/10'
                                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                                }`}
                        >
                            <div className="flex items-center px-4 py-2.5 gap-2.5">
                                <ClipboardList className={`h-5 w-5 ${showFilters || selectedStatuses.length > 0 ? 'text-blue-600' : 'text-gray-500'}`} />
                                <span className="font-semibold text-sm">Filter</span>
                            </div>
                            {selectedStatuses.length > 0 && (
                                <div className="flex items-center pr-3 pl-1">
                                    <div className="h-5 w-px bg-blue-200/60 mx-1" />
                                    <span className="bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-md min-w-[24px] text-center ml-2 shadow-sm">
                                        {selectedStatuses.length}
                                    </span>
                                </div>
                            )}
                        </button>
                    </div>
                </div>

                {/* Filter Panel */}
                {showFilters && (
                    <div className="bg-gray-50 p-4 border-b border-gray-200 animate-in fade-in slide-in-from-top-2">
                        <div className="space-y-3">
                            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Filter by Status</h3>
                            <div className="flex flex-wrap gap-2">
                                {allStatuses.map(status => (
                                    <button
                                        key={status}
                                        onClick={() => toggleStatus(status)}
                                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${selectedStatuses.includes(status)
                                            ? 'bg-blue-600 text-white border-blue-600'
                                            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                            }`}
                                    >
                                        {status}
                                    </button>
                                ))}
                            </div>
                            <div className="flex justify-end pt-2">
                                <button
                                    onClick={() => setSelectedStatuses([])}
                                    className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                                >
                                    Reset Filters
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {filteredRequests.map((req) => (
                                <tr key={req.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-600">
                                        {req.reference_id || `SR25${1000 + req.id}`}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{req.title}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">{statusBadge(req.status)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {new Date(req.created_at).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <Link to={`/requests/${req.id}`} className="text-blue-600 hover:text-blue-900">View</Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default RequestHistory;
