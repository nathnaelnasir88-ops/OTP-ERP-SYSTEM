import React, { useState } from 'react';
import { X, ShieldCheck, Lock, Layers, Plus } from 'lucide-react';
import { Client, Employee, PriorityLevel, ServiceLine } from '../../../types';
import {
  SERVICE_LINE_DEFINITIONS,
  SERVICE_LINE_LIST
} from '../../../utils/operationsWorkflow';

interface NewOperationsProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  clients: Client[];
  employees: Employee[];
  onCreate: (params: {
    projectId: string;
    name: string;
    clientId: string;
    serviceLine: ServiceLine;
    budget: number;
    startDate: string;
    endDate: string;
    priority: PriorityLevel;
    deliverables: string;
  }) => void;
}

export const NewOperationsProjectModal: React.FC<NewOperationsProjectModalProps> = ({
  isOpen,
  onClose,
  clients,
  onCreate
}) => {
  const [serviceLine, setServiceLine] = useState<ServiceLine>('Video Production');
  const [name, setName] = useState('');
  const [clientId, setClientId] = useState(clients[0]?.id || '');
  const [budget, setBudget] = useState(950000);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [priority, setPriority] = useState<PriorityLevel>('High');
  const [deliverables, setDeliverables] = useState('');

  if (!isOpen) return null;

  const serviceDef = SERVICE_LINE_DEFINITIONS[serviceLine];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate({
      projectId: `PRJ-${new Date().getFullYear().toString().slice(-2)}-${Math.floor(10 + Math.random() * 89)}`,
      name: name.trim(),
      clientId: clientId || clients[0]?.id || '',
      serviceLine,
      budget,
      startDate,
      endDate,
      priority,
      deliverables: deliverables.trim() || serviceDef.description
    });
    setName('');
    setDeliverables('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Launch New Production Workflow Project"
    >
      <div className="bg-white rounded-t-[28px] sm:rounded-[28px] max-w-2xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 text-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1d1d1f] text-white text-[10px] font-semibold mb-1">
              <Layers className="w-3 h-3" />
              <span>ROL-01 Production Supervisor</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-[#1d1d1f]">
              Launch Production Operations Project
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full bg-[#f5f6f8] hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          {/* Step 1: Select Service Line */}
          <div>
            <label className="block text-xs font-bold text-[#1d1d1f] mb-2">
              1. Select Agency Service Line *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SERVICE_LINE_LIST.map((svc) => {
                const def = SERVICE_LINE_DEFINITIONS[svc];
                const selected = serviceLine === svc;
                return (
                  <button
                    key={svc}
                    type="button"
                    onClick={() => setServiceLine(svc)}
                    className={`p-3 rounded-2xl text-left border transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#1d1d1f] text-white border-[#1d1d1f] shadow-xs'
                        : 'bg-[#f8f9fb] text-[#1d1d1f] border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-mono opacity-75">{def.code}</span>
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: def.accentColor }}
                      />
                    </div>
                    <div className="font-bold text-xs mt-1 truncate">{def.shortName}</div>
                    <div className={`text-[10px] mt-0.5 ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                      {def.stages.length} locked stages
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Workflow Preview */}
          <div className="p-3.5 rounded-2xl bg-[#f5f6f8] border border-slate-200/80 space-y-2">
            <div className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
              <span>Auto-Generated Sequential Pipeline ({serviceDef.id})</span>
              <span className="text-[10px] text-slate-500 font-normal">Note-Only Handoffs</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {serviceDef.stages.map((s) => (
                <div
                  key={s.stageNumber}
                  className="p-2.5 rounded-xl bg-white border border-slate-200/70 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400">
                      STAGE {s.stageNumber}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-[#1d7dfa]">
                      {s.roleCode}
                    </span>
                  </div>
                  <div className="font-bold text-xs text-[#1d1d1f] leading-tight">{s.name}</div>
                  <div className="text-[10px] text-slate-500 truncate">{s.roleTitle}</div>
                  <div className="flex items-center gap-1 text-[10px] pt-1">
                    {s.qcGate ? (
                      <span className="inline-flex items-center gap-1 text-indigo-700 font-semibold">
                        <ShieldCheck className="w-3 h-3" /> QC Gate: YES
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <Lock className="w-3 h-3" /> Auto-Unlocks Next
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Project Details */}
          <div>
            <label htmlFor="new-ops-name" className="block text-xs font-bold text-[#1d1d1f] mb-1">
              2. Project Name *
            </label>
            <input
              id="new-ops-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`e.g. Abyssinia Bank ${serviceLine} Q1 Campaign`}
              className="w-full min-h-[44px] px-3.5 py-2.5 border border-slate-200 rounded-2xl text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#1d7dfa]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-ops-client" className="block text-xs font-bold text-[#1d1d1f] mb-1">
                Client Organization *
              </label>
              <select
                id="new-ops-client"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-2xl bg-white text-xs"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="new-ops-budget" className="block text-xs font-bold text-[#1d1d1f] mb-1">
                Contract Budget (ETB)
              </label>
              <input
                id="new-ops-budget"
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-2xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="new-ops-start" className="block text-xs font-bold text-[#1d1d1f] mb-1">
                Start Date
              </label>
              <input
                id="new-ops-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 border border-slate-200 rounded-2xl text-xs"
              />
            </div>
            <div>
              <label htmlFor="new-ops-end" className="block text-xs font-bold text-[#1d1d1f] mb-1">
                Target Delivery
              </label>
              <input
                id="new-ops-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 border border-slate-200 rounded-2xl text-xs"
              />
            </div>
            <div>
              <label htmlFor="new-ops-priority" className="block text-xs font-bold text-[#1d1d1f] mb-1">
                Priority
              </label>
              <select
                id="new-ops-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="w-full min-h-[44px] px-3 py-2 border border-slate-200 rounded-2xl bg-white text-xs"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="new-ops-deliverables" className="block text-xs font-bold text-[#1d1d1f] mb-1">
              Scope &amp; Deliverables Summary
            </label>
            <textarea
              id="new-ops-deliverables"
              rows={2}
              value={deliverables}
              onChange={(e) => setDeliverables(e.target.value)}
              placeholder={serviceDef.description}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-2xl text-xs"
            />
          </div>

          <div className="pt-3 flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 border border-slate-200 rounded-full text-slate-700 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[#1d1d1f] hover:bg-slate-800 text-white rounded-full font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Launch {serviceDef.shortName} Pipeline</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
