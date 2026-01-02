import React, { useEffect, useState } from 'react';
import { Edit2, Trash2, CheckCircle, Plus } from 'lucide-react';
import { replyMaterialApi, ReplyMaterial } from '@/lib/api';

const materialTypes = [
  { label: 'Text', value: 'text' },
  { label: 'Image', value: 'image' },
  { label: 'Video', value: 'video' },
  { label: 'Document', value: 'document' },
  { label: 'Stickers', value: 'stickers' },
  { label: 'Chatbots', value: 'chatbots' },
  { label: 'Sequences', value: 'sequences' },
  { label: 'Templates', value: 'templates' },
];

interface ReplyMaterialSelectorProps {
  selectedMaterialIds: string[];
  onChange: (ids: string[]) => void;
  onSave: () => void;
  onCancel: () => void;
  onAdd: () => void;
  disabled?: boolean;
}

const ReplyMaterialSelector: React.FC<ReplyMaterialSelectorProps> = ({
  selectedMaterialIds,
  onChange,
  onSave,
  onCancel,
  onAdd,
  disabled,
}) => {
  const [materials, setMaterials] = useState<ReplyMaterial[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('text');

  useEffect(() => {
    setLoading(true);
    replyMaterialApi.getMaterials()
      .then(setMaterials)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filteredMaterials = materials.filter(mat => mat.type === filter);

  const handleSelect = (id: string) => {
    if (selectedMaterialIds.includes(id)) {
      onChange(selectedMaterialIds.filter(mid => mid !== id));
    } else {
      onChange([...selectedMaterialIds, id]);
    }
  };

  return (
    <div className="flex w-full min-h-[400px]">
      {/* Left: Type menu */}
      <div className="w-48 bg-white rounded-2xl shadow border border-gray-100 mr-8 p-4 flex flex-col">
        <div className="mb-4 text-xs font-bold text-gray-500 uppercase tracking-wider pl-2">Material Types</div>
        {materialTypes.map(mt => (
          <button
            key={mt.value}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg mb-1 font-medium transition text-sm ${filter === mt.value ? 'bg-[#e6fafd] text-[#00b2bb]' : 'text-gray-700 hover:bg-gray-100'}`}
            onClick={() => setFilter(mt.value)}
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: filter === mt.value ? '#00b2bb' : '#e6fafd' }} />
            {mt.label}
          </button>
        ))}
      </div>
      {/* Right: Material cards */}
      <div className="flex-1 flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-800">Select Reply Materials</h3>
          <button
            className="bg-[#00b2bb] hover:bg-[#0097a1] text-white font-semibold px-5 py-2 rounded-lg shadow flex items-center gap-2 text-sm transition"
            onClick={onAdd}
            type="button"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
        {loading ? (
          <div className="text-center text-gray-500 py-16 text-lg">Loading...</div>
        ) : error ? (
          <div className="text-center text-red-500 py-16 text-lg">{error}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMaterials.map(mat => {
              const selected = selectedMaterialIds.includes(mat.id.toString());
              return (
                <div
                  key={mat.id}
                  className={`bg-white rounded-xl shadow p-6 relative border-2 transition cursor-pointer flex flex-col min-h-[140px] ${selected ? 'border-[#00b2bb] ring-2 ring-[#00b2bb]' : 'border-gray-100 hover:border-[#00b2bb]/40'}`}
                  onClick={() => handleSelect(mat.id.toString())}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#00b2bb] text-base">{mat.title}</span>
                      <span className="ml-2 px-2 py-0.5 rounded bg-[#e6fafd] text-xs text-[#00b2bb] font-semibold">{mat.type}</span>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        className="hover:text-[#00b2bb] p-1"
                        title="Edit"
                        onClick={e => { e.stopPropagation(); /* TODO: handle edit */ }}
                        type="button"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        className="hover:text-red-500 p-1"
                        title="Delete"
                        onClick={e => { e.stopPropagation(); /* TODO: handle delete */ }}
                        type="button"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="text-gray-600 mt-2 text-sm flex-1">{mat.preview}</div>
                  <div className="absolute top-4 right-4">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={e => { e.stopPropagation(); handleSelect(mat.id.toString()); }}
                      className="accent-green-500 w-5 h-5 rounded-full border-2 border-gray-300 focus:ring-0"
                      style={{ boxShadow: selected ? '0 0 0 2px #00b2bb' : undefined }}
                    />
                  </div>
                  {selected && (
                    <CheckCircle className="absolute bottom-4 right-4 text-green-500 w-6 h-6" />
                  )}
                </div>
              );
            })}
            {filteredMaterials.length === 0 && (
              <div className="col-span-full text-center text-gray-400 py-16 text-lg">No reply materials found.</div>
            )}
          </div>
        )}
        <div className="flex gap-4 justify-end mt-8">
          <button
            className="bg-gray-200 text-gray-700 px-6 py-2 rounded font-semibold"
            onClick={onCancel}
            type="button"
            disabled={disabled}
          >
            Cancel
          </button>
          <button
            className={`bg-[#00b2bb] hover:bg-[#0097a1] text-white px-6 py-2 rounded font-semibold transition ${selectedMaterialIds.length === 0 || disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={onSave}
            type="button"
            disabled={selectedMaterialIds.length === 0 || !!disabled}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReplyMaterialSelector; 