import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import LoadingSpinner from '../components/LoadingSpinner';
import { Plus, Trash2, Award } from 'lucide-react';

interface SkillSet {
    id: number;
    name: string;
    category: string;
}

const SkillSetManager: React.FC = () => {
    const [skillSets, setSkillSets] = useState<SkillSet[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [newSkill, setNewSkill] = useState({ name: '', category: 'Technical' });

    useEffect(() => {
        fetchSkillSets();
    }, []);

    const fetchSkillSets = async () => {
        try {
            const res = await api.get('/skill-sets');
            setSkillSets(res.data || []);
        } catch (error) {
            console.error('Failed to fetch skill sets', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            console.log('Creating skill set:', newSkill);
            const response = await api.post('/skill-sets', newSkill);
            console.log('Response:', response.data);
            setShowAddModal(false);
            setNewSkill({ name: '', category: 'Technical' });
            fetchSkillSets();
        } catch (error: any) {
            console.error('Failed to create skill set:', error);
            console.error('Error response:', error.response?.data);
            const errorMsg = error.response?.data || error.message || 'Unknown error';
            alert(`Failed to create skill set: ${errorMsg}`);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Are you sure you want to delete this skill set?')) return;
        try {
            await api.delete(`/skill-sets/${id}`);
            fetchSkillSets();
        } catch (error) {
            alert('Failed to delete skill set');
        }
    };

    const groupedSkillSets = skillSets.reduce((acc, skill) => {
        const category = skill.category || 'Uncategorized';
        if (!acc[category]) acc[category] = [];
        acc[category].push(skill);
        return acc;
    }, {} as Record<string, SkillSet[]>);

    if (loading) return <LoadingSpinner message="Loading Skill Sets..." />;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Skill Set Master</h2>
                    <p className="text-sm text-gray-500 mt-1">Manage predefined skill sets for technician assignments.</p>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm font-medium text-sm"
                >
                    <Plus className="w-4 h-4" />
                    Add Skill Set
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Object.entries(groupedSkillSets).map(([category, skills]) => (
                    <div key={category} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                        <div className="bg-purple-50 px-4 py-3 border-b border-purple-100">
                            <h3 className="font-semibold text-purple-900 flex items-center gap-2">
                                <Award className="w-4 h-4" />
                                {category}
                            </h3>
                        </div>
                        <div className="p-4 space-y-2">
                            {skills.map(skill => (
                                <div key={skill.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 transition-colors group">
                                    <span className="text-sm font-medium text-gray-700">{skill.name}</span>
                                    <button
                                        onClick={() => handleDelete(skill.id)}
                                        className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 transition-opacity"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Add New Skill Set</h3>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Skill Name</label>
                                <input
                                    required
                                    type="text"
                                    value={newSkill.name}
                                    onChange={e => setNewSkill({ ...newSkill, name: e.target.value })}
                                    className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="e.g. HVAC, Plumbing"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
                                <select
                                    value={newSkill.category}
                                    onChange={e => setNewSkill({ ...newSkill, category: e.target.value })}
                                    className="w-full text-sm rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                                >
                                    <option value="Technical">Technical</option>
                                    <option value="Maintenance">Maintenance</option>
                                    <option value="General">General</option>
                                    <option value="Safety">Safety</option>
                                </select>
                            </div>
                            <div className="flex justify-end space-x-3 pt-4">
                                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg">Cancel</button>
                                <button type="submit" className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">Create</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SkillSetManager;
