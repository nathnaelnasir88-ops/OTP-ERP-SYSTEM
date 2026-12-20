import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  ShieldCheck,
  ChevronDown,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  FileText,
  User,
  LogOut,
  Clock,
  Menu,
  Cloud,
  CloudOff
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { useAuth } from '../../context/AuthContext';
import { UserRole, AppModule } from '../../types';
import { formatDuration } from '../../utils/screenTime';

interface TopNavbarProps {
  onToggleSidebar: () => void;
}

const MODULE_META: Record<AppModule, { title: string; subtitle: string }> = {
  dashboard: { title: 'Executive Dashboard', subtitle: 'Role-aware command center & agency health' },
  messages: { title: 'Team Chat', subtitle: 'Real-time channels & operations alerts' },
  crm: { title: 'CRM & Clients', subtitle: 'Accounts, retainers, profitability & onboarding' },
  projects: { title: 'Projects & Operations', subtitle: 'Client-first workflows & Supervisor QC gates' },
  smm: { title: 'Social Media Hub', subtitle: '12-month posting calendar & 100% confirmed gate' },
  advertising: { title: 'Advertising & Campaigns', subtitle: 'Paid media spend, leads & ROAS' },
  finance: { title: 'Finance & Ledger', subtitle: 'Dual-stream cash/bank ledger & invoicing' },
  hr: { title: 'HR & Team', subtitle: 'Staff roster, capacity & ERP screen time' },
  procurement: { title: 'Procurement & Assets', subtitle: 'Purchase orders & studio gear inventory' },
  reports: { title: 'Reports & Analytics', subtitle: 'Agency performance & executive exports' },
  settings: { title: 'Settings & Admin', subtitle: 'Workspace configuration & user access' }
};

