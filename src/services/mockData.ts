import {
  UserProfile,
  ManagedUserAccount,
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
  AuditLogEntry,
  UserTimeRewardRecord,
  RewardRedemption
} from '../types';
import { createWorkflowStagesForServiceLine } from '../utils/operationsWorkflow';

export const defaultBrandTheme: BrandThemeConfig = {
  era: 'cognify-bento',
  primaryColor: '#1d1d1f',
  accentColor: '#1ec94c',
  accentSecondary: '#1d7dfa',
  accentTertiary: '#f73b9b',
  sidebarTone: 'charcoal',
  logoStyle: 'custom-image',
  logoImageUrl: '/assets/aistudio/2025-07-24_12.34.50_1f1aaac7.jpg',
  companyName: 'Open Technology PLC',
  companyShortName: 'OTP',
  companyTagline: 'Marketing & Digital Advertising Agency',
  density: 'comfortable',
  simplicityMode: 'balanced',
  borderRadius: 'rounded',
  hideDecorativeCards: false,
  highContrastTables: false,
  enableTransitions: true
};

export const initialSettings: SystemSettings = {
  companyName: 'Open Technology PLC',
  annualSmmTarget: 1080,
  baseCurrency: 'ETB',
  whiteBankInitialBalance: 1450000,
  blackCashInitialBalance: 185000
};

export const initialCurrentUser: UserProfile = {
  id: 'usr-1',
  email: 'nathnaelnasir88@gmail.com',
  username: 'admin',
  fullName: 'Nathnael Nasir',
  role: 'Super Administrator',
  department: 'Management',
  position: 'Chief Executive & System Administrator',
  phone: '+251 911 234567',
  status: 'Active',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
};

export const initialManagedAccounts: ManagedUserAccount[] = [
  {
    id: 'usr-1',
    fullName: 'Nathnael Nasir',
    username: 'admin',
    email: 'nathnaelnasir88@gmail.com',
    password: 'otpadmin2024',
    role: 'Super Administrator',
    department: 'Management',
    position: 'Chief Executive & System Administrator',
    phone: '+251 911 234567',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    status: 'Active',
    createdAt: '2024-01-01T00:00:00.000Z'
  },
  {
    id: 'usr-2',
    fullName: 'Sara Alemayehu',
    username: 'sara.finance',
    email: 'sara.a@opentechplc.com',
    password: 'finance2024',
    role: 'Finance Manager',
    department: 'Finance',
    position: 'Head of Finance & Accounting',
    phone: '+251 912 345678',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    status: 'Active',
    createdAt: '2024-01-10T00:00:00.000Z'
  },
  {
    id: 'usr-3',
    fullName: 'Dawit Tadesse',
    username: 'dawit.mkt',
    email: 'dawit.t@opentechplc.com',
    password: 'marketing2024',
    role: 'Marketing Manager',
    department: 'Marketing',
    position: 'Lead Account Strategist',
    phone: '+251 913 456789',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    status: 'Active',
    createdAt: '2024-01-15T00:00:00.000Z'
  },
  {
    id: 'usr-4',
    fullName: 'Selamawit Kebede',
    username: 'selam.design',
    email: 'selam.k@opentechplc.com',
    password: 'design2024',
    role: 'Designer / Content Creator',
    department: 'Creative & Design',
    position: 'Senior Brand Designer',
    phone: '+251 914 567890',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    status: 'Active',
    createdAt: '2024-02-01T00:00:00.000Z'
  },
  {
    id: 'usr-5',
    fullName: 'Biruk Hailu',
    username: 'biruk.ads',
    email: 'biruk.h@opentechplc.com',
    password: 'media2024',
    role: 'Media Buyer',
    department: 'Advertising',
    position: 'Senior Performance Media Buyer',
    phone: '+251 915 678901',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    status: 'Active',
    createdAt: '2024-02-15T00:00:00.000Z'
  },
  {
    id: 'usr-6',
    fullName: 'Meron Teshome',
    username: 'meron.hr',
    email: 'meron.t@opentechplc.com',
    password: 'hr2024',
    role: 'HR Manager',
    department: 'Administration',
    position: 'HR & People Operations Manager',
    phone: '+251 916 789012',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    status: 'Active',
    createdAt: '2024-03-01T00:00:00.000Z'
  },
  {
    id: 'usr-7',
    fullName: 'Abel Getachew',
    username: 'abel.emp',
    email: 'abel.g@opentechplc.com',
    password: 'employee2024',
    role: 'Employee',
    department: 'Creative & Design',
    position: 'Junior Graphic & Motion Specialist',
    phone: '+251 917 890123',
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    status: 'Active',
    createdAt: '2024-03-15T00:00:00.000Z'
  },
  {
    id: 'usr-8',
    fullName: 'Kidist Tsegaye',
    username: 'kidist.ops',
    email: 'kidist.t@opentechplc.com',
    password: 'supervisor2024',
    role: 'Production Supervisor',
    department: 'Management',
    position: 'Production Supervisor (ROL-01)',
    phone: '+251 918 223344',
    avatarUrl: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=150&auto=format&fit=crop&q=80',
    status: 'Active',
    createdAt: '2024-04-01T00:00:00.000Z'
  },
  {
    id: 'usr-9',
    fullName: 'Hanna Girma',
    username: 'hanna.script',
    email: 'hanna.g@opentechplc.com',
    password: 'content2024',
    role: 'Content Developer (Video)',
    department: 'Video Production',
    position: 'Video Content Developer & Scriptwriter (ROL-02)',
    phone: '+251 919 334455',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    status: 'Active',
    createdAt: '2024-04-05T00:00:00.000Z'
  },
  {
    id: 'usr-10',
    fullName: 'Yonas Bekele',
    username: 'yonas.cam',
    email: 'yonas.b@opentechplc.com',
    password: 'cinema2024',
    role: 'Cinematographer',
    department: 'Video Production',
    position: 'Lead Cinematographer & DP (ROL-03)',
    phone: '+251 955 012345',
    avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
    status: 'Active',
    createdAt: '2024-04-10T00:00:00.000Z'
  },
  {
    id: 'usr-11',
    fullName: 'Bereket Alemu',
    username: 'bereket.edit',
    email: 'bereket.a@opentechplc.com',
    password: 'editor2024',
    role: 'Video Editor',
    department: 'Video Production',
    position: 'Senior Video Editor & Colorist (ROL-04)',
    phone: '+251 920 445566',
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    status: 'Active',
    createdAt: '2024-04-12T00:00:00.000Z'
  },
  {
    id: 'usr-12',
    fullName: 'Liya Mekonnen',
    username: 'liya.smm',
    email: 'liya.m@opentechplc.com',
    password: 'social2024',
    role: 'Social Media Manager',
    department: 'Marketing',
    position: 'Social Media Manager (ROL-16)',
    phone: '+251 921 556677',
    avatarUrl: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=150&auto=format&fit=crop&q=80',
    status: 'Active',
    createdAt: '2024-04-15T00:00:00.000Z'
  }
];


export const initialEmployees: Employee[] = [
  {
    id: 'emp-1',
    employeeId: 'OTP-001',
    fullName: 'Nathnael Nasir',
    department: 'Management',
    position: 'Managing Director & CEO',
    reportingManager: 'Board of Directors',
    email: 'nathnaelnasir88@gmail.com',
    phone: '+251 911 234 567',
    status: 'Active',
    joiningDate: '2021-01-15',
    workloadCapacity: 85
  },
  {
    id: 'emp-2',
    employeeId: 'OTP-002',
    fullName: 'Sara Alemayehu',
    department: 'Finance',
    position: 'Finance Director & Chief Accountant',
    reportingManager: 'Nathnael Nasir',
    email: 'sara.a@opentechplc.com',
    phone: '+251 922 456 789',
    status: 'Active',
    joiningDate: '2021-03-01',
    workloadCapacity: 70
  },
  {
    id: 'emp-3',
    employeeId: 'OTP-003',
    fullName: 'Dawit Tadesse',
    department: 'Marketing',
    position: 'Senior Marketing & Account Director',
    reportingManager: 'Nathnael Nasir',
    email: 'dawit.t@opentechplc.com',
    phone: '+251 933 678 901',
    status: 'Active',
    joiningDate: '2021-06-10',
    workloadCapacity: 90
  },
  {
    id: 'emp-4',
    employeeId: 'OTP-004',
    fullName: 'Selamawit Kebede',
    department: 'Creative & Design',
    position: 'Lead Graphic Designer & Art Director',
    reportingManager: 'Dawit Tadesse',
    email: 'selam.k@opentechplc.com',
    phone: '+251 944 890 123',
    status: 'Active',
    joiningDate: '2022-02-15',
    workloadCapacity: 95
  },
  {
    id: 'emp-5',
    employeeId: 'OTP-005',
    fullName: 'Yonas Bekele',
    department: 'Video Production',
    position: 'Director of Photography & Video Producer',
    reportingManager: 'Dawit Tadesse',
    email: 'yonas.b@opentechplc.com',
    phone: '+251 955 012 345',
    status: 'Active',
    joiningDate: '2022-04-01',
    workloadCapacity: 80
  },
  {
    id: 'emp-6',
    employeeId: 'OTP-006',
    fullName: 'Biruk Hailu',
    department: 'Advertising',
    position: 'Senior Media Buyer & Performance Marketer',
    reportingManager: 'Dawit Tadesse',
    email: 'biruk.h@opentechplc.com',
    phone: '+251 966 234 567',
    status: 'Active',
    joiningDate: '2022-08-20',
    workloadCapacity: 85
  },
  {
    id: 'emp-7',
    employeeId: 'OTP-007',
    fullName: 'Meron Teshome',
    department: 'Administration',
    position: 'HR & Operations Manager',
    reportingManager: 'Nathnael Nasir',
    email: 'meron.t@opentechplc.com',
    phone: '+251 977 456 789',
    status: 'Active',
    joiningDate: '2023-01-10',
    workloadCapacity: 65
  }
];

