import React from 'react';
import {
  LayoutDashboard,
  Users2,
  FolderKanban,
  Share2,
  Megaphone,
  Wallet,
  UserCheck,
  PackageCheck,
  BarChart3,
  Settings,
  Flame,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  X
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { useAuth } from '../../context/AuthContext';
import { AppModule } from '../../types';
import { calculateSMMMetrics } from '../../utils/calculations';
import { hasModuleAccess, getDefaultModuleForRole, filterAccessibleNavItems } from '../../utils/rbac';

interface SidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  isCollapsed,
  onClose,
  onToggleCollapse
}) => {
  const {
    currentUser,
    currentModule,
    setCurrentModule,
    projects,
    contentAssets,
    leads,
    settings,
    chatMessages
  } = useERP();
  const { userProfile } = useAuth();

  const activeRole = userProfile?.role || currentUser?.role || 'Super Administrator';

  // Automatically reroute if user's current module is not allowed for their active role
  React.useEffect(() => {
    if (activeRole && !hasModuleAccess(activeRole, currentModule)) {
      const fallbackModule = getDefaultModuleForRole(activeRole);
      setCurrentModule(fallbackModule);
    }
  }, [activeRole, currentModule, setCurrentModule]);

  const smmMetrics = calculateSMMMetrics(contentAssets, settings.annualSmmTarget);

  const activeProjectsCount = projects.filter((p) => p.status === 'Active' && !p.isArchived).length;
  const activeLeadsCount = leads.filter((l) => l.stage !== 'Won' && l.stage !== 'Lost').length;
  const reviewContentCount = contentAssets.filter(
    (c) => c.productionStatus === 'Review' || c.approvalStatus === 'Pending'
  ).length;

  const navItems: {
    id: AppModule;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
  }[] = [
    { id: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
    { id: 'messages', label: 'Team Chat', icon: MessageSquare, badge: chatMessages.length },
    { id: 'crm', label: 'CRM & Clients', icon: Users2, badge: activeLeadsCount || undefined },
    { id: 'projects', label: 'Projects & Operations', icon: FolderKanban, badge: activeProjectsCount || undefined },
    { id: 'smm', label: 'Social Media Hub', icon: Share2, badge: reviewContentCount > 0 ? reviewContentCount : undefined },
    { id: 'advertising', label: 'Advertising', icon: Megaphone },
    { id: 'finance', label: 'Finance & Ledger', icon: Wallet },
    { id: 'hr', label: 'HR & Team', icon: UserCheck },
    { id: 'procurement', label: 'Procurement', icon: PackageCheck },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings & Admin', icon: Settings }
  ];

  const accessibleNavItems = filterAccessibleNavItems(navItems, activeRole);

  return (
    <>
      {/* Mobile backdrop when slide-over drawer is open */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden transition-opacity print:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        data-testid="erp-sidebar"
        data-collapsed={isCollapsed ? 'true' : 'false'}
        className={`fixed inset-y-0 left-0 z-50 lg:static lg:z-auto bg-white text-[#1d1d1f] border-r border-slate-200/90 flex flex-col shrink-0 transition-all duration-200 ease-out print:hidden ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0 lg:shadow-none'
        } ${isCollapsed ? 'w-64 lg:w-[74px]' : 'w-64'}`}
      >
        {/* Brand Header & Collapse Control */}
        <div
          className={`flex items-center h-16 border-b border-slate-200/80 bg-[#fafafa] shrink-0 ${
            isCollapsed ? 'justify-between lg:justify-center px-4 lg:px-2' : 'justify-between px-4'
          }`}
        >
          <div className={`flex items-center gap-2.5 min-w-0 ${isCollapsed ? 'lg:hidden' : ''}`}>
            <div className="w-9 h-9 rounded-xl overflow-hidden bg-black flex items-center justify-center shrink-0 border border-slate-200 shadow-xs">
              <img
                src="/assets/aistudio/2025-07-24_12.34.50_1f1aaac7.jpg"
                alt={settings.companyName || 'OTP'}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div
                className="font-bold text-[13px] tracking-tight truncate text-[#1d1d1f]"
                title={settings.companyName || 'Open Technology PLC'}
              >
                {!settings.companyName || settings.companyName === 'Open Technology PLC'
                  ? 'OpenTech ERP'
                  : settings.companyName}
              </div>
              <div className="text-[10px] text-[#545454] font-medium truncate">{activeRole}</div>
            </div>
          </div>

          {/* Desktop Collapse/Expand Toggle */}
          <button
            type="button"
            data-testid="sidebar-collapse-toggle"
            onClick={onToggleCollapse}
            className="hidden lg:flex w-8 h-8 rounded-lg hover:bg-slate-200/70 items-center justify-center text-[#545454] hover:text-[#1d1d1f] transition-colors cursor-pointer shrink-0"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          {/* Mobile Drawer Close */}
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto"
          aria-label="Main ERP Navigation"
        >
          {!isCollapsed && (
            <div className="px-3 pb-1.5 pt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Workspace Modules
            </div>
          )}

          {accessibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentModule === item.id;

            return (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-item-${item.id}`}
                onClick={() => {
                  setCurrentModule(item.id);
                  onClose();
                }}
                title={item.label}
                aria-label={item.label}
                className={`w-full flex items-center rounded-xl text-[13px] font-medium transition-all group cursor-pointer ${
                  isCollapsed
                    ? 'justify-between lg:justify-center px-3 lg:px-0 py-2.5'
                    : 'justify-between px-3 py-2.5'
                } ${
                  isActive
                    ? 'bg-[#1d1d1f] text-white shadow-xs'
                    : 'text-[#374151] hover:bg-slate-100 hover:text-[#1d1d1f]'
                }`}
              >
                <div className={`flex items-center gap-3 min-w-0 ${isCollapsed ? 'lg:gap-0' : ''}`}>
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      isActive ? 'text-[#FCB713]' : 'text-[#545454] group-hover:text-[#1d1d1f]'
                    }`}
                  />
                  <span className={`truncate whitespace-nowrap ${isCollapsed ? 'lg:hidden' : ''}`}>
                    {item.label}
                  </span>
                </div>

                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 text-[10px] rounded-full font-semibold shrink-0 ${
                      isCollapsed ? 'lg:hidden' : ''
                    } ${
                      isActive
                        ? 'bg-[#FCB713] text-[#1d1d1f]'
                        : 'bg-slate-100 text-[#545454] group-hover:bg-slate-200'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Compact SMM Quota Summary (Expanded only) */}
        {!isCollapsed && hasModuleAccess(activeRole, 'smm') && (
          <div className="mx-3 mb-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
            <div className="flex items-center justify-between text-[#1d1d1f] mb-1.5">
              <span className="flex items-center gap-1.5 font-semibold text-[11px]">
                <Flame className="w-3.5 h-3.5 text-[#FCB713]" />
                Annual SMM Quota
              </span>
              <span className="font-bold font-mono text-[11px] text-[#1d1d1f]">
                {smmMetrics.totalPublished}/{smmMetrics.targetAnnual}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FCB713] transition-all duration-500"
                style={{
                  width: `${Math.max(6, Math.min(100, smmMetrics.annualFulfillmentRate))}%`
                }}
              />
            </div>
          </div>
        )}
      </aside>
    </>
  );
};
