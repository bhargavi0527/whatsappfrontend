import React from 'react';

const items = [
  { type: 'input', label: 'Start' },
  { type: 'default', label: 'Message' },
  { type: 'default', label: 'Buttons' },
  { type: 'default', label: 'Condition' },
  { type: 'default', label: 'API Call' },
  { type: 'output', label: 'End' },
];

export function Palette() {
  const onDragStart = (event: React.DragEvent, type: string, label: string) => {
    event.dataTransfer.setData('application/flow-node-type', type);
    event.dataTransfer.setData('application/flow-node-label', label);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="w-52 border-r bg-white p-3 space-y-2">
      <h2 className="text-sm font-semibold text-gray-700">Message types</h2>
      <div className="grid grid-cols-1 gap-2 mt-2">
        {items.map((item) => (
          <div
            key={item.label}
            draggable
            onDragStart={(e) => onDragStart(e, item.type, item.label)}
            className="cursor-move rounded border p-2 text-sm hover:bg-gray-50"
          >
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}


