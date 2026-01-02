import React, { useState, useEffect } from 'react';
import { X, Search } from 'lucide-react';
import { keywordApi, Keyword, replyMaterialApi, ReplyMaterial, keywordReplyApi } from '@/lib/api';

function KeywordActionTable() {
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  // Modal state as before
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [editKeywords, setEditKeywords] = useState<string[]>([]);
  const [editMatching, setEditMatching] = useState('exact');
  const [editAddKeywordModal, setEditAddKeywordModal] = useState(false);
  const [editNewKeyword, setEditNewKeyword] = useState('');
  const [materials, setMaterials] = useState<ReplyMaterial[]>([]);
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<string[]>([]);

  // Fetch from backend
  useEffect(() => {
    setLoading(true);
    keywordApi.getKeywords()
      .then(setKeywords)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Fetch reply materials for selection
  useEffect(() => {
    replyMaterialApi.getMaterials()
      .then(setMaterials)
      .catch(() => {});
  }, []);

  // Add handler (example, you may want to show a modal/form)
  const handleAdd = async (data: Omit<Keyword, 'id' | 'trigger_count'>) => {
    setLoading(true);
    try {
      const newKeyword = await keywordApi.createKeyword(data);
      setKeywords((prev) => [...prev, newKeyword]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Edit handler
  const handleEdit = async (id: string, data: Partial<Keyword>) => {
    setLoading(true);
    try {
      const updated = await keywordApi.updateKeyword(id, data);
      setKeywords((prev) => prev.map((k) => k.id === id ? updated : k));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete handler
  const handleDelete = async (id: string) => {
    setLoading(true);
    try {
      await keywordApi.deleteKeyword(id);
      setKeywords((prev) => prev.filter((k) => k.id !== id));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Filtered list
  const filtered = keywords.filter(row =>
    row.terms.map(t => t.value).join(' ').toLowerCase().includes(search.toLowerCase()) ||
    row.replies.map(r => r.material_id).join(' ').toLowerCase().includes(search.toLowerCase()) ||
    row.matching_type.toLowerCase().includes(search.toLowerCase())
  );

  // Edit modal local state
  useEffect(() => {
    if (editModal && editIdx !== null && keywords[editIdx]) {
      setEditKeywords([...keywords[editIdx].terms.map(t => t.value)]);
      setEditMatching(keywords[editIdx].matching_type);
      setSelectedMaterialIds(keywords[editIdx].replies.map(r => r.material_id));
    }
  }, [editModal, editIdx]);

  const handleDeleteKeyword = (idx: number) => {
    setEditKeywords(editKeywords.filter((_, i) => i !== idx));
  };
  const handleEditKeyword = (idx: number) => {
    setEditIdx(idx);
    setEditModal(true);
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 md:px-8 py-8">
      {loading && <div>Loading...</div>}
      {error && <div className="text-red-500">{error}</div>}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800 mb-1">Add Keyword Action List</h2>
          <div className="text-xs text-gray-500 font-medium">
            <span className="font-bold text-gray-700">Note:</span> When the message matches the keyword, automatically reply
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search..."
              className="pl-10 pr-4 py-2 rounded-lg border border-gray-200 bg-[#f6f7fa] text-sm focus:outline-none focus:border-[#00b2bb] min-w-[220px]"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          </div>
          <button className="bg-[#00b2bb] hover:bg-[#0097a1] text-white font-semibold px-6 py-2 rounded-lg shadow transition" onClick={() => { window.dispatchEvent(new CustomEvent('openAddKeywordModal')); }}>Add keyword action</button>
        </div>
      </div>
      <div className="bg-white rounded-2xl shadow border border-gray-200 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-[#f6f7fa] text-gray-700">
              <th className="py-3 px-4 text-left font-semibold">Keyword</th>
              <th className="py-3 px-4 text-left font-semibold">Triggered</th>
              <th className="py-3 px-4 text-left font-semibold">Matching method</th>
              <th className="py-3 px-4 text-left font-semibold">Reply material</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((row, i) => (
              <tr key={row.id}>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-2">
                    {row.terms.map((kw, idx) => (
                      <span key={idx} className="inline-block bg-gray-100 rounded px-3 py-1 text-gray-700 font-mono text-xs">{kw.value}</span>
                    ))}
                  </div>
                </td>
                <td className="py-3 px-4"><span className="inline-block bg-gray-100 rounded px-2 py-1 text-gray-700 font-bold text-xs">{row.trigger_count}</span></td>
                <td className="py-3 px-4">{row.matching_type}</td>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-2 mb-2">
                    {row.replies.map((r, idx) => (
                      <span key={idx} className="inline-block border border-orange-300 bg-orange-50 text-orange-600 rounded px-3 py-1 text-xs">{r.material_id}</span>
                    ))}
                  </div>
                  <div className="flex gap-2 mt-1">
                    <button className="p-2 rounded bg-gray-100 hover:bg-[#e6fafd] text-gray-500 hover:text-[#00b2bb]" title="Edit" onClick={() => handleEdit(row.id, {/* your edit data here */})}><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19.5 3 21l1.5-4L16.5 3.5z"/></svg></button>
                    <button className="p-2 rounded bg-gray-100 hover:bg-red-100 text-gray-500 hover:text-red-500" title="Delete" onClick={() => handleDelete(row.id)}><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 0v12m4-12v12"/></svg></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Edit Modal (full form, teal/gray/white) */}
      {editModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-xl shadow-lg w-[500px] max-w-full p-8 relative">
            <button className="absolute top-4 right-4 text-gray-400 hover:text-[#00b2bb] transition text-2xl" onClick={() => setEditModal(false)}>&times;</button>
            <h2 className="text-lg font-semibold mb-4">Edit Keyword Action</h2>
            <hr className="mb-4" />
            <div className="mb-6 flex items-center gap-4">
              <label className="font-medium text-gray-700 w-32">Keyword(s):</label>
              <div className="flex-1 flex gap-2 flex-wrap">
                {editKeywords.map((kw, idx) => (
                  <span key={idx} className="bg-[#e6fafd] text-[#00b2bb] rounded px-3 py-1 text-xs font-semibold flex items-center gap-1">
                    {kw}
                    <button className="ml-1 text-[#00b2bb] hover:text-red-500" onClick={() => handleDeleteKeyword(idx)}><X className="w-3 h-3" /></button>
                  </span>
                ))}
                <button
                  className="border border-dashed border-[#00b2bb] text-[#00b2bb] rounded px-4 py-2 text-xs font-semibold hover:bg-[#e6fafd] transition"
                  onClick={() => setEditAddKeywordModal(true)}
                >
                  Add Keyword +
                </button>
              </div>
            </div>
            <div className="mb-8 flex items-center gap-8">
              <label className="font-medium text-gray-700 w-32">Message matching methods:</label>
              <div className="flex gap-8">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" className="accent-[#00b2bb]" checked={editMatching === 'fuzzy'} onChange={() => setEditMatching('fuzzy')} />
                  <span className="text-gray-700">Fuzzy matching</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" className="accent-[#00b2bb]" checked={editMatching === 'exact'} onChange={() => setEditMatching('exact')} />
                  <span className="text-gray-700">Exact matching</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" className="accent-[#00b2bb]" checked={editMatching === 'contains'} onChange={() => setEditMatching('contains')} />
                  <span className="text-gray-700">Contains</span>
                </label>
              </div>
            </div>
            <div className="mb-8 flex items-center gap-8">
              <label className="font-medium text-gray-700 w-32">Reply Materials:</label>
              <div className="flex-1">
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                  {materials.map(mat => (
                    <label key={mat.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedMaterialIds.includes(mat.id.toString())}
                        onChange={e => {
                          if (e.target.checked) {
                            setSelectedMaterialIds(ids => [...ids, mat.id.toString()]);
                          } else {
                            setSelectedMaterialIds(ids => ids.filter(id => id !== mat.id.toString()));
                          }
                        }}
                        className="accent-[#00b2bb]"
                      />
                      <span className="text-xs text-gray-700">{mat.title} <span className="ml-1 text-gray-400">({mat.type})</span></span>
                    </label>
                  ))}
                </div>
                <div className="mt-2 text-xs text-gray-500">Select one or more reply materials to associate with this keyword.</div>
              </div>
            </div>
            <div className="flex gap-4 justify-end mt-8">
              <button
                className="bg-[#00b2bb] hover:bg-[#0097a1] text-white px-6 py-2 rounded shadow font-semibold"
                onClick={async () => {
                  // Save keyword edits
                  if (editIdx === null) return;
                  setLoading(true);
                  try {
                    // Update keyword terms and matching type
                    const updated = await keywordApi.updateKeyword(keywords[editIdx].id, {
                      terms: editKeywords.map(kw => ({ value: kw })),
                      matching_type: editMatching,
                    });
                    // Save reply material associations
                    await keywordReplyApi.addKeywordReplies(updated.id, selectedMaterialIds);
                    // Refetch keywords to update UI
                    const newKeywords = await keywordApi.getKeywords();
                    setKeywords(newKeywords);
                    setEditModal(false);
                  } catch (err: any) {
                    setError(err.message);
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading || editKeywords.length === 0}
              >
                {loading ? 'Saving...' : 'Save'}
              </button>
              <button className="bg-gray-200 text-gray-700 px-6 py-2 rounded font-semibold" onClick={() => setEditModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      {/* Add Keyword Modal for Edit */}
      {editAddKeywordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-xl shadow-lg w-[400px] max-w-full p-6 relative">
            <button className="absolute top-4 right-4 text-gray-400 hover:text-[#00b2bb] transition text-2xl" onClick={() => setEditAddKeywordModal(false)}>&times;</button>
            <h2 className="text-lg font-semibold mb-4">Add Keyword</h2>
            <hr className="mb-4" />
            <input
              type="text"
              className="w-full rounded px-3 py-2 bg-[#f6f7fa] border border-gray-200 focus:outline-none focus:border-[#00b2bb] text-base mb-6"
              placeholder="Please input a keyword."
              value={editNewKeyword}
              onChange={e => setEditNewKeyword(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && editNewKeyword.trim()) {
                  setEditKeywords([...editKeywords, editNewKeyword.trim()]);
                  setEditNewKeyword('');
                  setEditAddKeywordModal(false);
                }
              }}
            />
            <div className="flex justify-end">
              <button
                className={`px-8 py-2 rounded font-semibold shadow transition ${editNewKeyword.trim() ? 'bg-[#00b2bb] text-white hover:bg-[#0097a1]' : 'bg-gray-200 text-gray-500 cursor-not-allowed'}`}
                disabled={!editNewKeyword.trim()}
                onClick={() => {
                  if (editNewKeyword.trim()) {
                    setEditKeywords([...editKeywords, editNewKeyword.trim()]);
                    setEditNewKeyword('');
                    setEditAddKeywordModal(false);
                  }
                }}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default KeywordActionTable; 