export const initialClients: Client[] = [
  {
    id: 'cli-1',
    clientId: 'CLI-0101',
    companyName: 'Telebirr (Ethio Telecom)',
    contactPerson: 'Ephrem Getachew',
    phone: '+251 911 000 111',
    email: 'ephrem.g@telebirr.et',
    industry: 'Fintech & Telecommunications',
    address: 'Churchill Road, Addis Ababa',
    assignedAccountManagerId: 'emp-3',
    contractValue: 4800000,
    serviceType: '360° Digital Agency, SMM & Performance Marketing',
    status: 'Active',
    notes: 'Primary retainer client. Strict SLA for weekly SMM content output and monthly reporting.',
    createdAt: '2023-01-15'
  },
  {
    id: 'cli-2',
    clientId: 'CLI-0102',
    companyName: 'Dashen Bank SC',
    contactPerson: 'Hiwot Mulugeta',
    phone: '+251 922 111 222',
    email: 'hiwot.m@dashenbanksc.com',
    industry: 'Banking & Financial Services',
    address: 'Dashen Bank Head Office, Sudan Street, Addis Ababa',
    assignedAccountManagerId: 'emp-3',
    contractValue: 3600000,
    serviceType: 'Campaign Production, Video Production & Ads Management',
    status: 'Active',
    notes: 'Amole & Digital Banking rebrand campaign in progress.',
    createdAt: '2023-03-20'
  },
  {
    id: 'cli-3',
    clientId: 'CLI-0103',
    companyName: 'Ride Ethiopia (Hybrid Designs)',
    contactPerson: 'Samrawit Fikru',
    phone: '+251 933 222 333',
    email: 'samrawit@ride8294.com',
    industry: 'Ride-Hailing & Logistics',
    address: 'Bole Medhanialem, Addis Ababa',
    assignedAccountManagerId: 'emp-3',
    contractValue: 2400000,
    serviceType: 'Social Media Growth, Creative Carousels & Video Production',
    status: 'Active',
    notes: 'High organic engagement campaign targeting youth commuters.',
    createdAt: '2023-06-10'
  },
  {
    id: 'cli-4',
    clientId: 'CLI-0104',
    companyName: 'Kuriftu Resorts & Spa',
    contactPerson: 'Tadiwos Belete',
    phone: '+251 944 333 444',
    email: 'tadiwos@kurifturesorts.com',
    industry: 'Hospitality & Luxury Tourism',
    address: 'Bishoftu & Entoto Park, Ethiopia',
    assignedAccountManagerId: 'emp-3',
    contractValue: 1800000,
    serviceType: 'Influencer Marketing, High-End Video Reels, SMM',
    status: 'Active',
    notes: 'Entoto Adventure Park weekend package promotions.',
    createdAt: '2023-09-01'
  },
  {
    id: 'cli-5',
    clientId: 'CLI-0105',
    companyName: 'BGI Ethiopia (St. George Beer)',
    contactPerson: 'Solomon Worku',
    phone: '+251 955 444 555',
    email: 's.worku@bgiethiopia.com',
    industry: 'Beverage & FMCG',
    address: 'Mexico Square, Addis Ababa',
    assignedAccountManagerId: 'emp-3',
    contractValue: 3200000,
    serviceType: 'Event Coverage, Sports Sponsorships, Digital Content',
    status: 'Active',
    notes: 'Premier League sponsorship content distribution.',
    createdAt: '2024-01-10'
  }
];

export const initialLeads: Lead[] = [
  {
    id: 'lead-1',
    leadId: 'LD-2024-01',
    companyName: 'Ethiopian Airlines Cargo',
    contactPerson: 'Fitsum Abadi',
    email: 'fitsuma@ethiopianairlines.com',
    phone: '+251 911 888 999',
    source: 'Executive Referral',
    stage: 'Negotiation',
    estimatedValue: 5500000,
    assignedTo: 'emp-3',
    notes: 'Global e-commerce cargo route promotion across Africa and Middle East.',
    createdAt: '2024-09-12'
  },
  {
    id: 'lead-2',
    leadId: 'LD-2024-02',
    companyName: 'Safaricom Ethiopia Enterprise',
    contactPerson: 'Winnie Karanja',
    email: 'winnie.k@safaricom.et',
    phone: '+251 977 123 456',
    source: 'Inbound Request',
    stage: 'Proposal',
    estimatedValue: 4200000,
    assignedTo: 'emp-3',
    notes: 'B2B enterprise cloud and fiber solutions advertising push.',
    createdAt: '2024-10-02'
  },
  {
    id: 'lead-3',
    leadId: 'LD-2024-03',
    companyName: 'Hyatt Regency Addis Ababa',
    contactPerson: 'Kidus Yohannes',
    email: 'kidus.y@hyatt.com',
    phone: '+251 922 999 000',
    source: 'Cold Outreach',
    stage: 'Meeting',
    estimatedValue: 1200000,
    assignedTo: 'emp-3',
    notes: 'End of year banquet and festive season booking promotions.',
    createdAt: '2024-10-18'
  },
  {
    id: 'lead-4',
    leadId: 'LD-2024-04',
    companyName: 'Dangote Cement Ethiopia',
    contactPerson: 'Mulugeta Desta',
    email: 'm.desta@dangote.com',
    phone: '+251 933 777 888',
    source: 'Website Form',
    stage: 'Contacted',
    estimatedValue: 2800000,
    assignedTo: 'emp-3',
    notes: 'CSR documentary and construction industry awareness.',
    createdAt: '2024-10-25'
  }
];

const seedAssignees = {
  'ROL-02': { id: 'emp-4', name: 'Hanna Girma' },
  'ROL-03': { id: 'emp-5', name: 'Yonas Bekele' },
  'ROL-04': { id: 'emp-5', name: 'Bereket Alemu' },
  'ROL-05': { id: 'emp-4', name: 'Selamawit Kebede' },
  'ROL-06': { id: 'emp-3', name: 'Abel Getachew' },
  'ROL-07': { id: 'emp-3', name: 'Dawit Tadesse' },
  'ROL-08': { id: 'emp-6', name: 'Biruk Hailu' },
  'ROL-16': { id: 'usr-12', name: 'Liya Mekonnen' }
};

function buildSeededVideoStages() {
  const stages = createWorkflowStagesForServiceLine('Video Production', 'proj-1', '2024-10-01', seedAssignees);
  stages[0] = {
    ...stages[0],
    status: 'In Progress',
    history: [
      {
        id: 'hn-seed-1',
        action: 'STARTED',
        actorName: 'Hanna Girma',
        actorRole: 'Content Developer (Video)',
        actorRoleCode: 'ROL-02',
        note: 'Started Stage 1 Pre-Production: analyzing Telebirr Q4 diaspora brief and scripting 60s commercial.',
        timestamp: '2024-10-02 09:30'
      }
    ]
  };
  return stages;
}

function buildSeededBrandingStagesReadyForDelivery() {
  const stages = createWorkflowStagesForServiceLine('Branding', 'proj-2', '2024-09-15', seedAssignees);
  stages[0] = {
    ...stages[0],
    status: 'Approved',
    completionNote: 'Completed Dashen Amole 2.0 fintech positioning deck, tone of voice & archetype matrix.',
    externalDriveRef: 'https://drive.google.com/drive/folders/dashen-brand-audit',
    qcNote: 'Positioning pillars align cleanly with Amole 2.0 mobile-first audience.',
    confirmedAt: '2024-09-24 14:10',
    confirmedBy: 'Dawit Tadesse',
    approvedAt: '2024-09-25 10:00',
    approvedBy: 'Kidist Tsegaye',
    history: []
  };
  stages[1] = {
    ...stages[1],
    status: 'Approved',
    completionNote: 'Delivered primary/secondary logo lockups, brand color tokens, and banking card mockups.',
    externalDriveRef: 'https://drive.google.com/drive/folders/dashen-visual-identity',
    qcNote: 'Logo legibility and contrast verified across dark/light surfaces.',
    confirmedAt: '2024-10-04 16:40',
    confirmedBy: 'Selamawit Kebede',
    approvedAt: '2024-10-05 11:20',
    approvedBy: 'Kidist Tsegaye',
    history: []
  };
  stages[2] = {
    ...stages[2],
    status: 'Approved',
    completionNote: 'Compiled 54-page Brand Guidelines Book + master SVG/EPS vector package.',
    externalDriveRef: 'https://drive.google.com/drive/folders/dashen-brand-book-master',
    qcNote: 'Final Brand Book passed Production Supervisor QC. Ready for Client Delivery.',
    confirmedAt: '2024-10-18 15:00',
    confirmedBy: 'Selamawit Kebede',
    approvedAt: '2024-10-19 09:15',
    approvedBy: 'Kidist Tsegaye',
    history: []
  };
  return stages;
}

