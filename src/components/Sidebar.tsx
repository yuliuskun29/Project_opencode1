import React from 'react';
import {
  LayoutDashboard,
  Receipt,
  Layers,
  Tag,
  Users,
  Boxes,
  BarChart3,
  Sparkles,
  Database,
  CheckCircle2,
  HardDrive,
  RotateCcw,
  Save,
  LogOut,
  User as UserIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from 'lucide-react';
import { useApp } from '@/lib/context';

export type TabType =
  | 'dashboard'
  | 'cashier'
  | 'orders'
  | 'pricelist'
  | 'inventory'
  | 'employees'
  | 'reports';

interface SidebarProps {
  currentTab: TabType;
  setCurrentTab: (tab: TabType) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) => {
  const { usingSupabase, storageStatus, forceSaveLocalStorage, resetAllToDefault, user, logout } = useApp();

  const navItems: { id: TabType; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: 'Dashboard Utama', icon: <LayoutDashboard size={20} /> },
    { id: 'cashier', label: 'Kasir & Transaksi Baru', icon: <Receipt size={20} />, badge: 'POS' },
    { id: 'orders', label: 'Daftar Pesanan & Status', icon: <Layers size={20} /> },
    { id: 'pricelist', label: 'Daftar Harga & Layanan', icon: <Tag size={20} /> },
    { id: 'inventory', label: 'Bahan Laundry & Lainnya', icon: <Boxes size={20} /> },
    { id: 'employees', label: 'Karyawan & Gaji', icon: <Users size={20} /> },
    { id: 'reports', label: 'Laporan Keuangan', icon: <BarChart3 size={20} /> },
  ];

  const formatTimeAgo = (date: Date | null) => {
    if (!date) return 'Belum tersimpan';
    return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const handleSelectTab = (tab: TabType) => {
    setCurrentTab(tab);
    onCloseMobile();
  };

  return (
    <>
      {/* Backdrop Overlay untuk Mobile */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-[1px] md:hidden transition-opacity duration-300"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 bg-slate-900 text-slate-200 flex flex-col border-r border-slate-800 shadow-xl shrink-0 select-none',
          'transition-all duration-300 ease-in-out',
          'md:static md:z-auto md:translate-x-0',
          isMobileOpen ? 'translate-x-0 w-64' : '-translate-x-full w-64',
          isCollapsed ? 'md:w-20' : 'md:w-64',
        ].join(' ')}
      >
        {/* Brand Header + Toggle Button */}
        <div className="p-3.5 border-b border-slate-800 flex flex-col gap-2">
          <div className={`flex items-center ${isCollapsed ? 'md:justify-center' : 'justify-between'} gap-2`}>
            <div className={`flex items-center gap-2.5 min-w-0 ${isCollapsed ? 'md:hidden' : ''}`}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 text-white font-black tracking-wider text-lg shrink-0">
                RS
              </div>
              <div className="overflow-hidden">
                <h1 className="font-black text-white text-base leading-tight tracking-tight flex items-center gap-1.5">
                  RS LAUNDRY
                  <Sparkles size={14} className="text-cyan-400 shrink-0" />
                </h1>
                <p className="text-[11px] text-cyan-400 font-semibold truncate">Premium Laundry Care</p>
              </div>
            </div>

            {/* Tombol Collapse / Expand di Desktop */}
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isCollapsed ? 'Perlebar sidebar' : 'Ciutkan sidebar ke mode ikon'}
              aria-label={isCollapsed ? 'Perlebar sidebar' : 'Ciutkan sidebar ke mode ikon'}
              className="hidden md:flex items-center justify-center w-9 h-9 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/80 transition-colors shrink-0"
            >
              {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>

            {/* Tombol Tutup Drawer di Mobile */}
            <button
              type="button"
              onClick={onCloseMobile}
              title="Tutup menu"
              aria-label="Tutup menu"
              className="flex md:hidden items-center justify-center w-9 h-9 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/80 transition-colors shrink-0"
            >
              <X size={18} />
            </button>
          </div>

          {/* Info Alamat Toko (disembunyikan saat mode mini di desktop) */}
          {!isCollapsed && (
            <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-2 text-[10px] text-slate-400 flex items-start gap-1.5">
              <span className="text-cyan-400 text-xs shrink-0">📍</span>
              <p className="leading-relaxed">
                Semangat Dalam, Handil Bakti, Kab Barito Kuala, 70582
              </p>
            </div>
          )}
        </div>

        {/* Nav List */}
        <nav className="p-2.5 flex-1 space-y-1 overflow-y-auto">
          {!isCollapsed && (
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-3 py-2">
              Menu Operasional
            </div>
          )}
          {navItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                title={isCollapsed ? item.label : undefined}
                className={[
                  'w-full flex items-center rounded-xl text-sm font-medium transition-all duration-150',
                  isCollapsed ? 'md:justify-center md:px-2 py-2.5' : 'justify-between px-3.5 py-2.5',
                  isActive
                    ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white',
                ].join(' ')}
              >
                <div className={`flex items-center ${isCollapsed ? 'md:justify-center' : 'gap-3'} min-w-0`}>
                  <span className={isActive ? 'text-white shrink-0' : 'text-slate-400 shrink-0'}>
                    {item.icon}
                  </span>
                  <span className={isCollapsed ? 'md:hidden truncate' : 'truncate'}>{item.label}</span>
                </div>
                {item.badge && !isCollapsed && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}


        </nav>

        {/* REALTIME STORAGE STATUS & QUICK SYNC ACTION (disembunyikan) */}
        {false && (
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/60 space-y-2">
          {!isCollapsed ? (
            <>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-slate-300 font-bold">
                  <HardDrive size={14} className="text-cyan-400" />
                  <span>Local Storage</span>
                </div>

                <div className="flex items-center gap-1 text-[11px]">
                  {storageStatus.isSaving ? (
                    <span className="flex items-center gap-1 text-cyan-400 animate-pulse font-semibold">
                      <Save size={12} className="animate-spin" /> Menyimpan...
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                      <CheckCircle2 size={12} /> Realtime Auto-Save
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-400 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                <span>
                  Terakhir: <strong className="text-slate-300">{formatTimeAgo(storageStatus.lastSavedAt)}</strong>
                </span>
                <span>{storageStatus.totalSavedRecords} item tersimpan</span>
              </div>

              <div className="flex gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={forceSaveLocalStorage}
                  title="Paksa simpan data ke LocalStorage sekarang"
                  className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                >
                  <Save size={11} /> Simpan Sekarang
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Kembalikan semua data ke pengaturan bawaan awal? Data pesanan baru di browser ini akan direset.')) {
                      resetAllToDefault();
                    }
                  }}
                  title="Reset ke data awal"
                  className="p-1.5 bg-slate-800 hover:bg-red-900/60 hover:text-red-300 text-slate-400 rounded-lg text-[10px] transition-colors"
                >
                  <RotateCcw size={13} />
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={forceSaveLocalStorage}
                title="Simpan Sekarang (Realtime Auto-Save)"
                className="p-2 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded-lg transition-colors"
              >
                <Save size={16} />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirm('Kembalikan semua data ke pengaturan bawaan awal? Data pesanan baru di browser ini akan direset.')) {
                    resetAllToDefault();
                  }
                }}
                title="Reset ke data awal"
                className="p-2 bg-slate-800 hover:bg-red-900/60 hover:text-red-300 text-slate-400 rounded-lg transition-colors"
              >
                <RotateCcw size={15} />
              </button>
            </div>
          )}
        </div>
        )}

        {/* User Profile & Tombol Logout */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/70 space-y-2">
          <button
            type="button"
            onClick={() => {
              if (confirm('Apakah Anda yakin ingin keluar (logout) dari sistem RS Laundry?')) {
                logout();
              }
            }}
            title={isCollapsed ? 'Keluar / Logout' : undefined}
            className={[
              'w-full flex items-center rounded-xl font-semibold transition-all duration-150 active:scale-[0.98]',
              'text-xs py-2.5 shadow-sm',
              isCollapsed ? 'md:justify-center md:px-2' : 'gap-2.5 px-3',
              'text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 hover:text-rose-300 border border-rose-500/20',
            ].join(' ')}
          >
            <LogOut size={16} className="shrink-0" />
            <span className={isCollapsed ? 'md:hidden truncate' : 'truncate'}>
              Keluar / Logout
            </span>
          </button>

          <div
            className={`flex items-center ${
              isCollapsed ? 'md:justify-center' : 'justify-between'
            } gap-2 bg-slate-900/90 p-2 rounded-xl border border-slate-800`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-sm">
                {user?.email ? user.email.charAt(0).toUpperCase() : <UserIcon size={14} />}
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-white truncate" title={user?.email || 'Pengguna'}>
                    {user?.email || 'Petugas RS Laundry'}
                  </p>
                  <p className="text-[9px] text-cyan-400 font-medium truncate">
                    {String(
                      user?.user_metadata?.role || user?.app_metadata?.role || user?.role || ''
                    ).toUpperCase() === 'ADMIN'
                      ? 'ADMIN ONLY'
                      : 'KASIR'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Database Connection Status Bar */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/90">
          <div className={`flex items-center ${isCollapsed ? 'md:justify-center' : 'gap-2'} text-xs`}>
            <Database size={14} className={usingSupabase ? 'text-emerald-400 shrink-0' : 'text-blue-400 shrink-0'} />
            {!isCollapsed && (
              <>
                <span className="font-semibold text-slate-300 text-[11px]">Database:</span>
                {usingSupabase ? (
                  <span className="text-emerald-400 flex items-center gap-1 font-bold text-[11px]">
                    <CheckCircle2 size={11} /> Supabase Cloud
                  </span>
                ) : (
                  <span className="text-blue-400 flex items-center gap-1 font-bold text-[11px]">
                    <CheckCircle2 size={11} /> Browser LocalStorage
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export const MobileSidebarTrigger: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Buka menu navigasi"
    className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-900 text-white hover:bg-slate-800 shadow-sm transition-colors"
  >
    <Menu size={20} />
  </button>
);
