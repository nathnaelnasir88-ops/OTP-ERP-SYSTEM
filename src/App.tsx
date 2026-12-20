/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ERPProvider, useERP } from './context/ERPContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopNavbar } from './components/layout/TopNavbar';
import { AuthScreen } from './components/auth/AuthScreen';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ExecutiveDashboard } from './components/modules/ExecutiveDashboard';
import { CRMSalesModule } from './components/modules/CRMSalesModule';
import { ProjectsModule } from './components/modules/ProjectsModule';
import { SMMModule } from './components/modules/SMMModule';
import { AdvertisingModule } from './components/modules/AdvertisingModule';
import { FinanceModule } from './components/modules/FinanceModule';
import { HRModule } from './components/modules/HRModule';
import { ProcurementModule } from './components/modules/ProcurementModule';
import { ReportsModule } from './components/modules/ReportsModule';
import { SettingsModule } from './components/modules/SettingsModule';
import { ChatModule } from './components/modules/ChatModule';
import { ScreenTimeModal } from './components/common/ScreenTimeModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';

const SIDEBAR_COLLAPSE_KEY = 'OTP_ERP_SIDEBAR_COLLAPSED';

const MainContent: React.FC = () => {
  const { currentModule } = useERP();
  const { userProfile, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSE_KEY, String(sidebarCollapsed));
    } catch {
      // ignore storage errors
    }
  }, [sidebarCollapsed]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#e4e7ec] flex flex-col items-center justify-center p-4 text-[#1d1d1f]">
        <div className="w-14 h-14 rounded-2xl overflow-hidden bg-black flex items-center justify-center mb-4 shadow-xl border border-black/20 animate-pulse">
          <img
            src="/assets/aistudio/2025-07-24_12.34.50_1f1aaac7.jpg"
            alt="OTP Logo"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="text-sm font-medium text-slate-600">
          Authenticating Open Technology PLC session...
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return <AuthScreen />;
  }

  return (
    <div
      data-era="cognify-bento"
      className="min-h-screen erp-app-container bg-[#f3f4f6] font-sans antialiased flex transition-colors duration-300 print:bg-white"
    >
      {/* Persistent Collapsible Desktop Left Sidebar + Mobile Drawer */}
      <Sidebar
        isOpen={sidebarOpen}
        isCollapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      {/* Right Main Application Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-[#f5f6f8] print:bg-white">
        <TopNavbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 w-full max-w-[1440px] mx-auto min-w-0 print:p-0 print:max-w-none">
          <ProtectedRoute module={currentModule}>
            {currentModule === 'dashboard' && <ExecutiveDashboard />}
            {currentModule === 'messages' && <ChatModule />}
            {currentModule === 'crm' && <CRMSalesModule />}
            {currentModule === 'projects' && <ProjectsModule />}
            {currentModule === 'smm' && <SMMModule />}
            {currentModule === 'advertising' && <AdvertisingModule />}
            {currentModule === 'finance' && <FinanceModule />}
            {currentModule === 'hr' && <HRModule />}
            {currentModule === 'procurement' && <ProcurementModule />}
            {currentModule === 'reports' && <ReportsModule />}
            {currentModule === 'settings' && <SettingsModule />}
          </ProtectedRoute>
        </main>
      </div>

      {/* Global ERP Screen Time Modal */}
      <ScreenTimeModal />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ERPProvider>
          <MainContent />
        </ERPProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