function buildSeededGraphicsStagesPendingQC() {
  const stages = createWorkflowStagesForServiceLine('Graphics', 'proj-3', '2024-10-10', seedAssignees);
  stages[0] = {
    ...stages[0],
    status: 'Approved',
    qc_status: 'Not Required',
    is_100_percent_confirmed: false,
    completionNote: 'Completed Ride Commute Easy campaign messaging hierarchy & social carousel copy deck.',
    externalDriveRef: 'https://drive.google.com/drive/folders/ride-gfx-brief',
    confirmedAt: '2024-10-12 11:00',
    confirmedBy: 'Dawit Tadesse',
    approvedAt: '2024-10-12 11:00',
    approvedBy: 'Auto-Unlocked (No QC Gate)',
    history: []
  };
  stages[1] = {
    ...stages[1],
    status: 'Confirmed - Pending QC',
    qc_status: 'Pending',
    is_100_percent_confirmed: false,
    completionNote: 'Designed & exported 12 hero promo carousels & Driver Hero visual frames in Figma/PNG. Ready for Supervisor 100% QC review.',
    externalDriveRef: 'https://www.figma.com/file/ride-commute-social-pack',
    confirmedAt: '2024-10-20 17:15',
    confirmedBy: 'Selamawit Kebede',
    history: [
      {
        id: 'hn-seed-gfx-2',
        action: 'CONFIRMED_DONE',
        actorName: 'Selamawit Kebede',
        actorRole: 'Graphic Designer',
        actorRoleCode: 'ROL-05',
        note: 'Designed & exported 12 hero promo carousels & Driver Hero visual frames in Figma/PNG. Ready for Supervisor 100% QC review.',
        externalDriveRef: 'https://www.figma.com/file/ride-commute-social-pack',
        eventCode: 'EVT_GFX_DESIGN_CONFIRMED',
        timestamp: '2024-10-20 17:15'
      }
    ]
  };
  return stages;
}

function buildSeededVideoStagesReadyForSocial() {
  const stages = createWorkflowStagesForServiceLine('Video Production', 'proj-7', '2024-10-04', seedAssignees);
  stages[0] = {
    ...stages[0],
    status: 'Approved',
    qc_status: 'Approved',
    is_100_percent_confirmed: false,
    completionNote: 'Finalized 45s mobile banking promo script, storyboard & shot list.',
    externalDriveRef: 'https://drive.google.com/drive/folders/dashen-mobile-reel-script',
    qcNote: 'Script & hook pacing approved for studio shoot.',
    confirmedAt: '2024-10-08 11:20',
    confirmedBy: 'Hanna Girma',
    approvedAt: '2024-10-09 09:00',
    approvedBy: 'Kidist Tsegaye',
    history: []
  };
  stages[1] = {
    ...stages[1],
    status: 'Approved',
    qc_status: 'Not Required',
    is_100_percent_confirmed: false,
    completionNote: 'Filmed 4K studio & street B-roll scenes with Sony FX3 + wireless lavalier sync audio.',
    externalDriveRef: 'NAS-02/RawFootage/PRJ-24-07',
    confirmedAt: '2024-10-15 17:40',
    confirmedBy: 'Yonas Bekele',
    approvedAt: '2024-10-15 17:40',
    approvedBy: 'Auto-Unlocked (No QC Gate)',
    history: []
  };
  stages[2] = {
    ...stages[2],
    status: 'Approved (100% Confirmed)',
    qc_status: 'Approved',
    is_100_percent_confirmed: true,
    completionNote: 'Color-graded & sound-mixed 9:16 Reels/TikTok + 16:9 YouTube master exports with Amharic/English subtitles.',
    externalDriveRef: 'https://drive.google.com/drive/folders/dashen-mobile-promo-100-final',
    qcNote: '100% client & Production Supervisor confirmed. Cleared for ROL-16 Social Media Manager publishing.',
    confirmedAt: '2024-10-22 15:10',
    confirmedBy: 'Bereket Alemu',
    approvedAt: '2024-10-23 10:30',
    approvedBy: 'Kidist Tsegaye',
    history: [
      {
        id: 'hn-seed-vid7-qc',
        action: 'QC_APPROVED',
        actorName: 'Kidist Tsegaye',
        actorRole: 'Production Supervisor',
        actorRoleCode: 'ROL-01',
        note: '[100% Confirmed for Social Media Queue] 100% client & Production Supervisor confirmed. Cleared for ROL-16 Social Media Manager publishing.',
        eventCode: 'EVT_SUPERVISOR_QC_100_CONFIRMED',
        timestamp: '2024-10-23 10:30'
      }
    ]
  };
  return stages;
}

function buildSeededWebsiteStages() {
  const stages = createWorkflowStagesForServiceLine('Website Development', 'proj-5', '2024-10-12', seedAssignees);
  stages[0] = {
    ...stages[0],
    status: 'Approved',
    completionNote: 'Approved 8-page corporate sitemap, booking funnel UX wireframes & bilingual copy spec.',
    externalDriveRef: 'https://www.figma.com/file/kuriftu-resort-wireframes',
    qcNote: 'UX hierarchy and mobile booking flow approved.',
    confirmedAt: '2024-10-18 13:00',
    confirmedBy: 'Dawit Tadesse',
    approvedAt: '2024-10-19 09:45',
    approvedBy: 'Kidist Tsegaye',
    history: []
  };
  stages[1] = {
    ...stages[1],
    status: 'In Progress',
    history: []
  };
  return stages;
}

function buildSeededAdsStages() {
  const stages = createWorkflowStagesForServiceLine('Ads Management', 'proj-6', '2024-10-20', seedAssignees);
  stages[0] = {
    ...stages[0],
    status: 'Confirmed - Pending QC',
    completionNote: 'Completed Meta + TikTok Q4 full-funnel media plan (60/40 split, target CPA 145 ETB, retargeting layers).',
    externalDriveRef: 'https://docs.google.com/spreadsheets/d/telebirr-q4-media-plan',
    confirmedAt: '2024-10-24 11:30',
    confirmedBy: 'Biruk Hailu',
    history: [
      {
        id: 'hn-seed-ads-1',
        action: 'CONFIRMED_DONE',
        actorName: 'Biruk Hailu',
        actorRole: 'Ads Specialist',
        actorRoleCode: 'ROL-08',
        note: 'Completed Meta + TikTok Q4 full-funnel media plan (60/40 split, target CPA 145 ETB, retargeting layers).',
        externalDriveRef: 'https://docs.google.com/spreadsheets/d/telebirr-q4-media-plan',
        eventCode: 'EVT_ADS_PLAN_CONFIRMED',
        timestamp: '2024-10-24 11:30'
      }
    ]
  };
  return stages;
}

