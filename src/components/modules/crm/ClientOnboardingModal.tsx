import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Film,
  Palette,
  Globe,
  Compass,
  Share2,
  Megaphone,
  FileText,
  Receipt,
  Minus,
  Plus,
  ArrowRight,
  ShieldCheck,
  X,
  Layers,
  Calendar,
  Clock,
  Sliders,
  Zap,
  Trash2,
  RefreshCw,
  Pencil,
  Upload
} from 'lucide-react';
import { ClientLogoBadge } from '../../common/ClientLogoBadge';
import {
  AdPlatform,
  AppModule,
  Client,
  ClientServicePackage,
  Employee,
  ERPDistributionMode,
  ManualDistributionModules,
  ManualPostingSlot,
  SMMPlatform,
  SocialHubItem,
  UserRole
} from '../../../types';
import {
  ALL_AD_PLATFORMS,
  ALL_SMM_PLATFORMS,
  ClientDistributionPlan,
  ClientDistributionResult,
  ClientOnboardingDraft,
  createDefaultServicePackage,
  DEFAULT_MANUAL_MODULES,
  formatPostingScheduleSummary,
  generateAutoPostingSlots,
  previewClientDistribution,
  WEEKDAY_OPTIONS
} from '../../../utils/clientDistribution';

interface ClientOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  actorRole: UserRole;
  actorName: string;
  /** When provided, modal opens in Edit Client mode */
  editingClient?: Client | null;
  /** Existing client social slots used to pre-populate Manual schedule when editing */
  existingSocialItems?: SocialHubItem[];
  /** Optional default kickoff YYYY-MM-DD (e.g., matching the active CRM month) */
  defaultStartDate?: string;
  onCreateClientWithDistribution: (params: {
    clientDraft: ClientOnboardingDraft;
    servicePackage: ClientServicePackage;
    actorRoleOverride?: UserRole;
    actorNameOverride?: string;
  }) => ClientDistributionResult;
  onUpdateClientWithDistribution?: (params: {
    clientId: string;
    clientDraft: ClientOnboardingDraft;
    servicePackage: ClientServicePackage;
    syncToERP?: boolean;
    actorRoleOverride?: UserRole;
    actorNameOverride?: string;
  }) => { ok: true; client: Client; syncedSocialSlots: number; addedProjects: number } | { ok: false; error: string };
  onNavigateToModule: (module: AppModule, subSection?: string) => void;
}

interface CounterFieldProps {
  id: string;
  label: string;
  sublabel: string;
  unit: string;
  value: number;
  min?: number;
  max: number;
  icon: React.ComponentType<{ className?: string }>;
  onChange: (next: number) => void;
}

const ServiceCounterCard: React.FC<CounterFieldProps> = ({
  id,
  label,
  sublabel,
  unit,
  value,
  min = 0,
  max,
  icon: Icon,
  onChange
}) => {
  const isActive = value > 0;
  return (
    <div
      className={`rounded-xl border p-3 transition-colors ${
        isActive
          ? 'border-[#FCB713] bg-[#FCB713]/5'
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              isActive ? 'bg-[#FCB713] text-[#1d1d1f]' : 'bg-slate-100 text-[#545454]'
            }`}
          >
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <label htmlFor={id} className="block text-xs font-bold text-[#1d1d1f] leading-tight">
              {label}
            </label>
            <span className="block text-[11px] text-[#545454] mt-0.5 leading-snug">{sublabel}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label={`Decrease ${label}`}
            data-testid={`${id}-dec`}
            onClick={() => onChange(Math.max(min, value - 1))}
            disabled={value <= min}
            className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center text-[#1d1d1f] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <input
            id={id}
            data-testid={`${id}-input`}
            type="number"
            min={min}
            max={max}
            value={value}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              onChange(Number.isNaN(parsed) ? 0 : Math.max(min, Math.min(max, parsed)));
            }}
            className="w-12 h-7 text-center text-xs font-bold font-mono tabular-nums border border-slate-200 rounded-lg bg-white text-[#1d1d1f] focus:outline-hidden focus:border-[#1d1d1f]"
          />
          <button
            type="button"
            aria-label={`Increase ${label}`}
            data-testid={`${id}-inc`}
            onClick={() => onChange(Math.min(max, value + 1))}
            disabled={value >= max}
            className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center text-[#1d1d1f] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div className="mt-2 text-[10px] font-medium text-[#545454] flex items-center justify-between">
        <span>{unit}</span>
        <span className={isActive ? 'text-[#1d1d1f] font-semibold' : 'text-slate-400'}>
          {isActive ? 'Included in scope' : 'Not included'}
        </span>
      </div>
    </div>
  );
};

const TIME_PRESETS = ['09:00 AM', '10:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM'];

