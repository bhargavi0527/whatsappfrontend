import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, VideoIcon, MessageCircle, Share2, Key, X, User as UserIcon, Users as UsersIcon, CheckSquare } from 'lucide-react';
import { replyMaterialApi, ReplyMaterial } from '@/lib/api';

function ReplyMaterialManager() {
  // Material types for filter sidebar
  const materialTypes = [
    { label: 'Text', value: 'text', icon: MessageCircle },
    { label: 'Image', value: 'image', icon: Share2 },
    { label: 'Video', value: 'video', icon: VideoIcon },
    { label: 'Document', value: 'document', icon: Key },
    { label: 'Stickers', value: 'stickers', icon: X },
    { label: 'Chatbots', value: 'chatbots', icon: UserIcon },
    { label: 'Sequences', value: 'sequences', icon: UsersIcon },
    { label: 'Templates', value: 'templates', icon: CheckSquare },
  ];
  // Sample data
  const initialMaterials = [
    {
      id: 1,
      type: 'Text',
      title: 'Offline Hours Reply',
      content: "Our team is currently offline. Business hours are Mon–Fri, 9 AM–6 PM. We'll get back to you as soon as we're back online.",
      preview: "Our team is currently offline. Business hours are Mon–Fri, 9 AM–6 PM. We'll get back to you as soon as we're back online."
    },
    {
      id: 2,
      type: 'Text',
      title: 'Online Hours Welcome',
      content: "Hi! 👋 We're online and ready to help you. Please let us know how we can assist.",
      preview: "Hi! 👋 We're online and ready to help you. Please let us know how we can assist."
    },
    {
      id: 3,
      type: 'Text',
      title: 'New Chat No Match',
      content: "Thank you for reaching out! A support agent will be with you shortly. Meanwhile, please describe your issue in detail.",
      preview: "Thank you for reaching out! A support agent will be with you shortly. Meanwhile, please describe your issue in detail."
    },
    {
      id: 4,
      type: 'Text',
      title: 'No Reply for 15 Minutes',
      content: "Sorry for the delay. Our agents are currently busy, but we'll respond as soon as possible. Thank you for your patience!",
      preview: "Sorry for the delay. Our agents are currently busy, but we'll respond as soon as possible. Thank you for your patience!"
    },
    {
      id: 5,
      type: 'Text', // or 'Template'
      title: 'Mark as Unattended',
      content: "It looks like the conversation was inactive for a while. We're marking this as unattended. Please send a message to reopen it.",
      preview: "It looks like the conversation was inactive for a while. We're marking this as unattended. Please send a message to reopen it."
    },
    {
      id: 6,
      type: 'Text',
      title: 'Fallback – No Keyword Match',
      content: "I'm sorry, I couldn't understand that. Can you please rephrase or provide more details so we can assist you better?",
      preview: "I'm sorry, I couldn't understand that. Can you please rephrase or provide more details so we can assist you better?"
    },
    {
      id: 7,
      type: 'Text',
      title: '24h No Customer Response',
      content: "We haven't heard back from you in a while. We're closing this ticket for now, but feel free to reply anytime to reopen the chat.",
      preview: "We haven't heard back from you in a while. We're closing this ticket for now, but feel free to reply anytime to reopen the chat."
    },
    {
      id: 8,
      type: 'Text',
      title: 'Out of Office Auto-Reply',
      content: "Thanks for your message. Our support team is currently unavailable. We'll respond once we are back in office.",
      preview: "Thanks for your message. Our support team is currently unavailable. We'll respond once we are back in office."
    },
  ];
  const [materials, setMaterials] = useState<ReplyMaterial[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [filter, setFilter] = useState('All');
  const [addModal, setAddModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [search, setSearch] = useState('');

  // Add/Edit form state
  const [formType, setFormType] = useState('text');
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');

  // Filtered materials
  const filteredMaterials = materials.filter(mat =>
    (filter === 'All' || mat.type === filter) &&
    (mat.title.toLowerCase().includes(search.toLowerCase()) || mat.content.toLowerCase().includes(search.toLowerCase()))
  );

  // Fetch materials from backend on mount
  useEffect(() => {
    setLoading(true);
    replyMaterialApi.getMaterials()
      .then(setMaterials)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Toast helper
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };

  // Handlers
  const openAdd = () => {
    setFormType('text');
    setFormTitle('');
    setFormContent('');
    setAddModal(true);
  };
  const openEdit = (mat: ReplyMaterial) => {
    setSelectedMaterial(mat);
    setFormType(mat.type);
    setFormTitle(mat.title);
    setFormContent(mat.content);
    setEditModal(true);
  };
  const openDelete = (mat: ReplyMaterial) => {
    setSelectedMaterial(mat);
    setDeleteModal(true);
  };
  const handleAdd = async () => {
    setLoading(true);
    try {
      const newMat = await replyMaterialApi.createMaterial({
        type: formType,
        title: formTitle,
        content: formContent,
        preview: formContent.slice(0, 60) + (formContent.length > 60 ? '...' : ''),
      });
      setMaterials((prev) => [...prev, newMat]);
      setAddModal(false);
      showToast('Reply material added!');
    } catch (err: any) {
      showToast(err.message || 'Failed to add reply material');
    } finally {
      setLoading(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedMaterial) return;
    setLoading(true);
    try {
      const updated = await replyMaterialApi.updateMaterial(selectedMaterial.id, {
        type: formType,
        title: formTitle,
        content: formContent,
        preview: formContent.slice(0, 60) + (formContent.length > 60 ? '...' : ''),
      });
      setMaterials((prev) => prev.map((m) => m.id === updated.id ? updated : m));
      setEditModal(false);
      setSelectedMaterial(null);
      showToast('Reply material updated!');
    } catch (err: any) {
      showToast(err.message || 'Failed to update reply material');
    } finally {
      setLoading(false);
    }
  };
  const handleDelete = async () => {
    if (!selectedMaterial) return;
    setLoading(true);
    try {
      await replyMaterialApi.deleteMaterial(selectedMaterial.id);
      setMaterials((prev) => prev.filter((m) => m.id !== selectedMaterial.id));
      setDeleteModal(false);
      setSelectedMaterial(null);
      showToast('Reply material deleted!');
    } catch (err: any) {
      showToast(err.message || 'Failed to delete reply material');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex w-full min-h-[700px]">
      {toast && <div className="fixed top-6 left-1/2 transform -translate-x-1/2 bg-[#00b2bb] text-white px-6 py-2 rounded shadow z-50">{toast}</div>}
      {/* Sidebar for material type filters */}
      <div className="w-56 bg-white rounded-2xl shadow border border-gray-100 mr-8 p-4 flex flex-col">
        <div className="mb-4 text-xs font-bold text-gray-500 uppercase tracking-wider pl-2">Material Types</div>
        <button
          className={`flex items-center gap-2 px-4 py-2 rounded-lg mb-1 font-medium transition text-sm ${filter === 'All' ? 'bg-[#e6fafd] text-[#00b2bb]' : 'text-gray-700 hover:bg-gray-100'}`}
          onClick={() => setFilter('All')}
        >
          <span className="w-5 h-5 flex items-center justify-center"><span className="w-2.5 h-2.5 bg-[#00b2bb] rounded-full" /></span>
          All
        </button>
        {materialTypes.map(mt => (
          <button
          key={mt.label}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg mb-1 font-medium transition text-sm ${filter === mt.label ? 'bg-[#e6fafd] text-[#00b2bb]' : 'text-gray-700 hover:bg-gray-100'}`}
          onClick={() => setFilter(mt.label)}
          >
            <mt.icon className="w-5 h-5" />
            {mt.label}
          </button>
        ))}
      </div>
      {/* Main content */}
      <div className="flex-1 flex flex-col">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-bold text-gray-800">Reply Material</h2>
          <button
            className="bg-[#00b2bb] hover:bg-[#0097a1] text-white font-semibold px-7 py-2 rounded-lg shadow flex items-center gap-2 text-base transition"
            onClick={openAdd}
            >
            <Plus className="w-5 h-5" /> Add
          </button>
        </div>
        <div className="flex items-center mb-6">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search..."
            className="pl-4 pr-4 py-2 rounded-lg border border-gray-200 bg-[#f6f7fa] text-sm focus:outline-none focus:border-[#00b2bb] min-w-[220px]"
            />
        </div>
        {loading ? (
          <div className="text-center text-gray-500 py-16 text-lg">Loading...</div>
        ) : error ? (
          <div className="text-center text-red-500 py-16 text-lg">{error}</div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMaterials.map(mat => (
            <div key={mat.id} className="bg-white rounded-xl shadow p-6 relative group border border-gray-100 flex flex-col min-h-[170px]">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#00b2bb] text-base">{mat.title}</span>
                  <span className="ml-2 px-2 py-0.5 rounded bg-[#e6fafd] text-xs text-[#00b2bb] font-semibold">{mat.type}</span>
                </div>
                <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition">
                  <button onClick={() => openEdit(mat)} title="Edit" className="hover:text-[#00b2bb]" aria-label="Edit">
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button onClick={() => openDelete(mat)} title="Delete" className="hover:text-red-500" aria-label="Delete">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="text-gray-600 mt-2 text-sm flex-1">{mat.preview}</div>
            </div>
          ))}
          {filteredMaterials.length === 0 && (
            <div className="col-span-full text-center text-gray-400 py-16 text-lg">No reply materials found.</div>
        )}
        </div>
        )}
      </div>
      {/* Add Modal */}
      {addModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-xl shadow-lg w-[420px] max-w-full p-8 relative">
            <button className="absolute top-4 right-4 text-gray-400 hover:text-[#00b2bb] transition text-2xl" onClick={() => setAddModal(false)}>&times;</button>
            <h2 className="text-lg font-semibold mb-4">Add Reply Material</h2>
            <hr className="mb-4" />
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-700 mb-1">Material Type</label>
              <select
                className="w-full rounded px-3 py-2 bg-[#f6f7fa] border border-gray-200 focus:outline-none focus:border-[#00b2bb] text-sm"
                value={formType}
                onChange={e => setFormType(e.target.value)}
              >
                {materialTypes.map(mt => (
                  <option key={mt.value} value={mt.value}>{mt.label}</option>
                ))}
              </select>
            </div>
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-700 mb-1">Title</label>
              <input
                className="w-full rounded px-3 py-2 bg-[#f6f7fa] border border-gray-200 focus:outline-none focus:border-[#00b2bb] text-sm"
                value={formTitle}
                onChange={e => setFormTitle(e.target.value)}
                />
            </div>
            <div className="mb-6">
              <label className="block text-xs font-medium text-gray-700 mb-1">Content</label>
              <textarea
                className="w-full rounded px-3 py-2 bg-[#f6f7fa] border border-gray-200 focus:outline-none focus:border-[#00b2bb] text-sm min-h-[80px]"
                value={formContent}
                onChange={e => setFormContent(e.target.value)}
                />
            </div>
            <div className="flex justify-end gap-2">
              <button className="bg-gray-200 text-gray-700 px-6 py-2 rounded font-semibold" onClick={() => setAddModal(false)}>Cancel</button>
              <button className="bg-[#00b2bb] hover:bg-[#0097a1] text-white px-6 py-2 rounded font-semibold" onClick={handleAdd} disabled={!formTitle.trim() || !formContent.trim()}>Save</button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Modal */}
      {editModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-xl shadow-lg w-[420px] max-w-full p-8 relative">
            <button className="absolute top-4 right-4 text-gray-400 hover:text-[#00b2bb] transition text-2xl" onClick={() => setEditModal(false)}>&times;</button>
            <h2 className="text-lg font-semibold mb-4">Edit Reply Material</h2>
            <hr className="mb-4" />
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-700 mb-1">Material Type</label>
              <select
                className="w-full rounded px-3 py-2 bg-[#f6f7fa] border border-gray-200 focus:outline-none focus:border-[#00b2bb] text-sm"
                value={formType}
                onChange={e => setFormType(e.target.value)}
                >
                {materialTypes.map(mt => (
                    <option key={mt.value} value={mt.value}>{mt.label}</option>
                ))}
              </select>
            </div>
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-700 mb-1">Title</label>
              <input
                className="w-full rounded px-3 py-2 bg-[#f6f7fa] border border-gray-200 focus:outline-none focus:border-[#00b2bb] text-sm"
                value={formTitle}
                onChange={e => setFormTitle(e.target.value)}
                />
            </div>
            <div className="mb-6">
              <label className="block text-xs font-medium text-gray-700 mb-1">Content</label>
              <textarea
                className="w-full rounded px-3 py-2 bg-[#f6f7fa] border border-gray-200 focus:outline-none focus:border-[#00b2bb] text-sm min-h-[80px]"
                value={formContent}
                onChange={e => setFormContent(e.target.value)}
                />
            </div>
            <div className="flex justify-end gap-2">
              <button className="bg-gray-200 text-gray-700 px-6 py-2 rounded font-semibold" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="bg-[#00b2bb] hover:bg-[#0097a1] text-white px-6 py-2 rounded font-semibold" onClick={handleEdit} disabled={!formTitle.trim() || !formContent.trim()}>Save</button>
            </div>
          </div>
        </div>
      )}
      {/* Delete Modal */}
      {deleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-xl shadow-lg w-[400px] max-w-full p-8 relative">
            <button className="absolute top-4 right-4 text-gray-400 hover:text-[#00b2bb] transition text-2xl" onClick={() => setDeleteModal(false)}>&times;</button>
            <h2 className="text-lg font-semibold mb-4">Delete Reply Material</h2>
            <hr className="mb-4" />
            <div className="mb-6 text-gray-700">Are you sure you want to delete <span className="font-bold text-[#00b2bb]">{selectedMaterial?.title}</span>?</div>
            <div className="flex justify-end gap-2">
              <button className="bg-gray-200 text-gray-700 px-6 py-2 rounded font-semibold" onClick={() => setDeleteModal(false)}>Cancel</button>
              <button className="bg-[#00b2bb] hover:bg-[#0097a1] text-white px-6 py-2 rounded font-semibold" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReplyMaterialManager; 