export const initialProjects: Project[] = [
  {
    id: 'proj-1',
    projectId: 'PRJ-24-01',
    name: 'Telebirr SuperApp Q4 Commercial Film',
    clientId: 'cli-1',
    projectManagerId: 'emp-3',
    budget: 1500000,
    spent: 420000,
    startDate: '2024-10-01',
    endDate: '2024-12-31',
    priority: 'Critical',
    status: 'Active',
    progressPercentage: 8,
    deliverables: '60s Hero Commercial Film, 16:9 TV Master & 9:16 TikTok/Reels Cutdowns',
    serviceLine: 'Video Production',
    workflowStages: buildSeededVideoStages(),
    operationsEvents: [
      {
        id: 'evt-seed-1',
        eventCode: 'EVT_PROJECT_INITIALIZED',
        projectId: 'proj-1',
        stageName: 'Pre-Production',
        actorName: 'Kidist Tsegaye',
        actorRoleCode: 'ROL-01',
        summary: 'Production Supervisor initialized Video Production pipeline (Stages 2 & 3 locked sequentially).',
        note: 'Assigned ROL-02 Hanna Girma, ROL-03 Yonas Bekele, ROL-04 Bereket Alemu.',
        timestamp: '2024-10-01 09:00'
      }
    ],
    createdAt: '2024-09-28'
  },
  {
    id: 'proj-2',
    projectId: 'PRJ-24-02',
    name: 'Dashen Amole 2.0 Rebranding System',
    clientId: 'cli-2',
    projectManagerId: 'emp-3',
    budget: 1200000,
    spent: 980000,
    startDate: '2024-09-15',
    endDate: '2024-11-30',
    priority: 'High',
    status: 'Active',
    progressPercentage: 92,
    deliverables: 'Brand Strategy Deck, Logo & Visual Identity System, 54-Page Brand Guidelines Book',
    serviceLine: 'Branding',
    workflowStages: buildSeededBrandingStagesReadyForDelivery(),
    operationsEvents: [
      {
        id: 'evt-seed-2',
        eventCode: 'EVT_BRD_BOOK_CONFIRMED',
        projectId: 'proj-2',
        stageName: 'Master Brand Guidelines Book',
        actorName: 'Selamawit Kebede',
        actorRoleCode: 'ROL-05',
        summary: 'Master Brand Guidelines Book approved by Supervisor QC -> Ready for Final Client Delivery.',
        note: 'Compiled 54-page Brand Guidelines Book + master SVG/EPS vector package.',
        externalDriveRef: 'https://drive.google.com/drive/folders/dashen-brand-book-master',
        timestamp: '2024-10-19 09:15'
      }
    ],
    createdAt: '2024-09-10'
  },
  {
    id: 'proj-3',
    projectId: 'PRJ-24-03',
    name: 'Ride Commute Easy — Social Graphics Pack',
    clientId: 'cli-3',
    projectManagerId: 'emp-3',
    budget: 800000,
    spent: 420000,
    startDate: '2024-10-10',
    endDate: '2024-12-15',
    priority: 'Medium',
    status: 'In Review',
    progressPercentage: 54,
    deliverables: '12 Promo Carousels, Driver Hero Visuals, OOH Print & Social Export Pack',
    serviceLine: 'Graphics',
    workflowStages: buildSeededGraphicsStagesPendingQC(),
    operationsEvents: [
      {
        id: 'evt-seed-3',
        eventCode: 'EVT_GFX_DESIGN_CONFIRMED',
        projectId: 'proj-3',
        stageName: 'Visual Design & Layout',
        actorName: 'Selamawit Kebede',
        actorRoleCode: 'ROL-05',
        summary: 'Visual Design & Layout confirmed by Selamawit Kebede (ROL-05) -> Pending Production Supervisor QC Gate.',
        note: 'Designed 12 hero promo carousels & Driver Hero visual frames in Figma.',
        externalDriveRef: 'https://www.figma.com/file/ride-commute-social-pack',
        timestamp: '2024-10-20 17:15'
      }
    ],
    createdAt: '2024-10-05'
  },
  {
    id: 'proj-5',
    projectId: 'PRJ-24-05',
    name: 'Kuriftu Resorts Direct Booking Web Portal',
    clientId: 'cli-4',
    projectManagerId: 'emp-3',
    budget: 950000,
    spent: 380000,
    startDate: '2024-10-12',
    endDate: '2024-12-20',
    priority: 'High',
    status: 'Active',
    progressPercentage: 39,
    deliverables: 'Mobile-First Booking Web App, CMS Integration, Technical SEO & Launch QA',
    serviceLine: 'Website Development',
    workflowStages: buildSeededWebsiteStages(),
    operationsEvents: [
      {
        id: 'evt-seed-5',
        eventCode: 'EVT_WEB_SPEC_CONFIRMED',
        projectId: 'proj-5',
        stageName: 'Discovery, Sitemap & UI Wireframe',
        actorName: 'Dawit Tadesse',
        actorRoleCode: 'ROL-07',
        summary: 'Discovery & UI Wireframe approved by Supervisor -> Unlocked Stage 2: Frontend & Backend Build.',
        note: 'Approved 8-page corporate sitemap, booking funnel UX wireframes & bilingual copy spec.',
        externalDriveRef: 'https://www.figma.com/file/kuriftu-resort-wireframes',
        timestamp: '2024-10-19 09:45'
      }
    ],
    createdAt: '2024-10-12'
  },
  {
    id: 'proj-6',
    projectId: 'PRJ-24-06',
    name: 'Telebirr Diaspora Performance Ads Launch',
    clientId: 'cli-1',
    projectManagerId: 'emp-6',
    budget: 720000,
    spent: 190000,
    startDate: '2024-10-20',
    endDate: '2024-12-10',
    priority: 'High',
    status: 'In Review',
    progressPercentage: 23,
    deliverables: 'Full-Funnel Media Plan, Multi-Aspect Ad Creatives, Meta/TikTok Pixel & Live Launch',
    serviceLine: 'Ads Management',
    workflowStages: buildSeededAdsStages(),
    operationsEvents: [
      {
        id: 'evt-seed-6',
        eventCode: 'EVT_ADS_PLAN_CONFIRMED',
        projectId: 'proj-6',
        stageName: 'Audience Research & Media Plan',
        actorName: 'Biruk Hailu',
        actorRoleCode: 'ROL-08',
        summary: 'Audience Research & Media Plan confirmed by Biruk Hailu (ROL-08) -> Pending Production Supervisor QC Gate.',
        note: 'Completed Meta + TikTok Q4 full-funnel media plan (60/40 split, target CPA 145 ETB).',
        externalDriveRef: 'https://docs.google.com/spreadsheets/d/telebirr-q4-media-plan',
        timestamp: '2024-10-24 11:30'
      }
    ],
    createdAt: '2024-10-20'
  },
  {
    id: 'proj-4',
    projectId: 'PRJ-24-04',
    name: 'Kuriftu Entoto VIP Retreat Showcase',
    clientId: 'cli-4',
    projectManagerId: 'emp-5',
    budget: 650000,
    spent: 650000,
    startDate: '2024-08-01',
    endDate: '2024-10-15',
    priority: 'Medium',
    status: 'Completed',
    progressPercentage: 100,
    deliverables: '4K Drone footage, Luxury Glamping Reels, Instagram aesthetic grid overhaul',
    serviceLine: 'Video Production',
    isArchived: true,
    deliveryNote: 'Delivered final 4K ProRes & Instagram Reels master folder to Kuriftu GM; invoice billed.',
    deliveryDriveRef: 'https://drive.google.com/drive/folders/kuriftu-entoto-final-delivery',
    deliveredAt: '2024-10-15 16:00',
    deliveredBy: 'Kidist Tsegaye',
    billingInvoiceId: 'INV-2024-099',
    workflowStages: createWorkflowStagesForServiceLine('Video Production', 'proj-4', '2024-08-01', seedAssignees).map((s) => ({
      ...s,
      status: 'Delivered',
      qc_status: s.qcGate ? 'Approved' : 'Not Required',
      is_100_percent_confirmed: Boolean(s.requires100PercentConfirmationOnQC || s.isSocialPublishingStage),
      published_url_note: s.isSocialPublishingStage
        ? 'Platform: Instagram Reels | Live Post URL: https://instagram.com/reel/kuriftu-entoto-vip | Publish Time: 2024-10-14 18:00'
        : undefined
    })),
    operationsEvents: [
      {
        id: 'evt-seed-4',
        eventCode: 'EVT_CLIENT_DELIVERY_CONFIRMED',
        projectId: 'proj-4',
        actorName: 'Kidist Tsegaye',
        actorRoleCode: 'ROL-01',
        summary: 'Final Client Delivery confirmed by Kidist Tsegaye (ROL-01). Billing invoice triggered and project archived.',
        note: 'Delivered final 4K ProRes & Instagram Reels master folder to Kuriftu GM; invoice billed.',
        externalDriveRef: 'https://drive.google.com/drive/folders/kuriftu-entoto-final-delivery',
        timestamp: '2024-10-15 16:00'
      }
    ],
    createdAt: '2024-07-25'
  },
  {
    id: 'proj-7',
    projectId: 'PRJ-24-07',
    name: 'Dashen Mobile Banking 45s Promo Reel',
    clientId: 'cli-2',
    projectManagerId: 'emp-3',
    budget: 540000,
    spent: 410000,
    startDate: '2024-10-04',
    endDate: '2024-11-18',
    priority: 'High',
    status: 'Active',
    progressPercentage: 68,
    deliverables: '45s Mobile Banking Promo Video (9:16 Reels/TikTok & 16:9 YouTube Master) — 100% Confirmed for Social Publishing',
    serviceLine: 'Video Production',
    workflowStages: buildSeededVideoStagesReadyForSocial(),
    operationsEvents: [
      {
        id: 'evt-seed-7',
        eventCode: 'EVT_SUPERVISOR_QC_100_CONFIRMED',
        projectId: 'proj-7',
        stageId: 'proj-7-stg-3',
        stageName: 'Post-Production',
        actorName: 'Kidist Tsegaye',
        actorRoleCode: 'ROL-01',
        summary: 'Production Supervisor approved WF-VID-03 as Approved (100% Confirmed) -> Unlocked WF-VID-04 (Social Media Posting) for ROL-16 Social Media Manager.',
        note: '100% client & Production Supervisor confirmed. Cleared for ROL-16 Social Media Manager publishing.',
        externalDriveRef: 'https://drive.google.com/drive/folders/dashen-mobile-promo-100-final',
        timestamp: '2024-10-23 10:30'
      }
    ],
    createdAt: '2024-10-04'
  }
];

export const initialTasks: Task[] = [
  {
    id: 'tsk-1',
    taskId: 'TSK-101',
    projectId: 'proj-1',
    title: 'Finalize Telebirr International Remittance Reel script',
    description: 'Hook within first 2 seconds highlighting zero transaction fees from diaspora.',
    assigneeId: 'emp-4',
    priority: 'High',
    status: 'In Progress',
    dueDate: '2024-11-05',
    estimatedHours: 8,
    actualHours: 4,
    createdAt: '2024-10-28'
  },
  {
    id: 'tsk-2',
    taskId: 'TSK-102',
    projectId: 'proj-1',
    title: 'Color Grade Telebirr Merchant QR Video',
    description: 'Grade in DaVinci Resolve using OTP corporate look profile.',
    assigneeId: 'emp-5',
    priority: 'Critical',
    status: 'Todo',
    dueDate: '2024-11-03',
    estimatedHours: 6,
    actualHours: 0,
    createdAt: '2024-10-29'
  },
  {
    id: 'tsk-3',
    taskId: 'TSK-103',
    projectId: 'proj-2',
    title: 'Design Dashen Bank Instagram Carousel (10 slides)',
    description: 'Breakdown of interest rates and mobile loan feature.',
    assigneeId: 'emp-4',
    priority: 'Medium',
    status: 'Done',
    dueDate: '2024-10-30',
    estimatedHours: 12,
    actualHours: 11,
    createdAt: '2024-10-24'
  },
  {
    id: 'tsk-4',
    taskId: 'TSK-104',
    projectId: 'proj-3',
    title: 'Launch TikTok Spark Ads for Ride Promo Code "RIDEFAST"',
    description: 'Set budget to $400/week targeting Addis Ababa 18-35 age cohort.',
    assigneeId: 'emp-6',
    priority: 'High',
    status: 'In Review',
    dueDate: '2024-11-02',
    estimatedHours: 4,
    actualHours: 3.5,
    createdAt: '2024-10-27'
  }
];

