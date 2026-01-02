import React, { useState, useRef, useEffect, useCallback } from 'react';
import { CheckSquare, Key, MessageCircle, Share2, X, ChevronDown, Plus, Bell, User as UserIcon, Users as UsersIcon, Edit2, Trash2, Search, Video as VideoIcon } from 'lucide-react';
import { AppLayout } from '@/components/Layout/AppLayout';
import MaterialDropdown from '@/components/Automation/MaterialDropdown';
import TealCheckbox from '@/components/Automation/TealCheckbox';
import KeywordActionTable from '@/components/Automation/KeywordActionTable';
import ReplyMaterialManager from '@/components/Automation/ReplyMaterialManager';
import ReplyMaterialSelector from '@/components/Automation/ReplyMaterialSelector';
import { keywordApi, keywordReplyApi } from '@/lib/api';

const menuItems = [
  { key: 'default', label: 'Default Action', icon: CheckSquare },
  { key: 'keyword', label: 'Keyword Action', icon: Key },
  { key: 'reply', label: 'Reply Material', icon: MessageCircle },
];

const days = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

const materialOptions = [
  { label: 'Text', value: 'Text' },
  { label: 'Image', value: 'Image' },
  { label: 'Template', value: 'Template' },
  { label: 'Chatbot', value: 'Chatbot' },
  { label: 'Sticker', value: 'Sticker' },
  { label: 'Video', value: 'Video' },
  { label: 'Sequence', value: 'Sequence' },
];

const defaultOptions = [
  {
    key: 'outOfHoursReply',
    label: 'When it is not working hours, reply the following',
    hasSelect: true,
  },
  {
    key: 'inHoursReply',
    label: 'When it is service online during working hours, reply the following',
    hasSelect: true,
  },
  {
    key: 'newChatNoKeyword',
    label: 'Send message when a new chat is started and no keyword search criteria is met',
    hasSelect: true,
  },
  {
    key: 'waitMinutes',
    label: 'During working hours, users wait more than',
    hasInput: true,
    hasSelect: true,
    inputSuffix: 'minutes without any reply and no keyword matched, reply the following',
  },
  {
    key: 'tagUnattended',
    label: 'Tag chat as "Unattended" after no reply for 15 mins.',
  },
  {
    key: 'fallback',
    label: 'Send the following fallback message if no keyword search criteria is met and no default action criteria is met.',
    hasSelect: true,
    col: 2,
  },
  {
    key: 'noResponse24h',
    label: 'If customer does not respond and it\'s not SOLVED, when it almost reaches 24 hours since last message, use the following reply',
    hasSelect: true,
    col: 2,
  },
  {
    key: 'expiredClosed',
    label: 'Expired or Closed chat will not be assigned to Bot but leave the last assignee in case of new message',
    col: 2,
  },
  {
    key: 'outOfOfficeAlways',
    label: 'During out of office, send out of office message always (even if a keyword match is found).',
    col: 2,
  },
  {
    key: 'roundRobin',
    label: 'Assign newly opened chats in round robin manner within users of the assigned team ',
    col: 2,
  },
];

