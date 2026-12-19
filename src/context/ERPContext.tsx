import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import {
  UserProfile,
  UserRole,
  AppModule,
  Client,
  Lead,
  Project,
  Task,
  ContentAsset,
  AdCampaign,
  Transaction,
  Invoice,
  Employee,
  PurchaseOrder,
  Asset,
  LeaveRequest,
  NotificationItem,
  SystemSettings,
  BrandThemeConfig,
  SMMProductionStatus,
  AdPlatform,
  FinancialStream,
  AuditLogEntry,
  EraSystemId,
  RewardConfig,
  UserTimeRewardRecord,
  RewardCatalogItem,
  RewardRedemption,
  ChatChannel,
  ChatMessage,
  ChatAttachmentLink,
  Department,
  ServiceLine,
  OperationRoleCode,
  SocialHubItem,
  ClientMonthlyQuota,
  ClientOperationsFeedEntry
} from '../types';
import {
  applyEraToDocument,
  getEraDefinition,
  createThemeForEra
} from '../utils/eraSystems';
import {
  initialCurrentUser,
  initialSettings,
  defaultBrandTheme,
  initialClients,
  initialLeads,
  initialProjects,
  initialTasks,
  initialContentAssets,
  initialAdCampaigns,
  initialTransactions,
  initialInvoices,
  initialEmployees,
  initialPurchaseOrders,
  initialAssets,
  initialLeaveRequests,
  initialNotifications,
  initialAuditLogs,
  initialUserTimeRewards,
  initialRewardRedemptions
} from '../services/mockData';
import {
  defaultRewardConfig,
  initialRewardCatalog,
  calculateUserRewardBreakdown,
  canRedeemReward,
  REWARD_METHODS
} from '../utils/timeRewards';
import { recordScreenTimeTick } from '../utils/screenTime';
import {
  initialChatChannels,
  initialChatMessages,
  getDirectMessageChannelId,
  mergeMessageIdempotent,
  toggleReactionOnMessage
} from '../utils/chatUtils';
import {
  createWorkflowStagesForServiceLine,
  ensureProjectWorkflow,
  startStageWorkflow,
  confirmStageDoneWorkflow,
  approveStageQCWorkflow,
  requestStageRevisionWorkflow,
  confirmStagePublishedWorkflow,
  confirmClientDeliveryWorkflow,
  SocialPublishPayload,
  WorkflowActor,
  WorkflowMutationResult
} from '../utils/operationsWorkflow';
import {
  advanceSocialHubItemPure,
  createInitialSocialHubItems,
  createInitialSocialOperationsFeed,
  deriveSocialStatusFromProject,
  getStageIndex,
  initialClientMonthlyQuotas,
  publishSocialHubItemPure
} from '../utils/socialMediaHub';
import {
  buildClientDistributionPlan,
  ClientDistributionResult,
  ClientOnboardingDraft,
  generateAutoPostingSlots,
  resolveEffectiveModules,
  resolveStageAssigneesFromEmployees,
  summarizeServicePackageLabel
} from '../utils/clientDistribution';
import {
  FIRST_PASS_QC_BONUS_POINTS,
  shouldAwardFirstPassQCBonus,
  buildMonthlyRetainerRolloverPlan,
  scanOperationsBottlenecks,
  formatBottleneckChatAlert,
  OperationsBottleneckAlert
} from '../utils/agencyAutomations';
import { canCreateClient } from '../utils/rbac';
import { ClientServicePackage } from '../types';
import { auth, db, testConnection } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, setDoc, collection, onSnapshot, deleteDoc, query, limit } from 'firebase/firestore';
import {
  calculateFinancialBalances,
  calculateReceivablesAndPayables,
  calculateSMMMetrics,
  calculateCampaignMetrics,
  calculateProjectProgress,
  DualStreamBalances,
  SMMMetrics,
  AdCampaignCalculations
} from '../utils/calculations';

interface ERPContextType {
  // Navigation & Shell State
  currentUser: UserProfile;
  setCurrentUser: (user: UserProfile) => void;
  setUserRole: (role: UserRole) => void;
  currentModule: AppModule;
  setCurrentModule: (mod: AppModule) => void;
  activeSubSection: string;
  setActiveSubSection: (sec: string) => void;
  navigateTo: (module: AppModule, subSection?: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  // Appearance & Brand Studio
  theme: BrandThemeConfig;
  updateTheme: (updates: Partial<BrandThemeConfig>) => void;
  setEra: (eraId: EraSystemId) => void;
  resetTheme: () => void;
  isCustomizerOpen: boolean;
  setIsCustomizerOpen: (open: boolean) => void;

  // System & Targets
  settings: SystemSettings;
  updateSettings: (newSettings: Partial<SystemSettings>) => void;
  isFirebaseConnected: boolean;
  isCloudAuthenticated: boolean;

  // User Time Spent & Logical Reward Points Engine
  rewardConfig: RewardConfig;
  updateRewardConfig: (updates: Partial<RewardConfig>) => void;
  userTimeRewards: UserTimeRewardRecord[];
  rewardCatalog: RewardCatalogItem[];
  rewardRedemptions: RewardRedemption[];
  isTimeRewardsModalOpen: boolean;
  setIsTimeRewardsModalOpen: (open: boolean) => void;
  isSessionActive: boolean;
  toggleSessionPause: () => void;
  logWorkSession: (userId: string, activeMinutes: number, note?: string) => void;
  redeemReward: (userId: string, rewardId: string) => { success: boolean; message: string };
  updateRedemptionStatus: (redemptionId: string, status: RewardRedemption['status']) => void;
  awardManualBonusPoints: (userId: string, points: number, reason: string) => void;
  addRewardCatalogItem: (item: Omit<RewardCatalogItem, 'id'>) => void;
  toggleRewardCatalogItem: (id: string) => void;

  // Real-Time Team Chat & Communications Environment
  chatChannels: ChatChannel[];
  chatMessages: ChatMessage[];
  activeChatChannelId: string;
  setActiveChatChannelId: (channelId: string) => void;
  isChatSocketConnected: boolean;
  typingUsers: Record<string, string[]>;
  sendChatMessage: (params: {
    channelId: string;
    content: string;
    priority?: ChatMessage['priority'];
    replyTo?: ChatMessage | null;
    linkedEntity?: ChatAttachmentLink | null;
    senderOverride?: {
      id: string;
      fullName: string;
      role: UserRole;
      department?: Department;
      avatarUrl?: string;
    };
  }) => void;
  toggleMessageReaction: (messageId: string, emoji: string, userId: string) => void;
  togglePinMessage: (messageId: string) => void;
  deleteChatMessage: (messageId: string) => void;
  createChatChannel: (
    name: string,
    description: string,
    department?: Department | 'All Agency'
  ) => ChatChannel;
  openDirectMessageWithUser: (
    currentUserInfo: { id: string; fullName: string },
    targetUser: { id: string; fullName: string; role: UserRole; department?: Department }
  ) => string;
  broadcastTyping: (channelId: string, userName: string, isTyping: boolean) => void;

  // Clients (Strictly Super Administrator creation authority)
  clients: Client[];
  addClient: (client: Omit<Client, 'id' | 'createdAt'>) => void;
  createClientWithDistribution: (params: {
    clientDraft: ClientOnboardingDraft;
    servicePackage: ClientServicePackage;
    actorRoleOverride?: UserRole;
    actorNameOverride?: string;
  }) => ClientDistributionResult;
  updateClientWithDistribution: (params: {
    clientId: string;
    clientDraft: ClientOnboardingDraft;
    servicePackage: ClientServicePackage;
    syncToERP?: boolean;
    actorRoleOverride?: UserRole;
    actorNameOverride?: string;
  }) => { ok: true; client: Client; syncedSocialSlots: number; addedProjects: number } | { ok: false; error: string };
  rolloverClientMonthlyCycle: (params: {
    clientId: string;
    targetYear: number;
    targetMonthIndex: number;
    includeInvoice?: boolean;
    actorRoleOverride?: UserRole;
    actorNameOverride?: string;
  }) => ClientDistributionResult;
  postBottleneckAlertsToChat: (channelId?: string) => {
    postedCount: number;
    alerts: OperationsBottleneckAlert[];
    channelId: string;
  };
  updateClient: (id: string, updates: Partial<Client>) => void;
  deleteClient: (id: string) => void;
  getClientById: (id: string) => Client | undefined;

  // Leads & CRM
  leads: Lead[];
  addLead: (lead: Omit<Lead, 'id' | 'createdAt'>) => void;
  updateLead: (id: string, updates: Partial<Lead>) => void;
  convertLeadToProject: (leadId: string, projectName: string, budget: number) => void;
  deleteLead: (id: string) => void;

  // Projects & Tasks
  projects: Project[];
  addProject: (project: Omit<Project, 'id' | 'createdAt'>) => void;
  createOperationsProject: (params: {
    projectId: string;
    name: string;
    clientId: string;
    serviceLine: ServiceLine;
    budget: number;
    startDate: string;
    endDate: string;
    priority: Project['priority'];
    deliverables: string;
    stageAssignees?: Partial<Record<OperationRoleCode, { id: string; name: string }>>;
  }) => Project;
  startProjectStage: (projectId: string, stageId: string, actorOverride?: WorkflowActor) => WorkflowMutationResult;
  confirmProjectStageDone: (
    projectId: string,
    stageId: string,
    completionNote: string,
    externalDriveRef?: string,
    actorOverride?: WorkflowActor
  ) => WorkflowMutationResult;
  approveProjectStageQC: (
    projectId: string,
    stageId: string,
    qcNote: string,
    actorOverride?: WorkflowActor,
    options?: { confirm100Percent?: boolean }
  ) => WorkflowMutationResult;
  requestProjectStageRevision: (
    projectId: string,
    stageId: string,
    revisionNote: string,
    actorOverride?: WorkflowActor
  ) => WorkflowMutationResult;
  confirmProjectStagePublished: (
    projectId: string,
    stageId: string,
    payload: SocialPublishPayload,
    actorOverride?: WorkflowActor
  ) => WorkflowMutationResult;
  confirmProjectClientDelivery: (
    projectId: string,
    deliveryNote: string,
    deliveryDriveRef?: string,
    actorOverride?: WorkflowActor
  ) => WorkflowMutationResult;
  updateProjectStageMeta: (
    projectId: string,
    stageId: string,
    updates: { assigneeId?: string; assigneeName?: string; dueDate?: string }
  ) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  getProjectById: (id: string) => Project | undefined;

  tasks: Task[];
  addTask: (task: Omit<Task, 'id' | 'createdAt'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  getTasksByProjectId: (projectId: string) => Task[];

  // Social Media Management
  contentAssets: ContentAsset[];
  addContentAsset: (asset: Omit<ContentAsset, 'id' | 'createdAt'>) => void;
  updateContentAsset: (id: string, updates: Partial<ContentAsset>) => void;
  deleteContentAsset: (id: string) => void;
  getContentAssetsByClient: (clientId: string) => ContentAsset[];
  getContentAssetsByStatus: (status: SMMProductionStatus) => ContentAsset[];

  // Social Media Hub (Integrated with Project & Operations)
  socialHubItems: SocialHubItem[];
  clientMonthlyQuotas: ClientMonthlyQuota[];
  socialOperationsFeed: ClientOperationsFeedEntry[];
  scheduleSocialHubItem: (item: Omit<SocialHubItem, 'id' | 'handoffNotes'> & { initialNote?: string }) => SocialHubItem;
  advanceSocialHubItemStage: (
    itemId: string,
    customNote?: string,
    actorName?: string
  ) => { ok: boolean; error?: string };
  publishSocialHubItem: (
    itemId: string,
    payload: { livePostUrl: string; confirmationNote: string; actorName?: string }
  ) => { ok: boolean; error?: string };
  updateClientMonthlyQuota: (clientId: string, videosQuota: number, graphicsQuota: number) => void;

  // Advertising & Campaigns
  adCampaigns: AdCampaign[];
  addAdCampaign: (campaign: Omit<AdCampaign, 'id' | 'createdAt'>) => void;
  updateAdCampaign: (id: string, updates: Partial<AdCampaign>) => void;
  deleteAdCampaign: (id: string) => void;
  getCampaignsByPlatform: (platform: AdPlatform) => AdCampaign[];

  // Dual-Stream Financial Ledger
  transactions: Transaction[];
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  reverseTransaction: (id: string, reason: string) => void;
  getTransactionsByStream: (stream: FinancialStream) => Transaction[];

  // Invoices & Billing
  invoices: Invoice[];
  addInvoice: (invoice: Omit<Invoice, 'id' | 'createdAt'>) => void;
  updateInvoice: (id: string, updates: Partial<Invoice>) => void;
  recordInvoicePayment: (invoiceId: string, amount: number, stream: 'Black Cash' | 'White Bank') => void;

  // HR & Employees
  employees: Employee[];
  addEmployee: (employee: Omit<Employee, 'id'>) => void;
  updateEmployee: (id: string, updates: Partial<Employee>) => void;
  getEmployeeById: (id: string) => Employee | undefined;

  // Procurement & Hardware Assets
  purchaseOrders: PurchaseOrder[];
  addPurchaseOrder: (po: Omit<PurchaseOrder, 'id' | 'createdAt'>) => void;
  updatePurchaseOrderStatus: (id: string, status: PurchaseOrder['status']) => void;

  assets: Asset[];
  addAsset: (asset: Omit<Asset, 'id'>) => void;
  updateAsset: (id: string, updates: Partial<Asset>) => void;

  // Leaves & Attendance
  leaveRequests: LeaveRequest[];
  addLeaveRequest: (req: Omit<LeaveRequest, 'id' | 'createdAt'>) => void;
  updateLeaveRequestStatus: (id: string, status: LeaveRequest['status']) => void;

  // Notifications
  notifications: NotificationItem[];
  markNotificationAsRead: (id: string) => void;
  clearAllNotifications: () => void;

  // Enterprise Activity & Audit Logs
  auditLogs: AuditLogEntry[];
  recordAuditLog: (
    entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'actorName' | 'actorRole' | 'actorEmail'>
  ) => void;

  // Operational Selectors & Approval Center
  getPendingApprovals: () => {
    pos: PurchaseOrder[];
    leaves: LeaveRequest[];
    content: ContentAsset[];
  };

  // Live Derived Metrics across Modules
  financialBalances: DualStreamBalances;
  smmMetrics: SMMMetrics;
  campaignMetrics: AdCampaignCalculations;
  projectMetrics: {
    completionRate: number;
    activeCount: number;
    totalBudget: number;
    totalSpent: number;
  };
  receivablesAndPayables: {
    accountsReceivable: number;
    totalInvoiced: number;
    totalPaid: number;
  };

  // Environment & Firestore Sync
  syncDocToFirestore: (collectionName: string, docId: string, data: any) => Promise<void>;
  resetToSampleData: () => void;
}

const ERPContext = createContext<ERPContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'OTP_ERP_STATE_V1';

export const ERPProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isFirebaseConnected, setIsFirebaseConnected] = useState(false);
  const [isCloudAuthenticated, setIsCloudAuthenticated] = useState<boolean>(() => Boolean(auth.currentUser));
  const [currentUser, setCurrentUser] = useState<UserProfile>(initialCurrentUser);
  const [currentModule, setCurrentModule] = useState<AppModule>('dashboard');
  const [activeSubSection, setActiveSubSection] = useState<string>('default');
  const [searchQuery, setSearchQuery] = useState('');