export const initialContentAssets: ContentAsset[] = [
  {
    id: 'cnt-1',
    contentId: 'SMM-24-001',
    clientId: 'cli-1',
    platform: 'Instagram',
    topic: 'Telebirr Microloans: How to get instant approval in 3 taps',
    caption: 'Need emergency cash before payday? 💸 Open your Telebirr app, tap Sanduq, and borrow up to 5,000 ETB instantly. Zero paperwork, 100% digital. #Telebirr #FintechEthiopia',
    format: 'Carousel',
    assignedDesignerId: 'emp-4',
    assignedCopywriterId: 'emp-3',
    designLink: 'https://canva.com/design/otp-telebirr-carousel-01',
    publishDate: '2024-10-15',
    approvalStatus: 'Approved',
    productionStatus: 'Published',
    publishedUrl: 'https://instagram.com/p/DB123456789',
    views: 45200,
    likes: 3820,
    comments: 245,
    shares: 612,
    reach: 52000,
    createdAt: '2024-10-10'
  },
  {
    id: 'cnt-2',
    contentId: 'SMM-24-002',
    clientId: 'cli-1',
    platform: 'TikTok',
    topic: 'Street Interview: Can Addis Ababa survive a day cashless?',
    caption: 'We challenged 3 university students in Piassa to pay for everything with Telebirr only! Watch what happened at the traditional cafe 😂 #CashlessAddis #OTPProduction',
    format: 'Reel',
    assignedDesignerId: 'emp-5',
    assignedCopywriterId: 'emp-3',
    designLink: 'https://drive.google.com/drive/folders/otp-video-raw-telebirr',
    publishDate: '2024-10-20',
    approvalStatus: 'Approved',
    productionStatus: 'Published',
    publishedUrl: 'https://tiktok.com/@telebirr/video/987654321',
    views: 185000,
    likes: 14200,
    comments: 890,
    shares: 2400,
    reach: 195000,
    createdAt: '2024-10-12'
  },
  {
    id: 'cnt-3',
    contentId: 'SMM-24-003',
    clientId: 'cli-2',
    platform: 'LinkedIn',
    topic: 'Dashen Bank SME Export Financing Facility Announcement',
    caption: 'Empowering Ethiopian exporters to reach global markets. Explore our restructured trade finance facilities with preferential FX rates. #DashenBank #TradeFinance',
    format: 'Static Graphic',
    assignedDesignerId: 'emp-4',
    assignedCopywriterId: 'emp-3',
    designLink: 'https://canva.com/design/otp-dashen-export-01',
    publishDate: '2024-10-28',
    approvalStatus: 'Approved',
    productionStatus: 'Published',
    publishedUrl: 'https://linkedin.com/company/dashen-bank/posts/112233',
    views: 18400,
    likes: 840,
    comments: 42,
    shares: 110,
    reach: 21000,
    createdAt: '2024-10-22'
  },
  {
    id: 'cnt-4',
    contentId: 'SMM-24-004',
    clientId: 'cli-3',
    platform: 'Instagram',
    topic: 'Rainy Addis Commute Life Hack with Ride 8294',
    caption: 'Rain pouring in Bole? Do not get soaked searching for a minibus. Dial 8294 or tap Ride app to get picked up right at your doorstep. 🚖🌧️ #RideAddis #AlwaysThere',
    format: 'Reel',
    assignedDesignerId: 'emp-5',
    assignedCopywriterId: 'emp-3',
    designLink: 'https://canva.com/design/otp-ride-reel-rain',
    publishDate: '2024-11-02',
    approvalStatus: 'Approved',
    productionStatus: 'Scheduled',
    createdAt: '2024-10-26'
  },
  {
    id: 'cnt-5',
    contentId: 'SMM-24-005',
    clientId: 'cli-4',
    platform: 'Instagram',
    topic: 'Weekend Escape: Canopy Walkway & Sunset Dinner at Entoto',
    caption: 'Breathe in the eucalyptus fresh air 🌲✨ Tag the person you are bringing to Kuriftu Entoto this Sunday. Link in bio for package reservations.',
    format: 'Video',
    assignedDesignerId: 'emp-5',
    assignedCopywriterId: 'emp-3',
    designLink: 'https://drive.google.com/kuriftu-sunset-master',
    publishDate: '2024-11-06',
    approvalStatus: 'Pending',
    productionStatus: 'Review',
    createdAt: '2024-10-27'
  },
  {
    id: 'cnt-6',
    contentId: 'SMM-24-006',
    clientId: 'cli-5',
    platform: 'Facebook',
    topic: 'Matchday Fan Zone: St. George vs Coffee Derby Preview',
    caption: 'The biggest derby in Ethiopian football is here! Which side are you repping? Drop your score prediction below for a chance to win VIP tickets ⚽🍻 #StGeorgeBeer #EthiopianPremierLeague',
    format: 'Carousel',
    assignedDesignerId: 'emp-4',
    assignedCopywriterId: 'emp-3',
    designLink: 'https://canva.com/design/otp-bgi-derby',
    publishDate: '2024-11-08',
    approvalStatus: 'Pending',
    productionStatus: 'In Canva',
    createdAt: '2024-10-29'
  },
  {
    id: 'cnt-7',
    contentId: 'SMM-24-007',
    clientId: 'cli-1',
    platform: 'TikTok',
    topic: 'Utility Bill Payment Tutorial with Telebirr QR',
    caption: 'Say goodbye to long bank queues for water and electricity bills! Watch how quick it is to scan and clear your invoice in 15 seconds. #TelebirrHacks #AddisTech',
    format: 'Story',
    assignedDesignerId: 'emp-4',
    assignedCopywriterId: 'emp-3',
    designLink: 'https://canva.com/design/otp-story-bills',
    publishDate: '2024-11-10',
    approvalStatus: 'Pending',
    productionStatus: 'Ideation',
    createdAt: '2024-10-30'
  }
];

export const initialAdCampaigns: AdCampaign[] = [
  {
    id: 'cmp-1',
    campaignId: 'ADC-2024-01',
    clientId: 'cli-1',
    name: 'Telebirr SuperApp App Install & KYC Conversion',
    platform: 'Meta Ads',
    allocatedBudget: 350000,
    actualSpend: 285000,
    startDate: '2024-10-01',
    endDate: '2024-11-15',
    status: 'Active',
    impressions: 1850000,
    reach: 920000,
    clicks: 64200,
    leads: 14200,
    conversions: 8900,
    revenueGenerated: 950000,
    createdAt: '2024-09-28'
  },
  {
    id: 'cmp-2',
    campaignId: 'ADC-2024-02',
    clientId: 'cli-2',
    name: 'Dashen Amole Diaspora Remittance Google Search & Video',
    platform: 'Google Ads',
    allocatedBudget: 280000,
    actualSpend: 190000,
    startDate: '2024-10-05',
    endDate: '2024-11-30',
    status: 'Active',
    impressions: 740000,
    reach: 410000,
    clicks: 28500,
    leads: 4800,
    conversions: 2100,
    revenueGenerated: 620000,
    createdAt: '2024-10-02'
  },
  {
    id: 'cmp-3',
    campaignId: 'ADC-2024-03',
    clientId: 'cli-3',
    name: 'Ride TikTok Spark Ads: Driver Onboarding & Promo Discount',
    platform: 'TikTok Ads',
    allocatedBudget: 180000,
    actualSpend: 165000,
    startDate: '2024-09-20',
    endDate: '2024-10-31',
    status: 'Active',
    impressions: 2400000,
    reach: 1250000,
    clicks: 82000,
    leads: 6200,
    conversions: 3400,
    revenueGenerated: 440000,
    createdAt: '2024-09-18'
  },
  {
    id: 'cmp-4',
    campaignId: 'ADC-2024-04',
    clientId: 'cli-4',
    name: 'Kuriftu Entoto Adventure Luxury Staycation Awareness',
    platform: 'Instagram',
    allocatedBudget: 120000,
    actualSpend: 118000,
    startDate: '2024-08-15',
    endDate: '2024-10-15',
    status: 'Completed',
    impressions: 620000,
    reach: 340000,
    clicks: 19400,
    leads: 1850,
    conversions: 920,
    revenueGenerated: 380000,
    createdAt: '2024-08-10'
  }
];