export const ClientOnboardingModal: React.FC<ClientOnboardingModalProps> = ({
  isOpen,
  onClose,
  employees,
  actorRole,
  actorName,
  editingClient = null,
  existingSocialItems = [],
  defaultStartDate,
  onCreateClientWithDistribution,
  onUpdateClientWithDistribution,
  onNavigateToModule
}) => {
  const isEditMode = Boolean(editingClient);

  const [companyName, setCompanyName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [logoError, setLogoError] = useState<string | null>(null);
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [industry, setIndustry] = useState('Commercial & Retail');
  const [address, setAddress] = useState('Bole, Addis Ababa');
  const [assignedAccountManagerId, setAssignedAccountManagerId] = useState(
    employees[0]?.id || 'emp-3'
  );
  const [status, setStatus] = useState<Client['status']>('Active');
  const [notes, setNotes] = useState('');

  // General Accepted Price ONLY (strictly manual — NEVER auto-calculated)
  const [acceptedPriceInput, setAcceptedPriceInput] = useState<string>('');
  const acceptedPriceValue = Math.max(0, Number(acceptedPriceInput) || 0);

  const [servicePackage, setServicePackage] = useState<ClientServicePackage>(() =>
    createDefaultServicePackage()
  );
  const [syncToERPOnEdit, setSyncToERPOnEdit] = useState(true);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdPlan, setCreatedPlan] = useState<ClientDistributionPlan | null>(null);
  const [editSuccess, setEditSuccess] = useState<{
    client: Client;
    syncedSocialSlots: number;
    addedProjects: number;
  } | null>(null);

  const initKeyRef = React.useRef<string | null>(null);

  // Initialize form ONLY when modal transitions open or switches target client (never on background context updates)
  useEffect(() => {
    if (!isOpen) {
      initKeyRef.current = null;
      return;
    }
    const nextKey = editingClient ? `edit:${editingClient.id}` : `create:${defaultStartDate || 'now'}`;
    if (initKeyRef.current === nextKey) return;
    initKeyRef.current = nextKey;

    setSubmitError(null);
    setCreatedPlan(null);
    setEditSuccess(null);
    setSyncToERPOnEdit(true);

    if (editingClient) {
      setCompanyName(editingClient.companyName);
      setLogoUrl(editingClient.logoUrl || '');
      setLogoError(null);
      setContactPerson(editingClient.contactPerson);
      setEmail(editingClient.email);
      setPhone(editingClient.phone);
      setIndustry(editingClient.industry);
      setAddress(editingClient.address);
      setAssignedAccountManagerId(editingClient.assignedAccountManagerId || employees[0]?.id || 'emp-3');
      setStatus(editingClient.status);
      setNotes(editingClient.notes || '');
      setAcceptedPriceInput(editingClient.contractValue > 0 ? String(editingClient.contractValue) : '');

      const basePkg = createDefaultServicePackage();
      const existingPkg = editingClient.servicePackage;
      const clientUnpostedSlots: ManualPostingSlot[] = existingSocialItems
        .filter((i) => i.clientId === editingClient.id && i.status !== 'Posted Successfully')
        .map((i) => ({
          id: i.id,
          title: i.title,
          contentType: i.contentType,
          platform: i.platform,
          scheduledDate: i.scheduledDate,
          scheduledTime: i.scheduledTime
        }));

      setServicePackage({
        ...basePkg,
        ...(existingPkg || {}),
        startDate: existingPkg?.startDate || defaultStartDate || basePkg.startDate,
        distributionMode: existingPkg?.distributionMode || 'auto',
        postingSchedule: {
          daysOfWeek: existingPkg?.postingSchedule?.daysOfWeek?.length
            ? existingPkg.postingSchedule.daysOfWeek
            : [1, 3, 5],
          defaultTime: existingPkg?.postingSchedule?.defaultTime || '10:00 AM',
          customSlots:
            existingPkg?.postingSchedule?.customSlots?.length
              ? existingPkg.postingSchedule.customSlots
              : clientUnpostedSlots
        },
        manualModules: {
          ...DEFAULT_MANUAL_MODULES,
          ...(existingPkg?.manualModules || {})
        }
      });
    } else {
      const freshPkg = createDefaultServicePackage();
      if (defaultStartDate) {
        freshPkg.startDate = defaultStartDate;
      }
      setCompanyName('');
      setLogoUrl('');
      setLogoError(null);
      setContactPerson('');
      setEmail('');
      setPhone('');
      setIndustry('Commercial & Retail');
      setAddress('Bole, Addis Ababa');
      setAssignedAccountManagerId(employees[0]?.id || 'emp-3');
      setStatus('Active');
      setNotes('');
      setAcceptedPriceInput('');
      setServicePackage(freshPkg);
    }
  }, [isOpen, editingClient, defaultStartDate, employees, existingSocialItems]);

  const distributionMode: ERPDistributionMode = servicePackage.distributionMode || 'auto';
  const postingSchedule = servicePackage.postingSchedule || {
    daysOfWeek: [1, 3, 5],
    defaultTime: '10:00 AM',
    customSlots: []
  };
  const manualModules: ManualDistributionModules = {
    ...DEFAULT_MANUAL_MODULES,
    ...(servicePackage.manualModules || {})
  };

  // Live auto-generated preview slots based on selected posting weekdays & default time
  const autoPreviewSlots = useMemo(
    () =>
      generateAutoPostingSlots({
        companyName: companyName.trim() || 'Client',
        videosPerMonth: servicePackage.videosPerMonth,
        graphicsPerMonth: servicePackage.graphicsPerMonth,
        smmPlatforms: servicePackage.smmPlatforms,
        startDate: servicePackage.startDate,
        daysOfWeek: postingSchedule.daysOfWeek,
        defaultTime: postingSchedule.defaultTime,
        seedPrefix: 'auto-slot'
      }),
    [
      companyName,
      servicePackage.videosPerMonth,
      servicePackage.graphicsPerMonth,
      servicePackage.smmPlatforms,
      servicePackage.startDate,
      postingSchedule.daysOfWeek,
      postingSchedule.defaultTime
    ]
  );

  const distributionPreview = useMemo(
    () => previewClientDistribution(servicePackage, acceptedPriceValue),
    [servicePackage, acceptedPriceValue]
  );

  if (!isOpen) return null;

  const setDistributionMode = (mode: ERPDistributionMode) => {
    setServicePackage((prev) => {
      const currentSlots = prev.postingSchedule?.customSlots || [];
      const shouldSeedManual = mode === 'manual' && currentSlots.length === 0;
      const seeded = shouldSeedManual
        ? generateAutoPostingSlots({
            companyName: companyName.trim() || 'Client',
            videosPerMonth: prev.videosPerMonth,
            graphicsPerMonth: prev.graphicsPerMonth,
            smmPlatforms: prev.smmPlatforms,
            startDate: prev.startDate,
            daysOfWeek: prev.postingSchedule?.daysOfWeek || [1, 3, 5],
            defaultTime: prev.postingSchedule?.defaultTime || '10:00 AM',
            seedPrefix: `manual-${Date.now()}`
          })
        : currentSlots;
      return {
        ...prev,
        distributionMode: mode,
        postingSchedule: {
          daysOfWeek: prev.postingSchedule?.daysOfWeek || [1, 3, 5],
          defaultTime: prev.postingSchedule?.defaultTime || '10:00 AM',
          customSlots: seeded
        },
        manualModules: {
          ...DEFAULT_MANUAL_MODULES,
          ...(prev.manualModules || {})
        }
      };
    });
  };

  const toggleWeekday = (day: number) => {
    setServicePackage((prev) => {
      const existing = prev.postingSchedule?.daysOfWeek || [1, 3, 5];
      const next = existing.includes(day)
        ? existing.filter((d) => d !== day)
        : [...existing, day];
      return {
        ...prev,
        postingSchedule: {
          daysOfWeek: next.length > 0 ? next : [day],
          defaultTime: prev.postingSchedule?.defaultTime || '10:00 AM',
          customSlots: prev.postingSchedule?.customSlots || []
        }
      };
    });
  };

  const updateDefaultTime = (defaultTime: string) => {
    setServicePackage((prev) => ({
      ...prev,
      postingSchedule: {
        daysOfWeek: prev.postingSchedule?.daysOfWeek || [1, 3, 5],
        defaultTime,
        customSlots: prev.postingSchedule?.customSlots || []
      }
    }));
  };

  const updateCustomSlot = (slotId: string, patch: Partial<ManualPostingSlot>) => {
    setServicePackage((prev) => ({
      ...prev,
      postingSchedule: {
        daysOfWeek: prev.postingSchedule?.daysOfWeek || [1, 3, 5],
        defaultTime: prev.postingSchedule?.defaultTime || '10:00 AM',
        customSlots: (prev.postingSchedule?.customSlots || []).map((s) =>
          s.id === slotId ? { ...s, ...patch } : s
        )
      }
    }));
  };

  const addManualSlot = () => {
    setServicePackage((prev) => {
      const current = prev.postingSchedule?.customSlots || [];
      const nextIndex = current.length + 1;
      const newSlot: ManualPostingSlot = {
        id: `manual-slot-${Date.now()}-${nextIndex}`,
        title: `${companyName.trim() || 'Client'} Post #${nextIndex}`,
        contentType: nextIndex % 2 === 1 ? 'Video' : 'Graphic',
        platform: prev.smmPlatforms[0] || 'Instagram',
        scheduledDate: prev.startDate,
        scheduledTime: prev.postingSchedule?.defaultTime || '10:00 AM'
      };
      return {
        ...prev,
        distributionMode: 'manual',
        postingSchedule: {
          daysOfWeek: prev.postingSchedule?.daysOfWeek || [1, 3, 5],
          defaultTime: prev.postingSchedule?.defaultTime || '10:00 AM',
          customSlots: [...current, newSlot]
        }
      };
    });
  };

  const removeManualSlot = (slotId: string) => {
    setServicePackage((prev) => ({
      ...prev,
      postingSchedule: {
        daysOfWeek: prev.postingSchedule?.daysOfWeek || [1, 3, 5],
        defaultTime: prev.postingSchedule?.defaultTime || '10:00 AM',
        customSlots: (prev.postingSchedule?.customSlots || []).filter((s) => s.id !== slotId)
      }
    }));
  };

  const regenerateManualSlotsFromWeekdays = () => {
    setServicePackage((prev) => {
      const regenerated = generateAutoPostingSlots({
        companyName: companyName.trim() || 'Client',
        videosPerMonth: prev.videosPerMonth,
        graphicsPerMonth: prev.graphicsPerMonth,
        smmPlatforms: prev.smmPlatforms,
        startDate: prev.startDate,
        daysOfWeek: prev.postingSchedule?.daysOfWeek || [1, 3, 5],
        defaultTime: prev.postingSchedule?.defaultTime || '10:00 AM',
        seedPrefix: `manual-${Date.now()}`
      });
      return {
        ...prev,
        postingSchedule: {
          daysOfWeek: prev.postingSchedule?.daysOfWeek || [1, 3, 5],
          defaultTime: prev.postingSchedule?.defaultTime || '10:00 AM',
          customSlots: regenerated
        }
      };
    });
  };

  const toggleManualModule = (key: keyof ManualDistributionModules) => {
    setServicePackage((prev) => ({
      ...prev,
      manualModules: {
        ...DEFAULT_MANUAL_MODULES,
        ...(prev.manualModules || {}),
        [key]: !(prev.manualModules?.[key] ?? true)
      }
    }));
  };

  const toggleSmmPlatform = (platform: SMMPlatform) => {
    setServicePackage((prev) => {
      const exists = prev.smmPlatforms.includes(platform);
      const next = exists
        ? prev.smmPlatforms.filter((p) => p !== platform)
        : [...prev.smmPlatforms, platform];
      return { ...prev, smmPlatforms: next.length > 0 ? next : [platform] };
    });
  };

  const toggleAdPlatform = (platform: AdPlatform) => {
    setServicePackage((prev) => {
      const exists = prev.adPlatforms.includes(platform);
      const next = exists
        ? prev.adPlatforms.filter((p) => p !== platform)
        : [...prev.adPlatforms, platform];
      return { ...prev, adPlatforms: next.length > 0 ? next : [platform] };
    });
  };

  const resetAndClose = () => {
    setSubmitError(null);
    setCreatedPlan(null);
    setEditSuccess(null);
    onClose();
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);
    if (!file.type.startsWith('image/')) {
      setLogoError('Please choose an image file (PNG, JPG, WebP, or SVG).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) return;
      if (file.type === 'image/svg+xml' && rawDataUrl.length < 40000) {
        setLogoUrl(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 128;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setLogoUrl(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/png');
          setLogoUrl(compressed);
        } catch {
          setLogoUrl(rawDataUrl);
        }
      };
      img.onerror = () => {
        setLogoError('Could not read that image file.');
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!companyName.trim()) {
      setSubmitError('Please enter the client company name.');
      return;
    }

    if (acceptedPriceValue <= 0) {
      setSubmitError('Please enter the General Accepted Price (ETB / Month) agreed with the client.');
      return;
    }

    const totalScopeSelected =
      servicePackage.videosPerMonth +
      servicePackage.graphicsPerMonth +
      servicePackage.websitesCount +
      servicePackage.brandingPackagesCount +
      servicePackage.adsCampaignsCount +
      servicePackage.copywritingPacksPerMonth +
      (servicePackage.smmEnabled ? 1 : 0) +
      (distributionMode === 'manual' ? postingSchedule.customSlots?.length || 0 : 0);

    if (totalScopeSelected === 0) {
      setSubmitError('Select at least one service deliverable or posting slot.');
      return;
    }

    const draft: ClientOnboardingDraft = {
      companyName: companyName.trim(),
      logoUrl: logoUrl.trim(),
      contactPerson: contactPerson.trim() || 'Primary Contact',
      email: email.trim(),
      phone: phone.trim(),
      industry: industry.trim(),
      address: address.trim(),
      assignedAccountManagerId,
      contractValue: acceptedPriceValue,
      status,
      notes: notes.trim()
    };

    if (isEditMode && editingClient && onUpdateClientWithDistribution) {
      const res = onUpdateClientWithDistribution({
        clientId: editingClient.id,
        clientDraft: draft,
        servicePackage,
        syncToERP: syncToERPOnEdit,
        actorRoleOverride: actorRole,
        actorNameOverride: actorName
      });
      if (!res.ok) {
        setSubmitError(res.error);
        return;
      }
      setEditSuccess({
        client: res.client,
        syncedSocialSlots: res.syncedSocialSlots,
        addedProjects: res.addedProjects
      });
      return;
    }

    const res = onCreateClientWithDistribution({
      clientDraft: draft,
      servicePackage,
      actorRoleOverride: actorRole,
      actorNameOverride: actorName
    });

    if (!res.ok) {
      setSubmitError(res.error);
      return;
    }

    setCreatedPlan(res.plan);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-onboarding-modal-title"
      data-testid="client-onboarding-modal"
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#545454]/20 overflow-hidden my-auto">
        {/* MODAL HEADER */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FCB713] text-[#1d1d1f] flex items-center justify-center shrink-0">
              {isEditMode ? <Pencil className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  id="client-onboarding-modal-title"
                  className="text-base font-bold text-[#1d1d1f] leading-tight"
                >
                  {createdPlan
                    ? 'Client Created & Distributed Across ERP'
                    : editSuccess
                    ? 'Client Updated Successfully'
                    : isEditMode
                    ? `Edit Client — ${editingClient?.companyName}`
                    : 'Add New Client & Configure ERP Distribution'}
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-[#545454] text-[10px] font-semibold">
                  <ShieldCheck className="w-3 h-3" />
                  Super Admin Only
                </span>
              </div>
              <p className="text-xs text-[#545454] mt-0.5 truncate">
                {createdPlan
                  ? `${createdPlan.client.companyName} (${createdPlan.client.clientId}) is live across selected modules.`
                  : editSuccess
                  ? `${editSuccess.client.companyName} saved with updated accepted price & posting schedule.`
                  : 'Enter the agreed monthly price, configure the posting schedule, and choose Auto or Manual ERP distribution.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close client modal"
            onClick={resetAndClose}
            className="w-9 h-9 rounded-xl border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-[#545454] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* POST-EDIT CONFIRMATION VIEW */}
        {editSuccess ? (
          <div data-testid="client-edit-success" className="p-6 overflow-y-auto space-y-5">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-sm font-bold text-emerald-950">
                  {editSuccess.client.companyName} updated successfully
                </div>
                <div className="text-xs text-emerald-800">
                  General Accepted Price:{' '}
                  <span className="font-mono font-bold">
                    {editSuccess.client.contractValue.toLocaleString()} ETB / month
                  </span>{' '}
                  · Schedule: {formatPostingScheduleSummary(editSuccess.client.servicePackage)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
                  Agreed Monthly Price
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1">
                  {editSuccess.client.contractValue.toLocaleString()} ETB
                </div>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
                  Synced Posting Slots
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1">
                  {editSuccess.syncedSocialSlots}
                </div>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
                  New Ops Projects Added
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1">
                  {editSuccess.addedProjects}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  resetAndClose();
                  onNavigateToModule('smm');
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#1d1d1f] inline-flex items-center gap-1.5 cursor-pointer"
              >
                Open Social Media Hub
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-testid="close-edit-success-btn"
                onClick={resetAndClose}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-[#FCB713] hover:bg-[#e5a40c] text-[#1d1d1f] text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : createdPlan ? (
          /* POST-CREATION CONFIRMATION VIEW */
          <div data-testid="client-distribution-success" className="p-6 overflow-y-auto space-y-5">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-sm font-bold text-emerald-950">
                  {createdPlan.client.companyName} distributed successfully across{' '}
                  {createdPlan.client.distributionSummary?.distributedModules.length || 1} ERP modules
                </div>
                <div className="text-xs text-emerald-800">
                  General Accepted Price:{' '}
                  <span className="font-mono font-bold">
                    {createdPlan.client.contractValue.toLocaleString()} ETB / month
                  </span>{' '}
                  · Schedule: {formatPostingScheduleSummary(createdPlan.client.servicePackage)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
                  Ops Projects
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1">
                  {createdPlan.projects.length}
                </div>
                <div className="text-[11px] text-[#545454] mt-0.5">Active workflows</div>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
                  SMM Calendar Slots
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1">
                  {createdPlan.socialHubItems.length}
                </div>
                <div className="text-[11px] text-[#545454] mt-0.5">
                  {createdPlan.monthlyQuota
                    ? `${createdPlan.monthlyQuota.videosQuota}V · ${createdPlan.monthlyQuota.graphicsQuota}G quota`
                    : 'No social slots'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
                  Ad Campaigns
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1">
                  {createdPlan.adCampaigns.length}
                </div>
                <div className="text-[11px] text-[#545454] mt-0.5">Advertising module</div>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
                  Kickoff Tasks
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1">
                  {createdPlan.tasks.length}
                </div>
                <div className="text-[11px] text-[#545454] mt-0.5">
                  {createdPlan.invoice ? `Invoice ${createdPlan.invoice.invoiceNumber}` : 'No auto invoice'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200">
              {createdPlan.projects.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    resetAndClose();
                    onNavigateToModule('projects');
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#1d1d1f] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Open Projects &amp; Operations
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              {createdPlan.socialHubItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    resetAndClose();
                    onNavigateToModule('smm');
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#1d1d1f] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Open Social Media Hub
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                data-testid="close-distribution-success-btn"
                onClick={resetAndClose}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-[#FCB713] hover:bg-[#e5a40c] text-[#1d1d1f] text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* FORM VIEW (CREATE & EDIT) */
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* LEFT: CLIENT DETAILS + SCOPE + POSTING SCHEDULE & DISTRIBUTION */}
              <div className="lg:col-span-7 space-y-5">
                {submitError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
                  >
                    {submitError}
                  </div>
                )}

                {/* SECTION 1: CLIENT PROFILE & GENERAL ACCEPTED PRICE */}
                <div className="space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#545454]">
                    1. Client Account &amp; General Accepted Price
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="sm:col-span-2">
                      <label htmlFor="onboard-company" className="block text-[#1d1d1f] font-semibold mb-1">
                        Company / Brand Name *
                      </label>
                      <div className="flex items-center gap-2.5">
                        <ClientLogoBadge
                          name={companyName.trim() || 'Client'}
                          logoUrl={logoUrl}
                          size="md"
                        />
                        <input
                          id="onboard-company"
                          data-testid="onboard-company-input"
                          required
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder="e.g., Abyssinia Coffee Roasters"
                          className="flex-1 min-h-[38px] px-3 py-2 border border-slate-200 rounded-xl focus:border-[#1d1d1f] focus:outline-hidden"
                        />
                      </div>
                    </div>

                    {/* CLIENT LOGO UPLOAD OR URL */}
                    <div className="sm:col-span-2 p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="onboard-logo-url"
                          className="text-xs font-semibold text-[#1d1d1f]"
                        >
                          Client Logo (displayed beside client name)
                        </label>
                        {logoUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setLogoUrl('');
                              setLogoError(null);
                            }}
                            className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                          >
                            Remove Logo
                          </button>
                        )}
                      </div>
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <label className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#1d1d1f] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors">
                          <Upload className="w-3.5 h-3.5 text-[#545454]" />
                          <span>Upload Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            data-testid="onboard-logo-file-input"
                            onChange={handleLogoFileChange}
                            className="hidden"
                          />
                        </label>
                        <input
                          id="onboard-logo-url"
                          data-testid="onboard-logo-url-input"
                          type="text"
                          value={logoUrl}
                          onChange={(e) => {
                            setLogoUrl(e.target.value);
                            setLogoError(null);
                          }}
                          placeholder="Or paste logo image URL (https://...)"
                          className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:border-[#1d1d1f] focus:outline-hidden"
                        />
                      </div>
                      {logoError && (
                        <div className="text-[11px] text-rose-600 font-medium">{logoError}</div>
                      )}
                    </div>

                    {/* GENERAL ACCEPTED PRICE — MANUAL ENTRY ONLY (NO AUTO-CALCULATION) */}
                    <div className="sm:col-span-2 p-3.5 rounded-xl border-2 border-[#FCB713] bg-[#FCB713]/8">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label
                          htmlFor="onboard-contract-val"
                          className="text-xs font-bold text-[#1d1d1f]"
                        >
                          General Accepted Price (ETB / Month) *
                        </label>
                        <span className="text-[10px] font-semibold text-[#545454]">
                          Direct manual entry — not auto-calculated
                        </span>
                      </div>
                      <div className="relative">
                        <input
                          id="onboard-contract-val"
                          data-testid="onboard-contract-value-input"
                          type="number"
                          min={0}
                          required
                          value={acceptedPriceInput}
                          onChange={(e) => setAcceptedPriceInput(e.target.value)}
                          placeholder="Enter agreed monthly price in ETB (e.g., 250000)"
                          className="w-full min-h-[40px] px-3 pr-16 py-2 border border-slate-300 rounded-xl bg-white font-mono text-sm font-bold text-[#1d1d1f] focus:border-[#1d1d1f] focus:outline-hidden"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#545454]">
                          ETB/mo
                        </span>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="onboard-contact" className="block text-[#1d1d1f] font-semibold mb-1">
                        Contact Person
                      </label>
                      <input
                        id="onboard-contact"
                        data-testid="onboard-contact-input"
                        value={contactPerson}
                        onChange={(e) => setContactPerson(e.target.value)}
                        placeholder="e.g., Selam Tesfaye"
                        className="w-full min-h-[38px] px-3 py-2 border border-slate-200 rounded-xl focus:border-[#1d1d1f] focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label htmlFor="onboard-industry" className="block text-[#1d1d1f] font-semibold mb-1">
                        Industry
                      </label>
                      <input
                        id="onboard-industry"
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        placeholder="e.g., Hospitality, FMCG, Tech"
                        className="w-full min-h-[38px] px-3 py-2 border border-slate-200 rounded-xl focus:border-[#1d1d1f] focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label htmlFor="onboard-email" className="block text-[#1d1d1f] font-semibold mb-1">
                        Email
                      </label>
                      <input
                        id="onboard-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="contact@client.et"
                        className="w-full min-h-[38px] px-3 py-2 border border-slate-200 rounded-xl focus:border-[#1d1d1f] focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label htmlFor="onboard-phone" className="block text-[#1d1d1f] font-semibold mb-1">
                        Phone
                      </label>
                      <input
                        id="onboard-phone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+251 911 ..."
                        className="w-full min-h-[38px] px-3 py-2 border border-slate-200 rounded-xl focus:border-[#1d1d1f] focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label htmlFor="onboard-start-date" className="block text-[#1d1d1f] font-semibold mb-1">
                        Billing / Schedule Month Start
                      </label>
                      <input
                        id="onboard-start-date"
                        type="date"
                        value={servicePackage.startDate}
                        onChange={(e) =>
                          setServicePackage((prev) => ({ ...prev, startDate: e.target.value }))
                        }
                        className="w-full min-h-[38px] px-3 py-2 border border-slate-200 rounded-xl focus:border-[#1d1d1f] focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label htmlFor="onboard-manager" className="block text-[#1d1d1f] font-semibold mb-1">
                        Account Lead
                      </label>
                      <select
                        id="onboard-manager"
                        value={assignedAccountManagerId}
                        onChange={(e) => setAssignedAccountManagerId(e.target.value)}
                        className="w-full min-h-[38px] px-3 py-2 border border-slate-200 rounded-xl bg-white focus:border-[#1d1d1f] focus:outline-hidden"
                      >
                        {employees.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.fullName} ({emp.position})
                          </option>
                        ))}
                      </select>
                    </div>

                    {isEditMode && (
                      <div className="sm:col-span-2">
                        <label htmlFor="onboard-status" className="block text-[#1d1d1f] font-semibold mb-1">
                          Client Account Status
                        </label>
                        <select
                          id="onboard-status"
                          data-testid="onboard-status-select"
                          value={status}
                          onChange={(e) => setStatus(e.target.value as Client['status'])}
                          className="w-full min-h-[38px] px-3 py-2 border border-slate-200 rounded-xl bg-white focus:border-[#1d1d1f] focus:outline-hidden"
                        >
                          <option value="Active">Active</option>
                          <option value="Prospect">Prospect</option>
                          <option value="Inactive">Inactive</option>
                          <option value="Churned">Churned</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                {/* SECTION 2: SERVICE QUANTITIES */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#545454]">
                      2. Monthly Deliverables &amp; Services
                    </div>
                    <span className="text-[11px] text-[#545454]">
                      Counts do not alter your accepted price
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <ServiceCounterCard
                      id="pkg-videos"
                      label="Video Production"
                      sublabel="Reels, Commercials, Shorts"
                      unit="Videos / month"
                      value={servicePackage.videosPerMonth}
                      max={30}
                      icon={Film}
                      onChange={(videosPerMonth) =>
                        setServicePackage((prev) => ({ ...prev, videosPerMonth }))
                      }
                    />
                    <ServiceCounterCard
                      id="pkg-graphics"
                      label="Graphics Design"
                      sublabel="Carousels, Static Posts, Posters"
                      unit="Designs / month"
                      value={servicePackage.graphicsPerMonth}
                      max={40}
                      icon={Palette}
                      onChange={(graphicsPerMonth) =>
                        setServicePackage((prev) => ({ ...prev, graphicsPerMonth }))
                      }
                    />
                    <ServiceCounterCard
                      id="pkg-websites"
                      label="Website Development"
                      sublabel="Corporate Site, E-Commerce, Landing"
                      unit="Website projects"
                      value={servicePackage.websitesCount}
                      max={5}
                      icon={Globe}
                      onChange={(websitesCount) =>
                        setServicePackage((prev) => ({ ...prev, websitesCount }))
                      }
                    />
                    <ServiceCounterCard
                      id="pkg-branding"
                      label="Branding & Identity"
                      sublabel="Brand Discovery, Logo & Guidelines"
                      unit="Branding packages"
                      value={servicePackage.brandingPackagesCount}
                      max={5}
                      icon={Compass}
                      onChange={(brandingPackagesCount) =>
                        setServicePackage((prev) => ({ ...prev, brandingPackagesCount }))
                      }
                    />
                    <ServiceCounterCard
                      id="pkg-ads"
                      label="Ads Management"
                      sublabel="Paid Media Acquisition Campaigns"
                      unit="Active campaigns"
                      value={servicePackage.adsCampaignsCount}
                      max={10}
                      icon={Megaphone}
                      onChange={(adsCampaignsCount) =>
                        setServicePackage((prev) => ({ ...prev, adsCampaignsCount }))
                      }
                    />
                    <ServiceCounterCard
                      id="pkg-copy"
                      label="Copywriting & Strategy"
                      sublabel="Editorial calendar, ad copy & scripts"
                      unit="Strategy packs / month"
                      value={servicePackage.copywritingPacksPerMonth}
                      max={10}
                      icon={FileText}
                      onChange={(copywritingPacksPerMonth) =>
                        setServicePackage((prev) => ({ ...prev, copywritingPacksPerMonth }))
                      }
                    />
                  </div>

                  {/* SMM PLATFORMS */}
                  <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 bg-slate-50/50">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          data-testid="pkg-smm-toggle"
                          checked={servicePackage.smmEnabled}
                          onChange={(e) =>
                            setServicePackage((prev) => ({ ...prev, smmEnabled: e.target.checked }))
                          }
                          className="w-4 h-4 accent-[#1d1d1f] rounded cursor-pointer"
                        />
                        <Share2 className="w-4 h-4 text-[#545454]" />
                        <span className="text-xs font-bold text-[#1d1d1f]">
                          Social Media Management (SMM Hub Retainer)
                        </span>
                      </label>

                      {servicePackage.smmEnabled && (
                        <select
                          aria-label="SMM retainer duration"
                          value={servicePackage.smmDurationMonths}
                          onChange={(e) =>
                            setServicePackage((prev) => ({
                              ...prev,
                              smmDurationMonths: Number(e.target.value)
                            }))
                          }
                          className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-semibold text-[#1d1d1f]"
                        >
                          <option value={1}>1 Month</option>
                          <option value={3}>3 Months</option>
                          <option value={6}>6 Months</option>
                          <option value={12}>12 Months</option>
                        </select>
                      )}
                    </div>

                    {(servicePackage.smmEnabled ||
                      servicePackage.videosPerMonth > 0 ||
                      servicePackage.graphicsPerMonth > 0) && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-[#545454]">
                          Target Social Platforms
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ALL_SMM_PLATFORMS.map((platform) => {
                            const selected = servicePackage.smmPlatforms.includes(platform);
                            return (
                              <button
                                key={platform}
                                type="button"
                                onClick={() => toggleSmmPlatform(platform)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-[#FCB713] text-[#1d1d1f] border-[#e09f05]'
                                    : 'bg-white text-[#545454] border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                {platform}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ADS MEDIA BUDGET & PLATFORMS */}
                  {servicePackage.adsCampaignsCount > 0 && (
                    <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 bg-slate-50/50">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label htmlFor="pkg-ad-budget" className="block font-semibold text-[#1d1d1f] mb-1">
                            Monthly Paid Ad Spend Budget (ETB)
                          </label>
                          <input
                            id="pkg-ad-budget"
                            data-testid="pkg-ad-budget-input"
                            type="number"
                            min={0}
                            step={10000}
                            value={servicePackage.monthlyAdBudget}
                            onChange={(e) =>
                              setServicePackage((prev) => ({
                                ...prev,
                                monthlyAdBudget: Math.max(0, Number(e.target.value))
                              }))
                            }
                            className="w-full min-h-[36px] px-3 py-1.5 border border-slate-200 rounded-xl bg-white font-mono font-semibold text-[#1d1d1f]"
                          />
                        </div>
                        <div>
                          <div className="font-semibold text-[#1d1d1f] mb-1">Ad Channels</div>
                          <div className="flex flex-wrap gap-1.5">
                            {ALL_AD_PLATFORMS.slice(0, 4).map((plat) => {
                              const selected = servicePackage.adPlatforms.includes(plat);
                              return (
                                <button
                                  key={plat}
                                  type="button"
                                  onClick={() => toggleAdPlatform(plat)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                                    selected
                                      ? 'bg-[#1d1d1f] text-white border-[#1d1d1f]'
                                      : 'bg-white text-[#545454] border-slate-200'
                                  }`}
                                >
                                  {plat}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* SECTION 3: POSTING SCHEDULE & AUTO / MANUAL ERP DISTRIBUTION */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#545454] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#1d1d1f]" />
                      3. Posting Schedule &amp; ERP Distribution Mode
                    </div>

                    {/* AUTO vs MANUAL ERP DISTRIBUTION TOGGLE */}
                    <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-100">
                      <button
                        type="button"
                        data-testid="dist-mode-auto"
                        onClick={() => setDistributionMode('auto')}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          distributionMode === 'auto'
                            ? 'bg-[#FCB713] text-[#1d1d1f] shadow-xs'
                            : 'text-[#545454] hover:text-[#1d1d1f]'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" />
                        Auto ERP Distribution
                      </button>
                      <button
                        type="button"
                        data-testid="dist-mode-manual"
                        onClick={() => setDistributionMode('manual')}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          distributionMode === 'manual'
                            ? 'bg-[#1d1d1f] text-white shadow-xs'
                            : 'text-[#545454] hover:text-[#1d1d1f]'
                        }`}
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        Manual ERP Distribution
                      </button>
                    </div>
                  </div>

                  {/* POSTING DAYS & DEFAULT TIME */}
                  <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 bg-slate-50/60">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                      <div className="sm:col-span-8 space-y-1.5">
                        <div className="text-[11px] font-bold text-[#1d1d1f]">
                          Weekly Posting Days
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {WEEKDAY_OPTIONS.map((w) => {
                            const active = postingSchedule.daysOfWeek.includes(w.day);
                            return (
                              <button
                                key={w.day}
                                type="button"
                                data-testid={`weekday-btn-${w.short.toLowerCase()}`}
                                onClick={() => toggleWeekday(w.day)}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#FCB713] text-[#1d1d1f] border-[#e09f05]'
                                    : 'bg-white text-[#545454] border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                {w.short}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="sm:col-span-4 space-y-1.5">
                        <label
                          htmlFor="posting-default-time"
                          className="text-[11px] font-bold text-[#1d1d1f] flex items-center gap-1"
                        >
                          <Clock className="w-3 h-3 text-[#545454]" />
                          Default Post Time
                        </label>
                        <select
                          id="posting-default-time"
                          data-testid="posting-default-time-select"
                          value={postingSchedule.defaultTime}
                          onChange={(e) => updateDefaultTime(e.target.value)}
                          className="w-full min-h-[34px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#1d1d1f]"
                        >
                          {TIME_PRESETS.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* AUTO MODE: SCHEDULE PREVIEW + 1-CLICK SWITCH TO MANUAL */}
                    {distributionMode === 'auto' ? (
                      <div className="pt-2 border-t border-slate-200/80 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#545454]">
                            Auto-Generated Posting Calendar ({autoPreviewSlots.length} slot
                            {autoPreviewSlots.length === 1 ? '' : 's'})
                          </span>
                          {autoPreviewSlots.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setDistributionMode('manual')}
                              className="text-[11px] font-bold text-[#1d1d1f] underline cursor-pointer"
                            >
                              Customize Slots Manually
                            </button>
                          )}
                        </div>
                        {autoPreviewSlots.length === 0 ? (
                          <div className="text-[11px] text-slate-400 italic">
                            Add Videos or Graphics above to auto-generate posting dates.
                          </div>
                        ) : (
                          <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                            {autoPreviewSlots.map((slot) => (
                              <div
                                key={slot.id}
                                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2 text-[11px]"
                              >
                                <div className="min-w-0 truncate">
                                  <span
                                    className={`inline-block w-2 h-2 rounded-full mr-1.5 ${
                                      slot.contentType === 'Video' ? 'bg-amber-500' : 'bg-indigo-500'
                                    }`}
                                  />
                                  <span className="font-semibold text-[#1d1d1f]">{slot.title}</span>
                                </div>
                                <span className="font-mono text-[10px] text-[#545454] shrink-0">
                                  {slot.scheduledDate.slice(5)} · {slot.platform}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      /* MANUAL MODE: CUSTOM MODULE TOGGLES + FULL SLOT EDITOR */
                      <div className="pt-2 border-t border-slate-200/80 space-y-3">
                        {/* Manual ERP Module Checkboxes */}
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-bold text-[#1d1d1f]">
                            Choose ERP Modules to Distribute To
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {(
                              [
                                { key: 'projects', label: 'Projects & Operations' },
                                { key: 'smm', label: 'Social Media Hub' },
                                { key: 'advertising', label: 'Advertising' },
                                { key: 'tasks', label: 'Kickoff Tasks' },
                                { key: 'finance', label: 'Finance Invoice' }
                              ] as Array<{ key: keyof ManualDistributionModules; label: string }>
                            ).map((mod) => (
                              <label
                                key={mod.key}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                                  manualModules[mod.key]
                                    ? 'bg-white border-[#1d1d1f] text-[#1d1d1f]'
                                    : 'bg-slate-100 border-slate-200 text-slate-400'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  data-testid={`manual-module-${mod.key}`}
                                  checked={manualModules[mod.key]}
                                  onChange={() => toggleManualModule(mod.key)}
                                  className="w-3.5 h-3.5 accent-[#1d1d1f]"
                                />
                                {mod.label}
                              </label>
                            ))}
                          </div>
                        </div>

                        {/* Manual Posting Slots Editor */}
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#1d1d1f]">
                              Manual Posting Schedule Slots ({postingSchedule.customSlots?.length || 0})
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={regenerateManualSlotsFromWeekdays}
                                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#545454] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                Fill from Days
                              </button>
                              <button
                                type="button"
                                data-testid="add-manual-slot-btn"
                                onClick={addManualSlot}
                                className="px-2.5 py-1 rounded-lg bg-[#FCB713] hover:bg-[#e5a40c] text-[#1d1d1f] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                Add Post Slot
                              </button>
                            </div>
                          </div>

                          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                            {(postingSchedule.customSlots || []).length === 0 ? (
                              <div className="p-3 rounded-lg bg-white border border-dashed border-slate-300 text-center text-[11px] text-slate-400">
                                No manual slots yet. Click &ldquo;Add Post Slot&rdquo; or &ldquo;Fill from Days&rdquo;.
                              </div>
                            ) : (
                              (postingSchedule.customSlots || []).map((slot, idx) => (
                                <div
                                  key={slot.id}
                                  data-testid="manual-slot-row"
                                  className="p-2 rounded-lg bg-white border border-slate-200 grid grid-cols-12 gap-1.5 items-center text-[11px]"
                                >
                                  <input
                                    aria-label={`Slot ${idx + 1} title`}
                                    data-testid={`manual-slot-title-${idx}`}
                                    value={slot.title}
                                    onChange={(e) => updateCustomSlot(slot.id, { title: e.target.value })}
                                    className="col-span-12 sm:col-span-3 px-2 py-1 border border-slate-200 rounded-md font-medium text-[#1d1d1f]"
                                  />
                                  <select
                                    aria-label={`Slot ${idx + 1} type`}
                                    value={slot.contentType}
                                    onChange={(e) =>
                                      updateCustomSlot(slot.id, {
                                        contentType: e.target.value as 'Video' | 'Graphic'
                                      })
                                    }
                                    className="col-span-4 sm:col-span-2 px-1.5 py-1 border border-slate-200 rounded-md bg-white text-[#1d1d1f]"
                                  >
                                    <option value="Video">Video</option>
                                    <option value="Graphic">Graphic</option>
                                  </select>
                                  <select
                                    aria-label={`Slot ${idx + 1} platform`}
                                    value={slot.platform}
                                    onChange={(e) =>
                                      updateCustomSlot(slot.id, {
                                        platform: e.target.value as SMMPlatform
                                      })
                                    }
                                    className="col-span-5 sm:col-span-3 px-1.5 py-1 border border-slate-200 rounded-md bg-white text-[#1d1d1f]"
                                  >
                                    {ALL_SMM_PLATFORMS.map((p) => (
                                      <option key={p} value={p}>
                                        {p}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="date"
                                    aria-label={`Slot ${idx + 1} date`}
                                    data-testid={`manual-slot-date-${idx}`}
                                    value={slot.scheduledDate}
                                    onChange={(e) =>
                                      updateCustomSlot(slot.id, { scheduledDate: e.target.value })
                                    }
                                    className="col-span-9 sm:col-span-3 px-1.5 py-1 border border-slate-200 rounded-md font-mono text-[10px] text-[#1d1d1f]"
                                  />
                                  <div className="col-span-3 sm:col-span-1 flex justify-end">
                                    <button
                                      type="button"
                                      aria-label={`Remove slot ${idx + 1}`}
                                      onClick={() => removeManualSlot(slot.id)}
                                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* INVOICE & EDIT SYNC OPTIONS */}
                  {!isEditMode ? (
                    <div className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          data-testid="pkg-invoice-toggle"
                          checked={servicePackage.generateRetainerInvoice}
                          onChange={(e) =>
                            setServicePackage((prev) => ({
                              ...prev,
                              generateRetainerInvoice: e.target.checked
                            }))
                          }
                          className="w-4 h-4 accent-[#1d1d1f] rounded cursor-pointer"
                        />
                        <Receipt className="w-4 h-4 text-[#545454]" />
                        <div>
                          <span className="block text-xs font-bold text-[#1d1d1f]">
                            Issue Monthly Retainer Invoice in Finance
                          </span>
                          <span className="block text-[11px] text-[#545454]">
                            Bills the exact General Accepted Price entered above
                          </span>
                        </div>
                      </label>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#FCB713]/60 bg-[#FCB713]/8 p-3.5 flex items-center justify-between gap-3">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          data-testid="edit-sync-erp-toggle"
                          checked={syncToERPOnEdit}
                          onChange={(e) => setSyncToERPOnEdit(e.target.checked)}
                          className="w-4 h-4 accent-[#1d1d1f] rounded cursor-pointer"
                        />
                        <RefreshCw className="w-4 h-4 text-[#1d1d1f]" />
                        <div>
                          <span className="block text-xs font-bold text-[#1d1d1f]">
                            Sync Updated Posting Schedule &amp; Quotas to ERP
                          </span>
                          <span className="block text-[11px] text-[#545454]">
                            Updates unposted slots &amp; monthly quotas (preserves already-published posts)
                          </span>
                        </div>
                      </label>
                    </div>
                  )}

                  <div>
                    <label htmlFor="onboard-notes" className="block text-xs font-semibold text-[#1d1d1f] mb-1">
                      Account Notes (Optional)
                    </label>
                    <textarea
                      id="onboard-notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Brand tone, special KPIs, billing notes or VIP instructions..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:border-[#1d1d1f] focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* RIGHT: LIVE ERP DISTRIBUTION BLUEPRINT PREVIEW */}
              <div className="lg:col-span-5">
                <div
                  data-testid="erp-distribution-preview"
                  className="rounded-2xl border border-[#545454]/20 bg-slate-50/80 p-4 space-y-4 lg:sticky lg:top-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-[#1d1d1f]" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#1d1d1f]">
                        ERP Distribution Blueprint
                      </h4>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        distributionMode === 'manual'
                          ? 'bg-[#1d1d1f] text-white'
                          : 'bg-[#FCB713] text-[#1d1d1f]'
                      }`}
                    >
                      {distributionMode === 'manual' ? 'Manual Mode' : 'Auto Mode'}
                    </span>
                  </div>

                  {/* ACCEPTED PRICE SUMMARY CARD (NO AUTO CALCULATION) */}
                  <div className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#545454]">
                      General Accepted Monthly Price
                    </div>
                    <div
                      data-testid="preview-accepted-price"
                      className="text-2xl font-bold font-mono tabular-nums text-[#1d1d1f]"
                    >
                      {acceptedPriceValue > 0 ? `${acceptedPriceValue.toLocaleString()} ETB` : 'Enter price'}
                    </div>
                    <div className="text-[11px] text-[#545454]">
                      Schedule: <span className="font-semibold text-[#1d1d1f]">{formatPostingScheduleSummary(servicePackage)}</span>
                    </div>
                  </div>

                  {/* LIVE SUMMARY COUNTERS */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-white rounded-xl border border-slate-200 p-2.5">
                      <div className="text-[10px] font-semibold uppercase text-[#545454]">
                        Ops Projects
                      </div>
                      <div
                        data-testid="preview-projects-count"
                        className="text-lg font-bold font-mono tabular-nums text-[#1d1d1f]"
                      >
                        {distributionPreview.totalProjects}
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-2.5">
                      <div className="text-[10px] font-semibold uppercase text-[#545454]">
                        SMM Calendar Slots
                      </div>
                      <div
                        data-testid="preview-social-count"
                        className="text-lg font-bold font-mono tabular-nums text-[#1d1d1f]"
                      >
                        {distributionPreview.totalScheduledPosts}
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-2.5">
                      <div className="text-[10px] font-semibold uppercase text-[#545454]">
                        Ad Campaigns
                      </div>
                      <div
                        data-testid="preview-ads-count"
                        className="text-lg font-bold font-mono tabular-nums text-[#1d1d1f]"
                      >
                        {distributionPreview.totalAdCampaigns}
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-2.5">
                      <div className="text-[10px] font-semibold uppercase text-[#545454]">
                        Assigned Tasks
                      </div>
                      <div
                        data-testid="preview-tasks-count"
                        className="text-lg font-bold font-mono tabular-nums text-[#1d1d1f]"
                      >
                        {distributionPreview.totalTasks}
                      </div>
                    </div>
                  </div>

                  {/* MODULE BY MODULE PLAN */}
                  <div className="space-y-2">
                    {distributionPreview.items.length === 0 ? (
                      <div className="p-4 rounded-xl bg-white border border-dashed border-slate-300 text-center text-xs text-slate-400">
                        Enable at least one service or ERP module on the left.
                      </div>
                    ) : (
                      distributionPreview.items.map((item) => (
                        <div
                          key={item.module}
                          className="p-3 rounded-xl bg-white border border-slate-200 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#545454]">
                              {item.moduleLabel}
                            </span>
                            <span className="text-[10px] font-semibold text-emerald-700">
                              Active
                            </span>
                          </div>
                          <div className="text-xs font-bold text-[#1d1d1f]">{item.headline}</div>
                          <div className="text-[11px] text-[#545454]">{item.detail}</div>
                          <div className="pt-1 flex flex-wrap gap-1">
                            {item.rolesNotified.map((role) => (
                              <span
                                key={role}
                                className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-medium text-[#545454]"
                              >
                                {role}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* FOOTER ACTIONS */}
            <div className="px-5 py-3.5 border-t border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-[#545454]">
                {isEditMode ? (
                  <>
                    Saves updated client details, price &amp;{' '}
                    <span className="font-semibold text-[#1d1d1f]">
                      {distributionMode === 'manual' ? 'Manual' : 'Auto'}
                    </span>{' '}
                    posting schedule.
                  </>
                ) : (
                  <>
                    Distributes client across{' '}
                    <span className="font-semibold text-[#1d1d1f]">
                      {distributionPreview.items.length} ERP module
                      {distributionPreview.items.length === 1 ? '' : 's'}
                    </span>{' '}
                    ({distributionMode === 'manual' ? 'Manual' : 'Auto'} mode).
                  </>
                )}
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#545454] hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="submit-client-distribute-btn"
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-[#FCB713] hover:bg-[#e5a40c] text-[#1d1d1f] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>
                    {isEditMode ? 'Save Client Changes' : 'Create Client & Distribute to ERP'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
