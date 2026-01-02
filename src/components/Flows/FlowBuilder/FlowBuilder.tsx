import React, { useCallback, useMemo, useRef, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  Connection,
  Edge,
  Node,
  OnConnect,
  useEdgesState,
  useNodesState,
  Handle,
  Position,
} from 'reactflow';
import 'reactflow/dist/style.css';

import { Palette } from './Palette';
import { flowsApi } from '@/lib/api';

type FlowNodeData = { label: string; kind?: 'start'|'message'|'buttons'|'condition'|'api'|'end'|'group'; config?: Record<string, any> } & Record<string, unknown>;

function NodeCard({ data, type }: { data: FlowNodeData; type?: string }) {
  return (
    <div className={`relative rounded-lg border p-2 shadow-sm min-w-[160px] ${String(data.kind)==='group' ? 'bg-[#f8fafc]' : 'bg-white'}`}>
      {/* Handles */}
      {(type !== 'input' && String(data.kind) !== 'group') && <Handle type="target" position={Position.Top} />}
      {/* Multiple outputs for buttons and condition */}
      {String(data.kind) === 'group' ? null : data.kind === 'buttons' ? (
        <div className="absolute -bottom-2 left-0 right-0 flex justify-center gap-6">
          <Handle id="btn1" type="source" position={Position.Bottom} />
          <Handle id="btn2" type="source" position={Position.Bottom} />
          <Handle id="btn3" type="source" position={Position.Bottom} />
        </div>
      ) : data.kind === 'condition' ? (
        <div className="absolute -bottom-2 left-0 right-0 flex justify-center gap-8">
          <Handle id="yes" type="source" position={Position.Bottom} />
          <Handle id="no" type="source" position={Position.Bottom} />
        </div>
      ) : (
        (type !== 'output' && String(data.kind) !== 'group') && <Handle type="source" position={Position.Bottom} />
      )}
      <div className="text-[10px] uppercase tracking-wide text-gray-500">{data.kind || 'node'}</div>
      <div className="font-medium text-sm">{data.label}</div>
      {data.kind === 'buttons' && (
        <div className="mt-1 text-[10px] text-gray-500">{(data.config?.options || ['Option 1', 'Option 2', 'Option 3']).join(', ')}</div>
      )}
    </div>
  );
}

