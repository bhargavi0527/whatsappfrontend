import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Plus } from 'lucide-react';

const materialOptions = [
  { label: 'Text', value: 'Text' },
  { label: 'Image', value: 'Image' },
  { label: 'Template', value: 'Template' },
  { label: 'Chatbot', value: 'Chatbot' },
  { label: 'Sticker', value: 'Sticker' },
  { label: 'Video', value: 'Video' },
  { label: 'Sequence', value: 'Sequence' },
];

function MaterialDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef(null);
  const filtered = materialOptions.filter(opt => opt.label.toLowerCase().includes(search.toLowerCase()));

  useEffect(() => {
    if (!open) return;
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  return (
    <div className="relative w-64" ref={ref}>
      <button
        type="button"
        className="w-full flex items-center justify-between px-3 py-2 border border-gray-200 rounded bg-[#f6f7fa] text-xs focus:border-[#00b2bb] focus:ring-2 focus:ring-[#00b2bb]/20"
        onClick={() => setOpen(v => !v)}
      >
        {value || 'Select material'}
        <ChevronDown className="w-4 h-4 ml-2 text-gray-400" />
      </button>
      {open && (
        <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded shadow-lg max-h-64 overflow-y-auto overflow-hidden rounded-b-md">
          <div className="px-3 py-2 sticky top-0 bg-white z-10">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-full px-2 py-1 border border-gray-200 rounded text-xs focus:border-[#00b2bb]"
            />
          </div>
          <div
            className="px-3 py-1 text-[#00b2bb] font-semibold cursor-pointer hover:bg-[#e6fafd] text-xs"
            onClick={() => { onChange('Add new +'); setOpen(false); }}
          >
            Add new +
          </div>
          {filtered.map(opt => (
            <div
              key={opt.value}
              className="flex items-center justify-between px-3 py-1 text-gray-700 cursor-pointer hover:bg-[#e6fafd] text-xs"
              onClick={() => { onChange(opt.value); setOpen(false); }}
            >
              <span>{opt.label}</span>
              <Plus className="w-4 h-4 text-gray-400" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MaterialDropdown; 