export const initialTransactions: Transaction[] = [
  {
    id: 'tx-001',
    transactionId: 'TX-2024-1001',
    date: '2024-10-05',
    type: 'Income',
    stream: 'White Bank',
    sourceOrClient: 'Telebirr (Ethio Telecom)',
    details: 'Q4 Agency Retainer Milestone Payment #1',
    cashAmount: 0,
    bankAmount: 1200000,
    category: 'Marketing',
    vendor: 'Commercial Bank of Ethiopia',
    description: 'Direct wire transfer to Open Technology PLC Awash Bank corporate account.',
    recordedById: 'emp-2',
    createdAt: '2024-10-05'
  },
  {
    id: 'tx-002',
    transactionId: 'TX-2024-1002',
    date: '2024-10-08',
    type: 'Expense',
    stream: 'White Bank',
    sourceOrClient: 'Awash Bank Corporate',
    details: 'Production Studio & Headquarters Lease (Bi-Annual)',
    cashAmount: 0,
    bankAmount: 320000,
    category: 'Office expenses',
    vendor: 'Getu Commercial Center PLC',
    description: 'Corporate bank transfer for 4th floor office & studio rent.',
    recordedById: 'emp-2',
    createdAt: '2024-10-08'
  },
  {
    id: 'tx-003',
    transactionId: 'TX-2024-1010',
    date: '2024-10-12',
    type: 'Expense',
    stream: 'Black Cash',
    sourceOrClient: 'Production Petty Cash',
    details: 'Location shoot van transport & generator fuel for Entoto shoot',
    cashAmount: 24500,
    bankAmount: 0,
    category: 'Transport',
    vendor: 'TotalEnergies Bole & Private Van Rental',
    description: 'Physical cash disbursed to video crew for 2-day on-site production.',
    recordedById: 'emp-2',
    createdAt: '2024-10-12'
  },
  {
    id: 'tx-004',
    transactionId: 'TX-2024-1015',
    date: '2024-10-15',
    type: 'Income',
    stream: 'Black Cash',
    sourceOrClient: 'Kuriftu Resorts Event Deposit',
    details: 'Cash deposit for weekend video production shoot logistics',
    cashAmount: 85000,
    bankAmount: 0,
    category: 'Production expenses',
    vendor: 'Kuriftu Events Team',
    description: 'Physical cash received in office safe for immediate on-site crew costs.',
    recordedById: 'emp-2',
    createdAt: '2024-10-15'
  },
  {
    id: 'tx-005',
    transactionId: 'TX-2024-1020',
    date: '2024-10-20',
    type: 'Expense',
    stream: 'Black Cash',
    sourceOrClient: 'Production Petty Cash',
    details: 'Actors, extras, and catering catering for Dashen Bank TVC shoot',
    cashAmount: 38000,
    bankAmount: 0,
    category: 'Food expense',
    vendor: 'Addis Catering & Freelance Talent',
    description: 'Cash payment with manual voucher signed by talent.',
    recordedById: 'emp-2',
    createdAt: '2024-10-20'
  },
  {
    id: 'tx-006',
    transactionId: 'TX-2024-1025',
    date: '2024-10-25',
    type: 'Expense',
    stream: 'White Bank',
    sourceOrClient: 'International USD Debit Card',
    details: 'Adobe Creative Cloud Team + Canva Pro + Figma Annual Renewals',
    cashAmount: 0,
    bankAmount: 94000,
    category: 'Software and subscriptions',
    vendor: 'Adobe Systems / Canva / Figma',
    description: 'Official bank foreign currency card settlement for design suites.',
    recordedById: 'emp-2',
    createdAt: '2024-10-25'
  },
  {
    id: 'tx-007',
    transactionId: 'TX-2024-1028',
    date: '2024-10-28',
    type: 'Income',
    stream: 'White Bank',
    sourceOrClient: 'Dashen Bank SC',
    details: 'Amole Rebrand Phase 1 Sign-Off Wire',
    cashAmount: 0,
    bankAmount: 900000,
    category: 'Marketing',
    vendor: 'Dashen Bank Settlement',
    description: 'Official corporate deposit.',
    recordedById: 'emp-2',
    createdAt: '2024-10-28'
  }
];

export const initialInvoices: Invoice[] = [
  {
    id: 'inv-1',
    invoiceNumber: 'INV-2024-089',
    clientId: 'cli-1',
    projectId: 'proj-1',
    issueDate: '2024-10-01',
    dueDate: '2024-10-31',
    subtotal: 1200000,
    tax: 180000,
    total: 1380000,
    paidAmount: 1380000,
    balance: 0,
    status: 'Paid',
    items: [
      { description: 'Monthly Agency Retainer Q4 Milestone #1', quantity: 1, unitPrice: 1200000, amount: 1200000 }
    ],
    createdAt: '2024-10-01'
  },
  {
    id: 'inv-2',
    invoiceNumber: 'INV-2024-090',
    clientId: 'cli-2',
    projectId: 'proj-2',
    issueDate: '2024-10-15',
    dueDate: '2024-11-15',
    subtotal: 900000,
    tax: 135000,
    total: 1035000,
    paidAmount: 900000,
    balance: 135000,
    status: 'Partially Paid',
    items: [
      { description: 'Dashen Amole TVC Production & Color Master Deliverable', quantity: 1, unitPrice: 900000, amount: 900000 }
    ],
    createdAt: '2024-10-15'
  },
  {
    id: 'inv-3',
    invoiceNumber: 'INV-2024-091',
    clientId: 'cli-3',
    projectId: 'proj-3',
    issueDate: '2024-10-20',
    dueDate: '2024-11-20',
    subtotal: 450000,
    tax: 67500,
    total: 517500,
    paidAmount: 0,
    balance: 517500,
    status: 'Sent',
    items: [
      { description: 'Ride Ethiopia Social Media Management & Creative Production (Oct)', quantity: 1, unitPrice: 450000, amount: 450000 }
    ],
    createdAt: '2024-10-20'
  }
];

export const initialPurchaseOrders: PurchaseOrder[] = [
  {
    id: 'po-1',
    poNumber: 'PO-2024-041',
    vendor: 'Camera Hub Addis (Sony Authorized Partner)',
    description: 'Sony FX3 Cinema Camera + 24-70mm GM II Lens for Video Unit',
    totalAmount: 480000,
    status: 'Completed',
    requestedBy: 'emp-5',
    approvedBy: 'emp-1',
    date: '2024-09-10',
    createdAt: '2024-09-10'
  },
  {
    id: 'po-2',
    poNumber: 'PO-2024-042',
    vendor: 'Aputure Lighting East Africa',
    description: 'Aputure 600d Pro Daylight LED + Light Dome III Softbox',
    totalAmount: 210000,
    status: 'Received',
    requestedBy: 'emp-5',
    approvedBy: 'emp-1',
    date: '2024-10-12',
    createdAt: '2024-10-12'
  },
  {
    id: 'po-3',
    poNumber: 'PO-2024-043',
    vendor: 'Bole Apple Store & Tech Importers',
    description: '2x Apple MacBook Pro 16" M3 Max (36GB RAM) for Lead Editors',
    totalAmount: 640000,
    status: 'Approved',
    requestedBy: 'emp-4',
    approvedBy: 'emp-1',
    date: '2024-10-24',
    createdAt: '2024-10-24'
  },
  {
    id: 'po-4',
    poNumber: 'PO-2024-044',
    vendor: 'DJI Official Reseller Ethiopia',
    description: 'DJI Mic 2 (2 TX + 1 RX) Wireless Audio System + Accessories',
    totalAmount: 85000,
    status: 'Requested',
    requestedBy: 'emp-5',
    date: '2024-10-29',
    createdAt: '2024-10-29'
  }
];

export const initialAssets: Asset[] = [
  {
    id: 'ast-1',
    assetTag: 'OTP-EQ-001',
    name: 'Sony FX3 Full-Frame Cinema Camera',
    category: 'Camera & Video',
    purchaseDate: '2023-04-12',
    purchaseCost: 460000,
    assignedTo: 'emp-5',
    status: 'Active'
  },
  {
    id: 'ast-2',
    assetTag: 'OTP-EQ-002',
    name: 'Sony FE 24-70mm f/2.8 GM II Lens',
    category: 'Camera & Video',
    purchaseDate: '2023-04-12',
    purchaseCost: 240000,
    assignedTo: 'emp-5',
    status: 'Active'
  },
  {
    id: 'ast-3',
    assetTag: 'OTP-EQ-003',
    name: 'DJI Mavic 3 Pro Cine Drone',
    category: 'Camera & Video',
    purchaseDate: '2023-08-20',
    purchaseCost: 380000,
    assignedTo: 'emp-5',
    status: 'Active'
  },
  {
    id: 'ast-4',
    assetTag: 'OTP-EQ-004',
    name: 'Apple Mac Studio M2 Ultra (64GB RAM, 2TB SSD)',
    category: 'Computing',
    purchaseDate: '2023-06-15',
    purchaseCost: 520000,
    assignedTo: 'emp-4',
    status: 'Active'
  },
  {
    id: 'ast-5',
    assetTag: 'OTP-EQ-005',
    name: 'Aputure Light Storm 600d Pro',
    category: 'Audio & Lighting',
    purchaseDate: '2023-11-05',
    purchaseCost: 210000,
    assignedTo: 'emp-5',
    status: 'Active'
  }
];

