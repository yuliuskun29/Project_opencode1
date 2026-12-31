'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/context';
import { Employee, EmployeeRole } from '@/types';
import { formatRupiah } from '@/lib/utils';
import { 
  Users, 
  Plus, 
  Edit3, 
  Trash2, 
  Phone, 
  CheckCircle, 
  XCircle,
  Briefcase,
  X
} from 'lucide-react';

export const EmployeeManager: React.FC = () => {
  const { employees, addEmployee, updateEmployee, deleteEmployee, user } = useApp();
  const isAdmin =
    String(
      user?.user_metadata?.role || user?.app_metadata?.role || user?.role || ''
    ).toUpperCase() === 'ADMIN';

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmpId, setEditingEmpId] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [role, setRole] = useState<EmployeeRole>('KASIR');
  const [salary, setSalary] = useState<number | ''>('');
  const [phone, setPhone] = useState('');
  const [isActive, setIsActive] = useState(true);

  const roleLabels: Record<EmployeeRole, { title: string; color: string }> = {
    KASIR: { title: 'Kasir & Front Office', color: 'bg-blue-100 text-blue-800' },
    OPERATOR_CUCI: { title: 'Operator Cuci Mesin', color: 'bg-cyan-100 text-cyan-800' },
    OPERATOR_SETRIKA: { title: 'Operator Setrika Lipat', color: 'bg-purple-100 text-purple-800' },
  };

  const handleOpenAdd = () => {
    setEditingEmpId(null);
    setName('');
    setRole('KASIR');
    setSalary('');
    setPhone('');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (emp: Employee) => {
    setEditingEmpId(emp.id);
    setName(emp.name);
    setRole(emp.role);
    setSalary(emp.salary);
    setPhone(emp.phone || '');
    setIsActive(emp.is_active);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingEmpId) {
      await updateEmployee(editingEmpId, {
        name,
        role,
        salary: Number(salary || 0),
        phone,
        is_active: isActive,
      });
    } else {
      await addEmployee({
        name,
        role,
        salary: Number(salary || 0),
        phone,
        is_active: isActive,
      });
    }

    setIsModalOpen(false);
  };

  const totalActiveSalaries = employees
    .filter(e => e.is_active)
    .reduce((sum, e) => sum + e.salary, 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="text-blue-600" size={28} />
            Kategori Karyawan, Peran & Gaji
          </h2>
          <p className="text-sm text-slate-500">
            Kelola rincian nama karyawan, penetapan role (Kasir, Operator Cuci Mesin, Operator Setrika Lipat), nominal gaji, dan status aktif/non-aktif.
          </p>
        </div>

        {isAdmin ? (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all active:scale-[0.98]"
          >
            <Plus size={16} /> Tambah Karyawan Baru
          </button>
        ) : (
          <span className="px-4 py-2.5 bg-slate-100 text-slate-400 rounded-xl text-xs font-bold select-none">
            *******
          </span>
        )}
      </div>

      {/* Rangkuman Stat Karyawan */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Users size={24} />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase">Total Karyawan</span>
            <p className="text-xl font-black text-slate-900">{employees.length} Orang</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle size={24} />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase">Karyawan Aktif</span>
            <p className="text-xl font-black text-emerald-700">
              {employees.filter(e => e.is_active).length} Orang
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Briefcase size={24} />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase">Estimasi Beban Gaji Bulanan</span>
            <p className="text-xl font-black text-slate-900">
              {isAdmin ? formatRupiah(totalActiveSalaries) : '*******'}
            </p>
          </div>
        </div>
      </div>

      {/* Tabel Karyawan */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Nama Karyawan</th>
                <th className="py-3 px-4">Role / Posisi</th>
                <th className="py-3 px-4">Kontak / No. HP</th>
                <th className="py-3 px-4">Gaji Pokok / Bulan</th>
                <th className="py-3 px-4">Status Kerja</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Belum ada data karyawan.
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block text-sm">{emp.name}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${roleLabels[emp.role]?.color || 'bg-slate-100'}`}>
                        {roleLabels[emp.role]?.title || emp.role}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-slate-600 flex items-center gap-1 font-mono">
                        <Phone size={12} className="text-slate-400" />
                        {isAdmin ? emp.phone || '-' : '*******'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900 text-sm">
                      {isAdmin ? formatRupiah(emp.salary) : '**********'}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        disabled={!isAdmin}
                        onClick={() => isAdmin && updateEmployee(emp.id, { is_active: !emp.is_active })}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                          isAdmin ? 'cursor-pointer' : 'cursor-not-allowed opacity-80'
                        } ${
                          emp.is_active
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-red-100 text-red-800 hover:bg-red-200'
                        }`}
                      >
                        {emp.is_active ? <CheckCircle size={12} /> : <XCircle size={12} />}
                        {emp.is_active ? 'Masih Aktif' : 'Non-Aktif'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {isAdmin ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(emp)}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Hapus karyawan ${emp.name}?`)) {
                                deleteEmployee(emp.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">Hanya Admin</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah/Edit Karyawan */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editingEmpId ? 'Edit Data Karyawan' : 'Tambah Karyawan Baru'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap Karyawan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Siti Rahmawati"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Peran / Role Karyawan
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as EmployeeRole)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-black"
                >
                  <option value="KASIR">Kasir & Front Office</option>
                  <option value="OPERATOR_CUCI">Operator Cuci Mesin</option>
                  <option value="OPERATOR_SETRIKA">Operator Setrika Lipat</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Gaji Pokok / Bulan (Rp)
                  </label>
                  <input
                    type="number"
                    step="10000"
                    placeholder="Misal: 2500000"
                    value={salary}
                    onChange={(e) => setSalary(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-black"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. HP / WhatsApp
                  </label>
                  <input
                    type="tel"
                    placeholder="0812..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Karyawan
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsActive(true)}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      isActive ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    Aktif Bekerja
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsActive(false)}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      !isActive ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    Tidak Aktif
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
                >
                  Simpan Karyawan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
