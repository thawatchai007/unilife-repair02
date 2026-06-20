/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useMemo } from 'react';
import { 
  Branch, 
  Asset, 
  MaintenanceTicket, 
  AssetTransfer, 
  AssetWriteOff 
} from '../types';
import { 
  ShieldCheck, 
  Calendar, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  FileText, 
  Search, 
  Building, 
  Layers, 
  ArrowRightLeft, 
  Trash2, 
  Sliders, 
  Filter, 
  Check, 
  X,
  FileSpreadsheet
} from 'lucide-react';

interface ManagerDashboardProps {
  branches: Branch[];
  assets: Asset[];
  tickets: MaintenanceTicket[];
  assetTransfers: AssetTransfer[];
  writeOffs: AssetWriteOff[];
  onUpdateTransfer: (transfer: AssetTransfer) => void;
  onUpdateWriteOff: (writeOff: AssetWriteOff) => void;
  onLogout: () => void;
  loggedInUser?: any;
}

export default function ManagerDashboard({
  branches,
  assets,
  tickets,
  assetTransfers,
  writeOffs,
  onUpdateTransfer,
  onUpdateWriteOff,
  onLogout,
  loggedInUser
}: ManagerDashboardProps) {
  
  // Tabs of manager dashboard: 'summary' | 'repairs' | 'transfers' | 'writeoffs'
  const [activeTab, setActiveTab] = useState<'summary' | 'repairs' | 'transfers' | 'writeoffs'>('summary');

  // Search and filter states
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Rejection notes state
  const [showRejectModal, setShowRejectModal] = useState<{ type: 'transfer' | 'writeoff', id: string } | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');

  // Load dynamic managers to find permissions
  const currentManager = useMemo(() => {
    if (!loggedInUser || !loggedInUser.username) return null;
    const raw = localStorage.getItem('mnt_db_managers');
    if (raw) {
      try {
        const managers: any[] = JSON.parse(raw);
        return managers.find(m => m.username.toLowerCase() === loggedInUser.username.toLowerCase()) || null;
      } catch (e) {
        console.error(e);
      }
    }
    return null;
  }, [loggedInUser]);

  const allowedBranches = useMemo(() => {
    if (!currentManager) {
      return branches;
    }
    return branches.filter(b => currentManager.branchIds.includes(b.id));
  }, [branches, currentManager]);

  const allowedBranchIds = useMemo(() => {
    return allowedBranches.map(b => b.id);
  }, [allowedBranches]);

  // Filter raw inputs based on permissions to only reveal allowed branches
  const mTickets = useMemo(() => {
    return tickets.filter(t => allowedBranchIds.includes(t.branchId));
  }, [tickets, allowedBranchIds]);

  const mTransfers = useMemo(() => {
    return assetTransfers.filter(t => allowedBranchIds.includes(t.sourceBranchId) || allowedBranchIds.includes(t.targetBranchId));
  }, [assetTransfers, allowedBranchIds]);

  const mWriteoffs = useMemo(() => {
    return writeOffs.filter(w => allowedBranchIds.includes(w.branchId));
  }, [writeOffs, allowedBranchIds]);

  // Helper map for branch names
  const branchMap = useMemo(() => {
    const map: Record<string, string> = {};
    branches.forEach(b => {
      map[b.id] = b.name;
    });
    return map;
  }, [branches]);

  // Compute key counters
  const stats = useMemo(() => {
    // 1. Pending Transfers to approve
    const pendingTransfers = mTransfers.filter(t => t.managerApproval === 'Pending' || !t.managerApproval).length;
    // 2. Pending Write-offs to approve
    const pendingWriteoffs = mWriteoffs.filter(w => w.status === 'Pending Approval').length;
    // 3. Active repairs
    const activeRepairs = mTickets.filter(t => t.status !== 'Resolved').length;

    return {
      pendingTransfers,
      pendingWriteoffs,
      activeRepairs,
      totalTransfers: mTransfers.length,
      totalWriteoffs: mWriteoffs.length,
      totalRepairs: mTickets.length
    };
  }, [mTransfers, mWriteoffs, mTickets]);

  // Handle Transfer Approval
  const handleApproveTransfer = (transfer: AssetTransfer) => {
    const updated: AssetTransfer = {
      ...transfer,
      managerApproval: 'Approved',
      managerApprovedBy: currentManager ? currentManager.name : (loggedInUser?.username || 'BM01'),
      managerApprovedAt: new Date().toISOString()
    };
    onUpdateTransfer(updated);
    alert(`อนุมัติคำขอโอนย้ายทรัพย์สินเลขที่ ${transfer.transferNo} เรียบร้อยแล้ว เรื่องถูกส่งให้สาขาปลายทาง (${branchMap[transfer.targetBranchId] || 'สาขาปลายทาง'}) รับทราบและดำเนินการตรวจรับต่อไป`);
  };

  // Trigger Reject Submission
  const handleRejectClick = (type: 'transfer' | 'writeoff', id: string) => {
    setRejectReason('');
    setShowRejectModal({ type, id });
  };

  const handleConfirmReject = () => {
    if (!rejectReason.trim()) {
      alert('กรุณากรอกเหตุผลในการไม่อนุมัติด้วยครับ');
      return;
    }

    if (showRejectModal?.type === 'transfer') {
      const transfer = assetTransfers.find(t => t.id === showRejectModal.id);
      if (transfer) {
        const updated: AssetTransfer = {
          ...transfer,
          status: 'Rejected',
          managerApproval: 'Rejected',
          managerNotes: rejectReason,
          managerApprovedBy: 'ผู้จัดการสาขากลาง (BM01)',
          managerApprovedAt: new Date().toISOString()
        };
        onUpdateTransfer(updated);
        alert(`ปฏิเสธคำขอการโอนย้าย ${transfer.transferNo} เรียบร้อยแล้ว`);
      }
    } else if (showRejectModal?.type === 'writeoff') {
      const writeoff = writeOffs.find(w => w.id === showRejectModal.id);
      if (writeoff) {
        const updated: AssetWriteOff = {
          ...writeoff,
          status: 'Rejected',
          managerNotes: rejectReason,
          approvedBy: 'ผู้จัดการสาขากลาง (BM01)',
          approvedAt: new Date().toISOString()
        };
        onUpdateWriteOff(updated);
        alert(`ปฏิเสธคำขอตัดทรัพย์สิน ${writeoff.writeOffNo} เรียบร้อยแล้ว`);
      }
    }

    setShowRejectModal(null);
  };

  // Handle Write-off Approval
  const handleApproveWriteOff = (writeoff: AssetWriteOff) => {
    const updated: AssetWriteOff = {
      ...writeoff,
      status: 'Approved',
      approvedBy: currentManager ? currentManager.name : (loggedInUser?.username || 'BM01'),
      approvedAt: new Date().toISOString()
    };
    onUpdateWriteOff(updated);
    alert(`อนุมัติคำขอตัดจำหน่ายทรัพย์สินเลขที่ ${writeoff.writeOffNo} เรียบร้อยแล้ว สถานะของทรัพย์สินในระบบจะถูกปรับเปลี่ยนเป็น Inactive ในความดูแลของแอดมินโดยอัตโนมัติ`);
  };

  // Filtered maintenance tickets
  const filteredTickets = useMemo(() => {
    return mTickets.filter(t => {
      const matchesBranch = !selectedBranchFilter || t.branchId === selectedBranchFilter;
      const asset = assets.find(a => a.id === t.assetId);
      const matchesSearch = !searchQuery || 
        t.ticketNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.reporterName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (asset && asset.code.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (asset && asset.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        t.issueDetail.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = !statusFilter || t.status === statusFilter;
      return matchesBranch && matchesSearch && matchesStatus;
    });
  }, [mTickets, assets, selectedBranchFilter, searchQuery, statusFilter]);

  // Filtered transfer history
  const filteredTransfers = useMemo(() => {
    return mTransfers.filter(t => {
      const matchesBranch = !selectedBranchFilter || t.sourceBranchId === selectedBranchFilter || t.targetBranchId === selectedBranchFilter;
      const matchesSearch = !searchQuery || 
        t.transferNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.assetCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.assetName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesBranch && matchesSearch;
    });
  }, [mTransfers, selectedBranchFilter, searchQuery]);

  // Filtered write-offs list
  const filteredWriteoffs = useMemo(() => {
    return mWriteoffs.filter(w => {
      const matchesBranch = !selectedBranchFilter || w.branchId === selectedBranchFilter;
      const matchesSearch = !searchQuery || 
        w.writeOffNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.assetCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.assetName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesBranch && matchesSearch;
    });
  }, [mWriteoffs, selectedBranchFilter, searchQuery]);

  return (
    <div id="manager_dashboard_view" className="space-y-6">
      
      {/* Top Welcome Title Grid */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
          <ShieldCheck className="w-40 h-40" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-1 bg-indigo-500/20 text-indigo-300 text-[10px] font-bold rounded uppercase tracking-wider">
              Branch Manager Portal
            </span>
            <h2 className="text-xl md:text-2xl font-black font-sans leading-tight">
              แผงควบคุมผู้จัดการสาขายูนิไลฟ์ (BM01)
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed font-semibold">
              ระดับสิทธิ์: ผู้จัดการฝ่ายตรวจสอบและอนุมัติ ประจำเครือข่าย Unilife สาขาทั้งหมด br01 - br18
            </p>
          </div>
          <button
            onClick={onLogout}
            className="self-start md:self-auto px-4 py-2 bg-slate-800 hover:bg-rose-950 border border-slate-700 hover:border-rose-900 rounded-lg text-xs font-bold text-rose-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer"
          >
            <Clock className="w-4 h-4" />
            <span>ออกจากระบบบัญชี BM01</span>
          </button>
        </div>
      </div>

      {/* Metric Quick Stats Block */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Metric 1 */}
        <div 
          onClick={() => setActiveTab('transfers')}
          className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 cursor-pointer hover:border-amber-500/50 hover:shadow-md transition duration-150 relative group"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            {stats.pendingTransfers > 0 && (
              <span className="bg-red-500 text-white rounded-full text-[10px] font-black px-2 py-0.5 animate-bounce">
                {stats.pendingTransfers} ใหม่
              </span>
            )}
          </div>
          <h4 className="text-slate-400 text-[11px] font-extrabold uppercase mt-4 tracking-widest">คำขอโอนย้ายรออนุมัติ</h4>
          <p className="text-3xl font-black text-slate-850 mt-1">{stats.pendingTransfers} <span className="text-xs font-medium text-slate-400">รายการ</span></p>
          <span className="text-[10px] font-sans text-slate-500 mt-2 block group-hover:underline">ดูรายการโอนย้ายทรัพย์สินทั้งหมด →</span>
        </div>

        {/* Metric 2 */}
        <div 
          onClick={() => setActiveTab('writeoffs')}
          className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 cursor-pointer hover:border-rose-500/50 hover:shadow-md transition duration-150 relative group"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
              <Trash2 className="w-5 h-5" />
            </div>
            {stats.pendingWriteoffs > 0 && (
              <span className="bg-red-500 text-white rounded-full text-[10px] font-black px-2 py-0.5 animate-pulse">
                {stats.pendingWriteoffs} คำเสนอ
              </span>
            )}
          </div>
          <h4 className="text-slate-400 text-[11px] font-extrabold uppercase mt-4 tracking-widest">คำขอตัดจำหน่ายทรัพย์สิน</h4>
          <p className="text-3xl font-black text-slate-850 mt-1">{stats.pendingWriteoffs} <span className="text-xs font-medium text-slate-400">รายการ</span></p>
          <span className="text-[10px] font-sans text-slate-500 mt-2 block group-hover:underline">ดูประวัติและรายการตัดจำหน่าย →</span>
        </div>

        {/* Metric 3 */}
        <div 
          onClick={() => setActiveTab('repairs')}
          className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 cursor-pointer hover:border-indigo-500/50 hover:shadow-md transition duration-150 relative group"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <Sliders className="w-5 h-5" />
            </div>
            {stats.activeRepairs > 0 && (
              <span className="bg-indigo-600 text-white rounded-full text-[10px] font-black px-2 py-0.5">
                {stats.activeRepairs} งานแจ้งซ่อมค้างอยู่
              </span>
            )}
          </div>
          <h4 className="text-slate-400 text-[11px] font-extrabold uppercase mt-4 tracking-widest">งานแจ้งซ่อมรอปิดเคส</h4>
          <p className="text-3xl font-black text-slate-850 mt-1">{stats.activeRepairs} <span className="text-xs font-medium text-slate-400">รายการ</span></p>
          <span className="text-[10px] font-sans text-slate-500 mt-2 block group-hover:underline">ดูรายงานสถิติกิจกรรมซ่อม →</span>
        </div>
      </div>

      {/* Main Tab Switch Navigation */}
      <div className="flex border-b border-slate-200 bg-white p-1 rounded-xl shadow-3xs space-x-1 select-none overflow-x-auto">
        <button
          onClick={() => { setActiveTab('summary'); }}
          className={`px-4 py-2.5 rounded-lg text-xs font-extrabold transition shrink-0 cursor-pointer ${
            activeTab === 'summary' 
              ? 'bg-slate-900 text-amber-400 font-black shadow-3xs' 
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
          }`}
        >
          📊 รายงานความคืบหน้าสาขา
        </button>
        <button
          onClick={() => { setActiveTab('repairs'); }}
          className={`px-4 py-2.5 rounded-lg text-xs font-extrabold transition shrink-0 cursor-pointer ${
            activeTab === 'repairs' 
              ? 'bg-slate-900 text-amber-400 font-black shadow-3xs' 
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
          }`}
        >
          🛠️ 1. รายงานแจ้งซ่อมบำรุง
        </button>
        <button
          onClick={() => { setActiveTab('transfers'); }}
          className={`px-4 py-2.5 rounded-lg text-xs font-extrabold transition shrink-0 cursor-pointer flex items-center gap-1.5 relative ${
            activeTab === 'transfers' 
              ? 'bg-slate-900 text-amber-400 font-black shadow-3xs' 
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
          }`}
        >
          <span>🚛 2. ใบโอนย้ายทรัพย์สิน</span>
          {stats.pendingTransfers > 0 && (
            <span className="bg-red-500 text-white text-[8px] font-black rounded-full px-1.5 py-0.5 leading-none">
              {stats.pendingTransfers}
            </span>
          )}
        </button>
        <button
          onClick={() => { setActiveTab('writeoffs'); }}
          className={`px-4 py-2.5 rounded-lg text-xs font-extrabold transition shrink-0 cursor-pointer flex items-center gap-1.5 relative ${
            activeTab === 'writeoffs' 
              ? 'bg-slate-900 text-amber-400 font-black shadow-3xs' 
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
          }`}
        >
          <span>🗑️ 3. งานตัดทรัพย์สิน</span>
          {stats.pendingWriteoffs > 0 && (
            <span className="bg-red-500 text-white text-[8px] font-black rounded-full px-1.5 py-0.5 leading-none">
              {stats.pendingWriteoffs}
            </span>
          )}
        </button>
      </div>

      {/* Global Filter Bar for each list tab view */}
      {activeTab !== 'summary' && (
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-3xs flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
            <Filter className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-extrabold text-slate-700">เครื่องมือตัวกรองหลัก:</span>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 w-full">
            {/* Filter by Branch */}
            <div>
              <select
                value={selectedBranchFilter}
                onChange={(e) => setSelectedBranchFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 p-2 rounded-lg cursor-pointer focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10"
              >
                <option value="">-- เลือกกรองตามรายสาขา (br01-br18) --</option>
                {allowedBranches.map(b => (
                  <option key={b.id} value={b.id}>
                    📍 {b.code} : {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* General Word Search filter */}
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="พิมพ์ค้นหาคีย์เวิร์ด, เลขเครื่อง..."
                className="w-full bg-slate-50 border border-slate-200 text-xs text-slate-800 pl-8 pr-4 py-2 rounded-lg focus:outline-none focus:border-indigo-500 placeholder-slate-400 font-medium"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
            </div>

            {/* Additional Status Filter in case of Maintenance Tickets */}
            {activeTab === 'repairs' && (
              <div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-855 p-2 rounded-lg cursor-pointer focus:outline-none focus:border-indigo-500"
                >
                  <option value="">-- กรองตามสัญญลักษณ์และกลุ่มสถานะ --</option>
                  <option value="Pending">⏳ Pending (รอการมอบหมายช่าง)</option>
                  <option value="In Progress">🔧 In Progress (กำลังดำเนินการแก้ไข)</option>
                  <option value="Resolved">✓ Resolved (ซ่อมเสร็จแล้วอย่างเป็นทางการ)</option>
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT PAGES */}
      
      {/* 1. OVERVIEW PROGRESS SUMMARY TAB */}
      {activeTab === 'summary' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* List outstanding pending tasks requiring immediate action */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <span className="p-1 px-2.5 bg-amber-500 text-slate-900 rounded-lg text-xs animate-pulse">!</span>
                  <span>รายการแจ้งโอนย้ายที่ต้องการการอนุมัติ (Pending Asset Transfers)</span>
                </h3>
                <span className="text-xs text-slate-400 font-extrabold">{stats.pendingTransfers} ค้างคา</span>
              </div>

              {mTransfers.filter(t => t.managerApproval === 'Pending' || !t.managerApproval).length === 0 ? (
                <div className="text-center py-10 space-y-2">
                  <span className="text-3xl">🎉</span>
                  <p className="text-xs font-bold text-emerald-600">ไม่มีรายการโอนย้ายค้างรอพิจารณาอนุมัติ</p>
                  <p className="text-[10px] text-slate-400 font-medium">ทุกรายงานและแบบฟอร์มประจำสาขาได้รับการสะพัดความคล่องเรียบร้อยแล้ว</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {mTransfers.filter(t => t.managerApproval === 'Pending' || !t.managerApproval).map(t => (
                    <div key={t.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-black text-indigo-700">{t.transferNo}</span>
                          <span className="px-2 py-0.5 bg-amber-55 bg-amber-100 text-amber-800 text-[9px] font-black rounded-md">
                            รออนุมัติโอนย้าย
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-800">{t.assetName} ({t.assetCode})</p>
                        <p className="text-[10px] text-slate-500 font-medium">
                          📍 {branchMap[t.sourceBranchId] || t.sourceBranchId} ➜ {branchMap[t.targetBranchId] || t.targetBranchId}
                        </p>
                      </div>
                      <button
                        onClick={() => { setActiveTab('transfers'); }}
                        className="p-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                      >
                        กดที่นี่เพื่อพิจารณา
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Write-offs pending list */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <span className="p-1 px-2.5 bg-rose-500 text-white rounded-lg text-xs animate-pulse">!</span>
                  <span>คำเสนอตัดทรัพย์สินทิ้ง/ชำรุดสะสม (Pending Asset Write-offs)</span>
                </h3>
                <span className="text-xs text-slate-400 font-extrabold">{stats.pendingWriteoffs} รอพิจารณาอนุมัติ</span>
              </div>

              {mWriteoffs.filter(w => w.status === 'Pending Approval').length === 0 ? (
                <div className="text-center py-10 space-y-2">
                  <span className="text-3xl">🌟</span>
                  <p className="text-xs font-bold text-emerald-600">ไม่มีคำเสนอเขียนใบตัดขยะหรือวัสดุค้าง</p>
                  <p className="text-[10px] text-slate-400 font-medium">บัญชีสินทรัพย์รายสาขาทั่วประเทศไม่มีข้อมูลติดขัด</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {mWriteoffs.filter(w => w.status === 'Pending Approval').map(w => (
                    <div key={w.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-black text-rose-700">{w.writeOffNo}</span>
                          <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[9px] font-black rounded-md">
                            เสนอตัดจำหน่าย
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-800">{w.assetName} ({w.assetCode})</p>
                        <p className="text-[10px] text-slate-500 font-medium">
                          📍 ประจำจุดสาขา: {branchMap[w.branchId] || w.branchId} • เหตุผล: <span className="italic">"{w.reason}"</span>
                        </p>
                      </div>
                      <button
                        onClick={() => { setActiveTab('writeoffs'); }}
                        className="p-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                      >
                        กดสั่งการอนุมัติ
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Quick Info Grid - Branch coverage status overview */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">📊 ตารางสรุปกิจกรรมแจ้งเหตุรายสาขา br01 - br18</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900 text-amber-400 select-none">
                    <th className="py-2.5 px-4 font-black">รหัสย่อ</th>
                    <th className="py-2.5 px-4 font-black">ชื่อสาขารายหน่วย</th>
                    <th className="py-2.5 px-4 font-black text-center">เคสแจ้งซ่อมทั้งหมด</th>
                    <th className="py-2.5 px-4 font-black text-center">กำลังซ่อมไข</th>
                    <th className="py-2.5 px-4 font-black text-center">โอนย้ายออก/เข้า</th>
                    <th className="py-2.5 px-4 font-black text-center">ตัดจำหน่ายบัญชี</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-705">
                  {allowedBranches.map(b => {
                    const branchTickets = mTickets.filter(t => t.branchId === b.id);
                    const activeBranchTickets = branchTickets.filter(t => t.status !== 'Resolved');
                    const branchTransfers = mTransfers.filter(t => t.sourceBranchId === b.id || t.targetBranchId === b.id);
                    const branchWriteoffs = mWriteoffs.filter(w => w.branchId === b.id);

                    return (
                      <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-indigo-700">{b.code}</td>
                        <td className="py-3 px-4">{b.name}</td>
                        <td className="py-3 px-4 text-center font-bold text-slate-800">{branchTickets.length}</td>
                        <td className="py-3 px-4 text-center">
                          {activeBranchTickets.length > 0 ? (
                            <span className="bg-indigo-50 text-indigo-700 font-extrabold px-2 py-0.5 rounded border border-indigo-200">
                              {activeBranchTickets.length} เคส
                            </span>
                          ) : (
                            <span className="text-slate-400">— ยอดเป็นศูนย์ —</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold">
                          {branchTransfers.length > 0 ? (
                            <span className="text-amber-750 text-amber-700">{branchTransfers.length} ครั้ง</span>
                          ) : '—'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {branchWriteoffs.length > 0 ? (
                            <span className="text-rose-650 text-rose-700 font-bold font-mono">{branchWriteoffs.length} ชิ้น</span>
                          ) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. REPAIR MAINTENANCE REPORTS AND FILTER LISTS */}
      {activeTab === 'repairs' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-900 text-md">🛠️ ประวัติรายงานแจ้งซ่อมบำรุงทรัพย์สินแยกแต่ละสาขา</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">รวมรวบข้อมูลใบส่งความเสียหาย, การวิเคราะห์สภาพ, และการมอบหมายคู่สายหน้างาน</p>
            </div>
            <span className="bg-indigo-50 text-indigo-700 text-xs font-black px-3 py-1 rounded-full border border-indigo-200">
              พบ {filteredTickets.length} รายการกรอง
            </span>
          </div>

          {filteredTickets.length === 0 ? (
            <div className="text-center py-20 text-slate-400 font-sans">
              <span className="text-3xl block mb-2">🔍</span>
              <p className="font-bold text-slate-600 text-xs">ไม่พบรายการแจ้งซ่อมของสาขาที่เลือกตามความต้องการกรอง</p>
              <p className="text-[10px] text-slate-450 text-slate-400 mt-0.5">โปรดลองเลือกสาขาอื่น ตัวกรองอื่น หรือลองล้างข้อมูลค้นหาหลัก</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTickets.map(t => (
                <div key={t.id} className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl hover:shadow-xs hover:bg-slate-100/30 transition duration-150 space-y-3 relative">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-black text-indigo-700">{t.ticketNo}</span>
                    <span className={`px-2 py-0.5 text-[9px] font-semibold rounded-md ${
                      t.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                      t.status === 'In Progress' ? 'bg-indigo-100 text-indigo-800' :
                      'bg-emerald-100 text-emerald-800'
                    }`}>
                      {t.status === 'Pending' ? (
                        '⏳ รอรับเรื่องและสั่งซ่อม'
                      ) : t.status === 'In Progress' ? (
                        '🔧 กำลังซ่อมบำรุง'
                      ) : (
                        '✓ ซ่อมบำรุงเสร็จสิ้น'
                      )}
                    </span>
                  </div>

                  <div className="space-y-1.5 font-sans">
                    <p className="text-xs font-bold text-slate-800">
                      📍 {branchMap[t.branchId] || t.branchId} • พิกัด: <span className="text-indigo-650 text-indigo-700">{t.buildingName || 'อาคารหลัก'}</span>
                    </p>
                    <p className="text-[11px] font-bold text-slate-700 leading-normal">
                      ชิ้นทรัพย์สิน: <span className="text-slate-900 font-black">
                        {t.assetId ? `(${assets.find(a => a.id === t.assetId)?.code || t.assetId}) ${assets.find(a => a.id === t.assetId)?.name || 'ดึงประวัติไม่ได้'}` : 'ทั่วไป / ขัดข้องอาคาร'}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-550 leading-relaxed font-semibold">
                      รายละเอียดขัดข้อง: <span className="italic text-slate-800">"{t.issueDetail}"</span>
                    </p>
                    {t.assignedTo && (
                      <p className="text-[9px] text-[#0f533a] font-black bg-emerald-50 px-2 py-0.5 rounded w-fit border border-emerald-100">
                        👨🏼‍🔧 ผู้เชี่ยวชาญช่าง: {t.assignedTo} ( status: {t.deviceLocationStatus || 'รับเครื่องตรวจทดแทน'} )
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-200/50 flex justify-between items-center text-[9px] text-slate-450 text-slate-400 font-bold">
                    <span>📅 วันที่เปิดเรื่อง: {new Date(t.createdAt).toLocaleDateString('th-TH')} - {new Date(t.createdAt).toLocaleTimeString('th-TH')}</span>
                    <span className={`uppercase font-sans ${
                      t.urgency === 'Critical' ? 'text-red-600' :
                      t.urgency === 'High' ? 'text-orange-600' :
                      'text-slate-500'
                    }`}>ระดับด่วน: {t.urgency}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. ASSET TRANSFER DIRECT MANAGER ACTION & HISTORIC CONTROL */}
      {activeTab === 'transfers' && (
        <div className="space-y-6">
          
          {/* PRIORITY ACTION ALERT PANEL: Transfers requiring BM01 signoff */}
          <div className="bg-amber-50/40 border border-amber-250 rounded-2xl p-6 shadow-3xs space-y-4">
            <div className="flex items-center gap-2">
              <div className="bg-amber-500 text-slate-900 p-1.5 rounded-lg">
                <ArrowRightLeft className="w-5 h-5 shrink-0" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-sm">🚨 ด่วนพิเศษ: คำร้องเสนอโอนย้ายของรายสาขา รอผู้อนุมัติ (Branch Manager approval required)</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">ในสัญญาสากล ความถูกต้องเชิงสารบบ การลงนามอนุมัติต้องดำเนินโดย BM01 เพื่อโอนรหัสสังกัดทรัพย์สิน</p>
              </div>
            </div>

            {assetTransfers.filter(t => t.managerApproval === 'Pending' || !t.managerApproval).length === 0 ? (
              <div className="bg-white rounded-xl border border-dashed border-amber-200 py-8 text-center text-xs font-bold text-slate-400">
                ✔️ ไม่มีใบคำเสนอโอนย้ายทรัพย์สิน รอผู้จัดการกดสิทธิ์ ณ ขณะนี้
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assetTransfers.filter(t => t.managerApproval === 'Pending' || !t.managerApproval).map(t => (
                  <div key={t.id} className="bg-white rounded-xl border border-amber-202 border-amber-200 shadow-2xs hover:shadow-sm transition p-4 space-y-3 relative">
                    <div className="flex items-center justify-between border-b border-amber-100 pb-2">
                      <span className="font-mono text-xs font-black text-amber-850 bg-amber-100 px-2.5 py-0.5 rounded-lg">{t.transferNo}</span>
                      <span className="text-[9px] font-black text-slate-400">📅 เสนอเข้ามาเมื่อ: {new Date(t.createdAt).toLocaleDateString('th-TH')}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] font-sans">
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                        <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">ต้นสังกัดส่งของ</span>
                        <span className="font-bold text-slate-800">{branchMap[t.sourceBranchId] || t.sourceBranchId}</span>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                        <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">ปลายทางรับติดตั้ง</span>
                        <span className="font-bold text-indigo-755 text-indigo-800">{branchMap[t.targetBranchId] || t.targetBranchId}</span>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-lg space-y-1 text-xs">
                      <p className="font-bold text-slate-900 leading-none">
                        ⚙️ รายละเอียดทรัพย์สิน: <span className="font-extrabold text-indigo-900">{t.assetName} (รหัส {t.assetCode})</span>
                      </p>
                      <p className="text-[11px] text-slate-550 leading-relaxed font-semibold">
                        เหตุผลเสนอโอน: <span className="italic text-slate-800">"{t.reason}"</span>
                      </p>
                      {t.carrierName && (
                        <p className="text-[10px] text-slate-600 font-bold">
                          🚚 ผู้เดินทาง/ขนส่ง: {t.carrierName} {t.trackingNo ? `(เลขพัสดุ: ${t.trackingNo})` : ''}
                        </p>
                      )}
                    </div>

                    {/* Image state before transfer */}
                    {t.beforeTransferImageUrl && (
                      <div className="space-y-2 mt-2">
                        <span className="block text-[8px] font-bold text-slate-400 uppercase">📸 ภาพถ่ายสภาพสิ่งของจริง ก่อนทำการเคลื่อนย้ายส่งมอบ:</span>
                        <img 
                          src={t.beforeTransferImageUrl} 
                          alt="Pre-Transfer condition" 
                          referrerPolicy="no-referrer"
                          className="max-h-24 w-full object-cover rounded-xl border border-slate-200"
                        />
                      </div>
                    )}

                    {/* Interactive BM01 Accept or Reject Button Actions */}
                    <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => handleApproveTransfer(t)}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-lg border-0 cursor-pointer flex items-center justify-center gap-1.5 shadow-3xs transition hover:-translate-y-0.5 active:translate-y-0"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>อนุมัติ (Approve)</span>
                      </button>
                      <button
                        onClick={() => handleRejectClick('transfer', t.id)}
                        className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold rounded-lg cursor-pointer flex items-center justify-center gap-1.5 transition active:scale-95"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>ไม่อนุมัติ / ส่งคืน</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* HISTORICAL TRANSFER DOCUMENTS FROM ALL CHANNELS */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
            <div>
              <h3 className="font-extrabold text-slate-900 text-md">📑 ประวัติและสถานะสารบัญใบโอนย้ายทรัพย์สินรวมเขต (All Branches Archive)</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">คลังข้อมูลและเอกสารจำลองระบบใบส่งของ (Simulated A4 PDF) ที่ผ่านกระบวนการอนุมัติ 4 ขั้นตอน</p>
            </div>

            {filteredTransfers.length === 0 ? (
              <div className="text-center py-20 text-slate-450 font-bold">
                ⚠️ ไม่พบข้อมูลคำร้องกิจกรรมโอนย้ายในสารบัญตามเงื่อนไข
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-900 text-amber-400 font-mono font-bold select-none text-[10px]">
                      <th className="py-2 px-3">เลขที่เอกสาร</th>
                      <th className="py-2 px-3">ต้นทาง/ปลายทาง</th>
                      <th className="py-2 px-3">ทรัพย์สิน</th>
                      <th className="py-2 px-3">การอนุมัติ (BM01)</th>
                      <th className="py-2 px-3">สถานะรวมต้นปลายการเคลื่อน</th>
                      <th className="py-2 px-3">วันที่เริ่มตั้งคำร้อง</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold text-[11px] text-slate-700">
                    {filteredTransfers.map(trf => {
                      return (
                        <tr key={trf.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-3 font-mono font-black text-indigo-700">{trf.transferNo}</td>
                          <td className="py-3 px-3 space-y-0.5">
                            <p className="text-slate-800 font-bold">{branchMap[trf.sourceBranchId] || trf.sourceBranchId}</p>
                            <p className="text-[10px] text-indigo-650 text-indigo-700 font-bold">➦ {branchMap[trf.targetBranchId] || trf.targetBranchId}</p>
                          </td>
                          <td className="py-3 px-3">
                            <p className="text-slate-900 font-bold">{trf.assetName}</p>
                            <p className="font-mono text-[9px] text-slate-400 font-medium">{trf.assetCode}</p>
                          </td>
                          <td className="py-3 px-3">
                            {!trf.managerApproval || trf.managerApproval === 'Pending' ? (
                              <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded text-[9px] font-extrabold w-fit block animate-pulse">
                                ⏳ รออนุมัติ
                              </span>
                            ) : trf.managerApproval === 'Approved' ? (
                              <div className="space-y-0.5">
                                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded text-[9px] font-black w-fit block">
                                  ✓ อนุมัติแล้ว
                                </span>
                                <span className="text-[8px] text-slate-400 font-mono block">โดย {trf.managerApprovedBy || 'BM01'}</span>
                              </div>
                            ) : (
                              <div className="space-y-0.5">
                                <span className="px-1.5 py-0.5 bg-rose-50 text-rose-850 rounded text-[9px] font-extrabold block">
                                  ✕ ปฏิเสธบอร์ด
                                </span>
                                {trf.managerNotes && <p className="text-[8px] text-rose-600 line-clamp-1 italic font-sans">"{trf.managerNotes}"</p>}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 font-sans">
                            {trf.status === 'Pending Approval' && (
                              <span className="px-2 py-0.5 bg-slate-100 text-slate-655 border border-slate-200 rounded text-[9px] font-bold block w-fit">
                                ⏳ รอปลายทางรับมอบ (Stage 2)
                              </span>
                            )}
                            {trf.status === 'Approved' && (
                              <span className="px-2 py-0.5 bg-sky-50 text-sky-700 border border-sky-100 rounded text-[9px] font-bold block w-fit">
                                🚚 ระหว่างจัดส่ง (Stage 3)
                              </span>
                            )}
                            {trf.status === 'Completed' && (
                              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-250 rounded text-[9px] font-black block w-fit text-center">
                                ✓ โอนย้ายเสร็จสมบูรณ์
                              </span>
                            )}
                            {trf.status === 'Rejected' && (
                              <span className="px-2 py-0.5 bg-rose-50 text-rose-750 border border-rose-250 rounded text-[9px] font-bold block w-fit">
                                ✕ คัดค้าน/ยกเลิก
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-400 font-mono text-[10px]">
                            {new Date(trf.createdAt).toLocaleDateString('th-TH')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}

      {/* 4. ASSET WRITE-OFF SYSTEM TAB */}
      {activeTab === 'writeoffs' && (
        <div className="space-y-6">
          
          {/* PENDING SIGN OFF WRITE-OFF REQUESTS PANEL */}
          <div className="bg-rose-50/40 border border-rose-250 rounded-2xl p-6 shadow-3xs space-y-4">
            <div className="flex items-center gap-2">
              <div className="bg-rose-600 text-white p-1.5 rounded-lg">
                <Trash2 className="w-5 h-5 shrink-0" />
              </div>
              <div>
                <h3 className="font-black text-rose-950 text-sm">💡 เสนอถอนบอร์ด / ทำตัดทรัพย์สิน (Asset Decommissioning Signoffs)</h3>
                <p className="text-[10px] text-rose-700/80 mt-0.5 font-bold">สินทรัพย์ชำรุดเสียหายเชิงพลาธิการ สิ้นอายุชะตากรรม ห้ามลบข้อมูลเฉยๆ แต่ต้องได้รับการเซ็นลงอนุมัติโดย บอร์ดผู้จัดการ</p>
              </div>
            </div>

            {writeOffs.filter(w => w.status === 'Pending Approval').length === 0 ? (
              <div className="bg-white rounded-xl border border-dashed border-rose-200 py-8 text-center text-xs font-bold text-slate-400">
                ✔️ ไม่มีใบคำร้องขอตัดทรัพย์สินสะสมรออนุมัติ สถนภาพบัญชีระบบมั่นคงดี
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {writeOffs.filter(w => w.status === 'Pending Approval').map(w => (
                  <div key={w.id} className="bg-white rounded-xl border border-rose-202 border-rose-200 shadow-2xs hover:shadow-sm transition p-4 space-y-3 relative">
                    <div className="flex items-center justify-between border-b border-rose-100 pb-2 font-sans font-bold">
                      <span className="font-mono text-xs font-black text-rose-850 bg-rose-100 px-2.5 py-0.5 rounded-lg">{w.writeOffNo}</span>
                      <span className="text-[9px] text-slate-400">📅 ยื่นเรื่องเมื่อ: {new Date(w.createdAt).toLocaleDateString('th-TH')}</span>
                    </div>

                    <p className="text-xs font-bold text-slate-800">
                      📍 สาขาผู้ร้องขอ: <span className="font-black text-indigo-700">{branchMap[w.branchId] || w.branchId}</span>
                    </p>

                    <div className="bg-slate-50 p-2.5 rounded-lg space-y-1 text-xs">
                      <p className="font-bold text-slate-900 leading-none">
                        ⚙️ สัญลักษณ์ทรัพย์สิน: <span className="font-extrabold text-slate-800">{w.assetName} (หมวด: {w.category})</span>
                      </p>
                      <p className="font-mono text-[9px] text-indigo-700 font-bold mt-1">รหัสบาร์โค้ดสากล: {w.assetCode}</p>
                      <p className="text-[11px] text-slate-550 leading-relaxed font-semibold pt-1">
                        สาเหตุและหลักฐานชำรุดเชิงพลาธิการ: <span className="italic text-slate-850 font-bold block mt-1">"{w.reason}"</span>
                      </p>
                      <p className="text-[10px] text-slate-600 font-bold pt-1.5 border-t border-slate-100 mt-1.5">
                        👤 ผู้พิจารณาลงดาบยื่น: {w.requesterName}
                      </p>
                    </div>

                    {/* Write-off proof image */}
                    {w.imageUrl && (
                      <div className="space-y-2 mt-2">
                        <span className="block text-[8px] font-bold text-slate-400 uppercase">📸 ภาพถ่ายแนบหลักฐานชำรุด พังเสียหาย ไม่อาจกู้คืนซ่อมแซม:</span>
                        <img 
                          src={w.imageUrl} 
                          alt="Disposal Condition Proof" 
                          referrerPolicy="no-referrer"
                          className="max-h-24 w-full object-cover rounded-xl border border-slate-200"
                        />
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => handleApproveWriteOff(w)}
                        className="w-full py-2 bg-rose-600 hover:bg-rose-755 hover:bg-rose-700 text-white text-xs font-extrabold rounded-lg border-0 cursor-pointer flex items-center justify-center gap-1.5 shadow-3xs transition hover:-translate-y-0.5 active:translate-y-0"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>อนุมัติสั่งตัดจำหน่าย</span>
                      </button>
                      <button
                        onClick={() => handleRejectClick('writeoff', w.id)}
                        className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-extrabold rounded-lg cursor-pointer flex items-center justify-center gap-1.5 transition active:scale-95"
                      >
                        <X className="w-4 h-4" />
                        <span>ปฏิเสธคำขอตัดทิ้ง</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* WRITE-OFF ARCHIVES HISTORY LOGGER */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs space-y-4">
            <div>
              <h3 className="font-extrabold text-slate-900 text-md">📑 ทะเบียนประวัติลงนามสั่งจำหน่ายซากครุภัณฑ์ (Asset Write-off Ledger)</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">สมุดรายเซ็นต์การอนุมัติเพื่อลดยอดทรัพย์สินออกสารบัญบัญชีเชิงระบบอย่างเป็นทางการ</p>
            </div>

            {filteredWriteoffs.length === 0 ? (
              <div className="text-center py-20 text-slate-450 font-bold">
                ⚠️ ยอดคลังประวัติเป็นสูญญากาศ ไม่มีพัสดุใดถูกจัดหมวดหมู่นี้
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-900 text-amber-400 font-mono font-bold select-none text-[10px]">
                      <th className="py-2.5 px-3">เลขที่คำนวณ</th>
                      <th className="py-2.5 px-3">ระบุสังกัดสาขา</th>
                      <th className="py-2.5 px-3">ข้อมูลบาร์โค้ดสินทรัพย์</th>
                      <th className="py-2.5 px-3 font-sans">เหตุผลเชิงโครงสร้าง</th>
                      <th className="py-2.5 px-3">สถานะสารบัญพลาธิการ</th>
                      <th className="py-2.5 px-3">พิจารณาโดยผู้ตรวจสอบ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold text-[11px] text-slate-700">
                    {filteredWriteoffs.map(w => {
                      return (
                        <tr key={w.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-3 font-mono font-black text-rose-700">{w.writeOffNo}</td>
                          <td className="py-3 px-3 font-bold text-slate-800">
                            {branchMap[w.branchId] || w.branchId}
                          </td>
                          <td className="py-3 px-3">
                            <p className="text-slate-900 font-bold">{w.assetName}</p>
                            <p className="font-mono text-[9px] text-indigo-700 font-bold">{w.assetCode}</p>
                          </td>
                          <td className="py-3 px-3 max-w-xs truncate italic">
                            "{w.reason}"
                          </td>
                          <td className="py-3 px-3">
                            {w.status === 'Pending Approval' ? (
                              <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded text-[9px] font-extrabold w-fit block animate-pulse">
                                ⏳ รออนุมัติจำหน่าย
                              </span>
                            ) : w.status === 'Approved' ? (
                              <span className="px-2 py-0.5 bg-rose-50 text-rose-800 border border-rose-220 border-rose-250 rounded text-[9px] font-black w-fit block">
                                ✕ ตัดจำหน่ายแล้ว (Decommissioned)
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-slate-150 bg-slate-100 text-slate-500 rounded text-[9px] font-bold block w-fit">
                                ✕ คำขอถูกยกเลิก/ส่งกลับ
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-[10px] space-y-0.5">
                            {w.approvedBy ? (
                              <>
                                <p className="font-bold text-slate-800">✓ {w.approvedBy}</p>
                                <p className="font-mono text-[8px] text-slate-450 text-slate-400">📅 {new Date(w.approvedAt || '').toLocaleDateString('th-TH')}</p>
                              </>
                            ) : (
                              <span className="text-slate-400">— รอกรรวมการ —</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}

      {/* REJECTION POPUP DIALOG */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-100 animate-scaleUp">
            <h3 className="font-black text-rose-800 text-base flex items-center gap-2 mb-3.5">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>ความเห็นไม่อนุมัติ / ส่งคืนเรื่อง</span>
            </h3>

            <p className="text-xs text-slate-500 mb-4 font-sans font-bold">
              โปรดระบุจดหมายเหตุผลหรือรายละเอียดการคัดค้าน เพื่อแจ้งกลับไปยังฝ่ายปฏิบัติการประจำสาขาต้นสังกัดรับทราบเหตุผลและนำไปประกอบการแก้ไข
            </p>

            <div className="space-y-3">
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="ระบุเหตุผล เช่น 'เครื่องยังอยู่ระหว่างการรับประกันสินค้าของบริษัทคู่ค้าหลักกรุณาส่งความเคลม', 'รูปหลักฐานประเมินไม่เพียงพอต่อปริมาณความพังเสีย'..."
                className="w-full min-h-[100px] border border-slate-200 rounded-xl p-3 text-xs focus:outline-none focus:border-indigo-500 text-slate-800 font-medium"
              />

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleConfirmReject}
                  className="py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold rounded-lg border-0 cursor-pointer"
                >
                  ยืนยันยืนคำคัดค้าน (Reject)
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectModal(null)}
                  className="py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-250 text-xs font-extrabold rounded-lg cursor-pointer"
                >
                  เพิกถอนยกเลิก
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