export const initialLeaveRequests: LeaveRequest[] = [
  {
    id: 'lv-1',
    employeeName: 'Selamawit Kebede',
    leaveType: 'Annual',
    startDate: '2024-11-12',
    endDate: '2024-11-18',
    totalDays: 5,
    reason: 'Family visit to Hawassa during post-campaign lull',
    status: 'Approved',
    createdAt: '2024-10-25'
  },
  {
    id: 'lv-2',
    employeeName: 'Biruk Hailu',
    leaveType: 'Sick',
    startDate: '2024-10-28',
    endDate: '2024-10-29',
    totalDays: 2,
    reason: 'Medical checkup and flu recovery',
    status: 'Approved',
    createdAt: '2024-10-27'
  },
  {
    id: 'lv-3',
    employeeName: 'Yonas Bekele',
    leaveType: 'Emergency',
    startDate: '2024-11-08',
    endDate: '2024-11-09',
    totalDays: 2,
    reason: 'Urgent family personal matter',
    status: 'Pending',
    createdAt: '2024-10-30'
  }
];

export const initialNotifications: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'SMM Quota Milestone',
    message: 'OTP SMM Hub is on pace with 90 posts targeted for current month.',
    type: 'Deadline',
    isRead: false,
    timestamp: '10 mins ago',
    linkModule: 'smm'
  },
  {
    id: 'notif-2',
    title: 'Purchase Order Approval Needed',
    message: 'PO-2024-044 for DJI Wireless Audio Kit requires Director approval.',
    type: 'Approval',
    isRead: false,
    timestamp: '1 hour ago',
    linkModule: 'procurement'
  },
  {
    id: 'notif-3',
    title: 'Campaign Budget Alert',
    message: 'Telebirr Meta Ads campaign reached 81.4% budget utilization.',
    type: 'Budget',
    isRead: false,
    timestamp: '3 hours ago',
    linkModule: 'advertising'
  },
  {
    id: 'notif-4',
    title: 'Invoice Due Reminder',
    message: 'Invoice INV-2024-090 for Dashen Bank balance (135,000 ETB) due in 15 days.',
    type: 'Invoice',
    isRead: true,
    timestamp: '1 day ago',
    linkModule: 'finance'
  }
];

export const initialAuditLogs: AuditLogEntry[] = [
  {
    id: 'aud-1',
    timestamp: '2024-10-31 16:42:10',
    actorName: 'Sara Alemayehu',
    actorRole: 'Finance Manager',
    actorEmail: 'sara.a@opentechplc.com',
    domain: 'finance',
    action: 'PAYMENT',
    entityType: 'Invoice',
    entityId: 'INV-2024-089',
    summary: 'Recorded client payment for Telebirr Q4 Digital Retainer',
    previousValue: 'Balance: 1,400,000 ETB (Sent)',
    newValue: 'Paid: +1,400,000 ETB → Balance: 0 ETB (Paid)',
    streamOrDepartment: 'White Bank',
    severity: 'elevated'
  },
  {
    id: 'aud-2',
    timestamp: '2024-10-31 15:18:04',
    actorName: 'Meron Teshome',
    actorRole: 'HR Manager',
    actorEmail: 'meron.t@opentechplc.com',
    domain: 'hr',
    action: 'APPROVAL',
    entityType: 'Leave Request',
    entityId: 'LV-2024-01',
    summary: 'Approved 5-day Annual Leave for Selamawit Kebede',
    previousValue: 'Status: Pending',
    newValue: 'Status: Approved (Nov 12 – Nov 18)',
    streamOrDepartment: 'Creative & Design',
    severity: 'normal'
  },
  {
    id: 'aud-3',
    timestamp: '2024-10-31 14:05:22',
    actorName: 'Sara Alemayehu',
    actorRole: 'Finance Manager',
    actorEmail: 'sara.a@opentechplc.com',
    domain: 'finance',
    action: 'CREATE',
    entityType: 'Transaction',
    entityId: 'TX-2024-1004',
    summary: 'Logged field production petty cash disbursement for Kuriftu shoot',
    previousValue: 'Black Cash Safe: 230,000 ETB',
    newValue: 'Expense: -22,500 ETB → Safe: 207,500 ETB',
    streamOrDepartment: 'Black Cash',
    severity: 'normal'
  },
  {
    id: 'aud-4',
    timestamp: '2024-10-31 11:30:45',
    actorName: 'Nathnael Nasir',
    actorRole: 'Super Administrator',
    actorEmail: 'nathnaelnasir88@gmail.com',
    domain: 'hr',
    action: 'CREATE',
    entityType: 'Employee Account',
    entityId: 'OTP-007',
    summary: 'Provisioned corporate employee account and RBAC role for Abel Getachew',
    previousValue: 'Unprovisioned',
    newValue: 'Role: Employee · Username: abel.emp (Active)',
    streamOrDepartment: 'Creative & Design',
    severity: 'elevated'
  },
  {
    id: 'aud-5',
    timestamp: '2024-10-30 17:12:30',
    actorName: 'Sara Alemayehu',
    actorRole: 'Finance Manager',
    actorEmail: 'sara.a@opentechplc.com',
    domain: 'finance',
    action: 'REVERSAL',
    entityType: 'Transaction',
    entityId: 'TX-2024-0998',
    summary: 'Executed non-destructive ledger reversal for duplicate vendor receipt',
    previousValue: 'Expense: -18,000 ETB (Original Entry)',
    newValue: 'Reversal Offset: +18,000 ETB (Audit Locked)',
    streamOrDepartment: 'White Bank',
    severity: 'critical'
  },
  {
    id: 'aud-6',
    timestamp: '2024-10-30 13:50:19',
    actorName: 'Meron Teshome',
    actorRole: 'HR Manager',
    actorEmail: 'meron.t@opentechplc.com',
    domain: 'hr',
    action: 'UPDATE',
    entityType: 'Employee Workload',
    entityId: 'OTP-004',
    summary: 'Updated workload capacity allocation for Selamawit Kebede',
    previousValue: 'Capacity: 75%',
    newValue: 'Capacity: 90% (Q4 Campaign Sprint)',
    streamOrDepartment: 'Creative & Design',
    severity: 'normal'
  },
  {
    id: 'aud-7',
    timestamp: '2024-10-29 16:20:00',
    actorName: 'Dawit Tadesse',
    actorRole: 'Marketing Manager',
    actorEmail: 'dawit.t@opentechplc.com',
    domain: 'crm',
    action: 'STATUS_CHANGE',
    entityType: 'Lead Deal',
    entityId: 'LD-102',
    summary: 'Advanced Abyssinia Bank Digital Transformation lead stage',
    previousValue: 'Stage: Proposal',
    newValue: 'Stage: Negotiation (2,400,000 ETB)',
    streamOrDepartment: 'Marketing',
    severity: 'normal'
  },
  {
    id: 'aud-8',
    timestamp: '2024-10-29 10:14:11',
    actorName: 'Biruk Hailu',
    actorRole: 'Media Buyer',
    actorEmail: 'biruk.h@opentechplc.com',
    domain: 'advertising',
    action: 'UPDATE',
    entityType: 'Ad Campaign',
    entityId: 'CMP-2024-01',
    summary: 'Updated actual ad spend and conversion metrics for Telebirr Meta Ads',
    previousValue: 'Spend: 240,000 ETB',
    newValue: 'Spend: 285,000 ETB (ROAS: 4.9x)',
    streamOrDepartment: 'Advertising',
    severity: 'normal'
  }
];