export function FlowBuilder() {
  const initialNodes = useMemo<Node<FlowNodeData>[]>(() => [
    {
      id: 'start',
      type: 'input',
      position: { x: 150, y: 50 },
      data: { label: 'Start' },
    },
  ], []);

  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNodeData>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const onConnect = useCallback<OnConnect>((params: Edge | Connection) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)), []);

  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    const type = event.dataTransfer.getData('application/flow-node-type');
    const label = event.dataTransfer.getData('application/flow-node-label');
    const bounds = reactFlowWrapper.current?.getBoundingClientRect();
    const position = {
      x: (event.clientX - (bounds?.left ?? 0)) - 200, // adjust for palette width
      y: (event.clientY - (bounds?.top ?? 0)),
    };
    const id = `${type}-${Date.now()}`;
    const newNode: Node<FlowNodeData> = {
      id,
      type: type as Node['type'],
      position,
      data: { label: label || type, kind: mapTypeToKind(type), config: {} },
    };
    setNodes((nds) => nds.concat(newNode));
  }, [setNodes]);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const nodeTypes = useMemo(() => ({
    default: (props: any) => <NodeCard {...props} type="default" />,
    input: (props: any) => <NodeCard {...props} type="input" />,
    output: (props: any) => <NodeCard {...props} type="output" />,
  }), []);

  function mapTypeToKind(type?: string): FlowNodeData['kind'] {
    switch (type) {
      case 'input':
        return 'start';
      case 'output':
        return 'end';
      default:
        return 'message';
    }
  }

  // Basic persistence
  const serialize = () => ({ nodes, edges });
  const save = async () => {
    localStorage.setItem('flow:nodes', JSON.stringify(nodes));
    localStorage.setItem('flow:edges', JSON.stringify(edges));
    try {
      await flowsApi.save({ name: 'default', definition: serialize() });
    } catch {}
  };
  const load = async () => {
    try {
      const remote = await flowsApi.get('default').catch(() => null as any);
      if (remote?.definition) {
        setNodes(remote.definition.nodes || []);
        setEdges(remote.definition.edges || []);
        return;
      }
      const n = JSON.parse(localStorage.getItem('flow:nodes') || '[]');
      const e = JSON.parse(localStorage.getItem('flow:edges') || '[]');
      setNodes(n);
      setEdges(e);
    } catch {}
  };
  const reset = () => {
    setNodes(initialNodes);
    setEdges([]);
  };

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  const updateSelectedNode = (partial: Partial<FlowNodeData>) => {
    if (!selectedNodeId) return;
    setNodes(nds => nds.map(n => n.id === selectedNodeId ? { ...n, data: { ...n.data, ...partial } } : n));
  };

  const onNodeClick = (_: any, node: Node<FlowNodeData>) => {
    setSelectedNodeId(node.id);
  };

  const deleteSelected = () => {
    if (!selectedNodeId) return;
    setNodes(nds => nds.filter(n => n.id !== selectedNodeId));
    setEdges(eds => eds.filter(e => e.source !== selectedNodeId && e.target !== selectedNodeId));
    setSelectedNodeId(null);
  };

  // Group selected nodes into a parent "Screen Group"
  const groupSelected = () => {
    const selected = nodes.filter(n => (n as any).selected);
    if (selected.length < 2) return;
    const minX = Math.min(...selected.map(n => n.position.x));
    const minY = Math.min(...selected.map(n => n.position.y));
    const maxX = Math.max(...selected.map(n => n.position.x + (n.width || 180)));
    const maxY = Math.max(...selected.map(n => n.position.y + (n.height || 100)));
    const groupId = `group-${Date.now()}`;
    const groupNode: Node<FlowNodeData> = {
      id: groupId,
      type: 'default',
      position: { x: minX - 24, y: minY - 40 },
      data: { label: 'Screen Group', kind: 'group' },
      style: { padding: 8, background: '#f8fafc' },
    } as any;
    // Re-parent children
    const updated = nodes.map(n => (n as any).selected ? ({
      ...n,
      parentNode: groupId,
      extent: 'parent' as const,
      position: { x: n.position.x - (minX - 24), y: n.position.y - (minY - 40) },
    } as Node<FlowNodeData>) : n);
    setNodes([...updated, groupNode]);
    setSelectedNodeId(groupId);
  };

  // Basic validation
  function validate(): string[] {
    const errors: string[] = [];
    const starts = nodes.filter(n => (n.type === 'input'));
    if (starts.length !== 1) errors.push('There must be exactly one Start node.');
    for (const n of nodes) {
      if (!n.data?.label) errors.push(`Node ${n.id} is missing a label.`);
    }
    // unreachable: nodes with no incoming edges except start
    const incoming = new Map(nodes.map(n => [n.id, 0] as [string, number]));
    edges.forEach(e => incoming.set(e.target, (incoming.get(e.target) || 0) + 1));
    nodes.filter(n => n.type !== 'input').forEach(n => {
      if ((incoming.get(n.id) || 0) === 0) errors.push(`Node ${n.data?.label || n.id} is unreachable.`);
    });
    return errors;
  }

  return (
    <div className="h-full flex">
      <Palette />
      <div className="flex-1 flex flex-col">
        <div className="border-b bg-white p-2 flex items-center gap-2">
          <button className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 text-sm" onClick={reset}>New</button>
          <button className="px-3 py-1 rounded bg-[#00b2b8] hover:bg-[#00949a] text-white text-sm" onClick={save}>Save</button>
          <button className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 text-sm" onClick={load}>Load</button>
          <button className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 text-sm" onClick={groupSelected}>Group</button>
          <button className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 text-sm" onClick={() => {
            const json = JSON.stringify(serialize(), null, 2);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = 'flow.json'; a.click();
            URL.revokeObjectURL(url);
          }}>Export JSON</button>
          <div className="ml-auto text-xs text-gray-500">Drag from left, connect with arrows</div>
          <button
            className="px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-xs"
            onClick={() => {
              const errs = validate();
              if (errs.length === 0) {
                alert('Validation passed');
              } else {
                alert('Issues:\n' + errs.join('\n'));
              }
            }}
          >
            Validate
          </button>
          {selectedNode && (
            <button className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-600 text-xs" onClick={deleteSelected}>Delete</button>
          )}
        </div>
        <div className="flex-1" ref={reactFlowWrapper} onDrop={onDrop} onDragOver={onDragOver}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            fitView
            nodeTypes={nodeTypes}
          >
            <MiniMap />
            <Controls />
            <Background gap={16} size={1} />
          </ReactFlow>
        </div>
      </div>
      {/* Right inspector placeholder */}
      <div className="w-72 border-l bg-white p-3 text-sm hidden md:block">
        <div className="font-semibold mb-2">Inspector</div>
        {!selectedNode ? (
          <div className="text-gray-500">Select a node to edit.</div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-500">Label</label>
              <input
                className="mt-1 w-full border rounded px-2 py-1 text-sm"
                value={String(selectedNode.data?.label || '')}
                onChange={(e) => updateSelectedNode({ label: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs text-gray-500">Type</label>
              <div className="mt-1 text-gray-700 text-sm capitalize">{selectedNode.data?.kind || 'node'}</div>
            </div>
            {selectedNode.data?.kind === 'message' && (
              <div>
                <label className="text-xs text-gray-500">Message</label>
                <textarea
                  className="mt-1 w-full border rounded px-2 py-1 text-sm h-24"
                  value={String(selectedNode.data?.config?.message || '')}
                  onChange={(e) => updateSelectedNode({ config: { ...(selectedNode.data?.config || {}), message: e.target.value } })}
                />
              </div>
            )}
            {selectedNode.data?.kind === 'buttons' && (
              <div>
                <label className="text-xs text-gray-500">Button Labels (comma separated)</label>
                <input
                  className="mt-1 w-full border rounded px-2 py-1 text-sm"
                  value={String((selectedNode.data?.config?.options || ['Yes','No','Other']).join(', '))}
                  onChange={(e) => updateSelectedNode({ config: { ...(selectedNode.data?.config || {}), options: e.target.value.split(',').map(s=>s.trim()).slice(0,3) } })}
                />
                <div className="text-[10px] text-gray-500 mt-1">Outputs map to btn1/btn2/btn3 handles.</div>
              </div>
            )}
            {selectedNode.data?.kind === 'api' && (
              <div>
                <label className="text-xs text-gray-500">API URL</label>
                <input
                  className="mt-1 w-full border rounded px-2 py-1 text-sm"
                  value={String(selectedNode.data?.config?.url || '')}
                  onChange={(e) => updateSelectedNode({ config: { ...(selectedNode.data?.config || {}), url: e.target.value } })}
                />
              </div>
            )}
            {selectedNode.data?.kind === 'condition' && (
              <div>
                <label className="text-xs text-gray-500">Condition Expression</label>
                <input
                  className="mt-1 w-full border rounded px-2 py-1 text-sm"
                  placeholder="e.g. payload.score > 5"
                  value={String(selectedNode.data?.config?.expr || '')}
                  onChange={(e) => updateSelectedNode({ config: { ...(selectedNode.data?.config || {}), expr: e.target.value } })}
                />
                <div className="text-[10px] text-gray-500 mt-1">Yes → handle id "yes", No → handle id "no".</div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}