export const TopNavbar: React.FC<TopNavbarProps> = ({ onToggleSidebar }) => {
  const {
    currentUser,
    setUserRole,
    currentModule,
    setCurrentModule,
    navigateTo,
    notifications,
    markNotificationAsRead,
    clearAllNotifications,
    resetToSampleData,
    searchQuery,
    setSearchQuery,
    clients,
    projects,
    leads,
    userTimeRewards,
    setIsTimeRewardsModalOpen,
    isSessionActive,
    isCloudAuthenticated
  } = useERP();

  const { userProfile, canSwitchRoles, updateUserRole, logout, loginWithGoogle } = useAuth();
  const activeRole = userProfile?.role || currentUser.role || 'Super Administrator';
  const isSuperAdmin = activeRole === 'Super Administrator';
  const showRoleSwitcher = isSuperAdmin || canSwitchRoles;

  const activeUserId = userProfile?.id || currentUser.id || 'usr-1';
  const myTimeRecord =
    userTimeRewards.find((r) => r.userId === activeUserId) ||
    userTimeRewards.find(
      (r) => r.fullName.toLowerCase() === (userProfile?.fullName || currentUser.fullName).toLowerCase()
    ) ||
    userTimeRewards[0];

  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const roleMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const pageMeta = MODULE_META[currentModule] || MODULE_META.dashboard;

  const rolesList: UserRole[] = [
    'Super Administrator',
    'Managing Director',
    'Production Supervisor',
    'Content Developer (Video)',
    'Cinematographer',
    'Video Editor',
    'Graphic Designer',
    'Web Developer',
    'Brand Strategist',
    'Ads Specialist',
    'Finance Manager',
    'Marketing Manager',
    'Project Manager',
    'Social Media Manager',
    'Designer / Content Creator',
    'Media Buyer',
    'HR Manager',
    'Employee'
  ];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (roleMenuRef.current && !roleMenuRef.current.contains(event.target as Node)) {
        setShowRoleMenu(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(event.target as Node)) {
        setShowNotifMenu(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchDropdown(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const matchingClients = searchQuery.trim()
    ? clients.filter((c) => c.companyName.toLowerCase().includes(searchQuery.toLowerCase()))
    : [];
  const matchingProjects = searchQuery.trim()
    ? projects.filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : [];
  const matchingLeads = searchQuery.trim()
    ? leads.filter((l) => l.companyName.toLowerCase().includes(searchQuery.toLowerCase()))
    : [];

  const hasSearchResults =
    searchQuery.trim().length > 0 &&
    (matchingClients.length > 0 || matchingProjects.length > 0 || matchingLeads.length > 0);

  return (
    <header
      data-testid="erp-top-header"
      className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 print:hidden"
    >
      {/* Left: Mobile Drawer Button + Current Module Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          data-testid="mobile-menu-toggle"
          onClick={onToggleSidebar}
          className="lg:hidden w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-[#1d1d1f] shrink-0 cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-bold text-[#1d1d1f] tracking-tight truncate">
            {pageMeta.title}
          </h1>
          <p className="text-[11px] text-[#545454] truncate hidden sm:block">
            {pageMeta.subtitle}
          </p>
        </div>
      </div>

      {/* Right: Clean Slim Utility Controls */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Cloud Sync / Google Auth Pill */}
        {isCloudAuthenticated ? (
          <div
            data-testid="cloud-sync-pill"
            className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold"
            title="Live multi-user Firestore sync is active"
          >
            <Cloud className="w-3.5 h-3.5 text-emerald-600" />
            <span>Live Cloud Sync</span>
          </div>
        ) : (
          <button
            type="button"
            data-testid="cloud-sync-signin-btn"
            onClick={() => loginWithGoogle().catch(() => {})}
            className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[#545454] text-[11px] font-semibold transition-colors cursor-pointer"
            title="Sign in with Google to enable real-time multi-user Firestore sync"
          >
            <CloudOff className="w-3.5 h-3.5 text-slate-500" />
            <span>Sign in to Cloud Sync</span>
          </button>
        )}

        {/* Expandable Global Search */}
        <div className="relative hidden md:block" ref={searchRef}>
          {showSearchInput ? (
            <div className="flex items-center bg-slate-50 rounded-full px-3 py-1.5 border border-slate-300 w-52 transition-all">
              <Search className="w-3.5 h-3.5 text-slate-400 mr-2 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSearchDropdown(true);
                }}
                onFocus={() => setShowSearchDropdown(true)}
                placeholder="Search clients, projects..."
                className="w-full text-xs bg-transparent focus:outline-hidden text-[#1d1d1f]"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setShowSearchInput(false);
                }}
                className="text-[10px] text-slate-400 hover:text-slate-700 ml-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowSearchInput(true)}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-[#1d1d1f] transition-colors cursor-pointer"
              title="Search clients, projects, leads"
              aria-label="Search ERP"
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          {showSearchDropdown && hasSearchResults && (
            <div className="absolute top-full right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50 max-h-80 overflow-y-auto p-2">
              {matchingProjects.length > 0 && (
                <div className="p-1.5 border-b border-slate-100">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider px-2 py-1">
                    Projects ({matchingProjects.length})
                  </div>
                  {matchingProjects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        navigateTo('projects');
                        setShowSearchDropdown(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 hover:bg-slate-50 rounded-lg flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="font-medium text-[#1d1d1f] truncate">{p.name}</span>
                      <span className="text-[10px] text-blue-600 font-semibold">{p.status}</span>
                    </button>
                  ))}
                </div>
              )}

              {matchingClients.length > 0 && (
                <div className="p-1.5 border-b border-slate-100">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider px-2 py-1">
                    Clients ({matchingClients.length})
                  </div>
                  {matchingClients.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        navigateTo('crm', 'clients');
                        setShowSearchDropdown(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 hover:bg-slate-50 rounded-lg flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="font-medium text-[#1d1d1f] truncate">{c.companyName}</span>
                      <span className="text-[10px] text-slate-500">{c.industry}</span>
                    </button>
                  ))}
                </div>
              )}

              {matchingLeads.length > 0 && (
                <div className="p-1.5">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider px-2 py-1">
                    Sales Leads ({matchingLeads.length})
                  </div>
                  {matchingLeads.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        navigateTo('crm', 'pipeline');
                        setShowSearchDropdown(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 hover:bg-slate-50 rounded-lg flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="font-medium text-[#1d1d1f] truncate">{l.companyName}</span>
                      <span className="text-[10px] font-medium text-emerald-600">{l.stage}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ERP Screen Time Indicator */}
        <button
          type="button"
          data-testid="screen-time-btn"
          onClick={() => setIsTimeRewardsModalOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#1d1d1f] border border-slate-200/90 transition-colors text-xs cursor-pointer"
          title="View ERP Screen Time"
          aria-label="Open ERP Screen Time"
        >
          <Clock className="w-3.5 h-3.5 text-[#545454] shrink-0" />
          <span className="font-mono tabular-nums font-semibold">
            {formatDuration(myTimeRecord?.todayActiveMinutes || 0)}
          </span>
          <span
            className={`hidden sm:inline text-[11px] font-medium ${
              isSessionActive ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {isSessionActive ? 'Active' : 'Paused'}
          </span>
        </button>

        {/* Role Switcher / Indicator Pill */}
        <div className="relative" ref={roleMenuRef}>
          {showRoleSwitcher ? (
            <button
              type="button"
              data-testid="role-switcher-btn"
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors text-xs cursor-pointer border ${
                !isSuperAdmin
                  ? 'bg-[#FCB713]/20 hover:bg-[#FCB713]/30 border-[#FCB713]'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200'
              }`}
              aria-label="Switch User Role"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#545454]" />
              <span className="font-semibold text-[#1d1d1f] truncate max-w-[130px]">
                {activeRole}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </button>
          ) : (
            <div
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-xs cursor-default border border-slate-200"
              title="Your assigned corporate role"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#545454]" />
              <span className="font-semibold text-[#1d1d1f] truncate max-w-[130px]">
                {activeRole}
              </span>
            </div>
          )}

          {showRoleSwitcher && showRoleMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 p-2 overflow-hidden">
              <div className="px-3 py-2 border-b border-slate-100 text-[11px] font-medium text-slate-500 flex items-center justify-between">
                <span>Switch Role (Test RBAC)</span>
                <span className="text-[9px] bg-[#FCB713] text-[#1d1d1f] px-2 py-0.5 rounded-full font-bold">
                  Admin
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto py-1 space-y-0.5">
                {rolesList.map((r) => {
                  const isCurrent = activeRole === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        updateUserRole(r);
                        setUserRole(r);
                        setShowRoleMenu(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#1d1d1f] text-white font-semibold'
                          : 'text-[#1d1d1f] hover:bg-slate-100'
                      }`}
                    >
                      <span>{r}</span>
                      {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-[#FCB713]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Notifications Bell */}
        <div className="relative" ref={notifMenuRef}>
          <button
            type="button"
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="relative w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-[#1d1d1f] transition-colors cursor-pointer"
            aria-label="View notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FCB713] ring-2 ring-white" />
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#1d1d1f] text-xs">Notifications</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-[#1d1d1f]">
                    {unreadCount} unread
                  </span>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAllNotifications}
                    className="text-[11px] text-blue-600 hover:underline font-medium cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => {
                      markNotificationAsRead(n.id);
                      if (n.linkModule) {
                        navigateTo(n.linkModule);
                        setShowNotifMenu(false);
                      }
                    }}
                    className={`p-3.5 hover:bg-slate-50 transition-colors cursor-pointer flex gap-3 ${
                      !n.isRead ? 'bg-amber-50/40' : ''
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {n.type === 'Deadline' && <AlertTriangle className="w-4 h-4 text-amber-500" />}
                      {n.type === 'Approval' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                      {n.type === 'Budget' && <AlertTriangle className="w-4 h-4 text-rose-500" />}
                      {n.type === 'Invoice' && <FileText className="w-4 h-4 text-blue-600" />}
                      {n.type === 'Leave' && <User className="w-4 h-4 text-purple-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-semibold text-[#1d1d1f] truncate">{n.title}</h4>
                        <span className="text-[10px] text-slate-400 shrink-0">{n.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Avatar & Menu */}
        <div className="relative" ref={profileMenuRef}>
          <button
            type="button"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center p-0.5 rounded-full bg-slate-100 hover:ring-2 hover:ring-[#FCB713] transition-all cursor-pointer"
            aria-label="User Account Menu"
          >
            <img
              src={userProfile?.avatarUrl || currentUser.avatarUrl}
              alt={userProfile?.fullName || currentUser.fullName}
              className="w-8 h-8 rounded-full object-cover"
            />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 p-2 overflow-hidden">
              <div className="px-3 py-2.5 border-b border-slate-100">
                <div className="font-semibold text-xs text-[#1d1d1f] truncate">
                  {userProfile?.fullName || currentUser.fullName}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {userProfile?.email || currentUser.email}
                </div>
                <div className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-[#1d1d1f]">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  <span>{activeRole}</span>
                </div>
              </div>

              <div className="py-1 space-y-0.5">
                {!isCloudAuthenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      loginWithGoogle().catch(() => {});
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#1d1d1f] hover:bg-slate-100 flex items-center gap-2 transition-colors cursor-pointer font-medium"
                  >
                    <Cloud className="w-3.5 h-3.5 text-blue-600" />
                    <span>Sign in with Google (Cloud Sync)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setCurrentModule('settings');
                    setShowProfileMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#1d1d1f] hover:bg-slate-100 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  <span>My Profile & Settings</span>
                </button>

                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      resetToSampleData();
                      setShowProfileMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#1d1d1f] hover:bg-slate-100 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                    <span>Reset Demo Data</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    logout();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs text-rose-600 hover:bg-rose-50 font-medium flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
