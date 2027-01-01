'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { AppProvider, useApp } from '@/lib/context';
import { Sidebar, MobileSidebarTrigger, TabType } from '@/components/Sidebar';
import { Loader2 } from 'lucide-react';

// Perf: tiap tab dimuat lazy (chunk terpisah) hanya saat tab dibuka.
// First Load hanya berisi shell + sidebar + konteks, bukan semua halaman.
function TabLoading() {
  return (
    <div className="flex-1 flex items-center justify-center py-16">
      <Loader2 size={28} className="animate-spin text-cyan-600" />
    </div>
  );
}

const DashboardView = dynamic(
  () => import('@/components/DashboardView').then((m) => m.DashboardView),
  { loading: () => <TabLoading /> }
);
const CashierPOS = dynamic(
  () => import('@/components/CashierPOS').then((m) => m.CashierPOS),
  { loading: () => <TabLoading /> }
);
const OrdersManager = dynamic(
  () => import('@/components/OrdersManager').then((m) => m.OrdersManager),
  { loading: () => <TabLoading /> }
);
const PricelistEditor = dynamic(
  () => import('@/components/PricelistEditor').then((m) => m.PricelistEditor),
  { loading: () => <TabLoading /> }
);
const InventoryManager = dynamic(
  () => import('@/components/InventoryManager').then((m) => m.InventoryManager),
  { loading: () => <TabLoading /> }
);
const EmployeeManager = dynamic(
  () => import('@/components/EmployeeManager').then((m) => m.EmployeeManager),
  { loading: () => <TabLoading /> }
);
const FinancialReports = dynamic(
  () => import('@/components/FinancialReports').then((m) => m.FinancialReports),
  { loading: () => <TabLoading /> }
);
const LoginPage = dynamic(
  () => import('@/components/LoginPage').then((m) => m.LoginPage),
  { loading: () => <TabLoading /> }
);

const SIDEBAR_COLLAPSED_KEY = 'rs_laundry_sidebar_collapsed';

function MainApp() {
  const { isAuthenticated, authLoading } = useApp();
  // Standar tab awal setelah login adalah Dashboard
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      if (saved === 'true') {
        setIsCollapsed(true);
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, []);

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // Abaikan jika localStorage tidak tersedia
      }
      return next;
    });
  };

  // 1. Tampilkan layar pemuatan saat memeriksa sesi Supabase Auth
  if (authLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-950 text-white select-none">
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-xl shadow-cyan-500/25 text-white font-black text-2xl animate-pulse">
            RS
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mt-2">
            <Loader2 size={16} className="animate-spin text-cyan-400" />
            <span>Memeriksa sesi login RS Laundry...</span>
          </div>
        </div>
      </div>
    );
  }

  // 2. Jika belum login, batasi akses dan tampilkan halaman Login
  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={() => setCurrentTab('dashboard')} />;
  }

  // 3. Jika sudah terautentikasi, tampilkan antarmuka internal sistem
  return (
    <div className="flex h-dvh w-full overflow-hidden bg-white font-sans">
      {/* Navigation Sidebar */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        isCollapsed={isCollapsed}
        onToggleCollapse={handleToggleCollapse}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden transition-all duration-300">
        {/* Top bar khusus mobile untuk membuka drawer sidebar */}
        <header className="md:hidden sticky top-0 z-30 flex items-center gap-3 h-14 px-4 bg-white border-b border-slate-200 shrink-0">
          <MobileSidebarTrigger onClick={() => setIsMobileOpen(true)} />
          <span className="font-black text-slate-900 text-sm tracking-tight">RS LAUNDRY</span>
        </header>

        <main className="flex-1 min-w-0 flex flex-col overflow-y-auto">
          {currentTab === 'dashboard' && <DashboardView setCurrentTab={setCurrentTab} />}
          {currentTab === 'cashier' && <CashierPOS />}
          {currentTab === 'orders' && <OrdersManager />}
          {currentTab === 'pricelist' && <PricelistEditor />}
          {currentTab === 'inventory' && <InventoryManager />}
          {currentTab === 'employees' && <EmployeeManager />}
          {currentTab === 'reports' && <FinancialReports />}
        </main>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <AppProvider>
      <MainApp />
    </AppProvider>
  );
}