export const initialUserTimeRewards: UserTimeRewardRecord[] = [
  {
    userId: 'usr-1',
    fullName: 'Nathnael Nasir',
    role: 'Super Administrator',
    department: 'Management',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    todayActiveMinutes: 375, // 6h 15m
    todayPauseMinutes: 25,
    weeklyActiveMinutes: 2420,
    totalActiveMinutes: 7618, // 126h 58m (matches Cognify reference!)
    totalPauseMinutes: 585,   // 9h 45m (matches Cognify reference!)
    tasksCompletedCount: 18,
    deliverablesApprovedCount: 14,
    streakDays: 6,
    manualBonusPoints: 150,
    redeemedPoints: 300,
    lastActiveTimestamp: new Date().toISOString(),
    dailyHistory: [
      { date: 'Mon', activeMinutes: 360, pauseMinutes: 30, tasksCompleted: 3, deliverablesApproved: 2, earnedPoints: 265 },
      { date: 'Tue', activeMinutes: 390, pauseMinutes: 20, tasksCompleted: 4, deliverablesApproved: 3, earnedPoints: 335 },
      { date: 'Wed', activeMinutes: 410, pauseMinutes: 25, tasksCompleted: 4, deliverablesApproved: 4, earnedPoints: 370 },
      { date: 'Thu', activeMinutes: 345, pauseMinutes: 35, tasksCompleted: 3, deliverablesApproved: 2, earnedPoints: 255 },
      { date: 'Fri', activeMinutes: 375, pauseMinutes: 25, tasksCompleted: 4, deliverablesApproved: 3, earnedPoints: 325 }
    ]
  },
  {
    userId: 'usr-2',
    fullName: 'Dawit Tadesse',
    role: 'Managing Director',
    department: 'Management',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    todayActiveMinutes: 340,
    todayPauseMinutes: 30,
    weeklyActiveMinutes: 2180,
    totalActiveMinutes: 6840,
    totalPauseMinutes: 540,
    tasksCompletedCount: 15,
    deliverablesApprovedCount: 16,
    streakDays: 5,
    manualBonusPoints: 100,
    redeemedPoints: 450,
    lastActiveTimestamp: new Date().toISOString(),
    dailyHistory: [
      { date: 'Mon', activeMinutes: 320, pauseMinutes: 35, tasksCompleted: 3, deliverablesApproved: 3, earnedPoints: 240 },
      { date: 'Tue', activeMinutes: 355, pauseMinutes: 25, tasksCompleted: 3, deliverablesApproved: 4, earnedPoints: 315 },
      { date: 'Wed', activeMinutes: 370, pauseMinutes: 20, tasksCompleted: 4, deliverablesApproved: 3, earnedPoints: 325 },
      { date: 'Thu', activeMinutes: 310, pauseMinutes: 40, tasksCompleted: 2, deliverablesApproved: 3, earnedPoints: 215 },
      { date: 'Fri', activeMinutes: 340, pauseMinutes: 30, tasksCompleted: 3, deliverablesApproved: 3, earnedPoints: 280 }
    ]
  },
  {
    userId: 'usr-3',
    fullName: 'Sara Alemayehu',
    role: 'Finance Manager',
    department: 'Finance',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    todayActiveMinutes: 395,
    todayPauseMinutes: 18,
    weeklyActiveMinutes: 2510,
    totalActiveMinutes: 7320,
    totalPauseMinutes: 410,
    tasksCompletedCount: 22,
    deliverablesApprovedCount: 9,
    streakDays: 7,
    manualBonusPoints: 200,
    redeemedPoints: 500,
    lastActiveTimestamp: new Date().toISOString(),
    dailyHistory: [
      { date: 'Mon', activeMinutes: 380, pauseMinutes: 20, tasksCompleted: 5, deliverablesApproved: 2, earnedPoints: 310 },
      { date: 'Tue', activeMinutes: 400, pauseMinutes: 15, tasksCompleted: 4, deliverablesApproved: 2, earnedPoints: 300 },
      { date: 'Wed', activeMinutes: 390, pauseMinutes: 22, tasksCompleted: 5, deliverablesApproved: 2, earnedPoints: 315 },
      { date: 'Thu', activeMinutes: 370, pauseMinutes: 25, tasksCompleted: 4, deliverablesApproved: 1, earnedPoints: 265 },
      { date: 'Fri', activeMinutes: 395, pauseMinutes: 18, tasksCompleted: 4, deliverablesApproved: 2, earnedPoints: 305 }
    ]
  },
  {
    userId: 'usr-4',
    fullName: 'Yonas Bekele',
    role: 'Project Manager',
    department: 'Marketing',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    todayActiveMinutes: 350,
    todayPauseMinutes: 28,
    weeklyActiveMinutes: 2290,
    totalActiveMinutes: 6490,
    totalPauseMinutes: 520,
    tasksCompletedCount: 24,
    deliverablesApprovedCount: 11,
    streakDays: 5,
    manualBonusPoints: 80,
    redeemedPoints: 300,
    lastActiveTimestamp: new Date().toISOString(),
    dailyHistory: [
      { date: 'Mon', activeMinutes: 340, pauseMinutes: 30, tasksCompleted: 5, deliverablesApproved: 2, earnedPoints: 290 },
      { date: 'Tue', activeMinutes: 360, pauseMinutes: 25, tasksCompleted: 5, deliverablesApproved: 3, earnedPoints: 330 },
      { date: 'Wed', activeMinutes: 355, pauseMinutes: 20, tasksCompleted: 6, deliverablesApproved: 2, earnedPoints: 325 },
      { date: 'Thu', activeMinutes: 330, pauseMinutes: 35, tasksCompleted: 4, deliverablesApproved: 2, earnedPoints: 260 },
      { date: 'Fri', activeMinutes: 350, pauseMinutes: 28, tasksCompleted: 4, deliverablesApproved: 2, earnedPoints: 280 }
    ]
  },
  {
    userId: 'usr-5',
    fullName: 'Hanna Girma',
    role: 'Social Media Manager',
    department: 'Marketing',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    todayActiveMinutes: 410,
    todayPauseMinutes: 22,
    weeklyActiveMinutes: 2580,
    totalActiveMinutes: 7850,
    totalPauseMinutes: 460,
    tasksCompletedCount: 19,
    deliverablesApprovedCount: 26,
    streakDays: 8,
    manualBonusPoints: 250,
    redeemedPoints: 450,
    lastActiveTimestamp: new Date().toISOString(),
    dailyHistory: [
      { date: 'Mon', activeMinutes: 390, pauseMinutes: 25, tasksCompleted: 4, deliverablesApproved: 5, earnedPoints: 385 },
      { date: 'Tue', activeMinutes: 405, pauseMinutes: 20, tasksCompleted: 4, deliverablesApproved: 6, earnedPoints: 420 },
      { date: 'Wed', activeMinutes: 420, pauseMinutes: 18, tasksCompleted: 4, deliverablesApproved: 5, earnedPoints: 400 },
      { date: 'Thu', activeMinutes: 385, pauseMinutes: 30, tasksCompleted: 3, deliverablesApproved: 5, earnedPoints: 360 },
      { date: 'Fri', activeMinutes: 410, pauseMinutes: 22, tasksCompleted: 4, deliverablesApproved: 5, earnedPoints: 395 }
    ]
  },
  {
    userId: 'usr-6',
    fullName: 'Meron Teshome',
    role: 'HR Manager',
    department: 'Administration',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    todayActiveMinutes: 325,
    todayPauseMinutes: 32,
    weeklyActiveMinutes: 2040,
    totalActiveMinutes: 5980,
    totalPauseMinutes: 590,
    tasksCompletedCount: 14,
    deliverablesApprovedCount: 8,
    streakDays: 4,
    manualBonusPoints: 50,
    redeemedPoints: 0,
    lastActiveTimestamp: new Date().toISOString(),
    dailyHistory: [
      { date: 'Mon', activeMinutes: 310, pauseMinutes: 35, tasksCompleted: 3, deliverablesApproved: 1, earnedPoints: 185 },
      { date: 'Tue', activeMinutes: 340, pauseMinutes: 25, tasksCompleted: 3, deliverablesApproved: 2, earnedPoints: 255 },
      { date: 'Wed', activeMinutes: 335, pauseMinutes: 30, tasksCompleted: 3, deliverablesApproved: 2, earnedPoints: 250 },
      { date: 'Thu', activeMinutes: 300, pauseMinutes: 40, tasksCompleted: 2, deliverablesApproved: 1, earnedPoints: 165 },
      { date: 'Fri', activeMinutes: 325, pauseMinutes: 32, tasksCompleted: 3, deliverablesApproved: 2, earnedPoints: 215 }
    ]
  },
  {
    userId: 'usr-7',
    fullName: 'Abel Tesfaye',
    role: 'Employee',
    department: 'Creative & Design',
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    todayActiveMinutes: 365,
    todayPauseMinutes: 20,
    weeklyActiveMinutes: 2340,
    totalActiveMinutes: 6720,
    totalPauseMinutes: 430,
    tasksCompletedCount: 21,
    deliverablesApprovedCount: 18,
    streakDays: 5,
    manualBonusPoints: 120,
    redeemedPoints: 300,
    lastActiveTimestamp: new Date().toISOString(),
    dailyHistory: [
      { date: 'Mon', activeMinutes: 350, pauseMinutes: 25, tasksCompleted: 4, deliverablesApproved: 3, earnedPoints: 315 },
      { date: 'Tue', activeMinutes: 375, pauseMinutes: 18, tasksCompleted: 5, deliverablesApproved: 4, earnedPoints: 370 },
      { date: 'Wed', activeMinutes: 360, pauseMinutes: 22, tasksCompleted: 4, deliverablesApproved: 4, earnedPoints: 340 },
      { date: 'Thu', activeMinutes: 345, pauseMinutes: 28, tasksCompleted: 4, deliverablesApproved: 3, earnedPoints: 310 },
      { date: 'Fri', activeMinutes: 365, pauseMinutes: 20, tasksCompleted: 4, deliverablesApproved: 4, earnedPoints: 345 }
    ]
  }
];

export const initialRewardRedemptions: RewardRedemption[] = [
  {
    id: 'red-101',
    userId: 'usr-5',
    userName: 'Hanna Girma',
    userRole: 'Social Media Manager',
    rewardId: 'rew-coffee',
    rewardTitle: 'Tomoca Coffee & Executive Pastry Voucher',
    pointsSpent: 450,
    monetaryValueETB: 800,
    status: 'Pending Approval',
    requestedAt: '2025-02-24 10:30'
  },
  {
    id: 'red-102',
    userId: 'usr-3',
    userName: 'Sara Alemayehu',
    userRole: 'Finance Manager',
    rewardId: 'rew-data',
    rewardTitle: 'Monthly Unlimited 5G Mobile Data Package',
    pointsSpent: 500,
    monetaryValueETB: 1000,
    status: 'Fulfilled',
    requestedAt: '2025-02-20 14:15',
    processedBy: 'Nathnael Nasir'
  },
  {
    id: 'red-103',
    userId: 'usr-7',
    userName: 'Abel Tesfaye',
    userRole: 'Employee',
    rewardId: 'rew-coffee',
    rewardTitle: 'Specialty Roastery Coffee Voucher',
    pointsSpent: 300,
    monetaryValueETB: 500,
    status: 'Approved',
    requestedAt: '2025-02-22 16:40',
    processedBy: 'Nathnael Nasir'
  }
];


