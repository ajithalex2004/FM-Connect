import React, { useEffect, useState } from 'react';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../api/axios';
import { ClipboardList, AlertTriangle, CheckCircle, Activity, Play, Truck, Navigation, MapPin } from 'lucide-react';
import Timeline, { type TimelineEvent } from '../components/Timeline';

interface DashboardStats {
    total_requests: number;
    active_requests: number;
    completed_requests: number;
    en_route_requests: number;
    on_site_requests: number;
    job_started_requests: number;
    sla_at_risk_requests: number;
    critical_requests: number;
    kpis: {
        handling_time: string;
        response_time: string;
        completion_time: string;
    };
    recent_activity: {
        id: number;
        request_id: number;
        status: string;
        changed_by: string;
        changed_at: string;
        title: string;
    }[];
}

interface ActiveRequest {
    id: number;
    title: string;
    reference_id: string;
    status: string;
}

interface RequestLog {
    id: number;
    request_id: number;
    status: string;
    title: string;
    changed_by: string;
    created_at: string;
}

const Dashboard: React.FC = () => {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeRequests, setActiveRequests] = useState<ActiveRequest[]>([]);
    const [selectedRequest, setSelectedRequest] = useState<ActiveRequest | null>(null);
    const [requestLogs, setRequestLogs] = useState<RequestLog[]>([]);
    const [loadingLogs, setLoadingLogs] = useState(false);

    useEffect(() => {
        fetchStats();
        fetchActiveRequests();
    }, []);

    useEffect(() => {
        if (selectedRequest) {
            fetchRequestLogs(selectedRequest.id);
        } else {
            setRequestLogs([]);
        }
    }, [selectedRequest]);

    const fetchStats = async () => {
        try {
            const response = await api.get('/dashboard/stats');
            setStats(response.data);
        } catch (err) {
            console.error(err);
            setError('Failed to load dashboard statistics.');
        } finally {
            setLoading(false);
        }
    };

    const fetchActiveRequests = async () => {
        try {
            const response = await api.get('/requests');
            // Filter strictly active requests
            const active = response.data.filter((r: ActiveRequest) =>
                !['Completed', 'Closed', 'Rejected', 'Cancelled'].includes(r.status)
            );
            setActiveRequests(active);
        } catch (err) {
            console.error("Failed to load active requests", err);
        }
    };

    const fetchRequestLogs = async (id: number) => {
        setLoadingLogs(true);
        try {
            const response = await api.get(`/requests/${id}/logs`);
            setRequestLogs(response.data || []);
        } catch (err) {
            console.error("Failed to load request logs", err);
        } finally {
            setLoadingLogs(false);
        }
    };

    if (loading) return <LoadingSpinner message="Loading Dashboard..." />;
    if (error) return <div className="text-red-500 text-center p-8 bg-red-50 rounded-lg">{error}</div>;
    if (!stats) return null;

    // Timeline Events Logic
    const timelineData = selectedRequest ? requestLogs : (stats.recent_activity || []);
    const timelineEvents: TimelineEvent[] = timelineData.map((log: any) => {
        // Simple mapping
        return {
            id: log.id.toString(),
            status: log.status as any,
            title: selectedRequest ? `Status Update: ${log.status}` : `Request #${log.request_id}: ${log.status}`,
            notes: log.title,
            user: log.changed_by || 'System',
            role: 'User', // Generic for now
            date: new Date(log.created_at).toLocaleDateString(),
            timestamp: new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
    });

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Operations Dashboard</h1>
                <p className="text-gray-500 mt-1">Real-time insights into fleet and service performance.</p>
            </div>

            {/* Gradient Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <GradientCard
                    title="Total Requests"
                    value={stats.total_requests}
                    subtext="All time"
                    gradient="from-cyan-400 to-blue-500"
                    icon={ClipboardList}
                    trend="View All"
                />
                <GradientCard
                    title="Active Requests"
                    value={stats.active_requests}
                    subtext="In Progress"
                    gradient="from-emerald-400 to-green-600"
                    icon={Activity}
                    trend="Now"
                />
                <GradientCard
                    title="Critical & Emergency"
                    value={stats.critical_requests}
                    subtext="Requires Attention"
                    gradient="from-orange-400 to-red-500"
                    icon={AlertTriangle}
                    trend="Urgent"
                />
                <GradientCard
                    title="Completed"
                    value={stats.completed_requests}
                    subtext="Successfully closed"
                    gradient="from-purple-500 to-purple-700"
                    icon={CheckCircle}
                    trend="Good Job"
                />
            </div>

            {/* Status Tracking Cards (New) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <GradientCard
                    title="En-Route"
                    value={stats.en_route_requests || 0}
                    subtext="Technicians on the way"
                    gradient="from-blue-400 to-indigo-500"
                    icon={Navigation}
                    trend="In Transit"
                />
                <GradientCard
                    title="On-Scene"
                    value={stats.on_site_requests || 0}
                    subtext="Technicians at location"
                    gradient="from-emerald-400 to-green-500"
                    icon={MapPin}
                    trend="Arrived"
                />
                <GradientCard
                    title="Job Started"
                    value={stats.job_started_requests || 0}
                    subtext="Work in progress"
                    gradient="from-cyan-400 to-teal-500"
                    icon={Play}
                    trend="Active"
                />
                <GradientCard
                    title="SLA At Risk"
                    value={stats.sla_at_risk_requests || 0}
                    subtext="Overdue requests"
                    gradient="from-amber-400 to-orange-500"
                    icon={AlertTriangle}
                    trend="Attention"
                />
            </div>

            {/* Operations KPIs with Gradients */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <GradientCard
                    title="Handling KPI"
                    value={stats.kpis.handling_time}
                    subtext="Request to Assignment"
                    gradient="from-indigo-500 to-blue-700"
                    icon={Play}
                    trend="Avg"
                />
                <GradientCard
                    title="Response KPI"
                    value={stats.kpis.response_time}
                    subtext="Assignment to On Site"
                    gradient="from-pink-500 to-rose-600"
                    icon={Truck}
                    trend="Avg"
                />
                <GradientCard
                    title="Completion KPI"
                    value={stats.kpis.completion_time}
                    subtext="On Site to Completion"
                    gradient="from-teal-400 to-emerald-600"
                    icon={CheckCircle}
                    trend="Avg"
                />
            </div>

            {/* Activity Timeline */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-visible min-h-[400px]">
                <div className="p-6 border-b border-gray-200 flex justify-between items-center flex-wrap gap-4">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">
                            {selectedRequest ? `Job Timeline: ${selectedRequest.reference_id || selectedRequest.id}` : 'Recent Job Activity'}
                        </h3>
                        {selectedRequest && <p className="text-sm text-gray-500">{selectedRequest.title}</p>}
                    </div>

                    <div className="flex items-center gap-4">
                        {/* Active Job Selector */}
                        <div className="w-64 relative">
                            <select
                                className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                                value={selectedRequest ? selectedRequest.id : ""}
                                onChange={(e) => {
                                    const id = parseInt(e.target.value);
                                    if (!isNaN(id)) {
                                        const req = activeRequests.find(r => r.id === id);
                                        setSelectedRequest(req || null);
                                    } else {
                                        setSelectedRequest(null);
                                    }
                                }}
                            >
                                <option value="">Recent Activity (All)</option>
                                {activeRequests.map((req) => (
                                    <option key={req.id} value={req.id}>
                                        {req.reference_id || `#${req.id}`} - {req.title}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
                <div className="p-6">
                    {timelineEvents.length > 0 ? (
                        <Timeline events={timelineEvents} />
                    ) : (
                        <div className="text-center py-12 text-gray-500">
                            <Activity className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                            <p>No recent activity recorded.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

interface GradientCardProps {
    title: string;
    value: string | number;
    subtext: string;
    gradient: string;
    icon: any;
    trend: string;
}

const GradientCard: React.FC<GradientCardProps> = ({ title, value, subtext, gradient, icon: Icon, trend }) => (
    <div className={`rounded-2xl p-6 text-white bg-gradient-to-br ${gradient} shadow-lg relative overflow-hidden`}>
        {/* Background Decorative Circle */}
        <div className="absolute -right-4 -top-4 w-24 h-24 bg-white opacity-10 rounded-full blur-xl"></div>

        <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-2">
                <Icon className="w-5 h-5 opacity-80" />
                <span className="text-xs font-bold tracking-wider uppercase opacity-90">{title}</span>
            </div>
            <div className="flex items-center gap-1 bg-white/20 backdrop-blur-sm px-2 py-1 rounded-md text-xs font-medium">
                {trend}
            </div>
        </div>

        <div className="space-y-1">
            <h3 className="text-3xl font-bold">{value}</h3>
            <p className="text-sm opacity-80 font-medium">{subtext}</p>
        </div>
    </div>
);


export default Dashboard;
