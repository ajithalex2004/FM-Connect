import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import StatsCard from '../components/StatsCard';
import { ClipboardList, Clock, CheckCircle, Search, Edit2, Trash2, Plus } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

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
    sla_deadline?: string;
}

const RequestList: React.FC = () => {
    const [requests, setRequests] = useState<ServiceRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Filter States
    const [showFilters, setShowFilters] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    // Default Date Range: Yesterday to Tomorrow
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [dateRange, setDateRange] = useState({
        from: yesterday.toISOString().split('T')[0],
        to: tomorrow.toISOString().split('T')[0]
    });

    const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);

    const allStatuses = ['New', 'Pending', 'Assigned', 'Job Started', 'Job Completed', 'Completed', 'Closed', 'Rejected', 'Cancelled', 'Critical', 'High'];

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        try {
            const response = await api.get('/requests');
            setRequests(response.data || []);
        } catch (err) {
            setError('Failed to load requests');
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

    const getFilteredRequests = () => {
        return requests.filter(req => {
            // 0. Filter OUT Archived/Completed by default (Moved to History Page)
            const archivedStatus = ['Job Completed', 'Completed', 'Closed', 'Rejected', 'Cancelled'];
            if (archivedStatus.includes(req.status)) {
                return false;
            }

            // 1. Search Query
            const searchLower = searchQuery.toLowerCase();
            const matchesSearch =
                req.title.toLowerCase().includes(searchLower) ||
                (req.reference_id || req.id.toString()).toLowerCase().includes(searchLower) ||
                (req.location && req.location.toLowerCase().includes(searchLower)) ||
                (req.requester_name && req.requester_name.toLowerCase().includes(searchLower));

            if (!matchesSearch) return false;

            // 2. Date Range (Service Needed)
            if (dateRange.from || dateRange.to) {
                const reqDate = new Date(req.service_needed || req.created_at);
                // Reset times for simpler date comparison
                reqDate.setHours(0, 0, 0, 0);

                if (dateRange.from) {
                    const fromDate = new Date(dateRange.from);
                    fromDate.setHours(0, 0, 0, 0);
                    if (reqDate < fromDate) return false;
                }
                if (dateRange.to) {
                    const toDate = new Date(dateRange.to);
                    toDate.setHours(0, 0, 0, 0);
                    if (reqDate > toDate) return false;
                }
            }

            // 3. Status Filter
            if (selectedStatuses.length > 0) {
                // Case insensitive check
                if (!selectedStatuses.some(s => s.toLowerCase() === req.status.toLowerCase())) {
                    return false;
                }
            }

            return true;
        });
    };

    const filteredRequests = getFilteredRequests();

    const statusBadge = (status: string) => {
        const s = status.toLowerCase();
        let classes = "bg-gray-100 text-gray-800";
        if (s === 'new') classes = "bg-blue-50 text-blue-700 ring-1 ring-blue-600/20";
        if (s === 'pending') classes = "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-600/20";
        if (s === 'assigned') classes = "bg-purple-50 text-purple-700 ring-1 ring-purple-600/20";
        if (s === 'job started') classes = "bg-orange-50 text-orange-700 ring-1 ring-orange-600/20";
        if (s === 'job completed' || s === 'completed') classes = "bg-green-50 text-green-700 ring-1 ring-green-600/20";
        if (s === 'cancelled' || s === 'rejected') classes = "bg-red-50 text-red-700 ring-1 ring-red-600/20";
        if (s === 'high' || s === 'critical') classes = "bg-red-50 text-red-700 ring-1 ring-red-600/20";

        return (
            <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${classes}`}>
                {status}
            </span>
        );
    };

    const priorityBadge = (priority: string) => {
        let classes = "text-gray-600 bg-gray-50";
        switch (priority) {
            case 'Critical': classes = "text-red-700 bg-red-50 ring-1 ring-red-600/20"; break;
            case 'Emergency': classes = "text-orange-700 bg-orange-50 ring-1 ring-orange-600/20"; break;
            case 'High': classes = "text-yellow-700 bg-yellow-50 ring-1 ring-yellow-600/20"; break;
            case 'Low': classes = "text-green-700 bg-green-50 ring-1 ring-green-600/20"; break;
        }
        return <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${classes}`}>{priority}</span>;
    };

    if (loading) return (
        <LoadingSpinner message="Fetching Requests..." />
    );

    return (
        <div className="space-y-6">
            {/* Header Section */}
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Service Requests</h2>
                    <p className="text-sm text-gray-500 mt-1">Manage and track all maintenance requests.</p>
                </div>
                <Link
                    to="/requests/new"
                    className="inline-flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm"
                >
                    <Plus className="h-4 w-4 mr-2" />
                    New Request
                </Link>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatsCard
                    title="Total Active"
                    value={filteredRequests.length}
                    icon={ClipboardList}
                    color="blue"
                />
                <StatsCard
                    title="Action Needed"
                    value={filteredRequests.filter(r => r.status === 'New' || r.status === 'Pending').length}
                    icon={Clock}
                    color="orange"
                />
                <StatsCard
                    title="Completed (History)"
                    value={requests.filter(r => ['Completed', 'Job Completed'].includes(r.status)).length}
                    icon={CheckCircle}
                    color="green"
                />
            </div>

            {/* Table Section */}
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                {/* Table Toolbar */}
                <div className="p-4 border-b border-gray-200 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="relative max-w-sm w-full">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Search className="h-4 w-4 text-gray-400" />
                            </div>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 sm:text-sm"
                                placeholder="Search requests..."
                            />
                        </div>
                        <div className="flex items-center space-x-2">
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
                        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 animate-in fade-in slide-in-from-top-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {/* Date Range */}
                                <div>
                                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Service Needed Date</h3>
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1">
                                            <label className="block text-xs text-gray-400 mb-1">From</label>
                                            <input
                                                type="date"
                                                value={dateRange.from}
                                                onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
                                                className="w-full text-sm border-gray-300 rounded-md focus:border-blue-500 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <label className="block text-xs text-gray-400 mb-1">To</label>
                                            <input
                                                type="date"
                                                value={dateRange.to}
                                                onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
                                                className="w-full text-sm border-gray-300 rounded-md focus:border-blue-500 focus:ring-blue-500"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Status Filter */}
                                <div className="lg:col-span-2">
                                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Status</h3>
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
                                </div>
                            </div>
                            <div className="flex justify-end mt-4 pt-4 border-t border-gray-200">
                                <button
                                    onClick={() => {
                                        // Reset to defaults
                                        setDateRange({
                                            from: yesterday.toISOString().split('T')[0],
                                            to: tomorrow.toISOString().split('T')[0]
                                        });
                                        setSelectedStatuses([]);
                                    }}
                                    className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                                >
                                    Reset Filters
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reference ID</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Service Needed</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Requester</th>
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
                                    <td className="px-6 py-4 whitespace-nowrap">{priorityBadge(req.priority)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{req.location}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {new Date(req.service_needed).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{req.requester_name || 'N/A'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <Link to={`/requests/${req.id}`} className="text-blue-600 hover:text-blue-900">View</Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {/* Empty State */}
                {filteredRequests.length === 0 && (
                    <div className="text-center py-12">
                        <ClipboardList className="mx-auto h-12 w-12 text-gray-400" />
                        <h3 className="mt-2 text-sm font-medium text-gray-900">No requests found</h3>
                        <p className="mt-1 text-sm text-gray-500">
                            Try adjusting your filters or create a new request.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default RequestList;
