import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import LoadingSpinner from '../components/LoadingSpinner';
import { PhoneInput } from '../components/PhoneInput';
import { Input } from '../components/Input';
import { Phone, Mail, Award, Edit2, Shield, Plus, X, Check } from 'lucide-react';

interface Technician {
    id: number;
    name: string;
    email: string;
    phone: string;
    skill_set: string[];
    availability_status: string;
}

interface SkillSet {
    id: number;
    name: string;
    category: string;
}

const TechnicianMaster: React.FC = () => {
    const [techs, setTechs] = useState<Technician[]>([]);
    const [skillSets, setSkillSets] = useState<SkillSet[]>([]);
    const [loading, setLoading] = useState(true);

    // Edit Modal
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedTech, setSelectedTech] = useState<Technician | null>(null);
    const [editForm, setEditForm] = useState({ skill_set: [] as string[], status: 'Available' });

    // Add Modal
    const [showAddModal, setShowAddModal] = useState(false);
    const [addForm, setAddForm] = useState({
        name: '',
        email: '',
        phone: '',
        password: '',
        skill_set: [] as string[]
    });

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const skillsRes = await api.get('/skill-sets');
                setSkillSets(skillsRes.data || []);
            } catch (error) {
                console.error('Failed to fetch skill sets', error);
            }

            try {
                const techsRes = await api.get('/technicians');
                setTechs(techsRes.data || []);
            } catch (error) {
                console.error('Failed to fetch technicians', error);
                // alert('Failed to fetch technicians. Please check your connection or login again.');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const fetchTechs = async () => {
        try {
            const res = await api.get('/technicians');
            setTechs(res.data || []);
        } catch (error) {
            console.error('Failed to fetch technicians', error);
        }
    };

    const handleEditClick = (tech: Technician) => {
        setSelectedTech(tech);
        setEditForm({
            skill_set: tech.skill_set || [],
            status: tech.availability_status
        });
        setShowEditModal(true);
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedTech) return;

        try {
            await api.put(`/technicians/${selectedTech.id}`, {
                skill_set: editForm.skill_set,
                availability_status: editForm.status
            });
            setShowEditModal(false);
            fetchTechs();
        } catch (error) {
            alert('Failed to update profile');
        }
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/technicians', {
                ...addForm,
                skill_set: addForm.skill_set
            });
            setShowAddModal(false);
            setAddForm({ name: '', email: '', phone: '', password: '', skill_set: [] });
            fetchTechs();
            alert('Technician created successfully');
        } catch (error: any) {
            console.error('Create error:', error);
            const errorMessage = error.response?.data?.error || error.response?.data || error.message || 'Failed to create technician';
            alert(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
        }
    };

    const toggleSkill = (skill: string, isEdit: boolean) => {
        if (isEdit) {
            setEditForm(prev => ({
                ...prev,
                skill_set: prev.skill_set.includes(skill)
                    ? prev.skill_set.filter(s => s !== skill)
                    : [...prev.skill_set, skill]
            }));
        } else {
            setAddForm(prev => ({
                ...prev,
                skill_set: prev.skill_set.includes(skill)
                    ? prev.skill_set.filter(s => s !== skill)
                    : [...prev.skill_set, skill]
            }));
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Available': return 'bg-green-100 text-green-800';
            case 'On Job': return 'bg-blue-100 text-blue-800';
            case 'Leave': return 'bg-gray-100 text-gray-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    // Category selection state
    const [selectedCategory, setSelectedCategory] = useState<string>('Technical');

    // Get unique categories and filter empty ones
    const categories = Array.from(new Set(skillSets.map(s => s.category || 'Uncategorized').filter(Boolean))).sort();

    // Default to first category if current selection is invalid
    useEffect(() => {
        if (categories.length > 0 && !categories.includes(selectedCategory)) {
            setSelectedCategory(categories[0]);
        }
    }, [skillSets, categories, selectedCategory]);

    const renderSkillSelector = (selectedSkills: string[], isEdit: boolean) => {
        const filteredSkills = skillSets.filter(s => (s.category || 'Uncategorized') === selectedCategory);

        return (
            <div className="border border-gray-200 rounded-lg overflow-hidden flex flex-col h-64">
                {/* Category Tabs */}
                <div className="flex overflow-x-auto bg-gray-50 border-b border-gray-200 scrollbar-hide">
                    {categories.map(cat => (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedCategory(cat)}
                            className={`
                                flex-shrink-0 px-4 py-3 text-xs font-semibold tracking-wide uppercase transition-colors
                                ${selectedCategory === cat
                                    ? 'bg-white text-blue-600 border-b-2 border-blue-600 -mb-px'
                                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}
                            `}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                {/* Skills Grid */}
                <div className="p-4 overflow-y-auto bg-white flex-1">
                    {filteredSkills.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {filteredSkills.map(skill => {
                                const isSelected = selectedSkills.includes(skill.name);
                                return (
                                    <button
                                        key={skill.id}
                                        type="button"
                                        onClick={() => toggleSkill(skill.name, isEdit)}
                                        className={`
                                            flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all border
                                            ${isSelected
                                                ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-sm'
                                                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-gray-300'}
                                        `}
                                    >
                                        <div className={`w-4 h-4 rounded-full border border-current mr-2 flex items-center justify-center ${isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'text-transparent'}`}>
                                            <Check className="w-3 h-3" strokeWidth={3} />
                                        </div>
                                        {skill.name}
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <p className="text-xs text-gray-500">No skills found in this category.</p>
                        </div>
                    )}
                </div>

                {/* Selected Skills Summary - Always visible at bottom */}
                <div className="bg-gray-50 p-3 border-t border-gray-200 min-h-[60px]">
                    <div className="text-[10px] items-center text-gray-500 uppercase font-semibold mb-2 flex justify-between">
                        <span>Selected Skills ({selectedSkills.length})</span>
                        {selectedSkills.length > 0 && <button type="button" onClick={() => isEdit ? setEditForm(prev => ({ ...prev, skill_set: [] })) : setAddForm(prev => ({ ...prev, skill_set: [] }))} className="text-red-500 hover:text-red-700">Clear All</button>}
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto">
                        {selectedSkills.length > 0 ? selectedSkills.map(skill => (
                            <span key={skill} className="text-xs bg-white border border-gray-200 text-gray-700 pl-2 pr-1 py-0.5 rounded-md flex items-center shadow-sm">
                                {skill}
                                <button
                                    type="button"
                                    onClick={() => toggleSkill(skill, isEdit)}
                                    className="ml-1.5 p-0.5 hover:bg-gray-100 rounded-full text-gray-400 hover:text-red-500 transition-colors"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )) : (
                            <span className="text-xs text-gray-400 italic">No skills selected</span>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    if (loading) return <LoadingSpinner message="Loading Technicians..." />;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Technician Master</h2>
                    <p className="text-sm text-gray-500 mt-1">Manage technician profiles, expertise, and availability.</p>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm font-medium text-sm"
                >
                    <Plus className="w-4 h-4" />
                    Add Technician
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {techs.map(tech => (
                    <div key={tech.id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                        <div className="p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center">
                                    <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-lg">
                                        {tech.name.charAt(0)}
                                    </div>
                                    <div className="ml-4">
                                        <h3 className="text-lg font-bold text-gray-900">{tech.name}</h3>
                                        <div className="flex items-center text-xs text-gray-500 mt-1">
                                            <Shield className="h-3 w-3 mr-1" />
                                            Technician ID: #{tech.id}
                                        </div>
                                    </div>
                                </div>
                                <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(tech.availability_status)}`}>
                                    {tech.availability_status}
                                </span>
                            </div>

                            <div className="space-y-3 mb-6">
                                <div className="flex items-center text-sm text-gray-600">
                                    <Mail className="h-4 w-4 mr-2 text-gray-400" />
                                    {tech.email}
                                </div>
                                <div className="flex items-center text-sm text-gray-600">
                                    <Phone className="h-4 w-4 mr-2 text-gray-400" />
                                    {tech.phone || 'N/A'}
                                </div>
                            </div>

                            <div className="border-t border-gray-100 pt-4">
                                <div className="flex items-center mb-2">
                                    <Award className="h-4 w-4 mr-2 text-purple-500" />
                                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Skill Set</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {tech.skill_set && tech.skill_set.length > 0 ? (
                                        tech.skill_set.map((skill, idx) => (
                                            <span key={idx} className="bg-purple-50 text-purple-700 px-2 py-1 rounded-md text-xs font-medium border border-purple-100">
                                                {skill}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="text-xs text-gray-400 italic">No skill sets listed</span>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 flex justify-end">
                            <button
                                onClick={() => handleEditClick(tech)}
                                className="text-sm font-medium text-blue-600 hover:text-blue-900 flex items-center"
                            >
                                <Edit2 className="h-4 w-4 mr-1.5" />
                                Edit Profile
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Edit Modal */}
            {showEditModal && selectedTech && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 animate-in zoom-in-95">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Edit Technician Profile</h3>
                        <form onSubmit={handleUpdate} className="space-y-5">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Status</label>
                                <select
                                    value={editForm.status}
                                    onChange={e => setEditForm({ ...editForm, status: e.target.value })}
                                    className="w-full px-4 py-2.5 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                >
                                    <option value="Available">Available</option>
                                    <option value="On Job">On Job</option>
                                    <option value="Leave">On Leave</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Skill Set</label>
                                {renderSkillSelector(editForm.skill_set, true)}
                            </div>
                            <div className="flex justify-end space-x-3 pt-4">
                                <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">Cancel</button>
                                <button type="submit" className="px-6 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-sm transition-colors">Save Changes</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Add Technician Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 animate-in zoom-in-95 overflow-y-auto max-h-[90vh]">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-gray-900">Add New Technician</h3>
                            <button onClick={() => setShowAddModal(false)} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                                <X className="w-5 h-5 text-gray-500" />
                            </button>
                        </div>

                        <form onSubmit={handleCreate} className="space-y-5">
                            <div className="grid grid-cols-2 gap-5">
                                <Input
                                    label="Full Name"
                                    value={addForm.name}
                                    onChange={e => setAddForm({ ...addForm, name: e.target.value })}
                                    placeholder="John Doe"
                                    required
                                />
                                <PhoneInput
                                    label="Phone"
                                    value={addForm.phone}
                                    onChange={val => setAddForm({ ...addForm, phone: val })}
                                    required
                                />
                            </div>

                            <Input
                                label="Email Address"
                                type="email"
                                value={addForm.email}
                                onChange={e => setAddForm({ ...addForm, email: e.target.value })}
                                placeholder="john@example.com"
                                required
                            />

                            <Input
                                label="Password"
                                type="password"
                                value={addForm.password}
                                onChange={e => setAddForm({ ...addForm, password: e.target.value })}
                                placeholder="••••••••"
                                required
                            />

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Skill Set</label>
                                {renderSkillSelector(addForm.skill_set, false)}
                            </div>

                            <div className="flex justify-end space-x-3 pt-6 border-t border-gray-100 mt-6">
                                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">Cancel</button>
                                <button type="submit" className="px-6 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-sm transition-colors">Create Technician</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TechnicianMaster;
