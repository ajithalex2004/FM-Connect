import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { Plus, Trash2, Edit2, Archive, Layers, List } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

// Types
interface MasterItem {
    id: number;
    name: string;
    description: string;
}

interface SubCategoryItem extends MasterItem {
    category_id: number;
}

const ServiceMaster: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'types' | 'categories' | 'subcategories'>('types');
    const [items, setItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState<MasterItem[]>([]); // For sub-category dropdown
    const [serviceTypes, setServiceTypes] = useState<MasterItem[]>([]); // For category dropdown

    // Form State
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState<{ name: string, description: string, category_id: number, service_type_id: number | null }>({ name: '', description: '', category_id: 0, service_type_id: null });
    const [isEditing, setIsEditing] = useState(false);
    const [editId, setEditId] = useState<number | null>(null);

    useEffect(() => {
        fetchData();
        // Always fetch dependencies
        api.get('/master/service-types').then(res => setServiceTypes(res.data || [])).catch(console.error);
        api.get('/master/categories').then(res => setCategories(res.data || [])).catch(console.error);
    }, [activeTab]);

    const fetchData = async () => {
        setLoading(true);
        try {
            let endpoint = '';
            switch (activeTab) {
                case 'types': endpoint = '/master/service-types'; break;
                case 'categories': endpoint = '/master/categories'; break;
                case 'subcategories': endpoint = '/master/sub-categories'; break;
            }
            const res = await api.get(endpoint);
            setItems(res.data || []);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('Are you sure you want to delete this item?')) return;
        try {
            let endpoint = '';
            switch (activeTab) {
                case 'types': endpoint = `/master/service-types/${id}`; break;
                case 'categories': endpoint = `/master/categories/${id}`; break;
                case 'subcategories': endpoint = `/master/sub-categories/${id}`; break;
            }
            await api.delete(endpoint);
            fetchData();
        } catch (error) {
            console.error(error);
            alert('Failed to delete item');
        }
    };

    const handleEdit = (item: any) => {
        setIsEditing(true);
        setEditId(item.id);
        const data: any = { name: item.name, description: item.description };
        if (activeTab === 'subcategories') data.category_id = item.category_id;
        if (activeTab === 'categories') data.service_type_id = item.service_type_id;
        setFormData(data);
        setShowForm(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            let endpoint = '';
            switch (activeTab) {
                case 'types': endpoint = '/master/service-types'; break;
                case 'categories': endpoint = '/master/categories'; break;
                case 'subcategories': endpoint = '/master/sub-categories'; break;
            }

            if (isEditing && editId) {
                await api.put(`${endpoint}/${editId}`, formData);
            } else {
                await api.post(endpoint, formData);
            }

            setShowForm(false);
            setFormData({ name: '', description: '', category_id: 0, service_type_id: null });
            setIsEditing(false);
            setEditId(null);
            fetchData();
        } catch (error) {
            console.error(error);
            alert('Failed to save item');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Service Request Master</h1>
                    <p className="text-gray-500">Manage Service Types, Categories, and Sub-Categories</p>
                </div>
                <button
                    onClick={() => {
                        setIsEditing(false);
                        setEditId(null);
                        setFormData({ name: '', description: '', category_id: 0, service_type_id: null });
                        setShowForm(true);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                >
                    <Plus className="w-5 h-5" />
                    Add New
                </button>
            </div>

            {/* Tabs */}
            <div className="flex space-x-4 border-b border-gray-200">
                <button
                    onClick={() => setActiveTab('types')}
                    className={`pb-3 px-4 flex items-center gap-2 ${activeTab === 'types' ? 'border-b-2 border-indigo-600 text-indigo-600 font-medium' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <List className="w-4 h-4" /> Service Types
                </button>
                <button
                    onClick={() => setActiveTab('categories')}
                    className={`pb-3 px-4 flex items-center gap-2 ${activeTab === 'categories' ? 'border-b-2 border-indigo-600 text-indigo-600 font-medium' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <Layers className="w-4 h-4" /> Categories
                </button>
                <button
                    onClick={() => setActiveTab('subcategories')}
                    className={`pb-3 px-4 flex items-center gap-2 ${activeTab === 'subcategories' ? 'border-b-2 border-indigo-600 text-indigo-600 font-medium' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <Archive className="w-4 h-4" /> Sub-Categories
                </button>
            </div>

            {/* Content */}
            {loading ? (
                <LoadingSpinner message="Loading..." />
            ) : (
                <div className="bg-white shadow rounded-lg overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                                {activeTab === 'subcategories' && (
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                                )}
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {items.map((item) => (
                                <tr key={item.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">#{item.id}</td>
                                    {activeTab === 'subcategories' && (
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {categories.find(c => c.id === item.category_id)?.name || item.category_id}
                                        </td>
                                    )}
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.name}</td>
                                    <td className="px-6 py-4 text-sm text-gray-500">{item.description}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button onClick={() => handleEdit(item)} className="text-blue-600 hover:text-blue-900 mr-3">
                                            <Edit2 className="w-5 h-5" />
                                        </button>
                                        <button onClick={() => handleDelete(item.id)} className="text-red-600 hover:text-red-900">
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {items.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-6 py-4 text-center text-gray-500">No items found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Generic Modal Form */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
                        <h2 className="text-xl font-bold mb-4">{isEditing ? 'Edit' : 'Add New'} {activeTab === 'types' ? 'Service Type' : activeTab === 'categories' ? 'Category' : 'Sub-Category'}</h2>
                        <form onSubmit={handleSubmit}>
                            <div className="space-y-4">

                                {activeTab === 'categories' && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Service Type</label>
                                        <select
                                            required
                                            value={formData.service_type_id || ''}
                                            onChange={e => setFormData({ ...formData, service_type_id: parseInt(e.target.value) })}
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
                                        >
                                            <option value="">Select Service Type</option>
                                            {serviceTypes.map(t => (
                                                <option key={t.id} value={t.id}>{t.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {activeTab === 'subcategories' && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Parent Category</label>
                                        <select
                                            required
                                            value={formData.category_id}
                                            onChange={e => setFormData({ ...formData, category_id: parseInt(e.target.value) })}
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
                                        >
                                            <option value={0}>Select Category</option>
                                            {categories.map(c => (
                                                <option key={c.id} value={c.id}>{c.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Description</label>
                                    <textarea
                                        value={formData.description}
                                        onChange={e => setFormData({ ...formData, description: e.target.value })}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
                                        rows={3}
                                    />
                                </div>
                            </div>
                            <div className="mt-6 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                                >
                                    Save
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ServiceMaster;