  // Core Data Stores
  const [settings, setSettings] = useState<SystemSettings>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_settings`);
    return saved ? JSON.parse(saved) : initialSettings;
  });

  const [clients, setClients] = useState<Client[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_clients`);
    return saved ? JSON.parse(saved) : initialClients;
  });

  const [leads, setLeads] = useState<Lead[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_leads`);
    return saved ? JSON.parse(saved) : initialLeads;
  });

  const [projects, setProjects] = useState<Project[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_projects`);
    const parsed: Project[] = saved ? JSON.parse(saved) : initialProjects;
    return parsed.map((p) => ensureProjectWorkflow(p));
  });

  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_tasks`);
    return saved ? JSON.parse(saved) : initialTasks;
  });

  const [contentAssets, setContentAssets] = useState<ContentAsset[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_content`);
    return saved ? JSON.parse(saved) : initialContentAssets;
  });

  const [adCampaigns, setAdCampaigns] = useState<AdCampaign[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_campaigns`);
    return saved ? JSON.parse(saved) : initialAdCampaigns;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_transactions`);
    return saved ? JSON.parse(saved) : initialTransactions;
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_invoices`);
    return saved ? JSON.parse(saved) : initialInvoices;
  });

  const [employees, setEmployees] = useState<Employee[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_employees`);
    return saved ? JSON.parse(saved) : initialEmployees;
  });

  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_pos`);
    return saved ? JSON.parse(saved) : initialPurchaseOrders;
  });

  const [assets, setAssets] = useState<Asset[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_assets`);
    return saved ? JSON.parse(saved) : initialAssets;
  });

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_leaves`);
    return saved ? JSON.parse(saved) : initialLeaveRequests;
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_notifications`);
    return saved ? JSON.parse(saved) : initialNotifications;
  });

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_audit_logs`);
    return saved ? JSON.parse(saved) : initialAuditLogs;
  });

  // Time Spent & Logical Reward Points Engine State
  const [rewardConfig, setRewardConfig] = useState<RewardConfig>(() => {
    try {
      const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_reward_config`);
      return saved ? { ...defaultRewardConfig, ...JSON.parse(saved) } : defaultRewardConfig;
    } catch {
      return defaultRewardConfig;
    }
  });

  const [userTimeRewards, setUserTimeRewards] = useState<UserTimeRewardRecord[]>(() => {
    try {
      const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_user_time_rewards`);
      return saved ? JSON.parse(saved) : initialUserTimeRewards;
    } catch {
      return initialUserTimeRewards;
    }
  });

  const [rewardCatalog, setRewardCatalog] = useState<RewardCatalogItem[]>(() => {
    try {
      const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_reward_catalog`);
      return saved ? JSON.parse(saved) : initialRewardCatalog;
    } catch {
      return initialRewardCatalog;
    }
  });

  const [rewardRedemptions, setRewardRedemptions] = useState<RewardRedemption[]>(() => {
    try {
      const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_reward_redemptions`);
      return saved ? JSON.parse(saved) : initialRewardRedemptions;
    } catch {
      return initialRewardRedemptions;
    }
  });

  const [isTimeRewardsModalOpen, setIsTimeRewardsModalOpen] = useState(false);
  const [isSessionActive, setIsSessionActive] = useState(true);

  // Real-Time Team Chat & Communications State
  const [chatChannels, setChatChannels] = useState<ChatChannel[]>(() => {
    try {
      const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_chat_channels`);
      return saved ? JSON.parse(saved) : initialChatChannels;
    } catch {
      return initialChatChannels;
    }
  });

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_chat_messages`);
      return saved ? JSON.parse(saved) : initialChatMessages;
    } catch {
      return initialChatMessages;
    }
  });

  const [activeChatChannelId, setActiveChatChannelId] = useState<string>('ch-general');
  const [isChatSocketConnected, setIsChatSocketConnected] = useState<boolean>(false);
  const [typingUsers, setTypingUsers] = useState<Record<string, string[]>>({});
  const wsRef = React.useRef<WebSocket | null>(null);
  const broadcastChannelRef = React.useRef<BroadcastChannel | null>(null);

  // Social Media Hub State (Synced with Project & Operations)
  const [socialHubItemsRaw, setSocialHubItemsRaw] = useState<SocialHubItem[]>(() => {
    try {
      const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_social_hub_items`);
      return saved ? JSON.parse(saved) : createInitialSocialHubItems();
    } catch {
      return createInitialSocialHubItems();
    }
  });

  const [clientMonthlyQuotas, setClientMonthlyQuotas] = useState<ClientMonthlyQuota[]>(() => {
    try {
      const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_social_hub_quotas`);
      return saved ? JSON.parse(saved) : initialClientMonthlyQuotas;
    } catch {
      return initialClientMonthlyQuotas;
    }
  });

  const [socialOperationsFeed, setSocialOperationsFeed] = useState<ClientOperationsFeedEntry[]>(() => {
    try {
      const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_social_hub_feed`);
      return saved ? JSON.parse(saved) : createInitialSocialOperationsFeed();
    } catch {
      return createInitialSocialOperationsFeed();
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_social_hub_items`, JSON.stringify(socialHubItemsRaw));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_social_hub_quotas`, JSON.stringify(clientMonthlyQuotas));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_social_hub_feed`, JSON.stringify(socialOperationsFeed));
    } catch (e) {
      console.warn('Failed to persist Social Media Hub state:', e);
    }
  }, [socialHubItemsRaw, clientMonthlyQuotas, socialOperationsFeed]);

  // Live-derived Social Media Hub items automatically reflecting any Project & Operations updates
  const socialHubItems = useMemo<SocialHubItem[]>(() => {
    return socialHubItemsRaw.map((item) => {
      if (!item.linkedProjectId) return item;
      const linkedProj = projects.find((p) => p.id === item.linkedProjectId);
      if (!linkedProj) return item;
      const derived = deriveSocialStatusFromProject(linkedProj);
      const itemIdx = getStageIndex(item.contentType, item.status);
      const derivedIdx = getStageIndex(item.contentType, derived.status);
      if (derivedIdx > itemIdx) {
        const existingIds = new Set(item.handoffNotes.map((n) => n.id));
        const mergedNotes = [
          ...item.handoffNotes,
          ...derived.handoffNotes.filter((n) => !existingIds.has(n.id))
        ];
        return {
          ...item,
          status: derived.status,
          handoffNotes: mergedNotes,
          livePostUrl: derived.livePostUrl || item.livePostUrl,
          postedAt: derived.postedAt || item.postedAt,
          postedBy: derived.postedBy || item.postedBy
        };
      }
      return item;
    });
  }, [socialHubItemsRaw, projects]);

  // Appearance & Brand Studio State
  const [theme, setTheme] = useState<BrandThemeConfig>(() => {
    try {
      const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_theme`);
      return saved ? { ...defaultBrandTheme, ...JSON.parse(saved) } : defaultBrandTheme;
    } catch {
      return defaultBrandTheme;
    }
  });
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  // Apply CSS custom variables, era styles and theme persistence across the entire system
  useEffect(() => {
    try {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_theme`, JSON.stringify(theme));
      applyEraToDocument(theme);
    } catch (e) {
      console.warn('Failed to persist theme:', e);
    }
  }, [theme]);

  const canModifyUIDesign = (): boolean => {
    try {
      const savedAuthProfile = localStorage.getItem('OTP_ERP_USER_PROFILE');
      if (savedAuthProfile) {
        const parsed = JSON.parse(savedAuthProfile);
        if (parsed && parsed.role) {
          return parsed.role === 'Super Administrator';
        }
      }
    } catch {
      // Fallback to currentUser.role
    }
    return currentUser.role === 'Super Administrator';
  };

  const updateTheme = (updates: Partial<BrandThemeConfig>) => {
    if (!canModifyUIDesign()) {
      console.warn('UI Design modification rejected: Only Super Administrator can change the UI design.');
      return;
    }
    setTheme((prev) => ({ ...prev, ...updates }));
  };

  const resetTheme = () => {
    if (!canModifyUIDesign()) {
      console.warn('Theme reset rejected: Only Super Administrator can change the UI design.');
      return;
    }
    setTheme(defaultBrandTheme);
  };

  // Verify Firebase Firestore readiness on boot & track real Firebase Auth state
  useEffect(() => {
    testConnection().then((connected) => {
      setIsFirebaseConnected(connected);
    });
    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setIsCloudAuthenticated(Boolean(firebaseUser));
    });
    return () => unsubAuth();
  }, []);

  // Multi-user live Firestore sync across shared agency collections (strictly gated on Firebase Auth)
  useEffect(() => {
    if (!isFirebaseConnected || !isCloudAuthenticated || !auth.currentUser) return;

    const mergeById = <T extends { id: string }>(prev: T[], incoming: T[]): T[] => {
      if (incoming.length === 0) return prev;
      const map = new Map<string, T>();
      prev.forEach((item) => map.set(item.id, item));
      incoming.forEach((item) => {
        if (item && item.id) map.set(item.id, item);
      });
      return Array.from(map.values());
    };

    const unsubs: Array<() => void> = [];
    const subscribeCollection = <T extends { id: string }>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      transform?: (raw: T) => T
    ) => {
      try {
        const q = query(collection(db, colName), limit(100));
        const unsub = onSnapshot(
          q,
          (snap) => {
            if (snap.empty) return;
            const docs = snap.docs
              .map((d) => {
                const raw = { ...(d.data() as T), id: (d.data() as any)?.id || d.id };
                return transform ? transform(raw) : raw;
              });
            setter((prev) => mergeById(prev, docs));
          },
          (err) => {
            console.warn(`Firestore live listener note (${colName}):`, err.message);
          }
        );
        unsubs.push(unsub);
      } catch {
        // graceful fallback
      }
    };

    subscribeCollection<Client>('clients', setClients);
    subscribeCollection<Project>('projects', setProjects, (p) => ensureProjectWorkflow(p));
    subscribeCollection<Task>('tasks', setTasks);
    subscribeCollection<SocialHubItem>('socialHubItems', setSocialHubItemsRaw);
    subscribeCollection<ClientOperationsFeedEntry>('socialOperationsFeed', setSocialOperationsFeed);
    subscribeCollection<AdCampaign>('adCampaigns', setAdCampaigns);
    subscribeCollection<Invoice>('invoices', setInvoices);
    subscribeCollection<Transaction>('transactions', setTransactions);
    subscribeCollection<NotificationItem>('notifications', setNotifications);

    // Client monthly quotas are keyed by clientId
    try {
      const qQuotas = query(collection(db, 'clientMonthlyQuotas'), limit(100));
      const unsubQuotas = onSnapshot(
        qQuotas,
        (snap) => {
          if (snap.empty) return;
          const incoming = snap.docs.map((d) => d.data() as ClientMonthlyQuota).filter((q) => q?.clientId);
          setClientMonthlyQuotas((prev) => {
            const map = new Map<string, ClientMonthlyQuota>();
            prev.forEach((q) => map.set(q.clientId, q));
            incoming.forEach((q) => map.set(q.clientId, q));
            return Array.from(map.values());
          });
        },
        (err) => {
          console.warn('Firestore live listener note (clientMonthlyQuotas):', err.message);
        }
      );
      unsubs.push(unsubQuotas);
    } catch {
      // graceful fallback
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [isFirebaseConnected, isCloudAuthenticated]);

  // Save to persistent storage automatically
  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_settings`, JSON.stringify(settings));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_clients`, JSON.stringify(clients));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_leads`, JSON.stringify(leads));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_projects`, JSON.stringify(projects));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_tasks`, JSON.stringify(tasks));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_content`, JSON.stringify(contentAssets));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_campaigns`, JSON.stringify(adCampaigns));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_transactions`, JSON.stringify(transactions));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_invoices`, JSON.stringify(invoices));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_employees`, JSON.stringify(employees));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_pos`, JSON.stringify(purchaseOrders));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_assets`, JSON.stringify(assets));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_leaves`, JSON.stringify(leaveRequests));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_notifications`, JSON.stringify(notifications));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_audit_logs`, JSON.stringify(auditLogs));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_reward_config`, JSON.stringify(rewardConfig));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_user_time_rewards`, JSON.stringify(userTimeRewards));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_reward_catalog`, JSON.stringify(rewardCatalog));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_reward_redemptions`, JSON.stringify(rewardRedemptions));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_chat_channels`, JSON.stringify(chatChannels));
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_chat_messages`, JSON.stringify(chatMessages));
  }, [
    settings,
    clients,
    leads,
    projects,
    tasks,
    contentAssets,
    adCampaigns,
    transactions,
    invoices,
    employees,
    purchaseOrders,
    assets,
    leaveRequests,
    notifications,
    auditLogs,
    rewardConfig,
    userTimeRewards,
    rewardCatalog,
    rewardRedemptions,
    chatChannels,
    chatMessages
  ]);

  // Real-Time WebSocket + BroadcastChannel + Firestore Chat Synchronization
  useEffect(() => {
    // 1. Cross-tab BroadcastChannel synchronization
    let bc: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      bc = new BroadcastChannel('OTP_ERP_CHAT_SYNC');
      broadcastChannelRef.current = bc;
      bc.onmessage = (ev) => {
        const { type, payload } = ev.data || {};
        if (type === 'message:created' || type === 'message:updated') {
          setChatMessages((prev) => mergeMessageIdempotent(prev, payload));
        } else if (type === 'message:deleted') {
          setChatMessages((prev) => prev.filter((m) => m.id !== payload.id));
        } else if (type === 'channel:created') {
          setChatChannels((prev) =>
            prev.some((c) => c.id === payload.id) ? prev : [...prev, payload]
          );
        }
      };
    }

    // 2. WebSocket connection to authoritative Express server (/ws/chat)
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let isUnmounted = false;

    const connectWebSocket = () => {
      if (isUnmounted || typeof window === 'undefined') return;
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws/chat`;
        ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (isUnmounted) return;
          setIsChatSocketConnected(true);
          let activeProfile = currentUser;
          try {
            const saved = localStorage.getItem('OTP_ERP_USER_PROFILE');
            if (saved) activeProfile = JSON.parse(saved);
          } catch {
            // fallback
          }
          ws?.send(
            JSON.stringify({
              type: 'user:join',
              payload: {
                userId: activeProfile.id,
                fullName: activeProfile.fullName,
                role: activeProfile.role,
                department: activeProfile.department,
                avatarUrl: activeProfile.avatarUrl,
                activeChannelId: 'ch-general'
              }
            })
          );
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            const { type, payload } = data;
            if (type === 'chat:init') {
              if (Array.isArray(payload?.channels)) {
                setChatChannels((prev) => {
                  const combined = [...prev];
                  for (const ch of payload.channels) {
                    if (!combined.some((c) => c.id === ch.id)) combined.push(ch);
                  }
                  return combined;
                });
              }
              if (Array.isArray(payload?.messages)) {
                setChatMessages((prev) => {
                  let merged = [...prev];
                  for (const m of payload.messages) {
                    merged = mergeMessageIdempotent(merged, m);
                  }
                  return merged;
                });
              }
            } else if (type === 'message:created' || type === 'message:updated') {
              setChatMessages((prev) => mergeMessageIdempotent(prev, payload));
            } else if (type === 'message:deleted') {
              setChatMessages((prev) => prev.filter((m) => m.id !== payload.id));
            } else if (type === 'channel:created') {
              setChatChannels((prev) =>
                prev.some((c) => c.id === payload.id) ? prev : [...prev, payload]
              );
            } else if (type === 'typing:updated') {
              const { channelId, userName, isTyping } = payload || {};
              if (channelId && userName) {
                setTypingUsers((prev) => {
                  const currentList = prev[channelId] || [];
                  const nextList = isTyping
                    ? Array.from(new Set([...currentList, userName]))
                    : currentList.filter((u) => u !== userName);
                  return { ...prev, [channelId]: nextList };
                });
              }
            }
          } catch {
            // ignore malformed frame
          }
        };

        ws.onclose = () => {
          if (isUnmounted) return;
          setIsChatSocketConnected(false);
          reconnectTimer = setTimeout(connectWebSocket, 3500);
        };

        ws.onerror = () => {
          ws?.close();
        };
      } catch {
        setIsChatSocketConnected(false);
      }
    };

    connectWebSocket();

    // 3. Firestore real-time chat listener strictly gated on authenticated Firebase user
    let unsubMessages: (() => void) | null = null;
    let unsubChannels: (() => void) | null = null;
    if (isFirebaseConnected && isCloudAuthenticated && auth.currentUser) {
      try {
        unsubMessages = onSnapshot(
          query(collection(db, 'chatMessages'), limit(100)),
          (snap) => {
            snap.docChanges().forEach((change) => {
              const msgData = change.doc.data() as ChatMessage;
              if (change.type === 'added' || change.type === 'modified') {
                if (msgData && msgData.id) {
                  setChatMessages((prev) => mergeMessageIdempotent(prev, msgData));
                }
              } else if (change.type === 'removed') {
                setChatMessages((prev) => prev.filter((m) => m.id !== change.doc.id));
              }
            });
          },
          () => {
            // graceful fallback
          }
        );

        unsubChannels = onSnapshot(
          query(collection(db, 'chatChannels'), limit(50)),
          (snap) => {
            snap.docChanges().forEach((change) => {
              const chData = change.doc.data() as ChatChannel;
              if ((change.type === 'added' || change.type === 'modified') && chData?.id) {
                setChatChannels((prev) =>
                  prev.some((c) => c.id === chData.id) ? prev : [...prev, chData]
                );
              }
            });
          },
          () => {
            // graceful fallback
          }
        );
      } catch {
        // graceful fallback
      }
    }

    return () => {
      isUnmounted = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
      bc?.close();
      if (unsubMessages) unsubMessages();
      if (unsubChannels) unsubChannels();
    };
  }, [isFirebaseConnected, isCloudAuthenticated, currentUser.id]);

  const currentModuleRef = React.useRef<AppModule>(currentModule);
  useEffect(() => {
    currentModuleRef.current = currentModule;
  }, [currentModule]);

  // Anti-Idle Active Time & Per-Module ERP Screen Time Tracker
  useEffect(() => {
    let lastInteraction = Date.now();
    const markInteraction = () => {
      lastInteraction = Date.now();
    };
    window.addEventListener('mousemove', markInteraction, { passive: true });
    window.addEventListener('keydown', markInteraction, { passive: true });
    window.addEventListener('click', markInteraction, { passive: true });
    window.addEventListener('scroll', markInteraction, { passive: true });

    const interval = setInterval(() => {
      let activeUserId = currentUser.id || 'usr-1';
      try {
        const savedAuthProfile = localStorage.getItem('OTP_ERP_USER_PROFILE');
        if (savedAuthProfile) {
          const parsed = JSON.parse(savedAuthProfile);
          if (parsed && parsed.id) {
            activeUserId = parsed.id;
          }
        }
      } catch {
        // Fallback to currentUser.id
      }

      const idleThresholdMs = Math.max(1, rewardConfig.idleTimeoutMinutes) * 60 * 1000;
      const isTabHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
      const isIdle = !isSessionActive || isTabHidden || Date.now() - lastInteraction > idleThresholdMs;

      setUserTimeRewards((prev) =>
        prev.map((rec) => {
          if (rec.userId !== activeUserId) return rec;
          return recordScreenTimeTick(rec, {
            isIdle,
            activeModule: currentModuleRef.current,
            minutesDelta: 1
          });
        })
      );
    }, 60000);

    return () => {
      window.removeEventListener('mousemove', markInteraction);
      window.removeEventListener('keydown', markInteraction);
      window.removeEventListener('click', markInteraction);
      window.removeEventListener('scroll', markInteraction);
      clearInterval(interval);
    };
  }, [currentUser.id, isSessionActive, rewardConfig.idleTimeoutMinutes]);

  // Navigation Helper
  const navigateTo = (mod: AppModule, subSection: string = 'default') => {
    setCurrentModule(mod);
    setActiveSubSection(subSection);
  };

  const setUserRole = (role: UserRole) => {
    setCurrentUser((prev) => ({ ...prev, role }));
  };

  const updateSettings = (newSettings: Partial<SystemSettings>) => {
    const prevCompany = settings.companyName;
    setSettings((prev) => ({ ...prev, ...newSettings }));
    recordAuditLog({
      domain: 'system',
      action: 'UPDATE',
      entityType: 'SystemSettings',
      entityId: 'SYS-CFG',
      summary: `Updated enterprise system configuration parameters`,
      previousValue: `Company: ${prevCompany}, Dual-Stream Initials`,
      newValue: `Updated system targets & thresholds`,
      severity: 'elevated'
    });
  };

  // Helper method: Sync individual doc to Firestore ONLY when Firebase Auth user is signed in
  const syncDocToFirestore = async (collectionName: string, docId: string, data: any) => {
    if (!isFirebaseConnected || !auth.currentUser) return;
    try {
      const sanitized = JSON.parse(JSON.stringify(data));
      await setDoc(doc(db, collectionName, docId), sanitized, { merge: true });
    } catch (error) {
      console.warn(`Firestore sync note (${collectionName}/${docId}):`, error);
    }
  };

  // Helper method: Record immutable Audit Log entry with active actor metadata
  const recordAuditLog = (
    entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'actorName' | 'actorRole' | 'actorEmail'>
  ) => {
    let activeActor = currentUser;
    try {
      const savedAuthProfile = localStorage.getItem('OTP_ERP_USER_PROFILE');
      if (savedAuthProfile) {
        const parsed = JSON.parse(savedAuthProfile);
        if (parsed && parsed.fullName && parsed.role) {
          activeActor = parsed;
        }
      }
    } catch {
      // Fallback to currentUser
    }

    const now = new Date();
    const formattedTimestamp = `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)}`;

    const newLog: AuditLogEntry = {
      ...entry,
      id: `aud-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: formattedTimestamp,
      actorName: activeActor.fullName || 'Dawit Tadesse',
      actorRole: activeActor.role || 'Super Administrator',
      actorEmail: activeActor.email || 'dawit@otpmarketing.com'
    };

    setAuditLogs((prev) => [newLog, ...prev]);
    syncDocToFirestore('audit_logs', newLog.id, newLog);
  };

  const setEra = (eraId: EraSystemId) => {
    if (!canModifyUIDesign()) {
      console.warn('Era switch rejected: Only Super Administrator can change the UI design.');
      return;
    }
    const eraDef = getEraDefinition(eraId);
    const newTheme = createThemeForEra(eraId, theme);
    setTheme(newTheme);

    recordAuditLog({
      domain: 'system',
      action: 'UPDATE',
      entityType: 'EraSystem',
      entityId: eraId.toUpperCase(),
      summary: `Switched ERP Brand UI to ${eraDef.name} (${eraDef.eraName})`,
      previousValue: `Era: ${theme.era || 'cognify-bento'}`,
      newValue: `Era: ${eraDef.id} • ${eraDef.tagline}`,
      severity: 'normal'
    });
  };

  // ============================================================================
  // USER TIME SPENT & LOGICAL REWARD POINTS ACTIONS
  // ============================================================================
  const getActiveAuthUserId = (): string => {
    try {
      const savedAuthProfile = localStorage.getItem('OTP_ERP_USER_PROFILE');
      if (savedAuthProfile) {
        const parsed = JSON.parse(savedAuthProfile);
        if (parsed && parsed.id) return parsed.id;
      }
    } catch {
      // Fallback
    }
    return currentUser.id || 'usr-1';
  };

  const updateRewardConfig = (updates: Partial<RewardConfig>) => {
    if (!canModifyUIDesign()) {
      console.warn('Reward configuration rejected: Only Super Administrator can change the rewards method.');
      return;
    }
    const prevMethod = rewardConfig.method;
    const nextConfig: RewardConfig = {
      ...rewardConfig,
      ...updates,
      updatedBy: 'Super Administrator',
      updatedAt: new Date().toISOString().split('T')[0]
    };
    setRewardConfig(nextConfig);
    syncDocToFirestore('system_config', 'reward_config', nextConfig);

    const methodName = REWARD_METHODS[nextConfig.method]?.name || nextConfig.method;
    recordAuditLog({
      domain: 'hr',
      action: 'UPDATE',
      entityType: 'RewardEngine',
      entityId: nextConfig.method.toUpperCase(),
      summary: `Super Admin updated Employee Time & Rewards Engine method to "${methodName}"`,
      previousValue: `Method: ${prevMethod}, Rate: ${rewardConfig.pointsPerActiveHour} pts/hr`,
      newValue: `Method: ${nextConfig.method}, Rate: ${nextConfig.pointsPerActiveHour} pts/hr, Target: ${nextConfig.dailyTargetMinutes}m`,
      department: 'Management',
      severity: 'elevated'
    });
  };

  const toggleSessionPause = () => {
    setIsSessionActive((prev) => !prev);
  };

  const logWorkSession = (userId: string, activeMinutes: number, note?: string) => {
    if (activeMinutes <= 0) return;
    const targetId = userId || getActiveAuthUserId();
    const activeMod = currentModuleRef.current;
    setUserTimeRewards((prev) => {
      const exists = prev.some((r) => r.userId === targetId);
      if (!exists) {
        const newRec: UserTimeRewardRecord = {
          userId: targetId,
          fullName: currentUser.fullName || 'Agency Member',
          role: currentUser.role || 'Employee',
          department: currentUser.department || 'Marketing',
          avatarUrl: currentUser.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          todayActiveMinutes: activeMinutes,
          todayPauseMinutes: 0,
          weeklyActiveMinutes: activeMinutes,
          totalActiveMinutes: activeMinutes,
          totalPauseMinutes: 0,
          tasksCompletedCount: 0,
          deliverablesApprovedCount: 0,
          streakDays: 1,
          manualBonusPoints: 0,
          redeemedPoints: 0,
          lastActiveTimestamp: new Date().toISOString(),
          dailyHistory: [
            { date: 'Today', activeMinutes, pauseMinutes: 0, tasksCompleted: 0, deliverablesApproved: 0, earnedPoints: 0 }
          ],
          moduleMinutes: { [activeMod]: activeMinutes }
        };
        return [newRec, ...prev];
      }
      return prev.map((rec) => {
        if (rec.userId !== targetId) return rec;
        const ticked = recordScreenTimeTick(rec, {
          isIdle: false,
          activeModule: activeMod,
          minutesDelta: activeMinutes
        });
        const nextHistory = rec.dailyHistory.map((d, idx) =>
          idx === rec.dailyHistory.length - 1
            ? {
                ...d,
                activeMinutes: d.activeMinutes + activeMinutes
              }
            : d
        );
        return {
          ...ticked,
          dailyHistory: nextHistory
        };
      });
    });

    if (note) {
      recordAuditLog({
        domain: 'hr',
        action: 'UPDATE',
        entityType: 'WorkSession',
        entityId: targetId.toUpperCase(),
        summary: `Logged ${activeMinutes}m focused work block: "${note}"`,
        previousValue: 'Active Session',
        newValue: `+${activeMinutes}m verified active time`,
        department: currentUser.department || 'Marketing',
        severity: 'normal'
      });
    }
  };

  const redeemReward = (userId: string, rewardId: string): { success: boolean; message: string } => {
    const targetId = userId || getActiveAuthUserId();
    const userRec = userTimeRewards.find((r) => r.userId === targetId) || userTimeRewards[0];
    const rewardItem = rewardCatalog.find((c) => c.id === rewardId);

    if (!userRec || !rewardItem) {
      return { success: false, message: 'Reward item or user record not found.' };
    }

    const breakdown = calculateUserRewardBreakdown(userRec, rewardConfig);
    const check = canRedeemReward(breakdown.availablePoints, rewardItem, rewardConfig);
    if (!check.allowed) {
      return { success: false, message: check.reason || 'Unable to redeem reward.' };
    }

    setUserTimeRewards((prev) =>
      prev.map((r) =>
        r.userId === userRec.userId
          ? { ...r, redeemedPoints: r.redeemedPoints + rewardItem.pointsCost }
          : r
      )
    );

    const now = new Date();
    const newRedemption: RewardRedemption = {
      id: `red-${Date.now()}`,
      userId: userRec.userId,
      userName: userRec.fullName,
      userRole: userRec.role,
      rewardId: rewardItem.id,
      rewardTitle: rewardItem.title,
      pointsSpent: rewardItem.pointsCost,
      monetaryValueETB: rewardItem.monetaryValueETB,
      status: 'Pending Approval',
      requestedAt: `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)}`
    };

    setRewardRedemptions((prev) => [newRedemption, ...prev]);
    syncDocToFirestore('reward_redemptions', newRedemption.id, newRedemption);

    recordAuditLog({
      domain: 'hr',
      action: 'CREATE',
      entityType: 'RewardRedemption',
      entityId: newRedemption.id.toUpperCase(),
      summary: `${userRec.fullName} redeemed ${rewardItem.pointsCost} pts for "${rewardItem.title}" (${(rewardItem.monetaryValueETB || 0).toLocaleString()} ETB value)`,
      previousValue: `Available: ${breakdown.availablePoints} pts`,
      newValue: `Remaining: ${breakdown.availablePoints - rewardItem.pointsCost} pts (Pending Approval)`,
      department: userRec.department,
      severity: 'normal'
    });

    return {
      success: true,
      message: `Redeemed "${rewardItem.title}" (${rewardItem.pointsCost} pts)! Submitted for Super Admin fulfillment.`
    };
  };

  const updateRedemptionStatus = (redemptionId: string, status: RewardRedemption['status']) => {
    if (!canModifyUIDesign()) return;
    const existing = rewardRedemptions.find((r) => r.id === redemptionId);
    if (!existing) return;

    setRewardRedemptions((prev) =>
      prev.map((r) =>
        r.id === redemptionId
          ? { ...r, status, processedBy: currentUser.fullName || 'Super Administrator' }
          : r
      )
    );

    // If rejected, refund the user's redeemed points
    if (status === 'Rejected' && existing.status !== 'Rejected') {
      setUserTimeRewards((prev) =>
        prev.map((u) =>
          u.userId === existing.userId
            ? { ...u, redeemedPoints: Math.max(0, u.redeemedPoints - existing.pointsSpent) }
            : u
        )
      );
    }

    recordAuditLog({
      domain: 'hr',
      action: 'APPROVAL',
      entityType: 'RewardRedemption',
      entityId: existing.id.toUpperCase(),
      summary: `Super Admin marked reward redemption "${existing.rewardTitle}" for ${existing.userName} as ${status}`,
      previousValue: `Status: ${existing.status}`,
      newValue: `Status: ${status} (${existing.pointsSpent} pts)`,
      department: 'Management',
      severity: 'normal'
    });
  };

  const awardManualBonusPoints = (userId: string, points: number, reason: string) => {
    if (!canModifyUIDesign() || points <= 0) return;
    const targetRec = userTimeRewards.find((r) => r.userId === userId);
    setUserTimeRewards((prev) =>
      prev.map((r) =>
        r.userId === userId ? { ...r, manualBonusPoints: r.manualBonusPoints + points } : r
      )
    );

    recordAuditLog({
      domain: 'hr',
      action: 'UPDATE',
      entityType: 'RewardBonus',
      entityId: userId.toUpperCase(),
      summary: `Super Admin awarded +${points} bonus reward points to ${targetRec?.fullName || userId}: "${reason}"`,
      previousValue: `Bonus Points: ${targetRec?.manualBonusPoints || 0}`,
      newValue: `Bonus Points: ${(targetRec?.manualBonusPoints || 0) + points}`,
      department: targetRec?.department || 'Management',
      severity: 'elevated'
    });
  };

  const addRewardCatalogItem = (item: Omit<RewardCatalogItem, 'id'>) => {
    if (!canModifyUIDesign()) return;
    const newItem: RewardCatalogItem = {
      ...item,
      id: `rew-${Date.now()}`
    };
    setRewardCatalog((prev) => [newItem, ...prev]);
  };

  const toggleRewardCatalogItem = (id: string) => {
    if (!canModifyUIDesign()) return;
    setRewardCatalog((prev) =>
      prev.map((item) => (item.id === id ? { ...item, available: !item.available } : item))
    );
  };

  // CLIENTS (Strictly Admin-Only Creation + ERP-Wide Deliverable Distribution)
  const resolveEffectiveRoleAndName = (
    roleOverride?: UserRole,
    nameOverride?: string
  ): { role: UserRole; name: string } => {
    if (roleOverride) {
      return { role: roleOverride, name: nameOverride || currentUser.fullName };
    }
    try {
      const savedAuthProfile = localStorage.getItem('OTP_ERP_USER_PROFILE');
      if (savedAuthProfile) {
        const parsed = JSON.parse(savedAuthProfile);
        if (parsed && parsed.role) {
          return {
            role: parsed.role as UserRole,
            name: nameOverride || parsed.fullName || currentUser.fullName
          };
        }
      }
    } catch {
      // Fallback to currentUser
    }
    return { role: currentUser.role, name: nameOverride || currentUser.fullName };
  };

  const addClient = (data: Omit<Client, 'id' | 'createdAt'>) => {
    const { role } = resolveEffectiveRoleAndName();
    if (!canCreateClient(role)) {
      console.warn('Client creation rejected: Only Super Administrator can create client accounts.');
      return;
    }
    const newClient: Client = {
      ...data,
      id: `cli-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setClients((prev) => [newClient, ...prev]);
    syncDocToFirestore('clients', newClient.id, newClient);
    recordAuditLog({
      domain: 'crm',
      action: 'CREATE',
      entityType: 'Client',
      entityId: newClient.clientId,
      summary: `Registered client organization "${newClient.companyName}" (${newClient.serviceType})`,
      previousValue: 'Unregistered Prospect',
      newValue: `Contract Value: ${newClient.contractValue.toLocaleString()} ETB (${newClient.status})`,
      severity: 'normal'
    });
  };

  const createClientWithDistribution: ERPContextType['createClientWithDistribution'] = ({
    clientDraft,
    servicePackage,
    actorRoleOverride,
    actorNameOverride
  }) => {
    const actor = resolveEffectiveRoleAndName(actorRoleOverride, actorNameOverride);
    const result = buildClientDistributionPlan({
      actorRole: actor.role,
      actorName: actor.name,
      clientDraft,
      servicePackage,
      employees
    });

    if (!result.ok) {
      return result;
    }

    const { plan } = result;

    // 1. Register Client
    setClients((prev) => [plan.client, ...prev]);
    syncDocToFirestore('clients', plan.client.id, plan.client);

    // 2. Provision Operations Projects (with sequential RBAC stages)
    if (plan.projects.length > 0) {
      setProjects((prev) => [...plan.projects, ...prev]);
      plan.projects.forEach((p) => syncDocToFirestore('projects', p.id, p));
    }

    // 3. Assign Department Kickoff Tasks
    if (plan.tasks.length > 0) {
      setTasks((prev) => [...plan.tasks, ...prev]);
      plan.tasks.forEach((t) => syncDocToFirestore('tasks', t.id, t));
    }

    // 4. Configure Social Media Hub Monthly Quota & Schedule Calendar Slots
    if (plan.monthlyQuota) {
      setClientMonthlyQuotas((prev) => {
        const filtered = prev.filter((q) => q.clientId !== plan.monthlyQuota!.clientId);
        return [plan.monthlyQuota!, ...filtered];
      });
      syncDocToFirestore('clientMonthlyQuotas', plan.monthlyQuota.clientId, plan.monthlyQuota);
    }
    if (plan.socialHubItems.length > 0) {
      setSocialHubItemsRaw((prev) => [...plan.socialHubItems, ...prev]);
      plan.socialHubItems.forEach((item) => syncDocToFirestore('socialHubItems', item.id, item));
    }
    if (plan.contentAssets.length > 0) {
      setContentAssets((prev) => [...plan.contentAssets, ...prev]);
      plan.contentAssets.forEach((a) => syncDocToFirestore('contentAssets', a.id, a));
    }
    if (plan.feedEntries.length > 0) {
      setSocialOperationsFeed((prev) => [...plan.feedEntries, ...prev]);
      plan.feedEntries.forEach((entry) => syncDocToFirestore('socialOperationsFeed', entry.id, entry));
    }

    // 5. Provision Paid Advertising Campaigns
    if (plan.adCampaigns.length > 0) {
      setAdCampaigns((prev) => [...plan.adCampaigns, ...prev]);
      plan.adCampaigns.forEach((c) => syncDocToFirestore('adCampaigns', c.id, c));
    }

    // 6. Auto-Issue Retainer / Kickoff Invoice into Finance Receivables
    if (plan.invoice) {
      setInvoices((prev) => [plan.invoice!, ...prev]);
      syncDocToFirestore('invoices', plan.invoice.id, plan.invoice);
    }

    // 7. Broadcast Notifications & Enterprise Audit Trail
    if (plan.notifications.length > 0) {
      setNotifications((prev) => [...plan.notifications, ...prev]);
      plan.notifications.forEach((n) => syncDocToFirestore('notifications', n.id, n));
    }

    recordAuditLog({
      domain: 'crm',
      action: 'CREATE',
      entityType: 'Client',
      entityId: plan.client.clientId,
      summary: `Onboarded "${plan.client.companyName}" & distributed ${plan.projects.length} projects, ${plan.socialHubItems.length} SMM slots, ${plan.adCampaigns.length} ad campaigns, and ${plan.tasks.length} tasks`,
      previousValue: 'New Client Onboarding',
      newValue: `${plan.client.serviceType} · ${plan.client.contractValue.toLocaleString()} ETB`,
      severity: 'elevated'
    });

    return result;
  };

  const rolloverClientMonthlyCycle: ERPContextType['rolloverClientMonthlyCycle'] = ({
    clientId,
    targetYear,
    targetMonthIndex,
    includeInvoice = true,
    actorRoleOverride,
    actorNameOverride
  }) => {
    const client = clients.find((c) => c.id === clientId);
    if (!client) {
      return { ok: false, error: 'Client record not found.' };
    }
    const actor = resolveEffectiveRoleAndName(actorRoleOverride, actorNameOverride);
    const existingQuota = clientMonthlyQuotas.find((q) => q.clientId === client.id);

    const result = buildMonthlyRetainerRolloverPlan({
      client,
      existingQuota,
      actorRole: actor.role,
      actorName: actor.name,
      employees,
      targetYear,
      targetMonthIndex,
      includeInvoice
    });

    if (!result.ok) return result;
    const { plan } = result;

    if (plan.projects.length > 0) {
      setProjects((prev) => [...plan.projects, ...prev]);
      plan.projects.forEach((p) => syncDocToFirestore('projects', p.id, p));
    }
    if (plan.tasks.length > 0) {
      setTasks((prev) => [...plan.tasks, ...prev]);
      plan.tasks.forEach((t) => syncDocToFirestore('tasks', t.id, t));
    }
    if (plan.monthlyQuota) {
      setClientMonthlyQuotas((prev) => {
        const filtered = prev.filter((q) => q.clientId !== plan.monthlyQuota!.clientId);
        return [plan.monthlyQuota!, ...filtered];
      });
      syncDocToFirestore('clientMonthlyQuotas', plan.monthlyQuota.clientId, plan.monthlyQuota);
    }
    if (plan.socialHubItems.length > 0) {
      setSocialHubItemsRaw((prev) => [...plan.socialHubItems, ...prev]);
      plan.socialHubItems.forEach((item) => syncDocToFirestore('socialHubItems', item.id, item));
    }
    if (plan.contentAssets.length > 0) {
      setContentAssets((prev) => [...plan.contentAssets, ...prev]);
      plan.contentAssets.forEach((a) => syncDocToFirestore('contentAssets', a.id, a));
    }
    if (plan.adCampaigns.length > 0) {
      setAdCampaigns((prev) => [...plan.adCampaigns, ...prev]);
      plan.adCampaigns.forEach((c) => syncDocToFirestore('adCampaigns', c.id, c));
    }
    if (plan.invoice) {
      setInvoices((prev) => [plan.invoice!, ...prev]);
      syncDocToFirestore('invoices', plan.invoice.id, plan.invoice);
    }
    if (plan.feedEntries.length > 0) {
      setSocialOperationsFeed((prev) => [...plan.feedEntries, ...prev]);
      plan.feedEntries.forEach((entry) => syncDocToFirestore('socialOperationsFeed', entry.id, entry));
    }
    if (plan.notifications.length > 0) {
      setNotifications((prev) => [...plan.notifications, ...prev]);
      plan.notifications.forEach((n) => syncDocToFirestore('notifications', n.id, n));
    }

    recordAuditLog({
      domain: 'crm',
      action: 'CREATE',
      entityType: 'RetainerRollover',
      entityId: client.clientId,
      summary: `Rolled over "${client.companyName}" monthly retainer (${plan.projects.length} projects, ${plan.socialHubItems.length} SMM slots${plan.invoice ? ', 1 invoice' : ''})`,
      previousValue: 'Prior Billing Cycle',
      newValue: `${targetYear}-${String(targetMonthIndex + 1).padStart(2, '0')} Cycle Provisioned`,
      severity: 'elevated'
    });

    return result;
  };

  const updateClientWithDistribution: ERPContextType['updateClientWithDistribution'] = ({
    clientId,
    clientDraft,
    servicePackage,
    syncToERP = true,
    actorRoleOverride,
    actorNameOverride
  }) => {
    const actor = resolveEffectiveRoleAndName(actorRoleOverride, actorNameOverride);
    if (!canCreateClient(actor.role)) {
      return {
        ok: false,
        error: 'Access denied: Only Super Administrator can edit client packages and ERP distribution.'
      };
    }

    const existing = clients.find((c) => c.id === clientId);
    if (!existing) {
      return { ok: false, error: 'Client record not found.' };
    }

    const companyName = clientDraft.companyName.trim();
    if (!companyName) {
      return { ok: false, error: 'Client company name is required.' };
    }

    const contractValue = Math.max(0, Number(clientDraft.contractValue) || 0);
    const effectiveModules = resolveEffectiveModules(servicePackage);
    const now = new Date();
    const stamp = now.getTime();
    const todayISO = now.toISOString().split('T')[0];

    let syncedSocialSlots = 0;
    let addedProjects = 0;

    // 1. Update Client profile & package (preserving exact manually entered General Accepted Price)
    const updatedClient: Client = {
      ...existing,
      companyName,
      logoUrl:
        clientDraft.logoUrl !== undefined
          ? clientDraft.logoUrl.trim() || undefined
          : existing.logoUrl,
      contactPerson: clientDraft.contactPerson.trim() || existing.contactPerson,
      phone: clientDraft.phone.trim(),
      email: clientDraft.email.trim(),
      industry: clientDraft.industry.trim() || existing.industry,
      address: clientDraft.address.trim() || existing.address,
      assignedAccountManagerId: clientDraft.assignedAccountManagerId || existing.assignedAccountManagerId,
      contractValue,
      serviceType: clientDraft.serviceType?.trim() || summarizeServicePackageLabel(servicePackage),
      status: clientDraft.status || existing.status,
      notes: clientDraft.notes !== undefined ? clientDraft.notes.trim() : existing.notes,
      servicePackage
    };

    setClients((prev) => prev.map((c) => (c.id === clientId ? updatedClient : c)));
    syncDocToFirestore('clients', clientId, updatedClient);

    // 2. Sync Monthly Quotas & Posting Schedule if requested
    if (syncToERP) {
      const useCustomSlots =
        servicePackage.distributionMode === 'manual' &&
        Array.isArray(servicePackage.postingSchedule?.customSlots) &&
        (servicePackage.postingSchedule?.customSlots?.length ?? 0) > 0;

      const resolvedSlots = effectiveModules.smm
        ? useCustomSlots
          ? servicePackage.postingSchedule!.customSlots!.map((s, idx) => ({
              id: s.id || `slot-${stamp}-${idx + 1}`,
              title: s.title?.trim() || `${companyName} ${s.contentType} #${idx + 1}`,
              contentType: s.contentType === 'Video' ? ('Video' as const) : ('Graphic' as const),
              platform: s.platform || servicePackage.smmPlatforms[0] || 'Instagram',
              scheduledDate: s.scheduledDate || servicePackage.startDate || todayISO,
              scheduledTime: s.scheduledTime?.trim() || servicePackage.postingSchedule?.defaultTime || '10:00 AM'
            }))
          : generateAutoPostingSlots({
              companyName,
              videosPerMonth: servicePackage.videosPerMonth,
              graphicsPerMonth: servicePackage.graphicsPerMonth,
              smmPlatforms: servicePackage.smmPlatforms,
              startDate: servicePackage.startDate || todayISO,
              daysOfWeek: servicePackage.postingSchedule?.daysOfWeek,
              defaultTime: servicePackage.postingSchedule?.defaultTime,
              seedPrefix: `slot-${stamp}`
            })
        : [];

      // Update monthly quota cleanly
      if (effectiveModules.smm && (servicePackage.smmEnabled || servicePackage.videosPerMonth > 0 || servicePackage.graphicsPerMonth > 0 || resolvedSlots.length > 0)) {
        const nextQuota: ClientMonthlyQuota = {
          clientId,
          videosQuota: useCustomSlots
            ? Math.max(servicePackage.videosPerMonth, resolvedSlots.filter((s) => s.contentType === 'Video').length)
            : servicePackage.videosPerMonth,
          graphicsQuota: useCustomSlots
            ? Math.max(servicePackage.graphicsPerMonth, resolvedSlots.filter((s) => s.contentType === 'Graphic').length)
            : servicePackage.graphicsPerMonth
        };
        setClientMonthlyQuotas((prev) => {
          const rest = prev.filter((q) => q.clientId !== clientId);
          return [nextQuota, ...rest];
        });
        syncDocToFirestore('clientMonthlyQuotas', clientId, nextQuota);
      }

      // Ensure any newly enabled service line has an Operations Project if projects module is enabled
      const clientProjects = projects.filter((p) => p.clientId === clientId);
      const assignees = resolveStageAssigneesFromEmployees(employees);
      const newlyCreatedProjects: Project[] = [];

      if (effectiveModules.projects) {
        const neededLines: Array<{ line: ServiceLine; name: string; deliverables: string }> = [];
        if (servicePackage.videosPerMonth > 0 && !clientProjects.some((p) => p.serviceLine === 'Video Production')) {
          neededLines.push({
            line: 'Video Production',
            name: `${companyName} — Monthly Video Production (${servicePackage.videosPerMonth} Videos)`,
            deliverables: `${servicePackage.videosPerMonth} videos/month across ${servicePackage.smmPlatforms.join(', ')}`
          });
        }
        if (servicePackage.graphicsPerMonth > 0 && !clientProjects.some((p) => p.serviceLine === 'Graphics')) {
          neededLines.push({
            line: 'Graphics',
            name: `${companyName} — Monthly Graphics & Visuals (${servicePackage.graphicsPerMonth} Designs)`,
            deliverables: `${servicePackage.graphicsPerMonth} graphic assets/month across ${servicePackage.smmPlatforms.join(', ')}`
          });
        }
        if (servicePackage.websitesCount > 0 && !clientProjects.some((p) => p.serviceLine === 'Website Development')) {
          neededLines.push({
            line: 'Website Development',
            name: `${companyName} — Corporate Website Development`,
            deliverables: 'Sitemap, UX wireframes, responsive full-stack build, SEO & QA launch'
          });
        }
        if (servicePackage.brandingPackagesCount > 0 && !clientProjects.some((p) => p.serviceLine === 'Branding')) {
          neededLines.push({
            line: 'Branding',
            name: `${companyName} — Brand Identity & Guidelines`,
            deliverables: 'Brand discovery, positioning, visual identity system, logo suite & brand book'
          });
        }
        if (servicePackage.adsCampaignsCount > 0 && !clientProjects.some((p) => p.serviceLine === 'Ads Management')) {
          neededLines.push({
            line: 'Ads Management',
            name: `${companyName} — Paid Ads Management (${servicePackage.adsCampaignsCount} Campaigns)`,
            deliverables: `${servicePackage.adsCampaignsCount} campaigns across ${servicePackage.adPlatforms.join(', ')}`
          });
        }

        neededLines.forEach((spec, idx) => {
          const projId = `proj-edit-${stamp}-${idx + 1}`;
          const stages = createWorkflowStagesForServiceLine(
            spec.line,
            projId,
            servicePackage.startDate || todayISO,
            assignees
          );
          newlyCreatedProjects.push({
            id: projId,
            projectId: `PRJ-${String(now.getFullYear()).slice(-2)}-${String((stamp % 900) + idx + 20).slice(-3)}`,
            name: spec.name,
            clientId,
            projectManagerId: updatedClient.assignedAccountManagerId || 'emp-1',
            budget: 0,
            spent: 0,
            startDate: servicePackage.startDate || todayISO,
            endDate: new Date(now.getTime() + 30 * 86400000).toISOString().split('T')[0],
            priority: 'High',
            status: 'Active',
            progressPercentage: 0,
            deliverables: spec.deliverables,
            serviceLine: spec.line,
            workflowStages: stages,
            createdAt: todayISO
          });
        });

        if (newlyCreatedProjects.length > 0) {
          addedProjects = newlyCreatedProjects.length;
          setProjects((prev) => [...newlyCreatedProjects, ...prev]);
          newlyCreatedProjects.forEach((p) => syncDocToFirestore('projects', p.id, p));
        }
      }

      // Sync unposted Social Media Hub slots for the target month while keeping already-published posts intact
      if (effectiveModules.smm && resolvedSlots.length > 0) {
        const allClientProjects = [...newlyCreatedProjects, ...clientProjects];
        const videoProjId = allClientProjects.find((p) => p.serviceLine === 'Video Production')?.id;
        const graphicsProjId = allClientProjects.find((p) => p.serviceLine === 'Graphics')?.id;
        const targetMonthPrefix = (servicePackage.startDate || todayISO).slice(0, 7);

        const nextItems: SocialHubItem[] = resolvedSlots.map((slot, idx) => ({
          id: `sh-upd-${stamp}-${idx + 1}`,
          clientId,
          linkedProjectId: slot.contentType === 'Video' ? videoProjId : graphicsProjId,
          title: slot.title,
          contentType: slot.contentType,
          platform: slot.platform,
          scheduledDate: slot.scheduledDate,
          scheduledTime: slot.scheduledTime,
          status: 'Pre-Production',
          captionBrief: `Updated schedule (${servicePackage.distributionMode === 'manual' ? 'Manual' : 'Auto'} ERP mode) for ${companyName}.`,
          handoffNotes: [
            {
              id: `hn-upd-${stamp}-${idx + 1}`,
              stage: 'Pre-Production',
              roleLabel: 'Super Administrator (Client Edit)',
              actorName: actor.name,
              note: `Posting schedule updated for ${companyName}.`,
              timestamp: now.toISOString()
            }
          ]
        }));

        syncedSocialSlots = nextItems.length;
        setSocialHubItemsRaw((prev) => {
          const kept = prev.filter((item) => {
            if (item.clientId !== clientId) return true;
            // Always preserve published posts or items outside the edited month
            if (item.status === 'Posted Successfully') return true;
            return !item.scheduledDate.startsWith(targetMonthPrefix);
          });
          return [...nextItems, ...kept];
        });
        nextItems.forEach((item) => syncDocToFirestore('socialHubItems', item.id, item));
      }
    }

    recordAuditLog({
      domain: 'crm',
      action: 'UPDATE',
      entityType: 'Client',
      entityId: updatedClient.clientId,
      summary: `Updated "${updatedClient.companyName}" (Accepted Price: ${contractValue.toLocaleString()} ETB/mo · ${
        servicePackage.distributionMode === 'manual' ? 'Manual' : 'Auto'
      } ERP mode${syncToERP ? ` · ${syncedSocialSlots} slots synced` : ''})`,
      previousValue: `${existing.contractValue.toLocaleString()} ETB`,
      newValue: `${contractValue.toLocaleString()} ETB`,
      severity: 'normal'
    });

    return { ok: true, client: updatedClient, syncedSocialSlots, addedProjects };
  };

  const updateClient = (id: string, updates: Partial<Client>) => {
    const existing = clients.find((c) => c.id === id);
    setClients((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const updated = { ...c, ...updates };
          syncDocToFirestore('clients', id, updated);
          return updated;
        }
        return c;
      })
    );
    if (existing) {
      recordAuditLog({
        domain: 'crm',
        action: 'UPDATE',
        entityType: 'Client',
        entityId: existing.clientId,
        summary: `Updated client profile for "${existing.companyName}"`,
        previousValue: `Status: ${existing.status}, Value: ${existing.contractValue.toLocaleString()} ETB`,
        newValue: `Status: ${updates.status || existing.status}, Value: ${(updates.contractValue ?? existing.contractValue).toLocaleString()} ETB`,
        severity: 'normal'
      });
    }
  };

  const deleteClient = (id: string) => {
    setClients((prev) => prev.filter((c) => c.id !== id));
  };

  const getClientById = (id: string) => clients.find((c) => c.id === id);

  // LEADS
  const addLead = (data: Omit<Lead, 'id' | 'createdAt'>) => {
    const newLead: Lead = {
      ...data,
      id: `lead-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setLeads((prev) => [newLead, ...prev]);
    syncDocToFirestore('leads', newLead.id, newLead);
  };

  const updateLead = (id: string, updates: Partial<Lead>) => {
    setLeads((prev) =>
      prev.map((l) => {
        if (l.id === id) {
          const updated = { ...l, ...updates };
          syncDocToFirestore('leads', id, updated);
          return updated;
        }
        return l;
      })
    );
  };

  const convertLeadToProject = (leadId: string, projectName: string, budget: number) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;

    let targetClient = clients.find(
      (c) => c.companyName.toLowerCase() === lead.companyName.toLowerCase()
    );

    if (!targetClient) {
      const { role } = resolveEffectiveRoleAndName();
      if (!canCreateClient(role)) {
        const deniedNotif: NotificationItem = {
          id: `notif-${Date.now()}`,
          title: 'Admin Approval Needed for New Client',
          message: `Only Super Administrator can register "${lead.companyName}" as a new client account and distribute deliverables.`,
          type: 'Approval',
          isRead: false,
          timestamp: 'Just now',
          linkModule: 'crm'
        };
        setNotifications((prev) => [deniedNotif, ...prev]);
        return;
      }
      targetClient = {
        id: `cli-${Date.now()}`,
        clientId: `CLI-${Math.floor(1000 + Math.random() * 9000)}`,
        companyName: lead.companyName,
        contactPerson: lead.contactPerson,
        phone: lead.phone,
        email: lead.email,
        industry: 'General Commercial',
        address: 'Addis Ababa, Ethiopia',
        assignedAccountManagerId: lead.assignedTo || 'emp-3',
        contractValue: budget,
        serviceType: 'Campaign & Production',
        status: 'Active',
        notes: `Converted from Won Lead ${lead.leadId}`,
        createdAt: new Date().toISOString().split('T')[0]
      };
      setClients((prev) => [targetClient!, ...prev]);
      syncDocToFirestore('clients', targetClient.id, targetClient);
    }

    const newProject: Project = {
      id: `proj-${Date.now()}`,
      projectId: `PRJ-24-${Math.floor(10 + Math.random() * 90)}`,
      name: projectName || `${lead.companyName} Agency Kickoff`,
      clientId: targetClient.id,
      projectManagerId: lead.assignedTo || 'emp-3',
      budget: budget || lead.estimatedValue,
      spent: 0,
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      priority: 'High',
      status: 'Active',
      progressPercentage: 5,
      deliverables: 'Deliverables scoping, initial creative concepts & production schedule',
      createdAt: new Date().toISOString().split('T')[0]
    };

    setProjects((prev) => [newProject, ...prev]);
    syncDocToFirestore('projects', newProject.id, newProject);

    updateLead(leadId, { stage: 'Won', wonProjectId: newProject.id });

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: 'Deal Won & Project Launched',
      message: `Project ${newProject.name} created for client ${targetClient.companyName}.`,
      type: 'Approval',
      isRead: false,
      timestamp: 'Just now',
      linkModule: 'projects'
    };
    setNotifications((prev) => [notif, ...prev]);
  };

  const deleteLead = (id: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== id));
  };

  // PROJECTS & OPERATIONS WORKFLOW ENGINE
  const getActiveWorkflowActor = (actorOverride?: WorkflowActor): WorkflowActor => {
    if (actorOverride) return actorOverride;
    try {
      const savedAuthProfile = localStorage.getItem('OTP_ERP_USER_PROFILE');
      if (savedAuthProfile) {
        const parsed = JSON.parse(savedAuthProfile);
        if (parsed && parsed.fullName && parsed.role) {
          return {
            name: parsed.fullName,
            role: parsed.role as UserRole,
            employeeId: parsed.id
          };
        }
      }
    } catch {
      // fallback
    }
    return {
      name: currentUser.fullName,
      role: currentUser.role,
      employeeId: currentUser.id
    };
  };

  const addProject = (data: Omit<Project, 'id' | 'createdAt'>) => {
    const newProject = ensureProjectWorkflow({
      ...data,
      id: `proj-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    });
    setProjects((prev) => [newProject, ...prev]);
    syncDocToFirestore('projects', newProject.id, newProject);
  };

  const createOperationsProject: ERPContextType['createOperationsProject'] = (params) => {
    const id = `proj-${Date.now()}`;
    const stages = createWorkflowStagesForServiceLine(
      params.serviceLine,
      id,
      params.startDate,
      params.stageAssignees
    );
    const actor = getActiveWorkflowActor();
    const nowTs = `${new Date().toISOString().split('T')[0]} ${new Date().toTimeString().slice(0, 5)}`;

    const newProject: Project = {
      id,
      projectId: params.projectId,
      name: params.name,
      clientId: params.clientId,
      projectManagerId: currentUser.id || 'emp-3',
      budget: params.budget,
      spent: 0,
      startDate: params.startDate,
      endDate: params.endDate,
      priority: params.priority,
      status: 'Active',
      progressPercentage: 0,
      deliverables: params.deliverables,
      serviceLine: params.serviceLine,
      workflowStages: stages,
      operationsEvents: [
        {
          id: `evt-${Date.now()}`,
          eventCode: 'EVT_PROJECT_INITIALIZED',
          projectId: id,
          stageName: stages[0]?.name,
          actorName: actor.name,
          actorRoleCode: 'ROL-01',
          summary: `Initialized ${params.serviceLine} pipeline with ${stages.length} sequentially locked stages.`,
          note: `Stage 1 (${stages[0]?.name}) unlocked for ${stages[0]?.roleTitle} (${stages[0]?.roleCode}).`,
          timestamp: nowTs
        }
      ],
      createdAt: new Date().toISOString().split('T')[0]
    };

    setProjects((prev) => [newProject, ...prev]);
    syncDocToFirestore('projects', newProject.id, newProject);
    recordAuditLog({
      domain: 'projects',
      action: 'CREATE',
      entityType: 'OperationsProject',
      entityId: newProject.projectId,
      summary: `Created ${params.serviceLine} project "${newProject.name}" with sequential stage locking`,
      previousValue: 'New Operations Brief',
      newValue: `${stages.length} stages configured (${params.budget.toLocaleString()} ETB)`,
      severity: 'normal'
    });

    return newProject;
  };

  const startProjectStage = (
    projectId: string,
    stageId: string,
    actorOverride?: WorkflowActor
  ): WorkflowMutationResult => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return { ok: false, error: 'Project not found.' };
    const result = startStageWorkflow(ensureProjectWorkflow(target), stageId, getActiveWorkflowActor(actorOverride));
    if (result.ok && result.project) {
      setProjects((prev) => prev.map((p) => (p.id === projectId ? result.project! : p)));
      syncDocToFirestore('projects', projectId, result.project);
    }
    return result;
  };

  const confirmProjectStageDone = (
    projectId: string,
    stageId: string,
    completionNote: string,
    externalDriveRef?: string,
    actorOverride?: WorkflowActor
  ): WorkflowMutationResult => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return { ok: false, error: 'Project not found.' };
    const actor = getActiveWorkflowActor(actorOverride);
    const result = confirmStageDoneWorkflow(
      ensureProjectWorkflow(target),
      stageId,
      completionNote,
      externalDriveRef,
      actor
    );
    if (result.ok && result.project) {
      setProjects((prev) => prev.map((p) => (p.id === projectId ? result.project! : p)));
      syncDocToFirestore('projects', projectId, result.project);

      if (result.emittedEvent) {
        const notif: NotificationItem = {
          id: `notif-${Date.now()}`,
          title: `ERP Event: ${result.emittedEvent.eventCode}`,
          message: result.emittedEvent.summary,
          type: 'Approval',
          isRead: false,
          timestamp: 'Just now',
          linkModule: 'projects'
        };
        setNotifications((prev) => [notif, ...prev]);

        recordAuditLog({
          domain: 'projects',
          action: 'STATUS_CHANGE',
          entityType: 'WorkflowStage',
          entityId: result.emittedEvent.eventCode,
          summary: `${result.project.projectId}: ${result.emittedEvent.summary}`,
          previousValue: 'In Progress',
          newValue: result.unlockedNextStage
            ? `Auto-Approved -> Unlocked ${result.unlockedNextStage.name}`
            : 'Confirmed - Pending QC',
          severity: 'normal'
        });
      }
    }
    return result;
  };

  const approveProjectStageQC = (
    projectId: string,
    stageId: string,
    qcNote: string,
    actorOverride?: WorkflowActor,
    options?: { confirm100Percent?: boolean }
  ): WorkflowMutationResult => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return { ok: false, error: 'Project not found.' };
    const normalizedTarget = ensureProjectWorkflow(target);
    const preApprovalStage = normalizedTarget.workflowStages?.find((s) => s.id === stageId);
    const qualifiesForFirstPassBonus = Boolean(
      preApprovalStage && shouldAwardFirstPassQCBonus(preApprovalStage)
    );

    const result = approveStageQCWorkflow(
      normalizedTarget,
      stageId,
      qcNote,
      getActiveWorkflowActor(actorOverride),
      options
    );
    if (result.ok && result.project) {
      setProjects((prev) => prev.map((p) => (p.id === projectId ? result.project! : p)));
      syncDocToFirestore('projects', projectId, result.project);

      // Track deliverable approval count on approver's session record
      const activeId = getActiveAuthUserId();
      setUserTimeRewards((prev) =>
        prev.map((r) =>
          r.userId === activeId
            ? { ...r, deliverablesApprovedCount: r.deliverablesApprovedCount + 1 }
            : r
        )
      );

      if (result.emittedEvent) {
        const is100 = result.emittedEvent.eventCode === 'EVT_SUPERVISOR_QC_100_CONFIRMED';
        const notif: NotificationItem = {
          id: `notif-${Date.now()}`,
          title: is100 ? 'Post-Production 100% Confirmed (ROL-16 Unlocked)' : 'Supervisor QC Gate Approved',
          message: result.emittedEvent.summary,
          type: 'Approval',
          isRead: false,
          timestamp: 'Just now',
          linkModule: 'projects'
        };
        setNotifications((prev) => [notif, ...prev]);
        syncDocToFirestore('notifications', notif.id, notif);

        recordAuditLog({
          domain: 'projects',
          action: 'APPROVAL',
          entityType: 'QCGate',
          entityId: result.project.projectId,
          summary: result.emittedEvent.summary,
          previousValue: 'Confirmed - Pending QC',
          newValue: is100
            ? `Approved (100% Confirmed) · is_100_percent_confirmed=true`
            : `Approved (${qcNote.slice(0, 60)})`,
          severity: is100 ? 'elevated' : 'normal'
        });
      }
    }
    return result;
  };

  const confirmProjectStagePublished = (
    projectId: string,
    stageId: string,
    payload: SocialPublishPayload,
    actorOverride?: WorkflowActor
  ): WorkflowMutationResult => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return { ok: false, error: 'Project not found.' };
    const result = confirmStagePublishedWorkflow(
      ensureProjectWorkflow(target),
      stageId,
      payload,
      getActiveWorkflowActor(actorOverride)
    );
    if (result.ok && result.project) {
      setProjects((prev) => prev.map((p) => (p.id === projectId ? result.project! : p)));
      syncDocToFirestore('projects', projectId, result.project);

      const activeId = getActiveAuthUserId();
      setUserTimeRewards((prev) =>
        prev.map((r) =>
          r.userId === activeId
            ? { ...r, deliverablesApprovedCount: r.deliverablesApprovedCount + 1 }
            : r
        )
      );

      if (result.emittedEvent) {
        const notif: NotificationItem = {
          id: `notif-${Date.now()}`,
          title: `ERP Event: ${result.emittedEvent.eventCode}`,
          message: result.emittedEvent.summary,
          type: 'Approval',
          isRead: false,
          timestamp: 'Just now',
          linkModule: 'projects'
        };
        setNotifications((prev) => [notif, ...prev]);

        recordAuditLog({
          domain: 'projects',
          action: 'STATUS_CHANGE',
          entityType: 'SocialPublishing',
          entityId: result.emittedEvent.eventCode,
          summary: `${result.project.projectId}: ${result.emittedEvent.summary}`,
          previousValue: 'Approved (100% Confirmed)',
          newValue: `Published (${payload.platform} · ${payload.livePostUrl})`,
          severity: 'normal'
        });
      }
    }
    return result;
  };

  const requestProjectStageRevision = (
    projectId: string,
    stageId: string,
    revisionNote: string,
    actorOverride?: WorkflowActor
  ): WorkflowMutationResult => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return { ok: false, error: 'Project not found.' };
    const result = requestStageRevisionWorkflow(
      ensureProjectWorkflow(target),
      stageId,
      revisionNote,
      getActiveWorkflowActor(actorOverride)
    );
    if (result.ok && result.project) {
      setProjects((prev) => prev.map((p) => (p.id === projectId ? result.project! : p)));
      syncDocToFirestore('projects', projectId, result.project);

      if (result.emittedEvent) {
        const notif: NotificationItem = {
          id: `notif-${Date.now()}`,
          title: 'Revision Requested by Production Supervisor',
          message: `${result.project.name}: ${revisionNote}`,
          type: 'Deadline',
          isRead: false,
          timestamp: 'Just now',
          linkModule: 'projects'
        };
        setNotifications((prev) => [notif, ...prev]);

        recordAuditLog({
          domain: 'projects',
          action: 'STATUS_CHANGE',
          entityType: 'QCGate',
          entityId: result.project.projectId,
          summary: result.emittedEvent.summary,
          previousValue: 'Confirmed - Pending QC',
          newValue: `Revision Needed (${revisionNote.slice(0, 60)})`,
          severity: 'elevated'
        });
      }
    }
    return result;
  };

  const confirmProjectClientDelivery = (
    projectId: string,
    deliveryNote: string,
    deliveryDriveRef?: string,
    actorOverride?: WorkflowActor
  ): WorkflowMutationResult => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return { ok: false, error: 'Project not found.' };
    const result = confirmClientDeliveryWorkflow(
      ensureProjectWorkflow(target),
      deliveryNote,
      deliveryDriveRef,
      getActiveWorkflowActor(actorOverride)
    );
    if (result.ok && result.project) {
      const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
      const subtotal = result.project.budget;
      const tax = Math.round(subtotal * 0.15);
      const total = subtotal + tax;

      const autoInvoice: Invoice = {
        id: `inv-${Date.now()}`,
        invoiceNumber,
        clientId: result.project.clientId,
        projectId: result.project.id,
        issueDate: new Date().toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        subtotal,
        tax,
        total,
        paidAmount: 0,
        balance: total,
        status: 'Sent',
        items: [
          {
            description: `Final Delivery — ${result.project.name} (${result.project.serviceLine || 'Agency Production'})`,
            quantity: 1,
            unitPrice: subtotal,
            amount: subtotal
          }
        ],
        createdAt: new Date().toISOString().split('T')[0]
      };

      const projectWithInvoice: Project = {
        ...result.project,
        billingInvoiceId: invoiceNumber
      };

      setInvoices((prev) => [autoInvoice, ...prev]);
      syncDocToFirestore('invoices', autoInvoice.id, autoInvoice);

      setProjects((prev) => prev.map((p) => (p.id === projectId ? projectWithInvoice : p)));
      syncDocToFirestore('projects', projectId, projectWithInvoice);

      const notif: NotificationItem = {
        id: `notif-${Date.now()}`,
        title: `Client Delivered & Invoice ${invoiceNumber} Triggered`,
        message: `${projectWithInvoice.name} archived and billed (${total.toLocaleString()} ETB incl. 15% VAT).`,
        type: 'Invoice',
        isRead: false,
        timestamp: 'Just now',
        linkModule: 'finance'
      };
      setNotifications((prev) => [notif, ...prev]);

      recordAuditLog({
        domain: 'projects',
        action: 'APPROVAL',
        entityType: 'ClientDelivery',
        entityId: projectWithInvoice.projectId,
        summary: `Confirmed Final Client Delivery for "${projectWithInvoice.name}" -> Triggered Invoice ${invoiceNumber} (${total.toLocaleString()} ETB) & Archived`,
        previousValue: 'Approved (Ready for Handover)',
        newValue: `Delivered & Billed (${invoiceNumber})`,
        severity: 'elevated'
      });

      return { ...result, project: projectWithInvoice };
    }
    return result;
  };

  const updateProjectStageMeta = (
    projectId: string,
    stageId: string,
    updates: { assigneeId?: string; assigneeName?: string; dueDate?: string }
  ) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        const nextStages = (p.workflowStages || []).map((s) =>
          s.id === stageId ? { ...s, ...updates } : s
        );
        const updated = { ...p, workflowStages: nextStages };
        syncDocToFirestore('projects', projectId, updated);
        return updated;
      })
    );
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const updated = { ...p, ...updates };
          syncDocToFirestore('projects', id, updated);
          return updated;
        }
        return p;
      })
    );
  };

  const deleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const getProjectById = (id: string) => projects.find((p) => p.id === id);

  // TASKS
  const addTask = (data: Omit<Task, 'id' | 'createdAt'>) => {
    const newTask: Task = {
      ...data,
      id: `tsk-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setTasks((prev) => [newTask, ...prev]);
    syncDocToFirestore('tasks', newTask.id, newTask);
  };

  const updateTask = (id: string, updates: Partial<Task>) => {
    const existing = tasks.find((t) => t.id === id);
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const updated = { ...t, ...updates };
          syncDocToFirestore('tasks', id, updated);
          return updated;
        }
        return t;
      })
    );
    if (existing && updates.status === 'Done' && existing.status !== 'Done') {
      const activeId = getActiveAuthUserId();
      setUserTimeRewards((prev) =>
        prev.map((r) =>
          r.userId === activeId
            ? { ...r, tasksCompletedCount: r.tasksCompletedCount + 1 }
            : r
        )
      );
    }
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const getTasksByProjectId = (projectId: string) =>
    tasks.filter((t) => t.projectId === projectId);

  // CONTENT ASSETS
  const addContentAsset = (data: Omit<ContentAsset, 'id' | 'createdAt'>) => {
    const newAsset: ContentAsset = {
      ...data,
      id: `cnt-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setContentAssets((prev) => [newAsset, ...prev]);
    syncDocToFirestore('contentAssets', newAsset.id, newAsset);
  };

  const updateContentAsset = (id: string, updates: Partial<ContentAsset>) => {
    const existing = contentAssets.find((a) => a.id === id);
    setContentAssets((prev) =>
      prev.map((a) => {
        if (a.id === id) {
          const updated = { ...a, ...updates };
          syncDocToFirestore('contentAssets', id, updated);
          return updated;
        }
        return a;
      })
    );
    if (
      existing &&
      ((updates.productionStatus === 'Published' && existing.productionStatus !== 'Published') ||
        (updates.approvalStatus === 'Approved' && existing.approvalStatus !== 'Approved'))
    ) {
      const activeId = getActiveAuthUserId();
      setUserTimeRewards((prev) =>
        prev.map((r) =>
          r.userId === activeId
            ? { ...r, deliverablesApprovedCount: r.deliverablesApprovedCount + 1 }
            : r
        )
      );
    }
  };

  const deleteContentAsset = (id: string) => {
    setContentAssets((prev) => prev.filter((a) => a.id !== id));
  };

  const getContentAssetsByClient = (clientId: string) =>
    contentAssets.filter((a) => a.clientId === clientId);

  const getContentAssetsByStatus = (status: SMMProductionStatus) =>
    contentAssets.filter((a) => a.productionStatus === status);

  // SOCIAL MEDIA HUB (EVENT-DRIVEN OPERATIONS SYNC)
  const scheduleSocialHubItem = (
    input: Omit<SocialHubItem, 'id' | 'handoffNotes'> & { initialNote?: string }
  ): SocialHubItem => {
    const ts = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const linkedProj = input.linkedProjectId
      ? projects.find((p) => p.id === input.linkedProjectId)
      : undefined;
    const derived = linkedProj ? deriveSocialStatusFromProject(linkedProj) : null;

    const initialStatus = derived ? derived.status : input.status;
    const initialNotes = derived
      ? derived.handoffNotes
      : [
          {
            id: `hn-init-${Date.now()}`,
            stage: initialStatus,
            roleLabel: 'Content Dev (ROL-02)',
            actorName: currentUser.fullName || 'Agency Coordinator',
            note:
              input.initialNote?.trim() ||
              `Scheduled ${input.contentType} slot for ${input.scheduledDate} at ${input.scheduledTime} (${input.platform}).`,
            timestamp: ts
          }
        ];

    const newItem: SocialHubItem = {
      id: `sh-${Date.now()}`,
      clientId: input.clientId,
      linkedProjectId: input.linkedProjectId,
      title: input.title,
      contentType: input.contentType,
      platform: input.platform,
      scheduledDate: input.scheduledDate,
      scheduledTime: input.scheduledTime,
      status: initialStatus,
      handoffNotes: initialNotes,
      livePostUrl: derived?.livePostUrl || input.livePostUrl,
      postedAt: derived?.postedAt || input.postedAt,
      postedBy: derived?.postedBy || input.postedBy,
      captionBrief: input.captionBrief
    };

    setSocialHubItemsRaw((prev) => [newItem, ...prev]);
    syncDocToFirestore('socialHubItems', newItem.id, newItem);

    const feedEntry: ClientOperationsFeedEntry = {
      id: `feed-sched-${Date.now()}`,
      clientId: newItem.clientId,
      itemId: newItem.id,
      itemTitle: newItem.title,
      contentType: newItem.contentType,
      eventCode: 'EVT_SOCIAL_SLOT_SCHEDULED',
      summary: `Scheduled "${newItem.title}" (${newItem.contentType}) on ${newItem.scheduledDate} at ${newItem.scheduledTime} for ${newItem.platform}.`,
      actorName: currentUser.fullName || 'Agency Team',
      timestamp: ts
    };
    setSocialOperationsFeed((prev) => [feedEntry, ...prev]);
    syncDocToFirestore('socialOperationsFeed', feedEntry.id, feedEntry);
    return newItem;
  };

  const syncLinkedProjectForSocialStatus = (
    item: SocialHubItem,
    liveUrl?: string,
    note?: string
  ) => {
    if (!item.linkedProjectId) return;
    const targetProject = projects.find((p) => p.id === item.linkedProjectId);
    if (!targetProject) return;
    const normalized = ensureProjectWorkflow(targetProject);
    const stages = normalized.workflowStages || [];
    const socialStage = stages.find((s) => s.isSocialPublishingStage);
    if (
      item.status === 'Posted Successfully' &&
      socialStage &&
      socialStage.status !== 'Published' &&
      socialStage.status !== 'Delivered'
    ) {
      confirmProjectStagePublished(
        normalized.id,
        socialStage.id,
        {
          platform: item.platform,
          livePostUrl: liveUrl || item.livePostUrl || `https://${item.platform.toLowerCase()}.com/${item.id}`,
          publishTime: item.postedAt || new Date().toISOString().replace('T', ' ').slice(0, 16),
          extraNote: note || item.publishConfirmationNote
        },
        {
          name: item.postedBy || currentUser.fullName || 'Liya Mekonnen',
          role: 'Social Media Manager',
          employeeId: currentUser.id
        }
      );
    }
  };

  const advanceSocialHubItemStage = (
    itemId: string,
    customNote?: string,
    actorName?: string
  ): { ok: boolean; error?: string } => {
    const target = socialHubItems.find((i) => i.id === itemId);
    if (!target) return { ok: false, error: 'Scheduled post not found.' };

    const result = advanceSocialHubItemPure(target, { customNote, actorName });
    if (!result.ok || !result.item) {
      return { ok: false, error: result.error };
    }

    setSocialHubItemsRaw((prev) => prev.map((i) => (i.id === itemId ? result.item! : i)));
    syncDocToFirestore('socialHubItems', itemId, result.item);
    if (result.feedEntry) {
      setSocialOperationsFeed((prev) => [result.feedEntry!, ...prev]);
      syncDocToFirestore('socialOperationsFeed', result.feedEntry.id, result.feedEntry);
    }

    // If linked to an Operations project and reached Posted Successfully, sync Project stage
    if (result.item.status === 'Posted Successfully') {
      syncLinkedProjectForSocialStatus(result.item);
    }

    return { ok: true };
  };

  const publishSocialHubItem = (
    itemId: string,
    payload: { livePostUrl: string; confirmationNote: string; actorName?: string }
  ): { ok: boolean; error?: string } => {
    const target = socialHubItems.find((i) => i.id === itemId);
    if (!target) return { ok: false, error: 'Scheduled post not found.' };

    const result = publishSocialHubItemPure(target, {
      livePostUrl: payload.livePostUrl,
      confirmationNote: payload.confirmationNote,
      actorName: payload.actorName || currentUser.fullName || 'Liya Mekonnen'
    });

    if (!result.ok || !result.item) {
      return { ok: false, error: result.error };
    }

    setSocialHubItemsRaw((prev) => prev.map((i) => (i.id === itemId ? result.item! : i)));
    syncDocToFirestore('socialHubItems', itemId, result.item);
    if (result.feedEntry) {
      setSocialOperationsFeed((prev) => [result.feedEntry!, ...prev]);
      syncDocToFirestore('socialOperationsFeed', result.feedEntry.id, result.feedEntry);
    }

    // Bidirectional sync to Project & Operations if linked
    syncLinkedProjectForSocialStatus(result.item, payload.livePostUrl, payload.confirmationNote);

    recordAuditLog({
      domain: 'projects',
      action: 'STATUS_CHANGE',
      entityType: 'SocialMediaHub',
      entityId: result.feedEntry?.eventCode || 'EVT_SOCIAL_PUBLISHED',
      summary: `Published "${result.item.title}" (${result.item.contentType}) on ${result.item.platform}`,
      previousValue: 'Ready to Post (QC Confirmed)',
      newValue: `Posted Successfully (${payload.livePostUrl})`,
      severity: 'normal'
    });

    return { ok: true };
  };

  const updateClientMonthlyQuota = (
    clientId: string,
    videosQuota: number,
    graphicsQuota: number
  ) => {
    const updatedQuota: ClientMonthlyQuota = { clientId, videosQuota, graphicsQuota };
    setClientMonthlyQuotas((prev) => {
      const exists = prev.some((q) => q.clientId === clientId);
      if (exists) {
        return prev.map((q) => (q.clientId === clientId ? updatedQuota : q));
      }
      return [...prev, updatedQuota];
    });
    syncDocToFirestore('clientMonthlyQuotas', clientId, updatedQuota);
  };

  // AD CAMPAIGNS
  const addAdCampaign = (data: Omit<AdCampaign, 'id' | 'createdAt'>) => {
    const newCamp: AdCampaign = {
      ...data,
      id: `cmp-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setAdCampaigns((prev) => [newCamp, ...prev]);
    syncDocToFirestore('adCampaigns', newCamp.id, newCamp);
  };

  const updateAdCampaign = (id: string, updates: Partial<AdCampaign>) => {
    setAdCampaigns((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const updated = { ...c, ...updates };
          syncDocToFirestore('adCampaigns', id, updated);
          return updated;
        }
        return c;
      })
    );
  };

  const deleteAdCampaign = (id: string) => {
    setAdCampaigns((prev) => prev.filter((c) => c.id !== id));
  };

  const getCampaignsByPlatform = (platform: AdPlatform) =>
    adCampaigns.filter((c) => c.platform === platform);

    // TRANSACTIONS
  const addTransaction = (data: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      ...data,
      id: `tx-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setTransactions((prev) => [newTx, ...prev]);
    syncDocToFirestore('transactions', newTx.id, newTx);

    const txAmount = newTx.stream === 'Black Cash' ? newTx.cashAmount : newTx.bankAmount;
    recordAuditLog({
      domain: 'finance',
      action: 'CREATE',
      entityType: 'Transaction',
      entityId: newTx.transactionId,
      summary: `Recorded ${newTx.type} in ${newTx.stream}: "${newTx.details}" (${txAmount.toLocaleString()} ETB)`,
      previousValue: 'No Prior Entry',
      newValue: `${newTx.type}: ${txAmount.toLocaleString()} ETB (${newTx.category})`,
      stream: newTx.stream,
      department: 'Finance',
      severity: txAmount >= 100000 ? 'elevated' : 'normal'
    });
  };

  const reverseTransaction = (id: string, reason: string) => {
    const original = transactions.find((t) => t.id === id);
    if (!original) return;

    const reversalTx: Transaction = {
      id: `tx-rev-${Date.now()}`,
      transactionId: `REV-${original.transactionId}`,
      date: new Date().toISOString().split('T')[0],
      type: original.type === 'Income' ? 'Expense' : 'Income',
      stream: original.stream,
      sourceOrClient: original.sourceOrClient,
      details: `Reversal of ${original.transactionId}: ${reason}`,
      cashAmount: original.cashAmount,
      bankAmount: original.bankAmount,
      category: original.category,
      vendor: original.vendor,
      description: `Audit Reversal: ${reason}. Original recorded on ${original.date}`,
      recordedById: currentUser.id,
      isReversal: true,
      reversalOfTransactionId: original.id,
      createdAt: new Date().toISOString().split('T')[0]
    };

    setTransactions((prev) => [
      reversalTx,
      ...prev.map((t) => (t.id === id ? { ...t, isReversal: true } : t))
    ]);

    syncDocToFirestore('transactions', reversalTx.id, reversalTx);

    const revAmount = original.cashAmount || original.bankAmount;
    recordAuditLog({
      domain: 'finance',
      action: 'REVERSAL',
      entityType: 'Transaction',
      entityId: original.transactionId,
      summary: `Executed non-destructive ledger reversal (${reversalTx.transactionId}) — Reason: "${reason}"`,
      previousValue: `Valid ${original.type} (${revAmount.toLocaleString()} ETB)`,
      newValue: `Reversed via ${reversalTx.transactionId} (${revAmount.toLocaleString()} ETB counter-entry)`,
      stream: original.stream,
      department: 'Finance',
      severity: 'critical'
    });

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: 'Financial Transaction Reversal',
      message: `Transaction ${original.transactionId} reversed: "${reason}".`,
      type: 'Invoice',
      isRead: false,
      timestamp: 'Just now',
      linkModule: 'finance'
    };
    setNotifications((prev) => [notif, ...prev]);
  };

  const getTransactionsByStream = (stream: FinancialStream) =>
    transactions.filter((t) => t.stream === stream);

  // INVOICES
  const addInvoice = (data: Omit<Invoice, 'id' | 'createdAt'>) => {
    const newInv: Invoice = {
      ...data,
      id: `inv-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setInvoices((prev) => [newInv, ...prev]);
    syncDocToFirestore('invoices', newInv.id, newInv);

    const client = clients.find((c) => c.id === newInv.clientId);
    recordAuditLog({
      domain: 'finance',
      action: 'CREATE',
      entityType: 'Invoice',
      entityId: newInv.invoiceNumber,
      summary: `Generated client invoice ${newInv.invoiceNumber} for ${client?.companyName || 'Client'}`,
      previousValue: 'Draft',
      newValue: `Total: ${newInv.total.toLocaleString()} ETB (Status: ${newInv.status})`,
      stream: 'White Bank',
      department: 'Finance',
      severity: 'normal'
    });
  };

  const updateInvoice = (id: string, updates: Partial<Invoice>) => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id === id) {
          const updated = { ...inv, ...updates };
          syncDocToFirestore('invoices', id, updated);
          return updated;
        }
        return inv;
      })
    );
  };

  const recordInvoicePayment = (
    invoiceId: string,
    amount: number,
    stream: 'Black Cash' | 'White Bank'
  ) => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return;

    const prevBalance = inv.balance;
    const prevStatus = inv.status;
    const newPaid = (inv.paidAmount || 0) + amount;
    const newBalance = Math.max(0, inv.total - newPaid);
    const newStatus = newBalance === 0 ? 'Paid' : 'Partially Paid';

    updateInvoice(invoiceId, {
      paidAmount: newPaid,
      balance: newBalance,
      status: newStatus
    });

    const client = clients.find((c) => c.id === inv.clientId);
    recordAuditLog({
      domain: 'finance',
      action: 'PAYMENT',
      entityType: 'Invoice',
      entityId: inv.invoiceNumber,
      summary: `Recorded ${amount.toLocaleString()} ETB payment for Invoice ${inv.invoiceNumber} (${client?.companyName || 'Client'}) via ${stream}`,
      previousValue: `Balance: ${prevBalance.toLocaleString()} ETB (${prevStatus})`,
      newValue: `Balance: ${newBalance.toLocaleString()} ETB (${newStatus})`,
      stream,
      department: 'Finance',
      severity: 'elevated'
    });

    addTransaction({
      transactionId: `TX-PAY-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().split('T')[0],
      type: 'Income',
      stream,
      sourceOrClient: client?.companyName || 'Client Payment',
      details: `Settlement for Invoice #${inv.invoiceNumber}`,
      cashAmount: stream === 'Black Cash' ? amount : 0,
      bankAmount: stream === 'White Bank' ? amount : 0,
      category: 'Marketing',
      vendor: client?.companyName,
      description: `Payment applied to Invoice ${inv.invoiceNumber}. Remaining balance: ${newBalance} ETB.`,
      recordedById: currentUser.id
    });
  };

  // EMPLOYEES
  const addEmployee = (data: Omit<Employee, 'id'>) => {
    const newEmp: Employee = {
      ...data,
      id: `emp-${Date.now()}`
    };
    setEmployees((prev) => [...prev, newEmp]);
    syncDocToFirestore('employees', newEmp.id, newEmp);

    recordAuditLog({
      domain: 'hr',
      action: 'CREATE',
      entityType: 'Employee',
      entityId: newEmp.employeeId,
      summary: `Onboarded new team member ${newEmp.fullName} as ${newEmp.position} (${newEmp.department})`,
      previousValue: 'Candidate / Unregistered',
      newValue: `Status: ${newEmp.status} • Capacity: ${newEmp.workloadCapacity}%`,
      department: newEmp.department,
      severity: 'normal'
    });
  };

  const updateEmployee = (id: string, updates: Partial<Employee>) => {
    const existing = employees.find((e) => e.id === id);
    setEmployees((prev) =>
      prev.map((e) => {
        if (e.id === id) {
          const updated = { ...e, ...updates };
          syncDocToFirestore('employees', id, updated);
          return updated;
        }
        return e;
      })
    );

    if (existing) {
      const prevDesc = `Status: ${existing.status}, Capacity: ${existing.workloadCapacity}%, Role: ${existing.position}`;
      const nextDesc = `Status: ${updates.status || existing.status}, Capacity: ${updates.workloadCapacity ?? existing.workloadCapacity}%, Role: ${updates.position || existing.position}`;
      recordAuditLog({
        domain: 'hr',
        action: 'UPDATE',
        entityType: 'Employee',
        entityId: existing.employeeId,
        summary: `Updated HR personnel record for ${existing.fullName} (${existing.department})`,
        previousValue: prevDesc,
        newValue: nextDesc,
        department: updates.department || existing.department,
        severity: updates.status && updates.status !== existing.status ? 'elevated' : 'normal'
      });
    }
  };

  const getEmployeeById = (id: string) => employees.find((e) => e.id === id);

  // PURCHASE ORDERS
  const addPurchaseOrder = (data: Omit<PurchaseOrder, 'id' | 'createdAt'>) => {
    const newPO: PurchaseOrder = {
      ...data,
      id: `po-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setPurchaseOrders((prev) => [newPO, ...prev]);
    syncDocToFirestore('purchaseOrders', newPO.id, newPO);

    recordAuditLog({
      domain: 'procurement',
      action: 'CREATE',
      entityType: 'PurchaseOrder',
      entityId: newPO.poNumber,
      summary: `Submitted Purchase Order ${newPO.poNumber} to ${newPO.vendor} (${newPO.totalAmount.toLocaleString()} ETB)`,
      previousValue: 'Draft Requisition',
      newValue: `Status: ${newPO.status} (${newPO.totalAmount.toLocaleString()} ETB)`,
      department: 'Procurement',
      severity: 'normal'
    });
  };

  const updatePurchaseOrderStatus = (id: string, status: PurchaseOrder['status']) => {
    const existing = purchaseOrders.find((p) => p.id === id);
    setPurchaseOrders((prev) =>
      prev.map((po) => {
        if (po.id !== id) return po;
        const updated = { ...po, status };
        syncDocToFirestore('purchaseOrders', id, updated);
        if (status === 'Completed' && po.status !== 'Completed') {
          addTransaction({
            transactionId: `TX-PO-${Math.floor(1000 + Math.random() * 9000)}`,
            date: new Date().toISOString().split('T')[0],
            type: 'Expense',
            stream: 'White Bank',
            sourceOrClient: 'Procurement Disbursement',
            details: `Fulfilled PO #${po.poNumber}: ${po.description}`,
            cashAmount: 0,
            bankAmount: po.totalAmount,
            category: 'Equipment rental',
            vendor: po.vendor,
            description: `Payment for purchase order ${po.poNumber}.`,
            recordedById: currentUser.id
          });
        }
        return updated;
      })
    );

    if (existing) {
      recordAuditLog({
        domain: 'procurement',
        action: status === 'Approved' ? 'APPROVAL' : 'STATUS_CHANGE',
        entityType: 'PurchaseOrder',
        entityId: existing.poNumber,
        summary: `Changed Purchase Order ${existing.poNumber} status to ${status}`,
        previousValue: `Status: ${existing.status}`,
        newValue: `Status: ${status}`,
        department: 'Procurement',
        severity: status === 'Approved' || status === 'Completed' ? 'elevated' : 'normal'
      });
    }
  };

  // ASSETS
  const addAsset = (data: Omit<Asset, 'id'>) => {
    const newAsset: Asset = {
      ...data,
      id: `ast-${Date.now()}`
    };
    setAssets((prev) => [...prev, newAsset]);
    syncDocToFirestore('assets', newAsset.id, newAsset);
  };

  const updateAsset = (id: string, updates: Partial<Asset>) => {
    setAssets((prev) =>
      prev.map((a) => {
        if (a.id === id) {
          const updated = { ...a, ...updates };
          syncDocToFirestore('assets', id, updated);
          return updated;
        }
        return a;
      })
    );
  };

  // LEAVE REQUESTS
  const addLeaveRequest = (data: Omit<LeaveRequest, 'id' | 'createdAt'>) => {
    const newLeave: LeaveRequest = {
      ...data,
      id: `lv-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setLeaveRequests((prev) => [newLeave, ...prev]);
    syncDocToFirestore('leaveRequests', newLeave.id, newLeave);

    const emp = employees.find((e) => e.fullName === newLeave.employeeName);
    recordAuditLog({
      domain: 'hr',
      action: 'CREATE',
      entityType: 'LeaveRequest',
      entityId: newLeave.id.toUpperCase(),
      summary: `Submitted ${newLeave.totalDays}-day ${newLeave.leaveType} leave request for ${newLeave.employeeName}`,
      previousValue: 'No Active Request',
      newValue: `Status: ${newLeave.status} (${newLeave.startDate} → ${newLeave.endDate})`,
      department: emp?.department || 'Administration',
      severity: 'normal'
    });
  };

  const updateLeaveRequestStatus = (id: string, status: LeaveRequest['status']) => {
    const existing = leaveRequests.find((l) => l.id === id);
    setLeaveRequests((prev) =>
      prev.map((l) => {
        if (l.id === id) {
          const updated = { ...l, status };
          syncDocToFirestore('leaveRequests', id, updated);
          return updated;
        }
        return l;
      })
    );

    if (existing) {
      const emp = employees.find((e) => e.fullName === existing.employeeName);
      recordAuditLog({
        domain: 'hr',
        action: 'APPROVAL',
        entityType: 'LeaveRequest',
        entityId: existing.id.toUpperCase(),
        summary: `${status} ${existing.totalDays}-day ${existing.leaveType} leave request for ${existing.employeeName}`,
        previousValue: `Status: ${existing.status}`,
        newValue: `Status: ${status}`,
        department: emp?.department || 'Administration',
        severity: status === 'Rejected' ? 'elevated' : 'normal'
      });
    }
  };

  // NOTIFICATIONS
  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const clearAllNotifications = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  // ============================================================================
  // REAL-TIME TEAM CHAT & COMMUNICATIONS ACTIONS
  // ============================================================================
  const emitRealtimeChatEvent = (type: string, payload: any) => {
    try {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type, payload }));
      }
    } catch {
      // ignore socket error
    }
    try {
      if (broadcastChannelRef.current) {
        broadcastChannelRef.current.postMessage({ type, payload });
      }
    } catch {
      // ignore broadcast channel error
    }
  };

  const sendChatMessage: ERPContextType['sendChatMessage'] = ({
    channelId,
    content,
    priority = 'Normal',
    replyTo,
    linkedEntity,
    senderOverride
  }) => {
    const trimmed = content.trim();
    if (!trimmed) return;

    let sender: {
      id: string;
      fullName: string;
      role: UserRole;
      department?: Department;
      avatarUrl?: string;
    } = {
      id: currentUser.id,
      fullName: currentUser.fullName,
      role: currentUser.role,
      department: currentUser.department as Department | undefined,
      avatarUrl: currentUser.avatarUrl
    };

    if (senderOverride) {
      sender = senderOverride;
    } else {
      try {
        const saved = localStorage.getItem('OTP_ERP_USER_PROFILE');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.fullName) {
            sender = {
              id: parsed.id || currentUser.id,
              fullName: parsed.fullName,
              role: parsed.role || currentUser.role,
              department: parsed.department || currentUser.department,
              avatarUrl: parsed.avatarUrl || currentUser.avatarUrl
            };
          }
        }
      } catch {
        // fallback
      }
    }

    const now = new Date();
    const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      channelId,
      senderId: sender.id,
      senderName: sender.fullName,
      senderRole: sender.role,
      senderDepartment: sender.department,
      senderAvatar: sender.avatarUrl,
      content: trimmed,
      timestamp: formattedTime,
      createdAtMs: Date.now(),
      priority,
      ...(replyTo
        ? {
            replyToMessageId: replyTo.id,
            replyToSenderName: replyTo.senderName,
            replyToSnippet: replyTo.content.slice(0, 90)
          }
        : {}),
      ...(linkedEntity ? { linkedEntity } : {}),
      reactions: {},
      isPinned: priority === 'Announcement'
    };

    // Optimistic idempotent update
    setChatMessages((prev) => mergeMessageIdempotent(prev, newMsg));
    emitRealtimeChatEvent('message:create', newMsg);
    syncDocToFirestore('chatMessages', newMsg.id, newMsg);

    // Credit +2 active minutes for team collaboration engagement
    setUserTimeRewards((prev) =>
      prev.map((rec) =>
        rec.userId === sender.id
          ? {
              ...rec,
              todayActiveMinutes: rec.todayActiveMinutes + 2,
              weeklyActiveMinutes: rec.weeklyActiveMinutes + 2,
              totalActiveMinutes: rec.totalActiveMinutes + 2,
              lastActiveTimestamp: new Date().toISOString()
            }
          : rec
      )
    );
  };

  const toggleMessageReaction = (messageId: string, emoji: string, userId: string) => {
    const targetId = userId || getActiveAuthUserId();
    setChatMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const updated = toggleReactionOnMessage(m, emoji, targetId);
        emitRealtimeChatEvent('message:update', updated);
        syncDocToFirestore('chatMessages', updated.id, updated);
        return updated;
      })
    );
  };

  const togglePinMessage = (messageId: string) => {
    setChatMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const updated = { ...m, isPinned: !m.isPinned };
        emitRealtimeChatEvent('message:update', updated);
        syncDocToFirestore('chatMessages', updated.id, updated);
        return updated;
      })
    );
  };

  const deleteChatMessage = (messageId: string) => {
    setChatMessages((prev) => prev.filter((m) => m.id !== messageId));
    emitRealtimeChatEvent('message:delete', { id: messageId });
    if (isFirebaseConnected && auth.currentUser) {
      deleteDoc(doc(db, 'chatMessages', messageId)).catch(() => {});
    }
  };

  const postBottleneckAlertsToChat: ERPContextType['postBottleneckAlertsToChat'] = (
    channelId = 'ch-general'
  ) => {
    const alerts = scanOperationsBottlenecks({ projects, clients });
    const content = formatBottleneckChatAlert(alerts);
    const targetChannelId = chatChannels.some((c) => c.id === channelId)
      ? channelId
      : chatChannels[0]?.id || 'ch-general';

    sendChatMessage({
      channelId: targetChannelId,
      content,
      priority: alerts.length > 0 ? 'Urgent' : 'Normal'
    });

    return {
      postedCount: alerts.length,
      alerts,
      channelId: targetChannelId
    };
  };

  const createChatChannel = (
    name: string,
    description: string,
    department: Department | 'All Agency' = 'All Agency'
  ): ChatChannel => {
    const cleanSlug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-');
    const existing = chatChannels.find((c) => c.name.toLowerCase() === cleanSlug);
    if (existing) {
      setActiveChatChannelId(existing.id);
      return existing;
    }

    const newChannel: ChatChannel = {
      id: `ch-${Date.now()}`,
      name: cleanSlug || `channel-${chatChannels.length + 1}`,
      type: 'channel',
      description: description.trim() || 'Team collaboration & project coordination channel',
      department,
      createdBy: currentUser.fullName || 'Nathnael Nasir',
      createdAt: new Date().toISOString().split('T')[0]
    };

    setChatChannels((prev) => [...prev, newChannel]);
    setActiveChatChannelId(newChannel.id);
    emitRealtimeChatEvent('channel:create', newChannel);
    syncDocToFirestore('chatChannels', newChannel.id, newChannel);
    return newChannel;
  };

  const openDirectMessageWithUser = (
    currentUserInfo: { id: string; fullName: string },
    targetUser: { id: string; fullName: string; role: UserRole; department?: Department }
  ): string => {
    const dmId = getDirectMessageChannelId(currentUserInfo.id, targetUser.id);
    const existing = chatChannels.find((c) => c.id === dmId);
    if (!existing) {
      const dmChannel: ChatChannel = {
        id: dmId,
        name: `${currentUserInfo.fullName} & ${targetUser.fullName}`,
        type: 'dm',
        description: `Direct 1-on-1 conversation with ${targetUser.fullName} (${targetUser.role})`,
        department: targetUser.department || 'All Agency',
        participantIds: [currentUserInfo.id, targetUser.id],
        isPrivate: true,
        createdBy: currentUserInfo.fullName,
        createdAt: new Date().toISOString().split('T')[0]
      };
      setChatChannels((prev) => [...prev, dmChannel]);
      emitRealtimeChatEvent('channel:create', dmChannel);
      syncDocToFirestore('chatChannels', dmChannel.id, dmChannel);
    }
    setActiveChatChannelId(dmId);
    return dmId;
  };

  const broadcastTyping = (channelId: string, userName: string, isTyping: boolean) => {
    emitRealtimeChatEvent('typing:update', { channelId, userName, isTyping });
  };

  // Helper selector: Pending Approvals
  const getPendingApprovals = () => ({
    pos: purchaseOrders.filter((po) => po.status === 'Requested'),
    leaves: leaveRequests.filter((l) => l.status === 'Pending'),
    content: contentAssets.filter(
      (c) => c.approvalStatus === 'Pending' || c.productionStatus === 'Review'
    )
  });

  // Derived live metrics using useMemo
  const financialBalances = useMemo(
    () =>
      calculateFinancialBalances(
        transactions,
        settings.blackCashInitialBalance,
        settings.whiteBankInitialBalance
      ),
    [transactions, settings.blackCashInitialBalance, settings.whiteBankInitialBalance]
  );

  const receivablesAndPayables = useMemo(
    () => calculateReceivablesAndPayables(invoices),
    [invoices]
  );

  const smmMetrics = useMemo(
    () => calculateSMMMetrics(contentAssets, settings.annualSmmTarget),
    [contentAssets, settings.annualSmmTarget]
  );

  const projectMetrics = useMemo(
    () => calculateProjectProgress(projects),
    [projects]
  );

  const campaignMetrics = useMemo(() => {
    const totalAllocated = adCampaigns.reduce((acc, c) => acc + (c.allocatedBudget || 0), 0);
    const totalSpend = adCampaigns.reduce((acc, c) => acc + (c.actualSpend || 0), 0);
    const totalImpressions = adCampaigns.reduce((acc, c) => acc + (c.impressions || 0), 0);
    const totalClicks = adCampaigns.reduce((acc, c) => acc + (c.clicks || 0), 0);
    const totalLeads = adCampaigns.reduce((acc, c) => acc + (c.leads || 0), 0);
    const totalRevenue = adCampaigns.reduce((acc, c) => acc + (c.revenueGenerated || 0), 0);

    return calculateCampaignMetrics({
      allocatedBudget: totalAllocated,
      actualSpend: totalSpend,
      impressions: totalImpressions,
      reach: totalImpressions * 0.6,
      clicks: totalClicks,
      leads: totalLeads,
      conversions: totalLeads * 0.4,
      revenueGenerated: totalRevenue
    });
  }, [adCampaigns]);

  const resetToSampleData = () => {
    setSettings(initialSettings);
    setTheme(defaultBrandTheme);
    setClients(initialClients);
    setLeads(initialLeads);
    setProjects(initialProjects);
    setTasks(initialTasks);
    setContentAssets(initialContentAssets);
    setAdCampaigns(initialAdCampaigns);
    setTransactions(initialTransactions);
    setInvoices(initialInvoices);
    setEmployees(initialEmployees);
    setPurchaseOrders(initialPurchaseOrders);
    setAssets(initialAssets);
    setLeaveRequests(initialLeaveRequests);
    setNotifications(initialNotifications);
    setAuditLogs(initialAuditLogs);
    setRewardConfig(defaultRewardConfig);
    setUserTimeRewards(initialUserTimeRewards);
    setRewardCatalog(initialRewardCatalog);
    setRewardRedemptions(initialRewardRedemptions);
    setChatChannels(initialChatChannels);
    setChatMessages(initialChatMessages);
    setSocialHubItemsRaw(createInitialSocialHubItems());
    setClientMonthlyQuotas(initialClientMonthlyQuotas);
    setSocialOperationsFeed(createInitialSocialOperationsFeed());
  };

  return (
    <ERPContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        setUserRole,
        currentModule,
        setCurrentModule,
        activeSubSection,
        setActiveSubSection,
        navigateTo,
        searchQuery,
        setSearchQuery,
        theme,
        updateTheme,
        setEra,
        resetTheme,
        isCustomizerOpen,
        setIsCustomizerOpen,
        settings,
        updateSettings,
        isFirebaseConnected,
        isCloudAuthenticated,
        rewardConfig,
        updateRewardConfig,
        userTimeRewards,
        rewardCatalog,
        rewardRedemptions,
        isTimeRewardsModalOpen,
        setIsTimeRewardsModalOpen,
        isSessionActive,
        toggleSessionPause,
        logWorkSession,
        redeemReward,
        updateRedemptionStatus,
        awardManualBonusPoints,
        addRewardCatalogItem,
        toggleRewardCatalogItem,
        chatChannels,
        chatMessages,
        activeChatChannelId,
        setActiveChatChannelId,
        isChatSocketConnected,
        typingUsers,
        sendChatMessage,
        toggleMessageReaction,
        togglePinMessage,
        deleteChatMessage,
        createChatChannel,
        openDirectMessageWithUser,
        broadcastTyping,
        clients,
        addClient,
        createClientWithDistribution,
        updateClientWithDistribution,
        rolloverClientMonthlyCycle,
        postBottleneckAlertsToChat,
        updateClient,
        deleteClient,
        getClientById,
        leads,
        addLead,
        updateLead,
        convertLeadToProject,
        deleteLead,
        projects,
        addProject,
        createOperationsProject,
        startProjectStage,
        confirmProjectStageDone,
        approveProjectStageQC,
        requestProjectStageRevision,
        confirmProjectStagePublished,
        confirmProjectClientDelivery,
        updateProjectStageMeta,
        updateProject,
        deleteProject,
        getProjectById,
        tasks,
        addTask,
        updateTask,
        deleteTask,
        getTasksByProjectId,
        contentAssets,
        addContentAsset,
        updateContentAsset,
        deleteContentAsset,
        getContentAssetsByClient,
        getContentAssetsByStatus,
        socialHubItems,
        clientMonthlyQuotas,
        socialOperationsFeed,
        scheduleSocialHubItem,
        advanceSocialHubItemStage,
        publishSocialHubItem,
        updateClientMonthlyQuota,
        adCampaigns,
        addAdCampaign,
        updateAdCampaign,
        deleteAdCampaign,
        getCampaignsByPlatform,
        transactions,
        addTransaction,
        reverseTransaction,
        getTransactionsByStream,
        invoices,
        addInvoice,
        updateInvoice,
        recordInvoicePayment,
        employees,
        addEmployee,
        updateEmployee,
        getEmployeeById,
        purchaseOrders,
        addPurchaseOrder,
        updatePurchaseOrderStatus,
        assets,
        addAsset,
        updateAsset,
        leaveRequests,
        addLeaveRequest,
        updateLeaveRequestStatus,
        notifications,
        markNotificationAsRead,
        clearAllNotifications,
        auditLogs,
        recordAuditLog,
        getPendingApprovals,
        financialBalances,
        smmMetrics,
        campaignMetrics,
        projectMetrics,
        receivablesAndPayables,
        syncDocToFirestore,
        resetToSampleData
      }}
    >
      {children}
    </ERPContext.Provider>
  );
};

export const useERP = () => {
  const context = useContext(ERPContext);
  if (!context) {
    throw new Error('useERP must be used within an ERPProvider');
  }
  return context;
};
