import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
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
  defaultClientId?: string;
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
  defaultClientId,
  onCreate
}) => {
  const [serviceLine, setServiceLine] = useState<ServiceLine>('Video Production');
  const [name, setName] = useState('');
  const [clientId, setClientId] = useState(defaultClientId || clients[0]?.id || '');
  const [budget, setBudget] = useState(500000);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [priority, setPriority] = useState<PriorityLevel>('High');
  const [deliverables, setDeliverables] = useState('');

  useEffect(() => {
    if (isOpen) {
      setClientId(defaultClientId || clients[0]?.id || '');
    }
  }, [isOpen, defaultClientId, clients]);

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
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="New Project"
    >
      <div className="bg-white rounded-t-2xl sm:rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-xl border border-slate-200 text-xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">New Project</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div>
            <label htmlFor="new-ops-client" className="block text-xs font-medium text-slate-700 mb-1">
              Client
            </label>
            <select
              id="new-ops-client"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-lg bg-white text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Service</label>
            <div className="flex flex-wrap gap-1.5">
              {SERVICE_LINE_LIST.map((svc) => {
                const def = SERVICE_LINE_DEFINITIONS[svc];
                const selected = serviceLine === svc;
                return (
                  <button
                    key={svc}
                    type="button"
                    onClick={() => setServiceLine(svc)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {def.shortName}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5">
              {serviceDef.stages.map((s) => s.name).join(' → ')}
            </p>
          </div>

          <div>
            <label htmlFor="new-ops-name" className="block text-xs font-medium text-slate-700 mb-1">
              Project Name *
            </label>
            <input
              id="new-ops-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`e.g. ${serviceDef.shortName} Q2 Campaign`}
              className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="new-ops-budget" className="block text-xs font-medium text-slate-700 mb-1">
                Budget (ETB)
              </label>
              <input
                id="new-ops-budget"
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono tabular-nums text-slate-900 focus:outline-hidden focus:border-slate-900"
              />
            </div>
            <div>
              <label htmlFor="new-ops-start" className="block text-xs font-medium text-slate-700 mb-1">
                Start Date
              </label>
              <input
                id="new-ops-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
              />
            </div>
            <div>
              <label htmlFor="new-ops-end" className="block text-xs font-medium text-slate-700 mb-1">
                Due Date
              </label>
              <input
                id="new-ops-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="new-ops-priority" className="block text-xs font-medium text-slate-700 mb-1">
                Priority
              </label>
              <select
                id="new-ops-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-lg bg-white text-xs text-slate-900"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="new-ops-deliverables" className="block text-xs font-medium text-slate-700 mb-1">
                Note (Optional)
              </label>
              <input
                id="new-ops-deliverables"
                type="text"
                value={deliverables}
                onChange={(e) => setDeliverables(e.target.value)}
                placeholder="Key deliverables or brief link"
                className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
              />
            </div>
          </div>

          <div className="pt-3 flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[40px] px-4 py-2 border border-slate-200 rounded-lg text-slate-700 font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[40px] px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium cursor-pointer"
            >
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
