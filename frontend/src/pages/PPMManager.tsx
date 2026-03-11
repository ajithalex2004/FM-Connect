import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { Calendar, Plus, Play, RefreshCw, CheckCircle, AlertTriangle, Monitor } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

interface PPMSchedule {
    id: number;
    asset_id: number;
    title: string;
    frequency_days: number;
    next_run_date: string;
    asset_name?: string; // Optional if joined
}

interface Asset {
    id: number;
    name: string;
    location: string;
}

const PPMManager: React.FC = () => {
    const [schedules, setSchedules] = useState<PPMSchedule[]>([]);
    const [assets, setAssets] = useState<Asset[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    // New Schedule State
    const [newSchedule, setNewSchedule] = useState({
        asset_id: 0,
        title: '',
        frequency_days: 30,
        next_run_date: new Date().toISOString().split('T')[0]
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [schedRes, assetRes] = await Promise.all([
                api.get('/ppm'),
                api.get('/assets')
            ]);
            setSchedules(schedRes.data || []);
            setAssets(assetRes.data || []);
        } catch (error) {
            console.error('Failed to fetch data', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/ppm', newSchedule);
            setShowModal(false);
            fetchData();
            setNewSchedule({
                asset_id: 0,
                title: '',
                frequency_days: 30,
                next_run_date: new Date().toISOString().split('T')[0]
            });
        } catch (error) {
            alert('Failed to create schedule');
        }
    };

    const handleTrigger = async () => {
        try {
            const res = await api.post('/ppm/trigger');
            alert(`Scheduler Ran: ${res.data.message}`);
        } catch (error) {
            alert('Failed to trigger scheduler');
        }
    };

    if (loading) return <LoadingSpinner message="Loading Schedules..." />;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 tracking-tight">PPM Scheduler</h2>
                    <p className="text-sm text-gray-500 mt-1">Configure and manage Planned Preventive Maintenance schedules.</p>
                </div>
                <div className="flex space-x-3">
                    <button
                        onClick={handleTrigger}
                        className="inline-flex items-center bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                    >
                        <Play className="h-4 w-4 mr-2" />
                        Run Scheduler Now
                    </button>
                    <button
                        onClick={() => setShowModal(true)}
                        className="inline-flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm"
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        New Schedule
                    </button>
                </div>
            </div>

            {/* Schedules List */}
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                {schedules.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">
                        <Calendar className="h-12 w-12 mx-auto text-gray-300 mb-2" />
                        <p>No active PPM schedules found.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Schedule Title</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Frequency</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Next Run</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {schedules.map((s) => (
                                    <tr key={s.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm font-medium text-gray-900">{s.title}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center text-sm text-gray-500">
                                                <Monitor className="h-4 w-4 mr-1.5 text-gray-400" />
                                                Asset #{s.asset_id}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                                Every {s.frequency_days} Days
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                            {new Date(s.next_run_date).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                            <span className="text-green-600 text-xs font-bold flex items-center justify-end">
                                                <CheckCircle className="h-3 w-3 mr-1" /> Active
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Create Schedule Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 animate-in zoom-in-95">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Create PPM Schedule</h3>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Schedule Title</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Monthly AC Service"
                                    value={newSchedule.title}
                                    onChange={e => setNewSchedule({ ...newSchedule, title: e.target.value })}
                                    className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Target Asset</label>
                                <select
                                    required
                                    value={newSchedule.asset_id}
                                    onChange={e => setNewSchedule({ ...newSchedule, asset_id: parseInt(e.target.value) })}
                                    className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                                >
                                    <option value="">Select Asset...</option>
                                    {assets.map(a => (
                                        <option key={a.id} value={a.id}>{a.name} ({a.location})</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Frequency (Days)</label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        value={newSchedule.frequency_days}
                                        onChange={e => setNewSchedule({ ...newSchedule, frequency_days: parseInt(e.target.value) })}
                                        className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">First Run Date</label>
                                    <input
                                        type="date"
                                        required
                                        value={newSchedule.next_run_date}
                                        onChange={e => setNewSchedule({ ...newSchedule, next_run_date: e.target.value })}
                                        className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end space-x-3 pt-4">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg">Cancel</button>
                                <button type="submit" className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Create Schedule</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PPMManager;