export default function Automations() {
  const [selected, setSelected] = useState<'default' | 'keyword' | 'reply'>('default');
  const [workingHoursOpen, setWorkingHoursOpen] = useState(false);
  const [holidayMode, setHolidayMode] = useState(false);
  const [hours, setHours] = useState(
    days.map(() => ({ open: true, intervals: [{ from: '09:00', to: '23:59' }] }))
  );
  const [optionState, setOptionState] = useState(
    defaultOptions.reduce((acc, opt) => {
      acc[opt.key] = { checked: false, value: opt.hasInput ? 15 : '', material: '' };
      return acc;
    }, {})
  );
  const [materialDropdown, setMaterialDropdown] = useState({});
  const [materialValues, setMaterialValues] = useState({});
  const [checkboxes, setCheckboxes] = useState({
    outOfHours: false,
    inHours: false,
    newChatNoKeyword: false,
    waitMinutes: false,
    fallback: false,
    noResponse24h: false,
    expiredClosed: false,
    outOfOfficeAlways: false,
    roundRobin: false,
  });
  const [routingTab, setRoutingTab] = useState('user');
  const [showAddUser, setShowAddUser] = useState(false);
  const [selectedUser, setSelectedUser] = useState('Bot');
  const [editUserModalOpen, setEditUserModalOpen] = useState(false);
  const [materialName, setMaterialName] = useState('Assign to bot');
  const userOptions = ['Bot', 'Alice', 'Bob'];
  const users = [
    { id: 1, name: 'Bot' },
    { id: 2, name: 'Alice' },
    { id: 3, name: 'Bob' },
  ];
  const [editTeamModalOpen, setEditTeamModalOpen] = useState(false);
  const [teamMaterialName, setTeamMaterialName] = useState('Route to q2goz');
  const [selectedTeam, setSelectedTeam] = useState('q2goz');
  const teamOptions = ['q2goz', 'Alpha', 'Beta'];
  const [userMaterials, setUserMaterials] = useState([
    { id: 1, materialName: 'Assign to bot', user: 'Bot' },
  ]);
  const [teamMaterials, setTeamMaterials] = useState([
    { id: 1, materialName: 'Route to q2goz', team: 'q2goz' },
  ]);
  const [editingUserMaterial, setEditingUserMaterial] = useState(null);
  const [editingTeamMaterial, setEditingTeamMaterial] = useState(null);
  const [toast, setToast] = useState('');
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [keywords, setKeywords] = useState([]);
  const [matching, setMatching] = useState('fuzzy');
  const [fuzzyPercent, setFuzzyPercent] = useState(80);
  const [addKeywordModal, setAddKeywordModal] = useState(false);
  const [newKeyword, setNewKeyword] = useState('');
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<string[]>([]);
  const [currentKeywordId, setCurrentKeywordId] = useState<string | null>(null);
  const [keywordsList, setKeywordsList] = useState<any[]>([]); // for table refresh

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };

  const handleTimeChange = (dayIdx, intervalIdx, type, value) => {
    setHours(prev => {
      const updated = [...prev];
      updated[dayIdx] = { ...updated[dayIdx] };
      updated[dayIdx].intervals = updated[dayIdx].intervals.map((interval, idx) =>
        idx === intervalIdx ? { ...interval, [type]: value } : interval
      );
      return updated;
    });
  };

  const handleAddInterval = (dayIdx) => {
    setHours(prev => {
      const updated = [...prev];
      updated[dayIdx] = { ...updated[dayIdx] };
      updated[dayIdx].intervals = [
        ...updated[dayIdx].intervals,
        { from: '09:00', to: '17:00' }
      ];
      return updated;
    });
  };

  const handleToggleOpen = (dayIdx) => {
    setHours(prev => {
      const updated = [...prev];
      updated[dayIdx] = { ...updated[dayIdx], open: !updated[dayIdx].open };
      return updated;
    });
  };

  const handleOptionCheck = (key) => {
    setOptionState((prev) => ({
      ...prev,
      [key]: { ...prev[key], checked: !prev[key].checked },
    }));
  };

  const handleMaterialSelect = (key, value) => {
    setOptionState((prev) => ({
      ...prev,
      [key]: { ...prev[key], material: value },
    }));
    setMaterialDropdown((prev) => ({ ...prev, [key]: false }));
  };

  const handleInputChange = (key, value) => {
    setOptionState((prev) => ({
      ...prev,
      [key]: { ...prev[key], value },
    }));
  };

  const handleMaterialChange = (key, value) => {
    setMaterialValues(prev => ({ ...prev, [key]: value }));
  };

  const handleCheckbox = key => setCheckboxes(prev => ({ ...prev, [key]: !prev[key] }));

  // Handlers for add/edit/delete
  const handleEditUser = (mat) => {
    setEditingUserMaterial(mat);
    setMaterialName(mat.materialName);
    setSelectedUser(mat.user);
    setEditUserModalOpen(true);
  };
  const handleEditTeam = (mat) => {
    setEditingTeamMaterial(mat);
    setTeamMaterialName(mat.materialName);
    setSelectedTeam(mat.team);
    setEditTeamModalOpen(true);
  };
  const handleSaveUser = () => {
    if (editingUserMaterial) {
      setUserMaterials(userMaterials.map(m => m.id === editingUserMaterial.id ? { ...m, materialName, user: selectedUser } : m));
      showToast('User routing updated');
    } else {
      setUserMaterials([...userMaterials, { id: Date.now(), materialName, user: selectedUser }]);
      showToast('User routing added');
    }
    setEditUserModalOpen(false);
    setEditingUserMaterial(null);
  };
  const handleSaveTeam = () => {
    if (editingTeamMaterial) {
      setTeamMaterials(teamMaterials.map(m => m.id === editingTeamMaterial.id ? { ...m, materialName: teamMaterialName, team: selectedTeam } : m));
      showToast('Team routing updated');
    } else {
      setTeamMaterials([...teamMaterials, { id: Date.now(), materialName: teamMaterialName, team: selectedTeam }]);
      showToast('Team routing added');
    }
    setEditTeamModalOpen(false);
    setEditingTeamMaterial(null);
  };
  const handleDeleteUser = (id) => {
    setUserMaterials(userMaterials.filter(m => m.id !== id));
    showToast('User routing deleted');
  };
  const handleDeleteTeam = (id) => {
    setTeamMaterials(teamMaterials.filter(m => m.id !== id));
    showToast('Team routing deleted');
  };
  const handleAddUser = () => {
    setEditingUserMaterial(null);
    setMaterialName('');
    setSelectedUser(userOptions[0]);
    setEditUserModalOpen(true);
  };
  const handleAddTeam = () => {
    setEditingTeamMaterial(null);
    setTeamMaterialName('');
    setSelectedTeam(teamOptions[0]);
    setEditTeamModalOpen(true);
  };

  const handleDeleteInterval = (dayIdx, intervalIdx) => {
    setHours(prev => {
      const updated = [...prev];
      updated[dayIdx] = { ...updated[dayIdx] };
      updated[dayIdx].intervals = updated[dayIdx].intervals.filter((_, idx) => idx !== intervalIdx);
      return updated;
    });
  };

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('openAddKeywordModal', handler);
    return () => window.removeEventListener('openAddKeywordModal', handler);
  }, []);

  // Fetch keywords for table refresh
  useEffect(() => {
    keywordApi.getKeywords().then(setKeywordsList).catch(() => {});
  }, []);

  return (
    <>
      <div className="flex min-h-screen bg-gradient-to-br from-[#f8fafc] via-[#f7f8fa] to-[#e6fafd]">
        <div className="flex-1 overflow-auto bg-[#f8fafc] p-0">
          <div className="w-full max-w-full mx-auto px-12 bg-transparent rounded-xl">
            {/* Horizontal Menu Bar (static, enhanced) */}
            <div className="sticky top-0 z-20 flex items-center gap-2 mb-8 border-b pb-2 bg-[#00b2bb] rounded-xl shadow-sm px-4" style={{minHeight: 56}}>
              {menuItems.map(item => (
                <button
                  key={item.key}
                  className={`flex items-center gap-2 px-5 py-3 rounded-lg transition font-semibold text-base focus:outline-none
                    ${selected === item.key ? 'bg-[#e6fafd] text-[#00b2bb] shadow-sm' : 'text-white hover:bg-[#00b2bb]/80'}
                  `}
                  style={selected === item.key ? { fontWeight: 700 } : {}}
                  onClick={() => setSelected(item.key as 'default' | 'keyword' | 'reply')}
                >
                  <item.icon className={`w-6 h-6 ${selected === item.key ? 'text-[#00b2bb]' : 'text-white/80'}`} />
                  {item.label}
                </button>
              ))}
            </div>
            {/* Tab Content */}
            {selected === 'default' && (
              <div className="w-full px-0 py-8">
                <div className="border-2 border-gray-300 rounded-3xl p-8 bg-white shadow-md w-full">
                  <h2 className="text-sm font-semibold mb-6">
                    Check when the keyword reply does not match, according to the set working time, use the default reply.
                  </h2>
                  <hr className="mb-8" />
                  {/* Working Hours Section */}
                  <div className="flex items-center gap-4 mb-8">
                    <span className="font-medium text-sm">Current Working hours :</span>
                    <button className="px-6 py-2 bg-[#00b2bb] text-white rounded-full font-semibold shadow-sm" onClick={() => setWorkingHoursOpen(true)}>Set Working Hours</button>
                  </div>
                  {/* Professional Card Container */}
                  <div className="w-full bg-white rounded-2xl shadow-lg border border-gray-300 relative" style={{ overflow: 'hidden', boxShadow: '0 4px 24px 0 rgba(0,0,0,0.06)' }}>
                    <div className="flex items-stretch w-full min-h-[520px] pt-8 pb-6 px-8">
                      {/* Left column: First 5 options */}
                      <div className="w-1/2 pr-6 flex flex-col divide-y divide-gray-100" style={{ borderRight: '2px solid #e5e7eb' }}>
                        {defaultOptions.slice(0, 5).map((opt, idx) => (
                          <div key={opt.key} className={`flex flex-col gap-1 py-5 ${idx === 0 ? '' : ''} group`}> 
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleOptionCheck(opt.key)}
                                className="focus:outline-none"
                              >
                                <TealCheckbox checked={optionState[opt.key]?.checked} />
                              </button>
                              <label className="block text-sm font-medium text-gray-700">{opt.label}</label>
                            </div>
                            <div className="flex items-center gap-2 mt-2">
                              {opt.hasInput && (
                                <input
                                  type="number"
                                  min="1"
                                  className="w-20 px-2 py-1 border border-gray-200 rounded text-xs bg-[#f6f7fa] focus:border-[#00b2bb]"
                                  value={optionState[opt.key].value}
                                  onChange={e => handleInputChange(opt.key, e.target.value)}
                                  disabled={!optionState[opt.key].checked}
                                />
                              )}
                              {opt.inputSuffix && (
                                <span className="text-xs text-gray-500">{opt.inputSuffix}</span>
                              )}
                              {opt.hasSelect && (
                                <MaterialDropdown
                                  value={optionState[opt.key].material}
                                  onChange={val => handleMaterialSelect(opt.key, val)}
                                />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      {/* Right column: Remaining options */}
                      <div className="w-1/2 pl-6 flex flex-col divide-y divide-gray-100">
                        {defaultOptions.slice(5).map((opt, idx) => (
                          <div key={opt.key} className={`flex flex-col gap-1 py-5 group`}>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleOptionCheck(opt.key)}
                                className="focus:outline-none"
                              >
                                <TealCheckbox checked={optionState[opt.key]?.checked} />
                              </button>
                              <label className="block text-sm font-medium text-gray-700">{opt.label}</label>
                            </div>
                            <div className="flex items-center gap-2 mt-2">
                              {opt.hasInput && (
                                <input
                                  type="number"
                                  min="1"
                                  className="w-20 px-2 py-1 border border-gray-200 rounded text-xs bg-[#f6f7fa] focus:border-[#00b2bb]"
                                  value={optionState[opt.key].value}
                                  onChange={e => handleInputChange(opt.key, e.target.value)}
                                  disabled={!optionState[opt.key].checked}
                                />
                              )}
                              {opt.inputSuffix && (
                                <span className="text-xs text-gray-500">{opt.inputSuffix}</span>
                              )}
                              {opt.hasSelect && (
                                <MaterialDropdown
                                  value={optionState[opt.key].material}
                                  onChange={val => handleMaterialSelect(opt.key, val)}
                                />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-end px-8 pb-6">
                      <button className="px-8 py-2 bg-[#00b2bb] text-white rounded font-semibold text-base shadow hover:bg-[#0097a1] transition">Save settings</button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {selected === 'keyword' && (
              <KeywordActionTable />
            )}
            {selected === 'reply' && (
              <ReplyMaterialManager />
            )}
            {/* Removed routing tab content */}
          </div>
        </div>
      </div>
      {/* Edit Modal for Assign to User */}
      {editUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="bg-white rounded-xl shadow-lg w-[700px] max-w-full p-6 relative">
            <button className="absolute top-4 right-4 text-gray-400 hover:text-[#00b2bb] transition" onClick={() => { setEditUserModalOpen(false); setEditingUserMaterial(null); }}>
              <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>
            </button>
            <h2 className="text-lg font-semibold mb-3">Assign to User Material</h2>
            <hr className="mb-5" />
            <div className="mb-5">
              <label className="block text-xs font-medium text-gray-700 mb-1">Material name</label>
              <input
                className="w-full rounded px-3 py-2 bg-[#f6f7fa] border border-gray-200 focus:outline-none focus:border-[#00b2bb] text-sm"
                value={materialName}
                onChange={e => setMaterialName(e.target.value)}
              />
            </div>
            <div className="mb-7">
              <label className="block text-xs font-medium text-gray-700 mb-1">Selected User</label>
              <select
                className="w-full rounded px-3 py-2 bg-[#f6f7fa] border border-gray-200 focus:outline-none focus:border-[#00b2bb] text-sm"
                value={selectedUser}
                onChange={e => setSelectedUser(e.target.value)}
              >
                {userOptions.map(u => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end">
              <button
                className="bg-[#00b2bb] hover:bg-[#0097a1] text-white font-semibold px-7 py-2 rounded shadow text-sm transition"
                onClick={handleSaveUser}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Modal for Assign to Team */}
      {editTeamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="bg-white rounded-xl shadow-lg w-[700px] max-w-full p-6 relative">
            <button className="absolute top-4 right-4 text-gray-400 hover:text-[#00b2bb] transition" onClick={() => { setEditTeamModalOpen(false); setEditingTeamMaterial(null); }}>
              <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>
            </button>
            <h2 className="text-lg font-semibold mb-3">New Routing Material</h2>
            <hr className="mb-5" />
            <div className="mb-5">
              <label className="block text-xs font-medium text-gray-700 mb-1">Material name</label>
              <input
                className="w-full rounded px-3 py-2 bg-[#f6f7fa] border border-gray-200 focus:outline-none focus:border-[#00b2bb] text-sm"
                value={teamMaterialName}
                onChange={e => setTeamMaterialName(e.target.value)}
              />
            </div>
            <div className="mb-7">
              <label className="block text-xs font-medium text-gray-700 mb-1">Selected Team</label>
              <select
                className="w-full rounded px-3 py-2 bg-[#f6f7fa] border border-gray-200 focus:outline-none focus:border-[#00b2bb] text-sm"
                value={selectedTeam}
                onChange={e => setSelectedTeam(e.target.value)}
              >
                {teamOptions.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end">
              <button
                className="bg-[#00b2bb] hover:bg-[#0097a1] text-white font-semibold px-7 py-2 rounded shadow text-sm transition"
                onClick={handleSaveTeam}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Modal for Set Working Hours */}
      {workingHoursOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="bg-white rounded-xl shadow-lg w-[500px] max-w-full p-8 relative">
            <button className="absolute top-4 right-4 text-gray-400 hover:text-[#00b2bb] transition text-2xl" onClick={() => setWorkingHoursOpen(false)}>
              &times;
            </button>
            <h2 className="text-xl font-semibold mb-6">Set Working Hours</h2>
            <hr className="mb-6" />
            <div className="flex items-center gap-4 mb-6">
              <span className="font-medium">Holiday Mode :</span>
              <div className="flex items-center gap-2">
                <span className="text-gray-500">Off</span>
                <button
                  className={`w-12 h-6 flex items-center rounded-full px-1 transition-colors duration-200 focus:outline-none ${holidayMode ? 'bg-[#00b2bb]' : 'bg-gray-200'}`}
                  onClick={() => setHolidayMode(v => !v)}
                >
                  <span className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform duration-200 ${holidayMode ? 'translate-x-6' : ''}`}></span>
                </button>
                <span className="text-gray-500">On</span>
              </div>
            </div>
            <div className="mb-6">
              <span className="font-medium">Working hours :</span>
              <div className="mt-4 space-y-3">
                {days.map((day, idx) => (
                  <div key={day} className="flex items-center gap-3">
                    <span className="w-24 text-base text-gray-700">{day}</span>
                    <button
                      className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold transition-colors duration-200 focus:outline-none ${hours[idx].open ? 'bg-[#e6fafd] text-[#00b2bb]' : 'bg-gray-200 text-gray-500'}`}
                      onClick={() => handleToggleOpen(idx)}
                    >
                      <span className={`w-3 h-3 rounded-full mr-1 ${hours[idx].open ? 'bg-[#00b2bb]' : 'bg-gray-400'}`}></span>
                      {hours[idx].open ? 'Open' : 'Closed'}
                    </button>
                    {hours[idx].open && hours[idx].intervals.map((interval, iIdx) => (
                      <div key={iIdx} className="flex items-center gap-1">
                        <input
                          type="time"
                          className="px-2 py-1 border border-gray-200 rounded text-sm bg-[#f6f7fa] focus:border-[#00b2bb]"
                          value={interval.from}
                          onChange={e => handleTimeChange(idx, iIdx, 'from', e.target.value)}
                        />
                        <span className="text-sm">to</span>
                        <input
                          type="time"
                          className="px-2 py-1 border border-gray-200 rounded text-sm bg-[#f6f7fa] focus:border-[#00b2bb]"
                          value={interval.to}
                          onChange={e => handleTimeChange(idx, iIdx, 'to', e.target.value)}
                        />
                        {iIdx > 0 && (
                          <button
                            className="ml-1 w-6 h-6 flex items-center justify-center text-gray-400 hover:text-red-500 rounded-full border border-transparent hover:border-red-200 transition"
                            onClick={() => handleDeleteInterval(idx, iIdx)}
                            title="Delete interval"
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><line x1="4" y1="4" x2="12" y2="12"/><line x1="12" y1="4" x2="4" y2="12"/></svg>
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      className="ml-2 w-8 h-8 flex items-center justify-center border border-[#00b2bb] rounded text-[#00b2bb] hover:bg-[#e6fafd] text-xl"
                      onClick={() => handleAddInterval(idx)}
                    >
                      +
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-end mt-8">
              <button
                className="px-8 py-2 bg-[#00b2bb] text-white rounded font-semibold text-lg shadow hover:bg-[#0097a1] transition"
                onClick={() => setWorkingHoursOpen(false)}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Add Keyword Action Modal (stepper, professional, teal/gray/white) */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="bg-white rounded-2xl shadow-lg w-full max-w-4xl p-12 relative">
            <button className="absolute top-4 right-4 text-gray-400 hover:text-[#00b2bb] transition text-2xl" onClick={() => setOpen(false)}>&times;</button>
            {/* Stepper */}
            <div className="flex items-center justify-center mb-10">
              <div className="flex flex-col items-center w-1/2">
                <div className={`w-10 h-10 flex items-center justify-center rounded-full border-2 ${step === 1 ? 'border-[#00b2bb] bg-[#e6fafd] text-[#00b2bb]' : 'border-gray-300 bg-white text-gray-400'}`}>1</div>
                <span className={`mt-2 text-sm font-semibold ${step === 1 ? 'text-[#00b2bb]' : 'text-gray-400'}`}>Trigger Keyword</span>
              </div>
              <div className="flex-1 h-0.5 bg-dotted bg-repeat-x bg-[length:12px_2px] mx-2" style={{ backgroundImage: 'repeating-linear-gradient(to right, #00b2bb, #00b2bb 8px, transparent 8px, transparent 12px)' }} />
              <div className="flex flex-col items-center w-1/2">
                <div className={`w-10 h-10 flex items-center justify-center rounded-full border-2 ${step === 2 ? 'border-[#00b2bb] bg-[#e6fafd] text-[#00b2bb]' : 'border-gray-300 bg-white text-gray-400'}`}>2</div>
                <span className={`mt-2 text-sm font-semibold ${step === 2 ? 'text-[#00b2bb]' : 'text-gray-400'}`}>Reply Action</span>
              </div>
            </div>
            {/* Step 1 Content */}
            {step === 1 && (
              <div className="bg-[#f7f8fa] rounded-xl p-8">
                <div className="mb-6 flex items-center gap-4">
                  <label className="font-medium text-gray-700 w-32">Keyword(s):</label>
                  <div className="flex-1 flex gap-2 flex-wrap">
                    {keywords.map((kw, idx) => (
                      <span key={idx} className="bg-[#e6fafd] text-[#00b2bb] rounded px-3 py-1 text-xs font-semibold flex items-center gap-1">
                        {kw}
                        <button className="ml-1 text-[#00b2bb] hover:text-red-500" onClick={() => setKeywords(keywords.filter((_, i) => i !== idx))}><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                    <button
                      className="border border-dashed border-[#00b2bb] text-[#00b2bb] rounded px-4 py-2 text-xs font-semibold hover:bg-[#e6fafd] transition"
                      onClick={() => setAddKeywordModal(true)}
                    >
                      Add Keyword +
                    </button>
                  </div>
                </div>
                <div className="mb-8 flex items-center gap-8">
                  <label className="font-medium text-gray-700 w-32">Message matching methods:</label>
                  <div className="flex gap-8">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" className="accent-[#00b2bb]" checked={matching === 'fuzzy'} onChange={() => setMatching('fuzzy')} />
                      <span className="text-gray-700">Fuzzy matching</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" className="accent-[#00b2bb]" checked={matching === 'exact'} onChange={() => setMatching('exact')} />
                      <span className="text-gray-700">Exact matching</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" className="accent-[#00b2bb]" checked={matching === 'contains'} onChange={() => setMatching('contains')} />
                      <span className="text-gray-700">Contains</span>
                    </label>
                  </div>
                </div>
                {matching === 'fuzzy' && (
                  <div className="mb-8 flex flex-col items-center">
                    <div className="w-full flex items-center gap-2">
                      <span className="text-xs text-gray-500">0%</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={fuzzyPercent}
                        onChange={e => setFuzzyPercent(Number(e.target.value))}
                        className="flex-1 accent-[#00b2bb] h-2 rounded-lg appearance-none cursor-pointer"
                      />
                      <span className="text-xs text-gray-500">100%</span>
                    </div>
                    <div className="mt-2 text-xs text-[#00b2bb] font-semibold border border-[#00b2bb] bg-[#e6fafd] rounded px-3 py-1">{fuzzyPercent}%</div>
                  </div>
                )}
                <div className="flex gap-4 justify-end mt-8">
                  <button
                    className="bg-[#00b2bb] hover:bg-[#0097a1] text-white px-6 py-2 rounded shadow font-semibold"
                    onClick={async () => {
                      // Create keyword in backend
                      try {
                        const created = await keywordApi.createKeyword({
                          terms: keywords.map(kw => ({ value: kw })),
                          matching_type: matching,
                          replies: [],
                        });
                        setCurrentKeywordId(created.id);
                        setStep(2);
                      } catch (err) {
                        showToast('Failed to create keyword: ' + (err.message || ''));
                      }
                    }}
                  >Next step</button>
                  <button className="bg-gray-200 text-gray-700 px-6 py-2 rounded font-semibold">Save changes</button>
                </div>
              </div>
            )}
            {/* Step 2 Content */}
            {step === 2 && (
              <>
                <button className="mb-4 text-[#00b2bb] font-semibold flex items-center gap-2" onClick={async () => {
                  // Optionally delete the just-created keyword to avoid orphans
                  if (currentKeywordId) {
                    try { await keywordApi.deleteKeyword(currentKeywordId); } catch {}
                  }
                  setCurrentKeywordId(null);
                  setStep(1);
                }}>&larr; Back</button>
                <ReplyMaterialSelector
                  selectedMaterialIds={selectedMaterialIds}
                  onChange={setSelectedMaterialIds}
                  onSave={async () => {
                    if (!currentKeywordId) return;
                    try {
                      await keywordReplyApi.addKeywordReplies(currentKeywordId, selectedMaterialIds);
                      // Optionally refetch keywords for table refresh
                      const updated = await keywordApi.getKeywords();
                      setKeywordsList(updated);
                      showToast('Saved!');
                      setOpen(false);
                    } catch (err) {
                      showToast('Failed to save: ' + (err.message || ''));
                    }
                  }}
                  onCancel={() => {
                    showToast('Cancelled');
                    setOpen(false);
                  }}
                  onAdd={() => showToast('Add new material (implement logic)')}
                />
              </>
            )}
          </div>
        </div>
      )}
      {/* Add Keyword Modal */}
      {addKeywordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-xl shadow-lg w-[400px] max-w-full p-6 relative">
            <button className="absolute top-4 right-4 text-gray-400 hover:text-[#00b2bb] transition text-2xl" onClick={() => setAddKeywordModal(false)}>&times;</button>
            <h2 className="text-lg font-semibold mb-4">Add Keyword</h2>
            <hr className="mb-4" />
            <input
              type="text"
              className="w-full rounded px-3 py-2 bg-[#f6f7fa] border border-gray-200 focus:outline-none focus:border-[#00b2bb] text-base mb-6"
              placeholder="Please input a keyword."
              value={newKeyword}
              onChange={e => setNewKeyword(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && newKeyword.trim()) {
                  setKeywords([...keywords, newKeyword.trim()]);
                  setNewKeyword('');
                  setAddKeywordModal(false);
                }
              }}
            />
            <div className="flex justify-end">
              <button
                className={`px-8 py-2 rounded font-semibold shadow transition ${newKeyword.trim() ? 'bg-[#00b2bb] text-white hover:bg-[#0097a1]' : 'bg-gray-200 text-gray-500 cursor-not-allowed'}`}
                disabled={!newKeyword.trim()}
                onClick={() => {
                  if (newKeyword.trim()) {
                    setKeywords([...keywords, newKeyword.trim()]);
                    setNewKeyword('');
                    setAddKeywordModal(false);
                  }
                }}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
} 