/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
// @ts-ignore
import companyLogo from '../logo01.jpg';
import { Branch, Asset, MaintenanceTicket, NotificationLog, AssetTransfer } from '../types';
import { CircleGauge, Building, ShieldCheck, Database, Trash, Edit, Plus, X, Search, Wrench, AlertTriangle, Layers, FileSpreadsheet, Filter, Eye, FileText, LayoutGrid, List, Image as ImageIcon, CheckCircle, Clock, AlertCircle, Sliders, Users } from 'lucide-react';
import TechnicianPortal from './TechnicianPortal';

export const getNormalizedCategory = (category: string, assetName: string = '', issueDetail: string = ''): 'อุปกรณ์ IT' | 'ระบบ CRM / โปรแกรมขาย' | 'อินเตอร์เน็ต' | 'ซอฟต์แวร์' | 'IP phone (โทรเครื่องดำ)' => {
  const cat = (category || '').trim();
  const name = (assetName || '').toLowerCase();
  const detail = (issueDetail || '').toLowerCase();

  // 1. Check CRM / Sales system (ระบบ CRM / โปรแกรมขาย)
  if (
    cat === 'ระบบ CRM / โปรแกรมขาย' ||
    detail.includes('crm') || 
    detail.includes('โปรแกรมขาย') || 
    detail.includes('ระบบขาย') || 
    detail.includes('โปรแกรมหน้าร้าน') || 
    detail.includes('ระบบหลังบ้าน') || 
    detail.includes('sales software') || 
    name.includes('crm') || 
    name.includes('โปรแกรมขาย')
  ) {
    return 'ระบบ CRM / โปรแกรมขาย';
  }

  // 2. Check IP phone (โทรเครื่องดำ)
  if (
    cat === 'IP phone (โทรเครื่องดำ)' ||
    cat === 'ipphone' ||
    cat.includes('โทรศัพท์') ||
    cat.includes('phone') ||
    detail.includes('ip phone') ||
    detail.includes('โทรศัพท์') ||
    detail.includes('โทรเครื่องดำ') ||
    detail.includes('เครื่องดำ') ||
    name.includes('ip phone') ||
    name.includes('โทรศัพท์') ||
    name.includes('phone') ||
    name.includes('kx-t')
  ) {
    return 'IP phone (โทรเครื่องดำ)';
  }

  // 3. Check Internet (อินเตอร์เน็ต)
  if (
    cat === 'อินเตอร์เน็ต' ||
    detail.includes('อินเตอร์เน็ต') || 
    detail.includes('เน็ต') || 
    detail.includes('wifi') || 
    detail.includes('wi-fi') || 
    detail.includes('internet') || 
    detail.includes('lan') || 
    detail.includes('สายแลน') || 
    detail.includes('เน็ตหลุด') || 
    detail.includes('สัญญาณ') || 
    detail.includes('router') || 
    name.includes('wifi') || 
    name.includes('router') || 
    name.includes('กล้องวงจรปิด')
  ) {
    return 'อินเตอร์เน็ต';
  }

  // 4. Check Software (ซอฟต์แวร์)
  if (
    cat === 'ซอฟต์แวร์' ||
    cat === 'ซอฟแวร์' ||
    detail.includes('ซอฟต์แวร์') || 
    detail.includes('ซอฟแวร์') || 
    detail.includes('software') || 
    detail.includes('ลงโปรแกรม') || 
    detail.includes('วินโดว์') || 
    detail.includes('windows') || 
    detail.includes('driver') || 
    detail.includes('แอป') || 
    detail.includes('app') || 
    detail.includes('ค้าง') || 
    detail.includes('เปิดโปรแกรม') || 
    detail.includes('ติดไวรัส') || 
    detail.includes('office') || 
    detail.includes('word') || 
    detail.includes('excel') || 
    detail.includes('อาการช้า')
  ) {
    return 'ซอฟต์แวร์';
  }

  // 5. Default: อุปกรณ์ IT
  return 'อุปกรณ์ IT';
};

interface AdminDashboardProps {
  branches: Branch[];
  assets: Asset[];
  tickets: MaintenanceTicket[];
  onAddBranch: (branch: Branch) => void;
  onEditBranch: (branch: Branch) => void;
  onDeleteBranch: (id: string) => boolean; // returns success status
  onAddAsset: (asset: Asset) => void;
  onEditAsset: (asset: Asset) => void;
  onDeleteAsset: (id: string) => boolean;
  onUpdateTicket: (updatedTicket: MaintenanceTicket, notificationLogs: NotificationLog[]) => void;
  adminTab?: 'analytics' | 'tech' | 'branches' | 'assets' | 'transfers' | 'managers';
  setAdminTab?: (tab: 'analytics' | 'tech' | 'branches' | 'assets' | 'transfers' | 'managers') => void;
  assetTransfers?: AssetTransfer[];
  onUpdateTransfer?: (transfer: AssetTransfer) => void;
}

export default function AdminDashboard({
  branches,
  assets,
  tickets,
  onAddBranch,
  onEditBranch,
  onDeleteBranch,
  onAddAsset,
  onEditAsset,
  onDeleteAsset,
  onUpdateTicket,
  adminTab: externalAdminTab,
  setAdminTab: externalSetAdminTab,
  assetTransfers = [],
  onUpdateTransfer,
}: AdminDashboardProps) {
  // Tabs within Admin Dashboard
  const [localAdminTab, setLocalAdminTab] = useState<'analytics' | 'tech' | 'branches' | 'assets' | 'transfers'>('analytics');
  
  const adminTab = externalAdminTab !== undefined ? externalAdminTab : localAdminTab;
  const setAdminTab = externalSetAdminTab !== undefined ? externalSetAdminTab : setLocalAdminTab;
  
  // Filtering branch code to zoom analytics
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>('All');

  // Rich Search and filter controls for ticket inspection
  const [ticketSearchQuery, setTicketSearchQuery] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<string>('All');
  const [ticketUrgencyFilter, setTicketUrgencyFilter] = useState<string>('All');
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('cards');

  // Load tech assets from localStorage for central spare-parts loaning intelligence
  const [techAssets, setTechAssets] = useState<any[]>([]);

  React.useEffect(() => {
    const loadTechAssets = () => {
      const saved = localStorage.getItem('mnt_db_tech_assets_v1');
      if (saved) {
        try {
          setTechAssets(JSON.parse(saved));
        } catch (e) {
          console.error(e);
        }
      }
    };
    loadTechAssets();
    window.addEventListener('storage', loadTechAssets);
    return () => {
      window.removeEventListener('storage', loadTechAssets);
    };
  }, []);

  const loanStats = useMemo(() => {
    // filter only assets that have a loanedBranchId
    const loaned = techAssets.filter(asset => !!asset.loanedBranchId);
    
    // count how many devices per branch
    const branchCounts: { [branchId: string]: { id: string; branchCode: string; branchName: string; count: number; items: any[] } } = {};
    
    loaned.forEach(asset => {
      const bId = asset.loanedBranchId;
      const branch = branches.find(b => b.id === bId);
      if (branch) {
        if (!branchCounts[bId]) {
          branchCounts[bId] = {
            id: bId,
            branchCode: branch.code,
            branchName: branch.name,
            count: 0,
            items: []
          };
        }
        branchCounts[bId].count += 1;
        branchCounts[bId].items.push(asset);
      }
    });

    const activeLoanBranches = Object.values(branchCounts).sort((a, b) => b.count - a.count);

    return {
      totalLoaned: loaned.length,
      activeLoanBranches
    };
  }, [techAssets, branches]);

  // Master Branch Form State
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [branchFormCode, setBranchFormCode] = useState('');
  const [branchFormName, setBranchFormName] = useState('');
  const [branchFormUsername, setBranchFormUsername] = useState('');
  const [branchFormPassword, setBranchFormPassword] = useState('');

  // Master Asset Form State
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [assetFormCode, setAssetFormCode] = useState('');
  const [assetFormName, setAssetFormName] = useState('');
  const [assetFormBranchId, setAssetFormBranchId] = useState('');
  const [assetFormCategory, setAssetFormCategory] = useState('อุปกรณ์ IT');
  const [assetFormStatus, setAssetFormStatus] = useState<'Active' | 'Under Maintenance' | 'Inactive'>('Active');
  const [assetFormImageUrl, setAssetFormImageUrl] = useState('');

  // Search terms for CRUD lists
  const [branchSearch, setBranchSearch] = useState('');
  const [assetSearch, setAssetSearch] = useState('');

  // Pagination states for Asset Master Table (Assets CRUD)
  const [assetPage, setAssetPage] = useState(1);
  const [assetsPerPage, setAssetsPerPage] = useState(15);
  const [assetPageInput, setAssetPageInput] = useState('1');

  // Reset page when search term changes
  React.useEffect(() => {
    setAssetPage(1);
    setAssetPageInput('1');
  }, [assetSearch]);

  // Filter state for time period: 'all' | 'daily' | 'monthly' | 'yearly' | 'last3days' | 'lastMonth' | 'lastYear' | 'custom'
  const [timePeriod, setTimePeriod] = useState<'all' | 'daily' | 'monthly' | 'yearly' | 'last3days' | 'lastMonth' | 'lastYear' | 'custom'>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Admin Transfer Workflow States
  const [adminTransferSearch, setAdminTransferSearch] = useState('');
  const [adminTransferStatusFilter, setAdminTransferStatusFilter] = useState('All');
  const [adminTransferSelectedPdf, setAdminTransferSelectedPdf] = useState<AssetTransfer | null>(null);
  const [auditAssetCode, setAuditAssetCode] = useState<string>('');
  const [auditSearchQuery, setAuditSearchQuery] = useState<string>('');

  // --- DYNAMIC MANAGERS MANAGEMENT STATE ---
  const [managers, setManagers] = useState<any[]>(() => {
    const raw = localStorage.getItem('mnt_db_managers');
    if (raw) {
      try { return JSON.parse(raw); } catch (e) { console.error(e); }
    }
    const defaultManager = {
      id: 'm1',
      username: 'bm01',
      password: '123456',
      name: 'ผู้จัดการสาขากรุงเทพ (BM01)',
      branchIds: branches.map(b => b.id)
    };
    return [defaultManager];
  });

  const saveManagersToStorage = (updatedList: any[]) => {
    setManagers(updatedList);
    localStorage.setItem('mnt_db_managers', JSON.stringify(updatedList));
  };

  const [isManagerModalOpen, setIsManagerModalOpen] = useState(false);
  const [editingManager, setEditingManager] = useState<any | null>(null);
  const [managerFormUsername, setManagerFormUsername] = useState('');
  const [managerFormPassword, setManagerFormPassword] = useState('');
  const [managerFormName, setManagerFormName] = useState('');
  const [managerFormBranchIds, setManagerFormBranchIds] = useState<string[]>([]);
  const [managerSearchQuery, setManagerSearchQuery] = useState('');

  const handleOpenAddManager = () => {
    setEditingManager(null);
    setManagerFormUsername('');
    setManagerFormPassword('');
    setManagerFormName('');
    setManagerFormBranchIds([]);
    setIsManagerModalOpen(true);
  };

  const handleOpenEditManager = (mgr: any) => {
    setEditingManager(mgr);
    setManagerFormUsername(mgr.username);
    setManagerFormPassword(mgr.password);
    setManagerFormName(mgr.name);
    setManagerFormBranchIds(mgr.branchIds || []);
    setIsManagerModalOpen(true);
  };

  const handleSaveManager = (e: React.FormEvent) => {
    e.preventDefault();
    if (!managerFormUsername.trim() || !managerFormPassword.trim() || !managerFormName.trim()) {
      alert('กรุณากรอกข้อมูลให้ครบถ้วนก่อนการบันทึก');
      return;
    }

    const usernameLower = managerFormUsername.trim().toLowerCase();

    // Check duplicate username if adding new
    const isDuplicate = managers.some(m => m.username.toLowerCase() === usernameLower && (!editingManager || m.id !== editingManager.id));
    if (isDuplicate) {
      alert('มีชื่อผู้ใช้งาน (Username) นี้อยู่ในระบบแล้ว กรุณาเลือกชื่อบัญชีอื่น');
      return;
    }

    if (editingManager) {
      // Edit
      const updated = managers.map(m => m.id === editingManager.id ? {
        ...m,
        username: usernameLower,
        password: managerFormPassword.trim(),
        name: managerFormName.trim(),
        branchIds: managerFormBranchIds
      } : m);
      saveManagersToStorage(updated);
    } else {
      // Create
      const newMgr = {
        id: 'mgr-' + Date.now(),
        username: usernameLower,
        password: managerFormPassword.trim(),
        name: managerFormName.trim(),
        branchIds: managerFormBranchIds
      };
      saveManagersToStorage([...managers, newMgr]);
    }

    setIsManagerModalOpen(false);
  };

  const handleDeleteManager = (id: string, name: string) => {
    if (confirm(`คุณแน่ใจหรือไม่ที่จะลบผู้จัดการ "${name}" ออกจากระบบ?`)) {
      const filtered = managers.filter(m => m.id !== id);
      saveManagersToStorage(filtered);
    }
  };

  // Filtered tickets based on selected time period
  const filteredTickets = useMemo(() => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0]; // "2026-05-22"
    const curYear = today.getFullYear();
    const curMonth = today.getMonth();

    return tickets.filter(t => {
      const tDate = new Date(t.createdAt);
      if (isNaN(tDate.getTime())) return true; // handle fallback

      if (timePeriod === 'custom') {
        if (startDate) {
          const s = new Date(startDate);
          s.setHours(0,0,0,0);
          if (tDate < s) return false;
        }
        if (endDate) {
          const e = new Date(endDate);
          e.setHours(23,59,59,999);
          if (tDate > e) return false;
        }
        return true;
      }

      if (timePeriod === 'all') return true;

      if (timePeriod === 'daily') {
        const tStr = t.createdAt.split('T')[0];
        return tStr === todayStr;
      }
      if (timePeriod === 'last3days') {
        const d_3 = new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000);
        return tDate >= d_3;
      }
      if (timePeriod === 'monthly') {
        return tDate.getFullYear() === curYear && tDate.getMonth() === curMonth;
      }
      if (timePeriod === 'lastMonth') {
        const targetMonth = curMonth === 0 ? 11 : curMonth - 1;
        const targetYear = curMonth === 0 ? curYear - 1 : curYear;
        return tDate.getFullYear() === targetYear && tDate.getMonth() === targetMonth;
      }
      if (timePeriod === 'yearly') {
        return tDate.getFullYear() === curYear;
      }
      if (timePeriod === 'lastYear') {
        return tDate.getFullYear() === curYear - 1;
      }
      return true;
    });
  }, [tickets, timePeriod, startDate, endDate]);

  // --- ANALYTICS COMPLEX CALCULATIONS ---
  const stats = useMemo(() => {
    const total = filteredTickets.length;
    const pending = filteredTickets.filter(t => t.status === 'Pending').length;
    const inProgress = filteredTickets.filter(t => t.status === 'In Progress').length;
    const resolved = filteredTickets.filter(t => t.status === 'Resolved').length;
    
    // Total budget spent calculations
    let totalBudget = 0;
    filteredTickets.forEach(ticket => {
      if (ticket.spareParts && ticket.spareParts.length > 0) {
        ticket.spareParts.forEach(p => {
          totalBudget += (p.quantity * p.unitPrice);
        });
      }
    });

    const criticalCount = filteredTickets.filter(t => t.urgency === 'Critical' && t.status !== 'Resolved').length;

    return { total, pending, inProgress, resolved, totalBudget, criticalCount };
  }, [filteredTickets]);

  // Map out cases across all 18 branches manually or dynamically to make sure ALL 18 BRANCHES show up even with 0 cases!
  const branchesChartData = useMemo(() => {
    return branches.map(b => {
      const branchTickets = filteredTickets.filter(t => t.branchId === b.id);
      return {
        id: b.id,
        code: b.code,
        name: b.name,
        total: branchTickets.length,
        pending: branchTickets.filter(t => t.status === 'Pending').length,
        inProgress: branchTickets.filter(t => t.status === 'In Progress').length,
        resolved: branchTickets.filter(t => t.status === 'Resolved').length,
        critical: branchTickets.filter(t => t.urgency === 'Critical').length,
      };
    }).sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
  }, [branches, filteredTickets]);

  // Max ticket count to calculate chart percentage relative heights nicely
  const maxTicketCount = useMemo(() => {
    const counts = branchesChartData.map(b => b.total);
    const maxVal = Math.max(...counts);
    return maxVal > 0 ? maxVal : 5;
  }, [branchesChartData]);

  // Find top reporting branch
  const topReportingBranch = useMemo(() => {
    const counts: { [branchId: string]: number } = {};
    filteredTickets.forEach(t => {
      counts[t.branchId] = (counts[t.branchId] || 0) + 1;
    });

    let maxCount = 0;
    let maxBranchId = '';
    Object.entries(counts).forEach(([bId, score]) => {
      if (score > maxCount) {
        maxCount = score;
        maxBranchId = bId;
      }
    });

    const branch = branches.find(b => b.id === maxBranchId);
    return { branch, count: maxCount };
  }, [filteredTickets, branches]);

  // Calculate issue type categories breakdown
  const categoryStats = useMemo(() => {
    let itCount = 0;
    let crmCount = 0;
    let internetCount = 0;
    let softwareCount = 0;
    let ipphoneCount = 0;

    filteredTickets.forEach(t => {
      const asset = assets.find(a => a.id === t.assetId);
      const categoryRaw = t.category || (asset ? asset.category : '');
      const nameRaw = asset ? asset.name : '';
      const detailRaw = t.issueDetail || '';

      const normalized = getNormalizedCategory(categoryRaw, nameRaw, detailRaw);

      if (normalized === 'อุปกรณ์ IT') itCount++;
      else if (normalized === 'ระบบ CRM / โปรแกรมขาย') crmCount++;
      else if (normalized === 'อินเตอร์เน็ต') internetCount++;
      else if (normalized === 'ซอฟต์แวร์') softwareCount++;
      else if (normalized === 'IP phone (โทรเครื่องดำ)') ipphoneCount++;
    });

    const total = itCount + crmCount + internetCount + softwareCount + ipphoneCount;

    return {
      it: { count: itCount, pct: total > 0 ? Math.round((itCount * 100) / total) : 0 }, // fallback to round nicely
      crm: { count: crmCount, pct: total > 0 ? Math.round((crmCount * 100) / total) : 0 },
      internet: { count: internetCount, pct: total > 0 ? Math.round((internetCount * 100) / total) : 0 },
      software: { count: softwareCount, pct: total > 0 ? Math.round((softwareCount * 100) / total) : 0 },
      ipphone: { count: ipphoneCount, pct: total > 0 ? Math.round((ipphoneCount * 100) / total) : 0 },
      total
    };
  }, [filteredTickets, assets]);

  // Filtered tickets listed at bottom of analytics view
  const activeAnalyticsTickets = useMemo(() => {
    if (selectedBranchFilter === 'All') return filteredTickets;
    return filteredTickets.filter(t => t.branchId === selectedBranchFilter);
  }, [selectedBranchFilter, filteredTickets]);

  // Combine multiple filters: status, urgency, search text query for advanced analysis
  const finalFilteredTickets = useMemo(() => {
    let list = activeAnalyticsTickets;

    // Filter by ticket status
    if (ticketStatusFilter !== 'All') {
      list = list.filter(t => t.status === ticketStatusFilter);
    }

    // Filter by urgency
    if (ticketUrgencyFilter !== 'All') {
      list = list.filter(t => t.urgency === ticketUrgencyFilter);
    }

    // Filter by search query (keywords)
    if (ticketSearchQuery.trim() !== '') {
      const q = ticketSearchQuery.toLowerCase();
      list = list.filter(t => {
        const branch = branches.find(b => b.id === t.branchId);
        const asset = assets.find(a => a.id === t.assetId);
        return (
          t.ticketNo.toLowerCase().includes(q) ||
          t.reporterName.toLowerCase().includes(q) ||
          (t.issueDetail || '').toLowerCase().includes(q) ||
          (t.technicianNotes || '').toLowerCase().includes(q) ||
          (branch?.name || '').toLowerCase().includes(q) ||
          (branch?.code || '').toLowerCase().includes(q) ||
          (asset?.name || '').toLowerCase().includes(q) ||
          (asset?.code || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q)
        );
      });
    }

    return list;
  }, [activeAnalyticsTickets, ticketStatusFilter, ticketUrgencyFilter, ticketSearchQuery, branches, assets]);

  // --- CRUD HANDLERS ---
  const handleOpenBranchForm = (branch: Branch | null = null) => {
    if (branch) {
      setEditingBranch(branch);
      setBranchFormCode(branch.code);
      setBranchFormName(branch.name);
      setBranchFormUsername(branch.username || branch.code.toLowerCase());
      setBranchFormPassword(branch.password || '123456');
    } else {
      setEditingBranch(null);
      // Auto assign next BR code
      const codes = branches.map(b => parseInt(b.code.replace('BR', ''), 10) || 0);
      const nextNum = codes.length > 0 ? Math.max(...codes) + 1 : 1;
      const formattedCode = `BR${String(nextNum).padStart(2, '0')}`;
      setBranchFormCode(formattedCode);
      setBranchFormName('');
      setBranchFormUsername(formattedCode.toLowerCase());
      setBranchFormPassword('123456');
    }
    setIsBranchModalOpen(true);
  };

  const handleSaveBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchFormCode.trim() || !branchFormName.trim()) {
      alert('กรุณากรอกข้อมูลรหัสและชื่อสาขา');
      return;
    }

    const usernameVal = branchFormUsername.trim() || branchFormCode.trim().toLowerCase();
    const passwordVal = branchFormPassword.trim() || '123456';

    if (editingBranch) {
      onEditBranch({
        ...editingBranch,
        code: branchFormCode.trim(),
        name: branchFormName.trim(),
        username: usernameVal,
        password: passwordVal,
      });
    } else {
      onAddBranch({
        id: `b_${Date.now()}`,
        code: branchFormCode.trim(),
        name: branchFormName.trim(),
        username: usernameVal,
        password: passwordVal,
      });
    }
    setIsBranchModalOpen(false);
  };

  const handleDeleteBranchClick = (id: string) => {
    const success = onDeleteBranch(id);
    if (!success) {
      alert('ไม่สามารถลบสาขานี้ได้ เนื่องจากพบข้อมูลอุปกรณ์ทรัพย์สินที่ผูกอยู่ติดกับวิชาสาขานี้ กรุณาย้ายทรัพย์สินออกก่อนลบ!');
    }
  };

  const handleOpenAssetForm = (asset: Asset | null = null) => {
    if (asset) {
      setEditingAsset(asset);
      setAssetFormCode(asset.code);
      setAssetFormName(asset.name);
      setAssetFormBranchId(asset.branchId);
      setAssetFormCategory(asset.category);
      setAssetFormStatus(asset.status);
      setAssetFormImageUrl(asset.imageUrl || '');
    } else {
      setEditingAsset(null);
      setAssetFormCode('');
      setAssetFormName('');
      setAssetFormBranchId(branches[0]?.id || '');
      setAssetFormCategory('IT');
      setAssetFormStatus('Active');
      setAssetFormImageUrl('');
    }
    setIsAssetModalOpen(true);
  };

  // Auto generator for Asset code during creation
  const handleAssetFormBranchChange = (branchId: string) => {
    setAssetFormBranchId(branchId);
    const branch = branches.find(b => b.id === branchId);
    if (branch) {
      // Find maximum asset index of this branch
      const branchAssets = assets.filter(a => a.branchId === branchId);
      const codes = branchAssets.map(a => {
        const parts = a.code.split('-');
        const lastPart = parts[parts.length - 1];
        return parseInt(lastPart, 10) || 0;
      });
      const nextNum = codes.length > 0 ? Math.max(...codes) + 1 : 1;
      setAssetFormCode(`AST-${branch.code}-${String(nextNum).padStart(3, '0')}`);
    }
  };

  const handleSaveAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetFormCode.trim() || !assetFormName.trim() || !assetFormBranchId) {
      alert('กรุณากรอกข้อมูลรหัส, ชื่อ และเลือกสาขาของทรัพย์สิน');
      return;
    }

    if (editingAsset) {
      onEditAsset({
        ...editingAsset,
        code: assetFormCode.trim(),
        name: assetFormName.trim(),
        branchId: assetFormBranchId,
        category: assetFormCategory,
        status: assetFormStatus,
        imageUrl: assetFormImageUrl,
      });
    } else {
      onAddAsset({
        id: `a_${Date.now()}`,
        code: assetFormCode.trim(),
        name: assetFormName.trim(),
        branchId: assetFormBranchId,
        category: assetFormCategory,
        status: assetFormStatus,
        imageUrl: assetFormImageUrl,
      });
    }
    setIsAssetModalOpen(false);
  };

  const handleDeleteAssetClick = (id: string) => {
    const success = onDeleteAsset(id);
    if (!success) {
      alert('ไม่สามารถลบทรัพย์สินนี้ได้ เนื่องจากตรวจพบประวัติตั๋วใบแจ้งซ่อมผูกกับรหัสทรัพย์สินนี้อยู่เพื่อความถูกต้องด้านคลังบัญชี!');
    }
  };

  // Searching filter lists
  const filteredBranchesList = branches.filter(b => 
    b.code.toLowerCase().includes(branchSearch.toLowerCase()) ||
    b.name.toLowerCase().includes(branchSearch.toLowerCase())
  );

  const filteredAssetsList = assets.filter(a => {
    const branch = branches.find(b => b.id === a.branchId);
    const searchLow = assetSearch.toLowerCase();
    return (
      a.code.toLowerCase().includes(searchLow) ||
      a.name.toLowerCase().includes(searchLow) ||
      a.category.toLowerCase().includes(searchLow) ||
      branch?.name.toLowerCase().includes(searchLow) ||
      branch?.code.toLowerCase().includes(searchLow)
    );
  });

  const totalAssetPages = Math.max(1, Math.ceil(filteredAssetsList.length / assetsPerPage));
  const paginatedAssetsList = useMemo(() => {
    const start = (assetPage - 1) * assetsPerPage;
    return filteredAssetsList.slice(start, start + assetsPerPage);
  }, [filteredAssetsList, assetPage, assetsPerPage]);

  return (
    <div id="admin_dashboard_wrapper" className="space-y-6">

      {adminTab === 'analytics' ? (
        <div className="space-y-6">
          {/* Interactive Time-Period Filters Header Card */}
          <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-5 md:p-6 shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="text-[10px] text-amber-400 font-extrabold uppercase tracking-widest block mb-1">
                📅 ANALYTICS TIME-PERIOD FILTER & REPORT HUB
              </span>
              <h3 className="text-md md:text-lg font-bold flex items-center gap-2">
                ศูนย์สรุปรายงานสถิติแจ้งซ่อมแยกตามช่วงเวลา
              </h3>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                คัดกรองข้อมูลภาพรวมซ่อมบำรุงในระบบแบบเรียลไทม์ (รายวัน / ย้อนหลัง 3 วัน / รายเดือน / เดือนที่แล้ว / รายปี / ปีที่แล้ว) ตรวจสอบความถี่สะสม และจำแนกระบบและฮาร์ดแวร์ที่ชำรุดเสียหาย
              </p>
            </div>
            
            {/* Unified Time Period Filter Dropdown styled like an input group */}
            <div className="flex flex-wrap items-center gap-3 shrink-0 self-start md:self-auto select-none">
              <div className="flex items-center border border-slate-700/80 rounded-xl overflow-hidden bg-slate-800 h-10 shadow-sm">
                <span className="bg-slate-700 text-slate-200 px-4.5 py-2.5 text-xs font-black font-sans border-r border-slate-700/60 shrink-0 flex items-center h-full">
                  📅 คัดกรอง
                </span>
                <select
                  id="admin_time_period_filter"
                  value={timePeriod}
                  onChange={(e) => setTimePeriod(e.target.value as any)}
                  className="bg-slate-800 text-amber-400 px-3.5 py-2 text-xs font-extrabold font-sans cursor-pointer focus:outline-none pr-8 hover:text-white transition-colors h-full flex items-center"
                  style={{
                    WebkitAppearance: 'none',
                    MozAppearance: 'none',
                    appearance: 'none',
                    backgroundImage: `url("data:image/svg+xml;utf8,<svg fill='%23fbbf24' viewBox='0 0 24 24' xmlns='http://www.w3.org/2000/svg' width='16' height='16'><path d='M7 10l5 5 5-5z'/></svg>")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 8px center',
                  }}
                >
                  <option value="all">📅 แสดงทั้งหมด (All)</option>
                  <option value="daily">☀️ วันนี้ (Daily)</option>
                  <option value="last3days">⏳ 3 วันที่แล้ว (Last 3 Days)</option>
                  <option value="monthly">🌙 เดือนนี้ (Monthly)</option>
                  <option value="lastMonth">📅 เดือนที่แล้ว (Last Month)</option>
                  <option value="yearly">⏳ ปีนี้ (Yearly)</option>
                  <option value="lastYear">⏳ ปีที่แล้ว (Last Year)</option>
                  <option value="custom">📅 เลือกช่วงวันที่เอง (Custom Range)</option>
                </select>
              </div>

              {/* Show date range controls if timePeriod === 'custom' */}
              {timePeriod === 'custom' && (
                <div className="flex items-center gap-1 bg-slate-800 border border-slate-705 rounded-xl overflow-hidden px-3.5 py-1.5 h-10 shadow-sm">
                  <span className="text-slate-400 font-bold text-xs shrink-0">ตั้งแต่</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="bg-transparent border-0 text-amber-400 font-bold focus:outline-none focus:ring-0 text-xs cursor-pointer w-28 uppercase shrink-0"
                  />
                  <span className="text-slate-400 font-bold text-xs px-1 shrink-0">ถึง</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="bg-transparent border-0 text-amber-400 font-bold focus:outline-none focus:ring-0 text-xs cursor-pointer w-28 uppercase shrink-0"
                  />
                  {(startDate || endDate) && (
                    <button
                      type="button"
                      onClick={() => { setStartDate(''); setEndDate(''); }}
                      className="text-[10px] text-rose-450 bg-rose-500/10 hover:bg-rose-500/20 font-bold rounded-md px-2 py-1 transition-all cursor-pointer shrink-0 ml-1.5 animate-pulse"
                    >
                      ล้างค่า
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Top Numeric Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 md:p-5 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 block uppercase">งานชำรุดสะสม</span>
              <span className="text-xl md:text-2xl font-black text-slate-900 font-mono block mt-1">
                {stats.total} เคส
              </span>
            </div>

            <div className="bg-red-50/50 border border-red-200 rounded-xl p-4 md:p-5 shadow-xs">
              <span className="text-[10px] font-bold text-rose-500 block uppercase flex items-center gap-1">
                <span>⚡ ความรุนแรงค้างซ่อม (Critical)</span>
              </span>
              <span className="text-xl md:text-2xl font-black text-red-700 font-mono block mt-1">
                {stats.criticalCount} เคส
              </span>
            </div>

            <div className="bg-amber-50/50 border border-amber-250 rounded-xl p-4 md:p-5 shadow-xs">
              <span className="text-[10px] font-bold text-amber-700 block uppercase">รอดำเนินการซ่อมบำรุง</span>
              <span className="text-xl md:text-2xl font-black text-amber-800 font-mono block mt-1">
                {stats.pending + stats.inProgress} เคส
              </span>
            </div>

            <div className="bg-emerald-50/50 border border-emerald-250 rounded-xl p-4 md:p-5 shadow-xs">
              <span className="text-[10px] font-bold text-emerald-700 block uppercase">เบิกงบอะไหล่จริงรวม</span>
              <span className="text-xl md:text-2xl font-black text-emerald-800 font-mono block mt-1">
                {stats.totalBudget.toLocaleString('th-TH')} บ.
              </span>
            </div>

            <div className="bg-indigo-50/55 border border-indigo-200 rounded-xl p-4 md:p-5 shadow-xs col-span-2 sm:col-span-1 lg:col-span-1">
              <span className="text-[10px] font-bold text-indigo-700 block uppercase">เครื่องสำรองถูกยืม</span>
              <span className="text-xl md:text-2xl font-black text-indigo-950 font-mono block mt-1">
                {loanStats.totalLoaned} เครื่อง
              </span>
            </div>
          </div>

          {/* New Bento Dashboard Reports */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Bento Card 1: Top Reporting Branch */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    🏆 สาขาที่ยอดแจ้งซ่อมสูงสุด (Top Branch)
                  </span>
                  <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full border border-amber-200">
                    RANK #1
                  </span>
                </div>
                
                {topReportingBranch.branch ? (
                  <div className="space-y-4">
                    <div className="bg-amber-50/40 rounded-xl p-3 border border-amber-200/60 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-amber-400 font-black shrink-0 text-xs shadow-3xs border border-slate-800">
                        {topReportingBranch.branch.code}
                      </div>
                      <div className="leading-tight">
                        <span className="text-[9.5px] text-amber-800 font-extrabold block">สาขาที่ส่งสถิติซ่อมสูงสุด</span>
                        <h4 className="text-xs font-black text-slate-900 mt-0.5 truncate max-w-[190px]" title={topReportingBranch.branch.name}>
                          {topReportingBranch.branch.name}
                        </h4>
                      </div>
                    </div>
                    
                    <div>
                      <span className="text-4xl font-black text-slate-900 font-mono tracking-tight leading-none">
                        {topReportingBranch.count}
                      </span>
                      <span className="text-xs text-slate-500 font-bold ml-1.5 inline-block">เคสขัดข้องในช่วงเวลานี้</span>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                      <p className="text-[10px] text-slate-500 leading-relaxed font-medium">
                        📍 ที่ตั้งเป้าหมาย: <span className="font-bold text-slate-700">{topReportingBranch.branch.location || 'สำนักงานสาขาหลัก'}</span>
                      </p>
                    </div>
                    
                    <p className="text-[10px] text-slate-400 leading-normal font-medium">
                      คำนวณจากบันทึกส่งเรื่องในฐานข้อมูล หากเปลี่ยนตัวกรองเวลา (รายวัน/รายเดือน) สถิติจะคำนวณใหม่โดยทันที
                    </p>
                  </div>
                ) : (
                  <div className="py-12 text-center text-slate-400 space-y-2 flex flex-col items-center justify-center h-48">
                    <Layers className="w-8 h-8 text-slate-300" />
                    <p className="text-xs font-bold text-slate-500">ยินดีด้วย! ไม่มีเคสชำรุดค้างซ่อม</p>
                    <p className="text-[10px] text-slate-400">ในตารางช่วงเวลาที่คุณเลือก</p>
                  </div>
                )}
              </div>
            </div>

            {/* Bento Card 2: Categorized Issue Breakdown */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    🔧 จำแนกปัญหาประเภทเรื่องที่แจ้งซ่อม (Issue Categories & Systems)
                  </span>
                  <span className="text-[10px] font-black text-slate-800 font-mono bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                    รวม {categoryStats.total} เรื่อง
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* IT Category */}
                  <div className="bg-indigo-50/40 p-3 rounded-xl border border-indigo-100/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-indigo-500" />
                        <span className="text-xs font-black text-indigo-950">💻 อุปกรณ์ IT</span>
                      </div>
                      <span className="text-xs font-black text-indigo-808 font-mono">
                        {categoryStats.it.count} เคส ({categoryStats.it.pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div style={{ width: `${categoryStats.it.pct}%` }} className="bg-gradient-to-r from-indigo-500 to-indigo-600 h-full rounded-full transition-all duration-305" />
                    </div>
                    <span className="text-[9.5px] text-slate-400 font-medium block leading-tight">
                      เช่น เครื่องคอมพิวเตอร์พกพก, มอนิเตอร์, พรินเตอร์กระดาษติด, กล้องวงจรปิด, สแกนเนอร์บาร์โค้ด
                    </span>
                  </div>

                  {/* CRM Category */}
                  <div className="bg-teal-50/40 p-3 rounded-xl border border-teal-100/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-teal-500" />
                        <span className="text-xs font-black text-teal-950">📊 ระบบ CRM / โปรแกรมขาย</span>
                      </div>
                      <span className="text-xs font-black text-teal-800 font-mono">
                        {categoryStats.crm.count} เคส ({categoryStats.crm.pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div style={{ width: `${categoryStats.crm.pct}%` }} className="bg-gradient-to-r from-teal-500 to-teal-600 h-full rounded-full transition-all duration-305" />
                    </div>
                    <span className="text-[9.5px] text-slate-400 font-medium block leading-tight">
                      เช่น โปรแกรมบันทึกการขาย, ปัญหาระบบสมาชิก/หน้าร้าน, ระบบหลังบ้านพอร์ทัลลูกค้าสัมพันธ์
                    </span>
                  </div>

                  {/* Internet Category */}
                  <div className="bg-amber-50/45 p-3 rounded-xl border border-amber-100/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500" />
                        <span className="text-xs font-black text-amber-955">🌐 อินเตอร์เน็ต / เครือข่าย</span>
                      </div>
                      <span className="text-xs font-black text-amber-800 font-mono">
                        {categoryStats.internet.count} เคส ({categoryStats.internet.pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div style={{ width: `${categoryStats.internet.pct}%` }} className="bg-gradient-to-r from-amber-500 to-amber-600 h-full rounded-full transition-all duration-305" />
                    </div>
                    <span className="text-[9.5px] text-slate-400 font-medium block leading-tight">
                      เช่น สัญญาณ Wi-Fi หลุดบ่อย, เราเตอร์ล่มเสาสัญญาณดับ, สายแลนหรือตู้สวิตช์อินเตอร์เน็ตขัดข้อง
                    </span>
                  </div>

                  {/* Software Category */}
                  <div className="bg-purple-50/40 p-3 rounded-xl border border-purple-100/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-purple-500" />
                        <span className="text-xs font-black text-purple-950">💿 ซอฟต์แวร์ / ระบบปฏิบัติการ</span>
                      </div>
                      <span className="text-xs font-black text-purple-708 font-mono">
                        {categoryStats.software.count} เคส ({categoryStats.software.pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div style={{ width: `${categoryStats.software.pct}%` }} className="bg-gradient-to-r from-purple-500 to-purple-600 h-full rounded-full transition-all duration-305" />
                    </div>
                    <span className="text-[9.5px] text-slate-400 font-medium block leading-tight">
                      เช่น ติดไวรัส, ลงโปรแกรมผิดกฎองค์กร, ซอฟแวร์ทำงานช้าค้างชำรุดเสียหาย, และเปิด Windows ไม่สำเร็จ
                    </span>
                  </div>

                  {/* IP Phone Category */}
                  <div className="bg-rose-50/40 p-3 rounded-xl border border-rose-100/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        <span className="text-xs font-black text-rose-950">📞 IP phone (โทรเครื่องดำ)</span>
                      </div>
                      <span className="text-xs font-black text-rose-800 font-mono">
                        {categoryStats.ipphone.count} เคส ({categoryStats.ipphone.pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div style={{ width: `${categoryStats.ipphone.pct}%` }} className="bg-gradient-to-r from-rose-500 to-rose-600 h-full rounded-full transition-all duration-305" />
                    </div>
                    <span className="text-[9.5px] text-slate-400 font-medium block leading-tight">
                      เช่น โทรศัพท์ตั้งโต๊ะสาขา, หูฟังคอลเซ็นเตอร์, ปัญหาสายหลุดโทรออกไม่ได้, สัญญาณเสียงไม่ดี
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ================= 💻 NEW DESIGNED SECTION: สรุปรายงานการกระจายตัวเครื่องสำรองส่วนกลาง (Distributed Backup Device Loans) ================= */}
          <div className="bg-gradient-to-r from-indigo-50/70 to-slate-50/80 border border-indigo-200/85 rounded-2xl p-5 md:p-6 shadow-3xs text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-4 border-b border-indigo-100/60">
              <div>
                <span className="text-[10px] text-indigo-700 font-extrabold uppercase tracking-widest block mb-1">
                  💻 SPARE DEVICE CIRCULATION HUB
                </span>
                <h3 className="text-sm md:text-md font-black text-slate-900 flex items-center gap-2">
                  <span>สรุปการจัดสรรเครื่องสำรองประจำวิเคราะห์สาขา</span>
                </h3>
                <p className="text-[11px] text-slate-600 mt-1">
                  ตารางรายงานจำแนกสาขาที่อยู่ระหว่างหยิบยืมเครื่องสำรอง ดำเนินการโดยช่างผู้เชี่ยวชาญ คัดกรองจำนวนเครื่องและรายละเอียดเครื่องสำรองที่ถูกส่งมอบ
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto shrink-0">
                <span className="text-[10.5px] font-bold text-indigo-900 bg-white border border-indigo-200 rounded-lg px-3 py-1.5 shadow-3xs flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                  <span>สาขากำลังยืม: <b>{loanStats.activeLoanBranches.length}</b> สาขา</span>
                </span>
                <span className="text-[10.5px] font-bold text-slate-800 bg-indigo-250/30 border border-indigo-250/70 rounded-lg px-3 py-1.5 shadow-3xs">
                  ยอดรวมถูกยืม: 👤 <b>{loanStats.totalLoaned}</b> เครื่อง
                </span>
              </div>
            </div>

            {loanStats.activeLoanBranches.length === 0 ? (
              <div className="text-center py-8 bg-white/70 border border-dashed border-indigo-250/50 rounded-xl text-slate-400 text-xs">
                 ไม่มีคอมพิวเตอร์หรือเครื่องพิมพ์สำรองใดๆ ถูกยืมหมุนเวียน ณ สาขาต่างๆ ในขณะนี้ (เครื่องสำรองทั้งหมดสแตนด์บายอยู่ที่คลังส่วนกลางของช่าง)
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {loanStats.activeLoanBranches.map((loanBranch) => (
                  <div key={loanBranch.id} className="bg-white border border-indigo-105 rounded-xl p-4 shadow-3xs space-y-3.5 hover:border-indigo-300 transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-slate-900 text-white font-mono text-[10px] font-black rounded-sm">
                            {loanBranch.branchCode}
                          </span>
                          <h4 className="font-bold text-slate-900 text-xs truncate max-w-[145px]" title={loanBranch.branchName}>
                            {loanBranch.branchName}
                          </h4>
                        </div>
                        <span className="text-[11px] font-black bg-amber-100 text-amber-950 border border-amber-200 rounded-lg px-2.5 py-0.5 font-mono">
                          ยืม {loanBranch.count} ตู้/เครื่อง
                        </span>
                      </div>

                      <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                        {loanBranch.items.map((item) => (
                          <div key={item.id} className="bg-slate-50 border border-slate-150 rounded-lg p-2.5 space-y-1 text-left">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[9.5px] font-bold font-mono text-slate-500 bg-white border border-slate-100 px-1.5 py-0.2 rounded">
                                {item.code}
                              </span>
                              <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded">
                                {item.category}
                              </span>
                            </div>
                            <p className="text-[11px] font-bold text-slate-800 leading-tight">
                              {item.name}
                            </p>
                            {item.serialNumber && (
                              <p className="text-[9.5px] text-slate-500 font-mono">
                                S/N: {item.serialNumber}
                              </p>
                            )}
                            <p className="text-[9.5px] text-slate-500 flex items-center gap-1 mt-1">
                              <span>ช่างผู้รับผิดชอบ:</span>
                              <span className="font-bold text-indigo-950">{item.ownerTechnician}</span>
                            </p>
                            {item.notes && (
                              <p className="text-[10px] text-slate-600 italic bg-amber-50/40 p-1.5 rounded border border-amber-100/40 leading-tight mt-1">
                                💬 {item.notes}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Responsive 18-Branch SVG Frequency Bars */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <div className="sm:flex sm:items-center sm:justify-between mb-6">
              <div>
                <h3 className="text-md font-bold text-slate-900">
                  สถิติจำนวนเคสแจ้งซ่อมแยกตามรายสาขา (ครบถ้วนทั้ง 18 สำนักงานย่อย)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  คลิกที่แท่งแต่ละสาขาเพื่อคัดกรองรายละเอียดใบงานด้านล่างเพื่อตรวจสอบความเสียหาย
                </p>
              </div>
              <button
                onClick={() => setSelectedBranchFilter('All')}
                className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg font-bold transition mt-2 sm:mt-0"
              >
                แสดงสาขาทั้งหมด ({selectedBranchFilter === 'All' ? 'Active' : 'คลิกเคลียร์'})
              </button>
            </div>

            {/* SVG/HTML Multi Bar Visualization with nice styling - Responsive scrollable grid for all 18 branches */}
            <div className="pt-4 pb-2 overflow-x-auto pb-4 scrollbar-thin">
              <div 
                className="grid gap-2 border-b border-slate-200 pb-1 h-36 min-w-[720px] md:min-w-full items-end"
                style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}
              >
                {branchesChartData.map((b) => {
                  const percent = maxTicketCount > 0 ? (b.total * 100) / maxTicketCount : 0;
                  const isSelected = selectedBranchFilter === b.id;

                  return (
                    <div
                      key={b.id}
                      onClick={() => setSelectedBranchFilter(b.id)}
                      className="group flex flex-col items-center h-full justify-end cursor-pointer text-center relative"
                      title={`${b.name}: ${b.total} เคส`}
                    >
                      {/* Numeric bubble appearing above bar */}
                      {b.total > 0 && (
                        <span className="absolute -top-6 text-[10px] font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded opacity-90 transition transform group-hover:scale-115">
                          {b.total}
                        </span>
                      )}

                      {/* Visual Bar representation */}
                      <div className="w-full h-full flex items-end">
                        <div
                          style={{ height: `${Math.max(percent, b.total > 0 ? 8 : 4)}%` }}
                          className={`w-full rounded-t-xs transition-all duration-150 relative ${
                            b.total === 0 ? 'bg-slate-100 group-hover:bg-slate-200' :
                            isSelected ? 'bg-amber-600 ring-2 ring-amber-400' :
                            b.critical > 0 ? 'bg-rose-500 group-hover:bg-rose-600' :
                            'bg-slate-800 group-hover:bg-slate-900'
                          }`}
                        >
                          {/* Segment showing inProgress portion */}
                          {b.resolved > 0 && b.total > 0 && (
                            <div
                              style={{ height: `${(b.resolved * 100) / b.total}%` }}
                              className="absolute bottom-0 left-0 right-0 bg-emerald-400 rounded-t-2xs"
                            />
                          )}
                        </div>
                      </div>

                      {/* Code under the bar axis - Replaced with short branch name */}
                      <div className="h-9 flex items-center justify-center w-full overflow-hidden mt-1.5">
                        <span className={`text-[8px] sm:text-[9.5px] font-bold leading-tight line-clamp-2 text-center ${
                          isSelected ? 'text-amber-700 underline font-black scale-102' : 'text-slate-500 group-hover:text-slate-800'
                        }`} title={b.name}>
                          {b.name.replace('สาขา', '').split(' ')[0]}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Legends container */}
              <div className="flex flex-wrap gap-4 text-[10px] text-slate-500 mt-4 justify-center md:justify-start">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-slate-800 rounded-xs inline-block" /> ได้รับแจ้ง (Pending)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-emerald-400 rounded-xs inline-block" /> ซ่อมแซมเสร็จ (Resolved)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-rose-500 rounded-xs inline-block" /> มีเครื่องพังความเร่งด่วนวิกฤต (Critical)
                </span>
                <span className="flex items-center gap-1.5 font-semibold text-slate-800">
                  💡 แนะนำ: คลิกที่แท่งรหัสสาขาด้านบนเพื่อคัดกรองใบรายละเอียดซ่อมเฉพาะจุด
                </span>
              </div>
            </div>
          </div>

          {/* List filtered analytics ticket records */}
          <div className="bg-slate-900 border border-slate-950 rounded-3xl p-6 shadow-xl text-left text-white mt-4">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-slate-800">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 bg-amber-500 text-slate-950 rounded-lg text-[10px] font-black uppercase tracking-wider">
                    🔍 REPORT INSPECT CENTER
                  </span>
                  <h3 className="text-sm md:text-md font-extrabold text-white">
                    ศูนย์สืบค้นรายละเอียดและปัญหาแจ้งซ่อม (Comprehensive Issue & Repair Inspection)
                  </h3>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  รวบรวมข้อระบุความเสียหายจำแนกสินทรัพย์ และ "รายละเอียดอาการที่ชำรุดเสีย" (อะไรเสีย) ของแต่ละสาขา สามารถสลับดูแผงข้อมูลภาพรวมทั้งหมด หรือกรองเจาะเฉพาะสาขาได้ทันที
                </p>
              </div>

              {/* View Option Toggle */}
              <div className="flex bg-slate-800 p-0.5 rounded-xl self-start xl:self-auto shrink-0 border border-slate-700 select-none">
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    viewMode === 'cards' ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>แบบการ์ดประเมินอาการ (Card)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    viewMode === 'table' ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>แบบตารางแจกแจงละเอียด (Table)</span>
                </button>
              </div>
            </div>

            {/* Quick Interactive Multi-Filters Toolbar */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 py-5 border-b border-slate-800">
              {/* Filter 1: Branch Scope Selector (ภาพรวมทั้งหมด vs รายสาขา) */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-amber-500" />
                  <span>เป้าหมายขอบเขตสาขา (Branch Scope)</span>
                </label>
                <select
                  value={selectedBranchFilter}
                  onChange={(e) => setSelectedBranchFilter(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-xs text-white rounded-xl px-3 py-2.5 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 font-bold transition cursor-pointer"
                >
                  <option value="All" className="bg-slate-900 font-bold text-white">🌐 แสดงภาพรวมรวมทุกสาขา (Overall 18 Branches)</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id} className="bg-slate-900 font-medium">
                      [{b.code}] {b.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter 2: Ticket Status */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-emerald-500" />
                  <span>ควบคุมสถานะซ่อมแซม (Repair Status)</span>
                </label>
                <select
                  value={ticketStatusFilter}
                  onChange={(e) => setTicketStatusFilter(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-xs text-white rounded-xl px-3 py-2.5 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 font-bold transition cursor-pointer"
                >
                  <option value="All" className="bg-slate-900">ดูทั้งหมดทุกระยะ (All Statuses)</option>
                  <option value="Pending" className="bg-slate-900">⏳ รอดำเนินการ (Pending)</option>
                  <option value="In Progress" className="bg-slate-900">🔧 กำลังซ่อมบำรุง (In Progress)</option>
                  <option value="Resolved" className="bg-slate-900">✅ ซ่อมเสร็จสมบูรณ์ (Resolved)</option>
                </select>
              </div>

              {/* Filter 3: Urgency filter */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                  <span>ระดับความวิกฤตความเร่งด่วน</span>
                </label>
                <select
                  value={ticketUrgencyFilter}
                  onChange={(e) => setTicketUrgencyFilter(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-xs text-white rounded-xl px-3 py-2.5 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 font-bold transition cursor-pointer"
                >
                  <option value="All" className="bg-slate-900">ทุกระดับความเร่งด่วน (All Urgencies)</option>
                  <option value="Critical" className="bg-slate-900 text-red-400 font-bold">🔴 วิกฤตระดับสูงสุด (Critical Only)</option>
                  <option value="High" className="bg-slate-900 text-orange-400">🟠 ความเร่งด่วนสูง (High)</option>
                  <option value="Medium" className="bg-slate-900 text-yellow-400">🟡 ระดับมาตรฐานทั่วไป (Medium)</option>
                  <option value="Low" className="bg-slate-900 text-blue-400">🟢 บำรุงรักษาทั่วไปต่ำ (Low)</option>
                </select>
              </div>

              {/* Filter 4: Smart Search Input */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-indigo-400" />
                  <span>พิมพ์คำค้นสารสนเทศปัญหา (Search Database)</span>
                </label>
                <div className="relative text-slate-300">
                  <input
                    type="text"
                    value={ticketSearchQuery}
                    onChange={(e) => setTicketSearchQuery(e.target.value)}
                    placeholder="ค้นด้วยรหัสใบงาน, ชื่อทรัพย์สิน, อาการเสียหาย..."
                    className="w-full bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 rounded-xl pl-9 pr-8 py-2.5 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition"
                  />
                  <Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  {ticketSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setTicketSearchQuery('')}
                      className="absolute right-3 top-2 px-1 py-1 text-[10px] font-bold text-slate-450 hover:text-white"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Results Header Counters */}
            <div className="py-6">
              {/* Highlightive warning box when branch filter is active */}
              {selectedBranchFilter !== 'All' && (
                <div id="branch_active_warning_banner" className="mb-4 bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-left">
                  <div className="flex items-start gap-2.5">
                    <span className="text-lg">💡</span>
                    <div>
                      <h4 className="text-xs font-black text-amber-400 uppercase tracking-wider">อยู่ระหว่างฟิลเตอร์เจาะลึกเฉพาะสาขา (Branch Scope Active)</h4>
                      <p className="text-[10.5px] text-slate-300 font-semibold mt-0.5">ขณะนี้ระบบแสดงผลเฉพาะเคสส่งซ่อมของ <b>{branches.find(b => b.id === selectedBranchFilter)?.name}</b> อยู่ (ซ่อนเคสจากสาขาอื่นๆ ไว้ชั่วคราว)</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedBranchFilter('All')}
                    className="shrink-0 bg-amber-500 hover:bg-amber-600 font-black text-[10.5px] text-slate-950 px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-2xs hover:scale-102"
                  >
                    🌐 แสดงข้อมูลรวมทุกสาขา (Show All Branches)
                  </button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-300 mb-5 bg-slate-950 px-4 py-3 rounded-xl border border-slate-800 gap-2">
                <div>
                  💡 ตัวกรองกำลังแสดงข้อมูลใบงาน: <strong className="text-amber-400 font-mono font-black text-sm">{finalFilteredTickets.length}</strong> แฟ้มประวัติ 
                  {selectedBranchFilter === 'All' ? ' (จากทุกสาขาภาพรวม)' : ` (กรองเฉพาะ ${branches.find(b => b.id === selectedBranchFilter)?.name})`}
                </div>
                {(selectedBranchFilter !== 'All' || ticketSearchQuery || ticketStatusFilter !== 'All' || ticketUrgencyFilter !== 'All') && (
                  <button
                    onClick={() => {
                      setSelectedBranchFilter('All');
                      setTicketSearchQuery('');
                      setTicketStatusFilter('All');
                      setTicketUrgencyFilter('All');
                    }}
                    className="text-[10.5px] hover:text-white bg-slate-800 hover:bg-slate-750 px-3 py-1.5 rounded-lg text-amber-400 font-bold border border-slate-700 cursor-pointer flex items-center gap-1"
                  >
                    🔄 ล้างตัวกรองสะสมทั้งหมด (Reset All Filters)
                  </button>
                )}
              </div>

              {finalFilteredTickets.length === 0 ? (
                <div className="text-center py-16 bg-slate-950/40 border border-dashed border-slate-800 rounded-2xl flex flex-col items-center justify-center space-y-3">
                  <AlertTriangle className="w-9 h-9 text-slate-700 animate-bounce" />
                  <p className="text-xs font-bold text-slate-400">ไม่พบบันทึกการแจ้งซ่อมที่ตรงกับคีย์เวิร์ดในระบบภาพรวม</p>
                  <p className="text-[10px] text-slate-500">ท่านสามารถลองพิมพ์คำสืบค้นรหัสอื่น หรือเลือกขอบเขตสาขาเดิมใหม่อีกครั้ง</p>
                </div>
              ) : viewMode === 'cards' ? (
                /* Descriptive Card Grid layout explaining exactly what broke on which asset code */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {finalFilteredTickets.map((t) => {
                    const branch = branches.find(b => b.id === t.branchId);
                    const asset = assets.find(a => a.id === t.assetId);

                    return (
                      <div key={t.id} className="bg-slate-950/80 border border-slate-850 hover:border-slate-750 rounded-2xl p-5 shadow-sm hover:shadow-md flex flex-col justify-between transition-all space-y-4 relative group">
                        
                        <div className="space-y-2">
                          {/* Ticket ID & Urgent Status */}
                          <div className="flex justify-between items-center gap-2">
                            <span className="font-mono text-[10px] font-black text-amber-400 px-2 py-0.5 rounded-xs bg-slate-900 border border-slate-800">
                              🎟️ {t.ticketNo}
                            </span>
                            <span className={`text-[9.5px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                              t.status === 'Pending' ? 'bg-amber-950/40 text-amber-400 border-amber-900/60' :
                              t.status === 'In Progress' ? 'bg-indigo-950/40 text-indigo-400 border-indigo-900/60' :
                              'bg-emerald-950/40 text-emerald-400 border-emerald-900/60'
                            }`}>
                              {t.status === 'Pending' ? '⏱️ รอช่างดำเนินการ' :
                               t.status === 'In Progress' ? '🔧 ช่างซ่อมอยู่' : '✅ แก้ไขเสร็จสิ้น'}
                            </span>
                          </div>

                          {/* Branch indicator */}
                          <div className="flex items-center gap-2 pt-1 border-b border-slate-900 pb-2">
                            <span className="text-[9px] font-black bg-slate-800 text-slate-300 font-mono px-1.5 py-0.5 rounded">
                              {branch?.code || 'BR-??'}
                            </span>
                            <span className="font-extrabold text-xs text-slate-100 truncate" title={branch?.name}>
                              {branch?.name}
                            </span>
                          </div>
                        </div>

                        {/* Middle body block explaining reported damage and asset id */}
                        <div className="bg-slate-900/90 border border-slate-850 p-3.5 rounded-xl space-y-3">
                          {/* Asset Info Card Segment */}
                          <div className="border-b border-slate-800 pb-2 text-left">
                            <span className="text-[9px] text-slate-500 font-bold block uppercase tracking-wider">รหัสและรายละเอียดทรัพย์สินที่ผูก (Device Asset Info)</span>
                            <span className="font-mono text-[10.5px] font-black text-indigo-300 mt-1 block">
                              📍 Code: <b className="text-white underline">{asset ? asset.code : 'ระบบบริการทั่วไป'}</b>
                            </span>
                            <span className="font-bold text-slate-200 text-[11px] block truncate mt-0.5">
                              🤖 {asset ? asset.name : `${t.category || 'ระบบบริการ'} (ไม่มีสินทรัพย์ผูก)`}
                            </span>
                          </div>

                          {/* Problem Details: WHOLE DESCRIPTION of whats wrong (รายละเอียดที่แจ้ง / อะไรเสีย) */}
                          <div className="text-left space-y-1">
                            <span className="text-[9.5px] text-amber-400 font-extrabold flex items-center gap-1 uppercase tracking-wider">
                              ⚠️ อาการทีเป็นและรายละเอียดแจ้งซ่อม (What is broken?) :
                            </span>
                            <p className="text-[11.5px] text-slate-200 leading-relaxed font-semibold block rounded bg-slate-950/80 p-2.5 border border-slate-850/60 break-words font-sans min-h-[44px]" style={{ whiteSpace: 'pre-wrap' }}>
                              {t.issueDetail || 'ไม่มีระบุปัญหาแจ้งเพิ่มเติม'}
                            </p>
                          </div>

                          {/* Evidence Photo */}
                          {t.imageUrl && (
                            <div 
                              className="mt-2 text-center rounded-lg overflow-hidden border border-slate-800 cursor-pointer relative group/img"
                              onClick={() => setSelectedPreviewImage(t.imageUrl || null)}
                              title="คลิกเพื่อเปิดขยายรูปความเสียหายเต็มตา"
                            >
                              <img
                                src={t.imageUrl}
                                alt="Reported Broken Asset"
                                className="w-full h-24 object-cover group-hover/img:scale-105 transition-transform duration-200"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity">
                                <span className="text-[10px] font-black text-amber-400 bg-slate-900 border border-slate-700 px-2 py-1 rounded-lg">
                                  🔍 ซูมดูรูปปัญหาเต็มตา
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Extra stats about progress & tracking */}
                        <div className="space-y-3 pt-1 text-slate-300 text-[11px] text-left">
                          <div className="flex justify-between items-center text-slate-400">
                            <span>ความเร่งด่วน:</span>
                            <span className={`text-[10px] font-black px-1.5 py-0.2 rounded ${
                              t.urgency === 'Critical' ? 'bg-red-900/50 text-red-400 border border-red-900' :
                              t.urgency === 'High' ? 'bg-orange-950/50 text-orange-400 border border-orange-900/50' :
                              t.urgency === 'Medium' ? 'bg-yellow-950/50 text-yellow-400 border border-yellow-900/50' :
                              'bg-slate-800 text-slate-400'
                            }`}>{t.urgency}</span>
                          </div>

                          <div className="flex justify-between items-center text-slate-400">
                            <span>ผู้ส่งคำขอแจ้งซ่อม:</span>
                            <span className="font-extrabold text-slate-100">{t.reporterName}</span>
                          </div>

                          {/* Logistics / Holder tracking */}
                          <div className="p-2.5 bg-slate-950/50 border border-slate-850 rounded-xl space-y-1.5">
                            <div className="flex justify-between text-[10px] text-slate-400">
                              <span>ช่างที่ถือครอง:</span>
                              <span className="font-bold text-indigo-300">{t.assignedTo || 'รอประสานคิวงานกลาง'}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono flex items-center justify-between">
                              <span>พิกัดเครื่องแจ้ง:</span>
                              <span className="text-amber-500 font-bold font-sans">
                                {t.repairKeeper || 'อยู่ที่สาขา'} ({(() => {
                                  switch (t.deviceLocationStatus) {
                                    case 'At Branch': return 'ตู้สแตนบ่ายที่สาขา';
                                    case 'Shipping to BKK': return 'ขนส่งไปศูนย์ใหญ่';
                                    case 'In BKK Center': return 'อยู่ที่แล็บกรุงเทพฯ';
                                    case 'Shipping Back': return 'อยู่ระหว่างตีกลับ';
                                    case 'Returned': return 'คืนเข้าฐานที่แล้ว';
                                    default: return 'ตู้สแตนบ่ายที่สาขา';
                                  }
                                })()})
                              </span>
                            </div>

                            {/* Technician diagnostic note */}
                            {t.technicianNotes && (
                              <div className="mt-1 text-[10px] text-emerald-400 bg-emerald-950/20 p-2 rounded border border-emerald-900/40 italic leading-snug">
                                <b className="not-italic block text-[8px] text-slate-450 uppercase mb-0.5">ช่างประเมิน (Diagnosis):</b>
                                🛠️ {t.technicianNotes}
                              </div>
                            )}
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Sophisticated Compact/Full Table Mode showing exactly broken details */
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
                  <table className="w-full text-left text-xs border-collapse divide-y divide-slate-800">
                    <thead>
                      <tr className="bg-slate-900/85 text-[10px] text-slate-400 font-black uppercase tracking-wider">
                        <th className="py-3 px-4">รหัสใบงาน</th>
                        <th className="px-3">สาขาต้นทาง</th>
                        <th className="px-3">รหัสและรายละเอียดทรัพย์สิน</th>
                        <th className="px-4">รายละเอียดปัญหาซ่อมแซม (อาการบกพร่อง / อะไรเสีย)</th>
                        <th className="px-3">ผู้แจ้งแจ้งซ่อม</th>
                        <th className="px-3">เร่งด่วน</th>
                        <th className="px-3">สถานะใบงาน</th>
                        <th className="px-4">ช่างผู้คุ้มครอง / บันทึกประเมิน</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850 text-slate-300 font-medium">
                      {finalFilteredTickets.map((t) => {
                        const branch = branches.find(b => b.id === t.branchId);
                        const asset = assets.find(a => a.id === t.assetId);
                        const dateFormatted = new Date(t.createdAt).toLocaleDateString('th-TH', { 
                          day: '2-digit', 
                          month: 'short', 
                          year: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        });

                        return (
                          <tr key={t.id} className="hover:bg-slate-900/50 transition-colors">
                            {/* Ticket No */}
                            <td className="py-4 px-4 font-mono font-bold text-amber-400">
                              {t.ticketNo}
                            </td>
                            {/* Branch */}
                            <td className="px-3">
                              <div className="flex flex-col leading-tight">
                                <span className="font-extrabold text-white text-xs">[{branch?.code}]</span>
                                <span className="text-[10.5px] text-slate-400 truncate max-w-[120px] mt-0.5" title={branch?.name}>{branch?.name}</span>
                              </div>
                            </td>
                            {/* Asset Code & Name */}
                            <td className="px-3">
                              <div className="flex flex-col leading-tight max-w-[150px]">
                                <span className="font-mono text-indigo-300 text-[10.5px] font-black truncate">
                                  {asset ? asset.code : 'ระบบบริการทั่วไป'}
                                </span>
                                <span className="text-white font-bold text-[11px] truncate mt-0.5" title={asset ? asset.name : t.category}>
                                  {asset ? asset.name : `${t.category || 'ระบบบริการ'} `}
                                </span>
                              </div>
                            </td>
                            {/* issueDetail ("รายละเอียดที่แจ้ง / อะไรเสีย") */}
                            <td className="px-4 py-3 text-slate-100 min-w-[220px] max-w-[340px]">
                              <p className="text-[11.5px] font-bold leading-normal break-words whitespace-pre-line text-slate-200" title={t.issueDetail}>
                                📢 {t.issueDetail}
                              </p>
                              {t.imageUrl && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedPreviewImage(t.imageUrl || null)}
                                  className="text-[9.5px] text-amber-400 font-bold hover:underline flex items-center gap-1 mt-1 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800"
                                >
                                  <ImageIcon className="w-2.5 h-2.5" />
                                  <span>เปิดดูรูปหลักฐานความเสียหาย</span>
                                </button>
                              )}
                            </td>
                            {/* Reporter / Time */}
                            <td className="px-3 text-slate-400">
                              <div className="flex flex-col leading-tight">
                                <span className="font-bold text-slate-300">{t.reporterName}</span>
                                <span className="text-[9px] font-mono mt-0.5 text-slate-500">{dateFormatted}</span>
                              </div>
                            </td>
                            {/* Urgency */}
                            <td className="px-3">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                t.urgency === 'Critical' ? 'bg-red-950/80 text-red-400 font-black border border-red-900' :
                                t.urgency === 'High' ? 'bg-orange-950/50 text-orange-400' :
                                t.urgency === 'Medium' ? 'bg-slate-800 text-slate-300' :
                                'bg-slate-900 text-slate-500'
                              }`}>{t.urgency}</span>
                            </td>
                            {/* Status */}
                            <td className="px-3">
                              <span className={`text-[10.5px] font-extrabold ${
                                t.status === 'Pending' ? 'text-amber-400' :
                                t.status === 'In Progress' ? 'text-indigo-400' : 'text-emerald-400'
                              }`}>
                                {t.status === 'Pending' ? '⏳ รอจัดการ' :
                                 t.status === 'In Progress' ? '🔧 ช่างซ่อมอยู่' : '✅ ซ่อมเสร็จสิ้น'}
                              </span>
                            </td>
                            {/* Tech Notes & assignedTo */}
                            <td className="px-4 text-xs">
                              <div className="flex flex-col leading-tight max-w-[200px]">
                                <span className="text-slate-400 font-bold">ช่าง: <strong className="text-indigo-300 font-extrabold">{t.assignedTo || 'รอรับคิวงาน'}</strong></span>
                                {t.technicianNotes && (
                                  <span className="text-[10px] text-emerald-400 italic font-normal line-clamp-2 mt-1 leading-normal" title={t.technicianNotes}>
                                    💬 {t.technicianNotes}
                                  </span>
                                )}
                              </div>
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

          {/* Lightbox Modal for Full Evidence View */}
          {selectedPreviewImage && (
            <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 transition-all">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 max-w-lg w-full relative text-left shadow-2xl animate-scaleIn">
                <button
                  type="button"
                  onClick={() => setSelectedPreviewImage(null)}
                  className="absolute top-4 right-4 text-slate-450 hover:text-white bg-slate-800 rounded-full w-8 h-8 flex items-center justify-center text-md font-bold transition-transform hover:scale-110"
                >
                  ×
                </button>
                <div className="flex items-center gap-2 mb-3">
                  <span className="p-1 bg-amber-500 text-slate-950 rounded text-[9px] font-black uppercase">SYSTEM EVIDENCE</span>
                  <h4 className="text-xs font-bold text-white">รูปถ่ายแสดงหลักฐานสภาพของอุปกรณ์ในระบบ</h4>
                </div>
                <div className="bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
                  <img 
                    src={selectedPreviewImage} 
                    alt="Inspection Evidence Detail" 
                    className="w-full max-h-[460px] object-contain block"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="mt-4 flex justify-between items-center">
                  <span className="text-[10px] text-slate-500">
                    * รูปถ่ายความจริงยืนยันหน้างานระบุปัญหา
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPreviewImage(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition"
                  >
                    ปิดหน้าต่างขยายซูม
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : adminTab === 'tech' ? (
        /* Technician Work Board render */
        <div className="space-y-4">
          <TechnicianPortal
            branches={branches}
            assets={assets}
            tickets={tickets}
            onUpdateTicket={onUpdateTicket}
          />
        </div>
      ) : adminTab === 'branches' ? (
        /* Branch CRUD controls */
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <div className="sm:flex sm:items-center sm:justify-between mb-6">
            <div>
              <h3 className="text-md font-bold text-slate-900">ตารางสาขาภายในองค์กร (18 Branches Master Table)</h3>
              <p className="text-xs text-slate-505 mt-1">สามารถเพิ่มข้อมูลสำนักงานใหม่ หรือลบสาขาที่ต้องการเลิกขยายได้</p>
            </div>
            <div className="flex items-center gap-2 mt-3 sm:mt-0">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="ค้นหาชื่อสาขา, รหัส..."
                  value={branchSearch}
                  onChange={(e) => setBranchSearch(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-700 focus:outline-none"
                />
              </div>
              <button
                onClick={() => handleOpenBranchForm(null)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มสาขาใหม่</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left text-xs border-collapse font-sans">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 text-[10px] uppercase">
                  <th className="py-3 px-4">รหัสระบบสาขา</th>
                  <th>ไอดีโค้ด (Branch Code)</th>
                  <th>ชื่อสาขาชดเชย</th>
                  <th>ชื่อผู้ใช้ล็อกอิน (Username)</th>
                  <th>รหัสผ่าน (Password)</th>
                  <th>จำนวนทรัพย์สินที่ผูก (Assets Count)</th>
                  <th className="text-right px-4">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredBranchesList.map((branch) => {
                  const linkedAssetsCount = assets.filter(a => a.branchId === branch.id).length;

                  return (
                    <tr key={branch.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 text-slate-400 font-mono text-[10px]">{branch.id}</td>
                      <td className="font-mono font-bold text-slate-900">{branch.code}</td>
                      <td className="font-bold text-slate-800">{branch.name}</td>
                      <td className="font-mono text-amber-700 font-bold">{branch.username || branch.code.toLowerCase()}</td>
                      <td className="font-mono text-slate-600 bg-slate-50/50 px-2 py-0.5 rounded border border-slate-100 mt-1.5 inline-block">{branch.password || '123456'}</td>
                      <td>
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          linkedAssetsCount > 0 ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-400'
                        }`}>
                          {linkedAssetsCount} อุปกรณ์
                        </span>
                      </td>
                      <td className="text-right px-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleOpenBranchForm(branch)}
                            className="p-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteBranchClick(branch.id)}
                            className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-800 rounded cursor-pointer"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : adminTab === 'assets' ? (
        /* Asset CRUD controls */
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <div className="sm:flex sm:items-center sm:justify-between mb-6">
            <div>
              <h3 className="text-md font-bold text-slate-900">ตารางทรัพย์สิน (Asset Master Table)</h3>
              <p className="text-xs text-slate-500 mt-1">ผูกรหัสเครื่องมือเข้ากับสาขาแม่ข่ายที่ถูกต้อง เพื่อปกป้องรหัสแจ้งซ่อมแบบ Cascading</p>
            </div>
            <div className="flex items-center gap-2 mt-3 sm:mt-0">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="ค้นหาทรัพย์สิน, สาขา..."
                  value={assetSearch}
                  onChange={(e) => setAssetSearch(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-700 focus:outline-none"
                />
              </div>
              <button
                onClick={() => handleOpenAssetForm(null)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มทรัพย์สินใหม่</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 text-[10px] uppercase">
                  <th className="py-3 px-4">รหัสทรัพย์สิน (Asset Code)</th>
                  <th>ชื่อเครื่องมืออุปกรณ์</th>
                  <th className="px-2">รูปภาพ</th>
                  <th>สังกัดสาขา (Branch)</th>
                  <th>หมวดงานชิ้นส่วน</th>
                  <th>สถานะกระบวนการ</th>
                  <th className="text-right px-4">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {paginatedAssetsList.map((asset) => {
                  const branch = branches.find(b => b.id === asset.branchId);

                  return (
                    <tr key={asset.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-950 text-[11px]">{asset.code}</td>
                      <td className="font-bold text-slate-805">{asset.name}</td>
                      <td className="py-2 px-2">
                        {asset.imageUrl ? (
                          <div className="relative group w-10 h-10 rounded-lg overflow-hidden border border-slate-200">
                            <img src={asset.imageUrl} alt={asset.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            <button
                              type="button"
                              onClick={() => handleOpenAssetForm(asset)}
                              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-155 border-0 text-white text-[9px] font-bold cursor-pointer"
                            >
                              แก้ไขรูป
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenAssetForm(asset)}
                            className="text-[10px] text-slate-400 font-medium hover:text-[#10a37f] transition flex items-center gap-1 cursor-pointer bg-transparent border-0"
                          >
                            <ImageIcon className="w-3 h-3" />
                            <span>ใส่รูป</span>
                          </button>
                        )}
                      </td>
                      <td className="text-xs">
                        <span className="font-bold text-slate-600">[{branch?.code}]</span> {branch?.name}
                      </td>
                      <td>
                        <span className="text-[10px] bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded">
                          {asset.category}
                        </span>
                      </td>
                      <td>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          asset.status === 'Active' ? 'bg-emerald-50 text-emerald-700' :
                          asset.status === 'Under Maintenance' ? 'bg-indigo-50 text-indigo-700' :
                          'bg-slate-100 text-slate-400'
                        }`}>
                          {asset.status}
                        </span>
                      </td>
                      <td className="text-right px-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleOpenAssetForm(asset)}
                            className="p-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteAssetClick(asset.id)}
                            className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-800 rounded cursor-pointer"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Interactive Pagination Controls with Page Direct Input */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4 px-4 py-3 bg-slate-50 rounded-xl border border-slate-100">
            <div className="text-slate-500 font-semibold text-xs select-none">
              แสดง <strong className="text-slate-800 font-bold">{Math.min(filteredAssetsList.length, (assetPage - 1) * assetsPerPage + 1)}</strong> - <strong className="text-slate-800 font-bold">{Math.min(filteredAssetsList.length, assetPage * assetsPerPage)}</strong> จาก <strong className="text-slate-800 font-bold">{filteredAssetsList.length}</strong> รายการทรัพย์สิน
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              {/* Rows Per Page Choice */}
              <div className="flex items-center gap-1 text-slate-500 text-xs">
                <span>แถวต่อหน้า:</span>
                <select
                  value={assetsPerPage}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setAssetsPerPage(val);
                    setAssetPage(1);
                    setAssetPageInput('1');
                  }}
                  className="bg-white border border-slate-250 rounded px-1.5 py-1 text-xs text-slate-705 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                  <option value={30}>30</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              {/* Previous Buttons */}
              <button
                type="button"
                disabled={assetPage === 1}
                onClick={() => {
                  const newPage = Math.max(1, assetPage - 1);
                  setAssetPage(newPage);
                  setAssetPageInput(String(newPage));
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition ${
                  assetPage === 1 
                    ? 'bg-slate-100 text-slate-350 border-slate-100 cursor-not-allowed' 
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 active:bg-slate-100 cursor-pointer'
                }`}
              >
                ◀ ก่อนหน้า
              </button>

              {/* Direct input for Page number - "ช่วยเพิ่ม ปุ่ม ใส่จำนวนหน้าถัดไปให้หน่อย..." */}
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2 py-1">
                <span className="text-slate-500 text-xs select-none">หน้า</span>
                <input
                  type="text"
                  value={assetPageInput}
                  onChange={(e) => setAssetPageInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const parsed = parseInt(assetPageInput, 10);
                      if (!isNaN(parsed) && parsed >= 1 && parsed <= totalAssetPages) {
                        setAssetPage(parsed);
                      } else {
                        setAssetPageInput(String(assetPage));
                      }
                    }
                  }}
                  onBlur={() => {
                    const parsed = parseInt(assetPageInput, 10);
                    if (!isNaN(parsed) && parsed >= 1 && parsed <= totalAssetPages) {
                      setAssetPage(parsed);
                    } else {
                      setAssetPageInput(String(assetPage));
                    }
                  }}
                  className="w-10 text-center font-bold font-mono text-slate-800 focus:outline-none border-b border-dashed border-slate-300 focus:border-amber-600 focus:ring-0 text-xs py-px"
                />
                <span className="text-slate-400 text-xs select-none">/</span>
                <span className="text-slate-600 text-xs font-bold font-mono select-none">{totalAssetPages}</span>
              </div>

              {/* Next Button */}
              <button
                type="button"
                disabled={assetPage === totalAssetPages}
                onClick={() => {
                  const newPage = Math.min(totalAssetPages, assetPage + 1);
                  setAssetPage(newPage);
                  setAssetPageInput(String(newPage));
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition ${
                  assetPage === totalAssetPages 
                    ? 'bg-slate-100 text-slate-350 border-slate-100 cursor-not-allowed' 
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 active:bg-slate-100 cursor-pointer'
                }`}
              >
                ถัดไป ▶
              </button>
            </div>
          </div>
        </div>
      ) : adminTab === 'managers' ? (
        <div id="admin_managers_tab" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6 text-left">
          <div className="sm:flex sm:items-center sm:justify-between">
            <div>
              <h3 className="text-md font-bold text-slate-900">จัดการข้อมูลและอำนาจอนุมัติผู้จัดการสาขา (Branch Managers & Core Authorizations)</h3>
              <p className="text-xs text-slate-505 mt-1 font-semibold">ตั้งรหัสผ่านสำหรับบัญชีผู้บัญชาการ และกำหนดขอบเขตสาขาที่มีสิทธิ์อนุมัติเคสแจ้งซ่อมและการโอนย้ายเครื่องมือระดับภาค (BR01-BR18)</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 mt-3 sm:mt-0">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="ค้นหาชื่อ, username..."
                  value={managerSearchQuery}
                  onChange={(e) => setManagerSearchQuery(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-700 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleOpenAddManager}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-1.5 px-4 font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Users className="w-4 h-4 text-indigo-200" />
                <span>เพิ่มผู้จัดการคนใหม่</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-100 rounded-xl select-none">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-amber-400">
                  <th className="py-3 px-4 font-black">ชื่อผู้จัดการ</th>
                  <th className="py-3 px-4 font-black">ชื่อล็อกอินคู่ระบบ (Username)</th>
                  <th className="py-3 px-4 font-black">รหัสผ่านความปลอดภัย (User Password)</th>
                  <th className="py-3 px-4 font-black">สาขาในการปกป้องและอนุมัติเรื่อง</th>
                  <th className="py-3 px-4 font-black text-center">จัดการคำสั่ง</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {managers.filter(m => 
                  m.name.toLowerCase().includes(managerSearchQuery.toLowerCase()) || 
                  m.username.toLowerCase().includes(managerSearchQuery.toLowerCase())
                ).map((mgr) => {
                  const hasAllBranches = mgr.branchIds && mgr.branchIds.length === branches.length;
                  return (
                    <tr key={mgr.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{mgr.name}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-mono font-bold text-[11px]">
                          {mgr.username}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-slate-600 font-bold bg-amber-50 px-2 py-0.5 border border-amber-100 text-amber-700 rounded select-all">
                          {mgr.password}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {hasAllBranches ? (
                          <span className="px-2.5 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-full font-bold text-[10px] inline-flex items-center gap-1">
                            🌟 สิทธิ์ครอบคลุมทั้งหมด 18 สาขา
                          </span>
                        ) : mgr.branchIds && mgr.branchIds.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-md">
                            {mgr.branchIds.map((bId: string) => {
                              const b = branches.find(x => x.id === bId);
                              return (
                                <span key={bId} className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 text-slate-700 rounded font-bold text-[9px]">
                                  {b ? b.code : bId}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">ไม่มีส่วนสาขาใดๆ ในความดูแล (กรุณากล้องสิทธิ์)</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditManager(mgr)}
                            className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded cursor-pointer"
                            title="แก้ไขชื่อ รหัสผ่าน หรือปรับแต่งขอบเขตสาขา"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                          </button>
                          {mgr.username !== 'bm01' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteManager(mgr.id, mgr.name)}
                              className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 rounded cursor-pointer"
                              title="ลบบัญชีและสิทธิ์พนักงาน"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Manager Form Modal */}
          {isManagerModalOpen && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden animate-scaleIn text-left">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-950 text-white">
                  <h3 className="font-bold text-sm">
                    {editingManager ? '⚙️ แก้ไขข้อมูลบัญชีผู้จัดการและสิทธิ์ส่องผ่าน' : '➕ เพิ่มผู้จัดการสาขาคนใหม่เข้าระบบ'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsManagerModalOpen(false)}
                    className="text-slate-400 hover:text-white cursor-pointer font-bold text-sm"
                  >
                    ✕
                  </button>
                </div>
                
                <form onSubmit={handleSaveManager} className="flex flex-col flex-1 overflow-hidden">
                  <div className="p-6 space-y-4 overflow-y-auto flex-1">
                    <div className="space-y-1">
                      <label className="text-[11px] font-black uppercase text-slate-500">ชื่อนามสกุลผู้ดูแล / ตำแหน่ง</label>
                      <input
                        type="text"
                        value={managerFormName}
                        onChange={(e) => setManagerFormName(e.target.value)}
                        placeholder="เช่น นายเอกสิทธิ์ วรรณกิจ (ผจก. แฟรนไชส์กลาง)"
                        className="w-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[11px] font-black uppercase text-slate-500">ชื่อล็อกอินเปิดระบบ (Username)</label>
                        <input
                          type="text"
                          value={managerFormUsername}
                          onChange={(e) => setManagerFormUsername(e.target.value)}
                          placeholder="เช่น bm04, line_mgr"
                          className="w-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 font-mono"
                          disabled={editingManager && editingManager.username === 'bm01'}
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-black uppercase text-slate-500">รหัสผ่านความปลอดภัย (User Password)</label>
                        <input
                          type="text"
                          value={managerFormPassword}
                          onChange={(e) => setManagerFormPassword(e.target.value)}
                          placeholder="ล็อกอินพาสเวิร์ด..."
                          className="w-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 font-mono"
                          required
                        />
                      </div>
                    </div>

                    {/* Branch Selection List Checklist */}
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <label className="text-[11px] font-black uppercase text-slate-600">พิกัดสาขาในการปกป้องและอนุมัติ (Branch Permissions)</label>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setManagerFormBranchIds(branches.map(b => b.id))}
                            className="text-[9px] font-bold text-indigo-600 hover:underline cursor-pointer"
                          >
                            เลือกแถมทั้งหมด
                          </button>
                          <span className="text-slate-300 text-[9px]">|</span>
                          <button
                            type="button"
                            onClick={() => setManagerFormBranchIds([])}
                            className="text-[9px] font-bold text-rose-600 hover:underline cursor-pointer"
                          >
                            ล้างทั้งหมด
                          </button>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 max-h-[180px] overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-100 font-bold text-xs">
                        {branches.map(b => {
                          const isChecked = managerFormBranchIds.includes(b.id);
                          return (
                            <label key={b.id} className="flex items-center gap-2 p-1.5 hover:bg-white rounded-md cursor-pointer select-none border border-transparent hover:border-slate-200 transition">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  if (isChecked) {
                                    setManagerFormBranchIds(managerFormBranchIds.filter(id => id !== b.id));
                                  } else {
                                    setManagerFormBranchIds([...managerFormBranchIds, b.id]);
                                  }
                                }}
                                className="rounded text-indigo-600 focus:ring-indigo-500/20 w-3.5 h-3.5"
                              />
                              <span className="text-[10px] text-slate-750">
                                <span className="font-mono text-indigo-700">{b.code}</span> : {b.name}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsManagerModalOpen(false)}
                      className="p-2 px-4 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-700 text-xs font-bold cursor-pointer transition"
                    >
                      ปิดรับ
                    </button>
                    <button
                      type="submit"
                      className="p-2 px-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-sm"
                    >
                      บันทึกข้อมูลและขอบเขต
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {adminTab === 'transfers' && (
        <div className="space-y-6 animate-fadeIn text-left">
          {/* Transfers Info Banner Description */}
          <div className="bg-gradient-to-r from-teal-900 to-emerald-950 text-white rounded-2xl p-6 md:p-8 border border-emerald-800 shadow-md relative overflow-hidden">
            <div className="absolute right-0 top-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl translate-x-12 -translate-y-12" />
            <span className="bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-extrabold px-3 py-1 rounded-full text-[10px] tracking-wider uppercase font-mono">
              🛡️ HQ ASSET DISPATCH CONTROL HUB
            </span>
            <h3 className="text-xl md:text-2xl font-black mt-2 font-sans tracking-tight">ระบบคัดกรองพิจารณาพิกัดโอนย้ายทรัพย์สินพอร์ตโฟลิโอ (Stage 2)</h3>
            <p className="text-[12px] text-emerald-100/80 font-normal mt-1 leading-relaxed max-w-3xl font-sans">
              ศูนย์ควบคุมการอนุมัติเคลื่อนย้ายอุปกรณ์ระหว่างสาขาของ ยูนิไลฟ์ ทั้งหมด 18 สาขา ตรวจเช็คความถูกต้อง ป้อนสิทธิ์ยืนยันข้ามเครือข่ายความปลอดภัย 
              และตรวจสอบเอกสารกำกับดิจิทัลพร้อมรหัสความปลอดภัยตามระเบียบคลังกลางบัญชี
            </p>
          </div>

          {/* Transfers Metric Summary Widgets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 select-none">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider font-mono">คำขอเคลื่อนย้ายทั้งหมด</span>
                <span className="block text-2xl font-black text-slate-800 tracking-tight mt-1">{assetTransfers.length} รายการ</span>
              </div>
              <span className="text-2xl">🚛</span>
            </div>

            <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-5 shadow-3xs flex items-center justify-between">
              <div>
                <span className="text-[10px] text-amber-700 uppercase font-bold tracking-wider font-mono">รอผลอนุมัติ (HQ PENDING)</span>
                <span className="block text-2xl font-black text-amber-800 tracking-tight mt-1">
                  {assetTransfers.filter(t => t.status === 'Pending Approval').length} คำขอ
                </span>
              </div>
              <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center font-bold text-xs animate-pulse">⏳</div>
            </div>

            <div className="bg-indigo-50/40 border border-indigo-200 rounded-2xl p-5 shadow-3xs flex items-center justify-between">
              <div>
                <span className="text-[10px] text-indigo-700 uppercase font-bold tracking-wider font-mono">ระหว่างเคลื่อนย้าย (STREET)</span>
                <span className="block text-2xl font-black text-indigo-800 tracking-tight mt-1">
                  {assetTransfers.filter(t => t.status === 'Approved').length} รายการ
                </span>
              </div>
              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-xs">🚚</div>
            </div>

            <div className="bg-emerald-50/40 border border-emerald-250 rounded-2xl p-5 shadow-3xs flex items-center justify-between">
              <div>
                <span className="text-[10px] text-emerald-800 uppercase font-bold tracking-wider font-mono">รับของเรียบร้อย (ARCHIVED)</span>
                <span className="block text-2xl font-black text-emerald-900 tracking-tight mt-1 font-mono">
                  {assetTransfers.filter(t => t.status === 'Completed').length} ฉบับ
                </span>
              </div>
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">✓</div>
            </div>
          </div>

          {/* 🔎 ระบบแกะรอยประวัติและผู้คุ้มครองทรัพย์สินย้อนหลัง (Asset Custody & Location Audit Trail Tracer) */}
          <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-5 md:p-6 shadow-lg space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl text-lg shrink-0">🔎</span>
                <div>
                  <h4 className="text-sm font-black text-white tracking-tight">ระบบตรวจสอบสะกดรอย และสืบค้นประวัติย้อนหลังของทรัพย์สิน (Asset Audit Trail Tracer)</h4>
                  <p className="text-[10px] text-slate-400 font-medium">สืบค้นอดีตเจ้าของเครื่อง พิกัดย้ายคลัง วันที่และเวลาตรวจรับ พร้อมเปรียบเทียบรูปถ่ายสภาพเดินทาง</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch w-full md:w-auto relative">
                {/* 1. Input for Typing to Search */}
                <div className="relative w-full md:w-72">
                  <input
                    type="text"
                    value={auditSearchQuery}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAuditSearchQuery(val);
                      // If the typed string contains a code in brackets like [ABC], auto-activate it
                      const bracketMatch = val.match(/\[(.*?)\]/);
                      if (bracketMatch && bracketMatch[1]) {
                        setAuditAssetCode(bracketMatch[1]);
                      } else {
                        // Or if we can find exact matching asset code (case-insensitive)
                        const exact = assets.find(a => a.code.toLowerCase() === val.trim().toLowerCase());
                        if (exact) {
                          setAuditAssetCode(exact.code);
                        }
                      }
                    }}
                    placeholder="🔍 พิมพ์รหัสทรัพย์สิน หรือ ชื่อสินค้า..."
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 text-xs font-bold text-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder-slate-500"
                  />
                  {auditSearchQuery.trim() !== '' && (
                    <div className="absolute z-50 w-full mt-1 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl max-h-56 overflow-y-auto divide-y divide-slate-900">
                      {assets
                        .filter(a => 
                          a.code.toLowerCase().includes(auditSearchQuery.toLowerCase()) ||
                          a.name.toLowerCase().includes(auditSearchQuery.toLowerCase())
                        )
                        .slice(0, 10)
                        .map(a => {
                          const currentBranch = branches.find((b) => b.id === a.branchId);
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => {
                                setAuditAssetCode(a.code);
                                setAuditSearchQuery(`[${a.code}] ${a.name}`);
                              }}
                              className="w-full text-left px-3 py-2 text-[11px] text-slate-300 hover:bg-slate-900 hover:text-white transition flex flex-col gap-0.5 border-0 bg-transparent cursor-pointer"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-indigo-400 font-mono">[{a.code}]</span>
                                <span className="text-[9px] text-slate-500 font-bold">{currentBranch ? currentBranch.name : 'ส่วนกลาง'}</span>
                              </div>
                              <span className="text-[10px] text-slate-400 truncate font-sans">{a.name}</span>
                            </button>
                          );
                        })}
                      {assets.filter(a => 
                        a.code.toLowerCase().includes(auditSearchQuery.toLowerCase()) ||
                        a.name.toLowerCase().includes(auditSearchQuery.toLowerCase())
                      ).length === 0 && (
                        <div className="p-3 text-xs text-slate-500 text-center">ไม่พบข้อมูลครุภัณฑ์ตรงกัน</div>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. Dropdown Select fallback */}
                <div className="w-full md:w-72">
                  <select
                    value={auditAssetCode}
                    onChange={(e) => {
                      const code = e.target.value;
                      setAuditAssetCode(code);
                      const found = assets.find(a => a.code === code);
                      if (found) {
                        setAuditSearchQuery(`[${found.code}] ${found.name}`);
                      } else {
                        setAuditSearchQuery('');
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 text-xs font-bold text-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer h-full"
                  >
                    <option value="">-- หรือเลือกจากรายการทรัพย์สิน --</option>
                    {assets.map((a) => {
                      const currentBranch = branches.find((b) => b.id === a.branchId);
                      return (
                        <option key={a.id} value={a.code} className="text-slate-900 bg-white">
                          [{a.code}] {a.name} ({currentBranch ? currentBranch.code : 'HQ'})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
            </div>

            {(() => {
              if (!auditAssetCode) {
                return (
                  <div className="text-center py-6 text-slate-500 border border-dashed border-slate-800 rounded-xl">
                    <span className="block text-2xl mb-1.5 opacity-60">🕵️</span>
                    <p className="text-[11px] font-bold">รอป้อนคำร้องตรวจสอบด้านบน...</p>
                    <p className="text-[9px] text-slate-600">กรุณาคลิกเลือก รหัสอ้างอิงครุภัณฑ์ เพื่อวิเคราะห์เส้นทางลำดับประวัติเจ้าของและวันโอนย้าย</p>
                  </div>
                );
              }

              const selectedAsset = assets.find((a) => a.code === auditAssetCode);
              if (!selectedAsset) {
                return (
                  <div className="p-3 bg-red-950/40 text-red-300 rounded-xl text-xs border border-red-900/40">
                    ❌ ไม่พบพิกัดทะเบียนของทรัพย์สินรหัส "{auditAssetCode}" ในสารบบข้อมูลหลักขององค์กร
                  </div>
                );
              }

              const currentBranch = branches.find((b) => b.id === selectedAsset.branchId);
              // Filter and sort transfers for this asset Chronologically (oldest first to build the historical lineage)
              const historicalTransfers = assetTransfers
                .filter((t) => t.assetCode === auditAssetCode)
                .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

              return (
                <div className="space-y-4">
                  {/* Current Custodian Meta Box */}
                  <div className="bg-slate-950/70 border border-slate-850 p-4 rounded-xl grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    <div className="md:col-span-8 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[9px] font-black tracking-wider bg-indigo-550 text-white px-2 py-0.5 rounded uppercase">CURRENT HOLDER</span>
                        <span className="text-xs font-mono font-bold text-slate-400">ID: {selectedAsset.code}</span>
                        <span className={`text-[10px] px-2 py-0.5 font-bold rounded-full ${
                          selectedAsset.status === 'Active' ? 'bg-emerald-900/30 text-emerald-400 border border-emerald-800/40' :
                          selectedAsset.status === 'Under Maintenance' ? 'bg-amber-900/30 text-amber-400 border border-amber-800/40' :
                          'bg-slate-800 text-slate-400'
                        }`}>
                          สถานะ: {selectedAsset.status === 'Active' ? 'พร้อมใช้งานปกติ' : selectedAsset.status === 'Under Maintenance' ? 'ส่งตรวจซ่อมบำรุง' : 'ปิดการใช้งาน'}
                        </span>
                      </div>
                      <h4 className="text-lg font-black text-white">{selectedAsset.name}</h4>
                      
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-350">
                        <div>🌳 สังกัดปัจจุบัน: <span className="font-extrabold text-white text-sm block md:inline">{currentBranch ? `${currentBranch.name} (${currentBranch.code})` : 'ไม่ระบุ'}</span></div>
                        <div>📂 หมวดหมู่คลัง: <span className="font-semibold text-indigo-300 block md:inline">{selectedAsset.category}</span></div>
                      </div>
                    </div>
                    <div className="md:col-span-4 flex justify-end gap-3">
                      {selectedAsset.imageUrl && (
                        <div className="w-16 h-16 bg-slate-900 rounded-lg overflow-hidden border border-slate-800 shrink-0">
                          <img
                            src={selectedAsset.imageUrl}
                            alt={selectedAsset.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Transfer Timelines queue */}
                  <div className="space-y-2">
                    <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                      <span>📜 ลำดับไทม์ไลน์การย้ายสังกัดย้อนหลัง ({historicalTransfers.length} รอบรายการ)</span>
                    </h5>

                    {historicalTransfers.length === 0 ? (
                      <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-5 text-center text-xs text-slate-500">
                        🛡️ ทรัพย์สินรหัสคีย์นี้มีประวัติทำงานที่ค่อนข้างเสถียร สังกัดเดิมตั้งแต่แรกเริ่มทำงาน ไม่เคยขยับข้ามหน่วยงานสาขาอื่นมาก่อนในสารบบการโอนย้าย
                      </div>
                    ) : (
                      <div className="relative border-l border-slate-800 pl-4 ml-2.5 pb-2 space-y-4">
                        {historicalTransfers.map((t, idx) => {
                          const srcB = branches.find((b) => b.id === t.sourceBranchId);
                          const tgtB = branches.find((b) => b.id === t.targetBranchId);
                          
                          let statusColor = 'bg-slate-800 text-slate-300';
                          if (t.status === 'Pending Approval') statusColor = 'bg-amber-950 text-amber-400 border border-amber-900';
                          if (t.status === 'Approved') statusColor = 'bg-indigo-950 text-indigo-400 border border-indigo-900 animate-pulse';
                          if (t.status === 'Completed') statusColor = 'bg-emerald-950 text-emerald-400 border border-emerald-900';
                          if (t.status === 'Rejected') statusColor = 'bg-rose-950 text-rose-400 border border-rose-900';

                          return (
                            <div key={t.id} className="relative">
                              {/* Pulse Bullet positioning */}
                              <div className="absolute -left-[24.5px] top-1.5 w-4 h-4 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-[9px] font-bold">
                                {idx + 1}
                              </div>

                              <div className="bg-slate-950/60 hover:bg-slate-950 border border-slate-850 rounded-xl p-4 transition-all duration-150 space-y-3">
                                {/* Header of Hop */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-900 pb-2">
                                  <div className="space-y-0.5">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">
                                      ลำดับโอนย้ายรอบที่ #{idx + 1}
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-black text-indigo-200 font-mono">{t.transferNo}</span>
                                      <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase font-sans ${statusColor}`}>
                                        {t.status === 'Pending Approval' ? '⏳ รอยอมรับเข้า' :
                                         t.status === 'Approved' ? '🚚 ระหว่างจัดส่ง' :
                                         t.status === 'Completed' ? '🟢 รับเข้าคลังสำเร็จ' : '✕ ไม่อนุมัติโอนย้าย'}
                                      </span>
                                    </div>
                                  </div>

                                  <button
                                    onClick={() => setAdminTransferSelectedPdf(t)}
                                    className="px-2.5 py-1.5 bg-indigo-600/30 hover:bg-indigo-650/40 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold rounded-lg cursor-pointer flex items-center gap-1 self-start sm:self-auto transition"
                                    title="ตรวจสอบเอกสารลายมือชื่ออิเล็กทรอนิกส์ PDF บนรอบจัดส่งนี้"
                                  >
                                    📄 ดูไฟล์ใบโอนย้ายของรอบนี้
                                  </button>
                                </div>

                                {/* Flow Details Comparison */}
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                                  {/* Route */}
                                  <div className="md:col-span-5 flex items-center gap-3">
                                    <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg text-center shrink-0 w-24">
                                      <span className="block text-[8px] text-slate-450 font-black uppercase tracking-wider">อดีตสังกัดเดิม</span>
                                      <span className="text-[10px] font-black text-slate-205 block truncate" title={srcB?.name || ' Headquarters'}>
                                        {srcB ? srcB.name : 'ส่วนกลาง'}
                                      </span>
                                    </div>
                                    <span className="text-slate-500 font-mono font-bold animate-pulse">➡️</span>
                                    <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg text-center shrink-0 w-24">
                                      <span className="block text-[8px] text-slate-450 font-black uppercase tracking-wider">ผู้รับพิกัดใหม่</span>
                                      <span className="text-[10px] font-black text-emerald-400 block truncate" title={tgtB?.name || 'Branch'}>
                                        {tgtB ? tgtB.name : 'ปลายทาง'}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Reason details */}
                                  <div className="md:col-span-7 bg-slate-900/30 p-2.5 border border-slate-850/60 rounded-lg text-[11px] leading-relaxed text-slate-300">
                                    <span className="block text-[8px] text-slate-450 font-bold uppercase tracking-wider">วัตถุประสงค์เพื่อคลังบัญชี:</span>
                                    <span className="font-medium text-slate-100 italic">"{t.reason || 'ระบุความร้องจำเป็นสำหรับโคลนแผนก'}"</span>
                                  </div>
                                </div>

                                {/* Hop Chronological Milestones (โอนวันไหน / รับเข้าวันไหน) */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-950/70 p-3 rounded-lg border border-slate-900/60 text-[10px]">
                                  <div className="space-y-0.5 border-r border-slate-900 pr-1">
                                    <span className="text-slate-500 block text-[9px]">📅 1. วันที่ยื่นเรื่อง (โอนออก):</span>
                                    <span className="font-bold text-slate-200 block">
                                      {new Date(t.createdAt).toLocaleDateString('th-TH')} {new Date(t.createdAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น.
                                    </span>
                                    <span className="text-[9px] text-indigo-400 block">โดย: {t.requesterName}</span>
                                  </div>

                                  <div className="space-y-0.5 border-r border-slate-900 px-1">
                                    <span className="text-slate-500 block text-[9px]">🚚 2. รับทราบเรื่อง & ปล่อยตู้:</span>
                                    {t.approvedAt ? (
                                      <>
                                        <span className="font-bold text-indigo-300 block">
                                          {new Date(t.approvedAt).toLocaleDateString('th-TH')} {new Date(t.approvedAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น.
                                        </span>
                                        <span className="text-[9px] text-slate-400 block">โดย: {t.approvedBy || t.requesterName || 'ระบบ'}</span>
                                      </>
                                    ) : (
                                      <span className="text-amber-500 font-bold italic block">รอกดรับทราบ...</span>
                                    )}
                                  </div>

                                  <div className="space-y-0.5 pl-1">
                                    <span className="text-slate-500 block text-[9px]">📥 3. วันตรวจรับคลัง (รับมอบ):</span>
                                    {t.receivedAt ? (
                                      <>
                                        <span className="font-bold text-emerald-400 block">
                                          {new Date(t.receivedAt).toLocaleDateString('th-TH')} {new Date(t.receivedAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น.
                                        </span>
                                        <span className="text-[9px] text-emerald-500 block truncate">ผู้ตรวจ: {t.receivedBy}</span>
                                      </>
                                    ) : (
                                      <span className="text-slate-500 block font-bold italic">อยู่ระหว่างติดตาม...</span>
                                    )}
                                  </div>
                                </div>

                                {/* Before/After Quality Photos comparing check */}
                                {(t.beforeTransferImageUrl || t.afterTransferImageUrl) && (
                                  <div className="grid grid-cols-2 gap-4 pt-1">
                                    <div>
                                      <span className="block text-[8px] text-slate-500 font-extrabold uppercase mb-1">📸 สภาพต้นทาง (ก่อนจัดส่ง)</span>
                                      {t.beforeTransferImageUrl ? (
                                        <img
                                          src={t.beforeTransferImageUrl}
                                          alt="Before departure"
                                          className="max-h-24 rounded border border-slate-850 object-cover bg-slate-900 cursor-pointer"
                                          onClick={() => setSelectedPreviewImage(t.beforeTransferImageUrl || null)}
                                          referrerPolicy="no-referrer"
                                        />
                                      ) : (
                                        <span className="text-[9px] text-slate-600 block italic">ไม่มีหลักฐานในระบบ</span>
                                      )}
                                    </div>
                                    <div>
                                      <span className="block text-[8px] text-slate-500 font-extrabold uppercase mb-1">📸 สภาพปลายทาง (หลังจัดส่งถึง)</span>
                                      {t.afterTransferImageUrl ? (
                                        <img
                                          src={t.afterTransferImageUrl}
                                          alt="After arrival"
                                          className="max-h-24 rounded border border-slate-850 object-cover bg-slate-900 cursor-pointer"
                                          onClick={() => setSelectedPreviewImage(t.afterTransferImageUrl || null)}
                                          referrerPolicy="no-referrer"
                                        />
                                      ) : (
                                        <span className="text-[9px] text-slate-600 block italic">รอประเมินหลักฐานขารับตรวจมัดจำ</span>
                                      )}
                                    </div>
                                  </div>
                                )}

                                {/* Delivery Info Tracker details */}
                                {(t.trackingNo || t.carrierName) && (
                                  <div className="bg-slate-900/40 p-2 rounded border border-slate-850 text-[10px] flex flex-wrap gap-x-6 gap-y-1">
                                    {t.trackingNo && <div>📦 เลขพัสดุรับของ: <span className="font-mono bg-slate-950 px-1 border border-slate-800 rounded font-black text-indigo-400 select-all">{t.trackingNo}</span></div>}
                                    {t.carrierName && <div>👤 เจ้าหน้าคุณผู้นำส่ง: <span className="font-bold underline text-slate-205">{t.carrierName}</span></div>}
                                  </div>
                                )}

                                {/* Destination condition note details logs */}
                                {t.receiverNote && (
                                  <div className="text-[10px] text-slate-400 bg-slate-900/10 p-2 border border-slate-900 rounded italic">
                                    📌 บันทึกปลายทาง: "{t.receiverNote}" สภาพหลังรับมอบ: <span className="text-emerald-400 font-black">{t.conditionRating || 'Good'}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Table & Searches */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Search Inputs */}
              <div className="relative w-full sm:max-w-md">
                <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="สืบค้นด้วยชื่อทรัพย์สิน, รหัสสินทรัพย์, หรือผู้ขอโอน..."
                  value={adminTransferSearch}
                  onChange={(e) => setAdminTransferSearch(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded-xl p-2.5 pl-9 text-xs text-slate-805 font-medium"
                />
              </div>

              {/* Status Filters */}
              <div className="flex items-center gap-1.5 self-start sm:self-auto text-xs">
                <span className="text-slate-550 font-bold shrink-0">สถานะขั้นตอน:</span>
                <select
                  value={adminTransferStatusFilter}
                  onChange={(e) => setAdminTransferStatusFilter(e.target.value)}
                  className="bg-white border border-slate-250 rounded-xl p-2 text-xs text-slate-705 font-bold focus:outline-none cursor-pointer"
                >
                  <option value="All">ดึงรายชื่อคำขอทั้งหมด ({assetTransfers.length})</option>
                  <option value="Pending Approval">⏳ รอกองพิจารณา ({assetTransfers.filter(t => t.status === 'Pending Approval').length})</option>
                  <option value="Approved">🚚 ระหว่างจัดส่ง ({assetTransfers.filter(t => t.status === 'Approved').length})</option>
                  <option value="Completed">🟢 โอนย้ายสำเร็จ ({assetTransfers.filter(t => t.status === 'Completed').length})</option>
                  <option value="Rejected">✕ ปฏิเสธไม่อนุมัติ ({assetTransfers.filter(t => t.status === 'Rejected').length})</option>
                </select>
              </div>
            </div>

            {/* Render queue */}
            {(() => {
              const queried = assetTransfers.filter(t => {
                const searchLow = adminTransferSearch.toLowerCase();
                const matchesSearch = 
                  t.assetName.toLowerCase().includes(searchLow) ||
                  t.assetCode.toLowerCase().includes(searchLow) ||
                  t.transferNo.toLowerCase().includes(searchLow) ||
                  t.requesterName.toLowerCase().includes(searchLow);
                
                const matchesStatus = adminTransferStatusFilter === 'All' || t.status === adminTransferStatusFilter;

                return matchesSearch && matchesStatus;
              });

              if (queried.length === 0) {
                return (
                  <div className="text-center py-12 bg-slate-50 border border-slate-200/50 rounded-xl font-sans">
                    <span className="block text-3xl">📦</span>
                    <p className="text-slate-600 text-xs font-black mt-2">ไม่พบรายการสัญญาสินค้าที่เคลื่อนย้ายที่สอดคล้องกับตัวกรองนี้เลยนะครับ</p>
                    <p className="text-slate-400 text-[10px] mt-0.5">ระบุคำค้นหาใหม่ หรือเปิดสิทธิ์ตัวกรองทั้งหมดซ้ำอีกครั้ง</p>
                  </div>
                );
              }

              return (
                <div className="overflow-x-auto rounded-xl border border-slate-100">
                  <table className="w-full text-left text-xs text-slate-650 border-collapse table-fixed min-w-[1000px]">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[10.5px] font-black text-slate-400 uppercase tracking-widest select-none">
                        <th className="py-3 px-4 w-[130px]">เลขที่ฟอร์ม</th>
                        <th className="py-3 px-4 w-[280px]">รายละเอียดของอุปกรณ์</th>
                        <th className="py-3 px-4 w-[240px]">จุดกำเนิด - ปลายทาง</th>
                        <th className="py-3 px-4 w-[180px]">เหตุผลจัดส่ง</th>
                        <th className="py-3 px-4 w-[150px]">ความคืบหน้า</th>
                        <th className="py-3 px-4 text-right w-[200px]">สิทธิ์ควบคุมพิจารณา</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100/70 bg-white">
                      {queried.map((t) => {
                        const srcName = branches.find(b => b.id === t.sourceBranchId)?.name || 'สาขาต้นทาง';
                        const tgtName = branches.find(b => b.id === t.targetBranchId)?.name || 'สาขาปลายทาง';

                        return (
                          <tr key={t.id} className="hover:bg-slate-50/50 transition duration-150">
                            {/* 1. เลขที่ฟอร์ม */}
                            <td className="py-3.5 px-4 align-top">
                              <div className="space-y-1">
                                <span className="font-mono font-black text-slate-800 text-[11px] bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md block w-fit">
                                  {t.transferNo}
                                </span>
                                <span className="text-[10px] text-slate-450 block font-semibold">
                                  📅 {new Date(t.createdAt).toLocaleDateString('th-TH')}
                                </span>
                              </div>
                            </td>

                            {/* 2. รายละเอียดของอุปกรณ์ */}
                            <td className="py-3.5 px-4 align-top">
                              <div className="flex items-start gap-2.5 font-sans">
                                {t.beforeTransferImageUrl && (
                                  <div className="w-11 h-11 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-50 shadow-3xs relative group">
                                    <img
                                      src={t.beforeTransferImageUrl}
                                      alt={t.assetName}
                                      className="w-full h-full object-cover cursor-pointer transition group-hover:scale-110"
                                      onClick={() => setSelectedPreviewImage(t.beforeTransferImageUrl || null)}
                                      referrerPolicy="no-referrer"
                                    />
                                  </div>
                                )}
                                <div className="space-y-0.5 min-w-0">
                                  <span className="font-extrabold text-slate-900 block text-xs leading-snug truncate" title={t.assetName}>{t.assetName}</span>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="bg-slate-550/5 text-slate-600 text-[9px] px-1.5 py-0.5 rounded border border-slate-200/60 font-mono font-bold">
                                      {t.assetCode}
                                    </span>
                                    <span className="text-slate-300 text-[10px] font-bold">|</span>
                                    <span className="text-slate-500 text-[9.5px] font-extrabold">
                                      {t.category}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* 3. จุดกำเนิด - ปลายทาง */}
                            <td className="py-3.5 px-4 align-top">
                              <div className="flex flex-col gap-1 font-sans">
                                {/* Source Branch */}
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0"></span>
                                  <span className="text-[10px] font-bold text-slate-400 shrink-0">ต้นทาง:</span>
                                  <span className="text-[10px] font-black text-amber-900 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100 truncate max-w-[150px]" title={srcName}>
                                    {srcName}
                                  </span>
                                </div>
                                
                                {/* Connection Indicator */}
                                <div className="pl-1 text-slate-300 text-[9px] leading-none select-none my-0.5 font-mono">
                                  │ ⬇️ เสนอเคลื่อนย้าย
                                </div>

                                {/* Destination Branch */}
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                                  <span className="text-[10px] font-bold text-slate-400 shrink-0">ปลายทาง:</span>
                                  <span className="text-[10px] font-black text-emerald-900 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 truncate max-w-[150px]" title={tgtName}>
                                    {tgtName}
                                  </span>
                                </div>

                                {/* Requester metadata */}
                                <div className="text-[9px] text-slate-400 font-bold font-mono mt-1 pt-1 border-t border-dashed border-slate-100/80">
                                  ส่งโดย: <span className="text-slate-600 font-sans font-bold">{t.requesterName}</span>
                                </div>

                                {/* Courier packet tracker details */}
                                {(t.trackingNo || t.carrierName) && (
                                  <div className="mt-1 p-1.5 bg-indigo-50/50 border border-indigo-100 rounded-lg text-[9px] text-slate-600 space-y-0.5">
                                    {t.trackingNo && <div className="truncate">📦 เลขพัสดุ: <span className="font-bold font-mono text-indigo-700 select-all">{t.trackingNo}</span></div>}
                                    {t.carrierName && <div className="truncate">👤 ผู้ขนส่ง: <span className="font-bold text-slate-705">{t.carrierName}</span></div>}
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* 4. เหตุผลจัดส่ง */}
                            <td className="py-3.5 px-4 align-top">
                              <div className="bg-slate-50 border border-slate-200/50 p-2 rounded-lg text-slate-600 text-[10.5px] leading-relaxed italic whitespace-normal font-sans" style={{ wordBreak: 'break-word' }}>
                                "{t.reason || 'ไม่ได้ระบุเหตุผลเสริม'}"
                              </div>
                            </td>

                            {/* 5. ความคืบหน้า */}
                            <td className="py-3.5 px-4 align-top">
                              <div className="space-y-1 font-sans">
                                {t.status === 'Pending Approval' && (
                                  <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-[10px] font-black flex items-center gap-1 w-fit">
                                    ⏳ รอ HQ อนุมัติ (Stage 2)
                                  </span>
                                )}
                                {t.status === 'Approved' && (
                                  <span className="px-2.5 py-1 bg-sky-50 text-indigo-800 border border-sky-200 rounded-lg text-[10px] font-black flex items-center gap-0.5 w-fit animate-pulse">
                                    🚚 ระหว่างจัดส่ง (Stage 3)
                                  </span>
                                )}
                                {t.status === 'Completed' && (
                                  <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-250 rounded-lg text-[10px] font-black inline-flex items-center gap-0.5 w-fit">
                                    ✓ ถึงผู้รับแล้ว
                                  </span>
                                )}
                                {t.status === 'Rejected' && (
                                  <span className="px-2.5 py-1 bg-rose-50 text-rose-800 border border-rose-250 rounded-lg text-[10px] font-black flex items-center gap-0.5 w-fit">
                                    ✕ ตีกลับประเมินใหม่
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* 6. สิทธิ์ควบคุมพิจารณา */}
                            <td className="py-3.5 px-4 align-top text-right">
                              <div className="flex flex-col gap-1.5 items-end justify-start font-sans">
                                {/* Always allow admin to see the PDF file / transfer doc */}
                                <button
                                  onClick={() => setAdminTransferSelectedPdf(t)}
                                  className="w-full max-w-[170px] px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-[10px] rounded-lg cursor-pointer flex items-center justify-center gap-1 transition-all"
                                  title="ดูใบคำสั่งโอนย้าย/ใบส่งมอบ"
                                >
                                  📄 ใบส่งมอบ ({t.status === 'Completed' ? 'ฉบับจริง' : 'ฉบับร่าง'})
                                </button>

                                {t.status === 'Pending Approval' && (
                                  <div className="flex gap-1 w-full max-w-[170px]">
                                    <button
                                      onClick={() => {
                                        const updated: AssetTransfer = {
                                          ...t,
                                          status: 'Approved',
                                          approvedBy: 'ผู้ประเมินส่วนกลาง (Admin HQ)',
                                          approvedAt: new Date().toISOString()
                                        };
                                        if (onUpdateTransfer) {
                                          onUpdateTransfer(updated);
                                          alert('อนุมัติการโอนย้ายสำเร็จ! อุปกรณ์พร้อมอยู่ในขั้นตอนขนส่ง (Stage 3) โดยปลายทางสามารถทำการรับเข้าคลังได้');
                                        }
                                      }}
                                      className="flex-1 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[9.5px] rounded-md border-0 transition shadow-3xs cursor-pointer text-center"
                                    >
                                      ✓ อนุมัติ
                                    </button>
                                    <button
                                      onClick={() => {
                                        const updated: AssetTransfer = {
                                          ...t,
                                          status: 'Rejected',
                                          approvedBy: 'ผู้ประเมินส่วนกลาง (Admin HQ)',
                                          approvedAt: new Date().toISOString()
                                        };
                                        if (onUpdateTransfer) {
                                          onUpdateTransfer(updated);
                                          alert('บันทึกคำคัดค้านในการโอนสินค้าเครื่องนี้เรียบร้อยครับ!');
                                        }
                                      }}
                                      className="flex-1 py-1 bg-rose-650 hover:bg-rose-700 text-white font-black text-[9.5px] rounded-md border-0 transition shadow-3xs cursor-pointer text-center"
                                    >
                                      ✕ ปฏิเสธ
                                    </button>
                                  </div>
                                )}

                                {t.status === 'Approved' && (
                                  <span className="text-[9px] text-indigo-700 font-bold bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-lg animate-pulse max-w-[170px] block text-center w-full">
                                    🚚 ส่งพัสดุแล้ว รอปลายทางรับมอบ
                                  </span>
                                )}

                                {t.status === 'Rejected' && (
                                  <span className="text-[9px] text-rose-700 font-extrabold bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-lg max-w-[170px] block text-center w-full">
                                    HQ สั่งคัดค้านแล้ว
                                  </span>
                                )}

                                {t.status === 'Completed' && (
                                  <span className="text-[9.5px] text-emerald-800 font-extrabold bg-emerald-50 border border-emerald-250 px-2 py-0.5 rounded-lg max-w-[170px] block text-center w-full">
                                    ✓ ดำเนินการเสร็จสมบูรณ์
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* 📥 ADMIN DIGITAL PDF POPUP DIALOG */}
      {adminTransferSelectedPdf && (() => {
        const srcName = branches.find(b => b.id === adminTransferSelectedPdf.sourceBranchId)?.name || 'สาขาต้นทาง';
        const tgtName = branches.find(b => b.id === adminTransferSelectedPdf.targetBranchId)?.name || 'สาขาปลายทาง';
        const docDate = new Date(adminTransferSelectedPdf.createdAt).toLocaleDateString('th-TH', { 
          day: 'numeric', month: 'long', year: 'numeric' 
        });

        return (
          <div className="fixed inset-0 z-55 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto w-full h-full">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-5 md:p-7 shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-left">
              {/* Modal close header */}
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-6 font-sans">
                <div>
                  <h4 className="text-sm font-black text-slate-850">📄 ใบโอนย้ายทรัพย์สินดิจิทัลสำเร็จ - จัดเก็บใน Cloud Storage เรียบร้อย</h4>
                  <p className="text-[9px] text-slate-400 mt-0.5">Hash SHA-256: static.unilife.co.th/vault/{adminTransferSelectedPdf.transferNo}.pdf</p>
                </div>
                <button 
                  onClick={() => setAdminTransferSelectedPdf(null)}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer text-sm font-black border-0 bg-transparent animate-pulse"
                >
                  ✕
                </button>
              </div>

              {/* PDF printable simulated canvas */}
              <div id="admin_pdf_printable_area" className="bg-white border-2 border-double border-slate-800 p-6 font-sans text-slate-950 max-h-[50vh] overflow-y-auto print:max-h-none print:border-none shadow-inner select-all relative">
                {/* Watermark sign */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[41px] font-black text-emerald-600/10 -rotate-12 select-none border-4 border-emerald-600/10 p-4 rounded-xl uppercase">
                  UNILIFE CO.,LTD APPROVED
                </div>

                {/* Unilife formal header */}
                <div className="flex justify-between items-start pb-4 border-b border-slate-805">
                  <div className="flex items-center gap-3">
                    <img 
                      src={companyLogo} 
                      alt="Unilife Logo" 
                      className="w-12 h-12 object-contain rounded border border-slate-100 bg-white p-0.5 shrink-0" 
                      referrerPolicy="no-referrer"
                    />
                    <div className="space-y-1">
                      <h1 className="text-xs font-black text-slate-900 leading-none">บริษัท ยูนิไลฟ์อินเตอร์เนชั่นแนล จำกัด</h1>
                      <p className="text-[9px] text-slate-500 font-medium">สำนักงานใหญ่: อาคารยูนิไลฟ์ กรุงเทพฯ | Email: asset-audit@unilife.co.th</p>
                      <p className="text-[10px] text-slate-850 font-bold uppercase underline text-left">ใบคำสั่งโอนย้ายทรัพย์สินและอุปกรณ์ (Asset Transfer Note)</p>
                    </div>
                  </div>
                  <div className="text-right space-y-0.5 leading-none">
                    <p className="text-[9px] font-bold text-slate-400">เลขที่เอกสาร / Doc No:</p>
                    <p className="text-xs font-black text-indigo-750 font-mono bg-slate-50 px-1 border border-slate-200 rounded">{adminTransferSelectedPdf.transferNo}</p>
                    <p className="text-[9px] text-slate-505 font-medium pt-1">วันที่ผ่านรายวัน: {docDate}</p>
                  </div>
                </div>

                {/* Subtitle source and destinations */}
                <div className="grid grid-cols-2 gap-4 mt-4 border-b border-slate-800 pb-4 text-[9px] leading-relaxed">
                  <div>
                    <h5 className="font-bold uppercase text-slate-400">หน่วยต้นสังกัดผู้มอบหมาย / ORIGIN BRANCH</h5>
                    <p className="font-extrabold text-slate-900">พิกัดสาขา: <span className="underline">สาขา{srcName}</span></p>
                    <p className="font-medium text-slate-650 font-sans">ลงชื่อผู้เปิดคำร้อง: {adminTransferSelectedPdf.requesterName}</p>
                    <p className="font-medium text-slate-500">วันทำเรื่องจัดส่ง: {new Date(adminTransferSelectedPdf.createdAt).toLocaleString('th-TH')}</p>
                  </div>
                  <div>
                    <h5 className="font-bold uppercase text-slate-400">หน่วยต้นสังกัดผู้รับมอบ / DESTINATION BRANCH</h5>
                    <p className="font-extrabold text-slate-900 font-sans">พิกัดสาขา: <span className="underline">สาขา{tgtName}</span></p>
                    <p className="font-medium text-slate-650 font-sans">ลงชื่อผู้ยืนยันรับเข้า: {adminTransferSelectedPdf.receivedBy || '-'}</p>
                    <p className="font-medium text-slate-500">วันเซ็นเสร็จสมบูรณ์: {adminTransferSelectedPdf.receivedAt ? new Date(adminTransferSelectedPdf.receivedAt).toLocaleString('th-TH') : '-'}</p>
                  </div>
                </div>

                {/* Content grid table */}
                <div className="mt-4">
                  <div className="border border-slate-800">
                    <div className="grid grid-cols-12 bg-slate-50 font-bold text-[8px] uppercase text-slate-700 border-b border-slate-800">
                      <div className="col-span-1 py-1 px-1.5 border-r border-slate-800">ลำดับ</div>
                      <div className="col-span-3 py-1 px-1.5 border-r border-slate-800">รหัสทรัพย์สิน</div>
                      <div className="col-span-4 py-1 px-1.5 border-r border-slate-800">ชื่อทรัพย์สิน / รายละเอียดเชิงกล</div>
                      <div className="col-span-2 py-1 px-1.5 border-r border-slate-800">หมวดหมู่</div>
                      <div className="col-span-2 py-1 px-1.5">สภาพหลังรับมอบ</div>
                    </div>
                     <div className="grid grid-cols-12 text-[9px] text-slate-900 font-medium">
                      <div className="col-span-1 py-1.5 px-1.5 border-r border-slate-800 font-mono flex items-center justify-center">1</div>
                      <div className="col-span-3 py-1.5 px-1.5 border-r border-slate-800 font-mono font-bold text-slate-805 flex items-center">{adminTransferSelectedPdf.assetCode}</div>
                      <div className="col-span-4 py-1.5 px-1.5 border-r border-slate-800 text-slate-950 font-black flex items-center gap-2">
                        {adminTransferSelectedPdf.beforeTransferImageUrl && (
                          <img
                            src={adminTransferSelectedPdf.beforeTransferImageUrl}
                            alt="Preview"
                            className="w-8 h-8 rounded border border-slate-200 object-cover shrink-0 print:w-12 print:h-12"
                            referrerPolicy="no-referrer"
                          />
                        )}
                        <span>{adminTransferSelectedPdf.assetName}</span>
                      </div>
                      <div className="col-span-2 py-1.5 px-1.5 border-r border-slate-800 flex items-center">{adminTransferSelectedPdf.category}</div>
                      <div className="col-span-2 py-1.5 px-1.5 font-bold text-emerald-700 flex items-center">{adminTransferSelectedPdf.conditionRating || 'Good'}</div>
                    </div>
                  </div>
                </div>

                {/* Purpose text box */}
                <div className="mt-4 p-3 border border-slate-400 rounded bg-slate-50 text-[9px] leading-relaxed">
                  <p className="font-bold underline text-slate-800">วัตถุประสงค์ / หมายเหตุการเคลื่อนย้ายและมอบหมายงาน:</p>
                  <p className="text-slate-700 font-medium mt-1">{adminTransferSelectedPdf.reason}</p>
                  {(adminTransferSelectedPdf.trackingNo || adminTransferSelectedPdf.carrierName) && (
                    <div className="mt-2 text-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-dashed border-slate-300">
                      {adminTransferSelectedPdf.trackingNo && (
                        <div>
                          <strong>📦 เลขพัสดุ / รหัสติดตาม:</strong> <span className="font-mono bg-white px-1 border border-slate-300 rounded font-bold">{adminTransferSelectedPdf.trackingNo}</span>
                        </div>
                      )}
                      {adminTransferSelectedPdf.carrierName && (
                        <div>
                          <strong>👤 ขนถ่ายจัดส่งโดย:</strong> <span className="underline font-bold text-slate-850">{adminTransferSelectedPdf.carrierName}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {adminTransferSelectedPdf.receiverNote && (
                    <p className="text-slate-605 font-medium italic mt-2 py-2 border-t border-slate-205">
                      📌 หมายเหตุเจ้าหน้าที่ฝั่งปลายทาง: "{adminTransferSelectedPdf.receiverNote}"
                    </p>
                  )}
                </div>

                {/* Visual Sighted Evidence (Before & After comparison photos) */}
                <div className="mt-4 border border-slate-400 p-2 rounded bg-slate-50">
                  <p className="font-bold underline text-slate-800 text-[8px] mb-2 uppercase tracking-wide">📷 หลักฐานภาพถ่ายเปรียบเทียบสภาพสิ่งของโอนย้าย (Sender vs Receiver Sighted Quality Check)</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center bg-white p-1.5 border border-slate-200 rounded">
                      <span className="block text-[8px] text-slate-505 font-extrabold mb-1 uppercase">📸 1. สภาพต้นทาง (ก่อนจัดส่ง)</span>
                      {adminTransferSelectedPdf.beforeTransferImageUrl ? (
                        <img
                          src={adminTransferSelectedPdf.beforeTransferImageUrl}
                          alt="Before departure"
                          className="max-h-24 rounded object-contain mx-auto border border-slate-200 bg-slate-50 print:max-h-24"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="text-[8px] text-slate-400 italic block py-4 bg-slate-50 rounded">ไม่มีภาพถ่ายในระบบ</span>
                      )}
                    </div>
                    <div className="text-center bg-white p-1.5 border border-slate-200 rounded">
                      <span className="block text-[8px] text-slate-550 font-extrabold mb-1 uppercase">📸 2. สภาพปลายทาง (หลังจัดส่งถึง)</span>
                      {adminTransferSelectedPdf.afterTransferImageUrl ? (
                        <img
                          src={adminTransferSelectedPdf.afterTransferImageUrl}
                          alt="After arrival"
                          className="max-h-24 rounded object-contain mx-auto border border-slate-200 bg-slate-50 print:max-h-24"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="text-[8px] text-slate-400 italic block py-4 bg-slate-50 rounded">ยังไม่ได้รับเอกสารภาพปลายทาง</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Verified cloud footer signature blocks */}
                <div className="grid grid-cols-4 gap-2 mt-4 text-center text-[8px] font-bold text-slate-805 leading-normal">
                  <div className="p-2 border border-slate-400 rounded bg-slate-50 flex flex-col justify-center items-center">
                    <span className="block text-slate-400 text-[8px] uppercase tracking-wider">ต้นสังกัดส่งมอบ (Sender)</span>
                    <span className="block font-black text-slate-850 font-mono mt-2 text-[10px] underline text-center">✓ {adminTransferSelectedPdf.requesterName}</span>
                    <span className="block text-[9px] font-extrabold text-slate-900 font-mono mt-2">
                      📅 {new Date(adminTransferSelectedPdf.createdAt).toLocaleDateString('th-TH')}
                    </span>
                  </div>
                  <div className="p-2 border border-slate-400 rounded bg-slate-50 flex flex-col justify-center items-center">
                    <span className="block text-slate-400 text-[8px] uppercase tracking-wider">ผู้อนุมัติ (ผู้จัดการสาขาต้นทาง)</span>
                    <span className="block font-black text-rose-800 font-mono mt-2 text-[10px] underline text-center">✓ {adminTransferSelectedPdf.managerApprovedBy || 'BM01'}</span>
                    <span className="block text-[9px] font-extrabold text-slate-900 font-mono mt-2">
                      {adminTransferSelectedPdf.managerApprovedAt ? (
                        `📅 ${new Date(adminTransferSelectedPdf.managerApprovedAt).toLocaleDateString('th-TH')}`
                      ) : (
                        '— รอยืนยันอนุมัติ —'
                      )}
                    </span>
                  </div>
                  <div className="p-2 border border-slate-400 rounded bg-slate-50 flex flex-col justify-center items-center">
                    <span className="block text-slate-400 text-[8px] uppercase tracking-wider">สาขาปลายอนุมัติคำร้อง (HQ Approver)</span>
                    <span className="block font-black text-indigo-800 font-mono mt-2 text-[10px] underline text-center">✓ {adminTransferSelectedPdf.approvedBy || 'ADMIN_CENTER'}</span>
                    <span className="block text-[9px] font-extrabold text-slate-900 font-mono mt-2">
                      {adminTransferSelectedPdf.approvedAt ? (
                        `📅 ${new Date(adminTransferSelectedPdf.approvedAt).toLocaleDateString('th-TH')}`
                      ) : (
                        '— รอยืนยันอนุมัติ —'
                      )}
                    </span>
                  </div>
                  <div className="p-2 border border-slate-400 rounded bg-slate-50 flex flex-col justify-center items-center">
                    <span className="block text-slate-400 text-[8px] uppercase tracking-wider">สาขาปลายผู้รับของ (Receiver)</span>
                    <span className="block font-black text-slate-850 mt-2 text-[10px] underline text-center">✓ {adminTransferSelectedPdf.receivedBy || 'PENDING'}</span>
                    <span className="block text-[9px] font-extrabold text-slate-900 font-mono mt-2">
                      {adminTransferSelectedPdf.receivedAt ? (
                        `📅 ${new Date(adminTransferSelectedPdf.receivedAt).toLocaleDateString('th-TH')}`
                      ) : (
                        '— รอตรวจรับเข้าคลัง —'
                      )}
                    </span>
                  </div>
                </div>

                {/* Cloud storage digital footer */}
                <div className="mt-5 border-t border-slate-300 pt-3 text-[8px] text-slate-400 font-mono flex items-center justify-between">
                  <span>SYSTEM UNIQUE UID: {adminTransferSelectedPdf.id}</span>
                  <span>CLOUD LEDGER BLOB ADAPTER V1 (SECURED BY UNILIFE TRUST CERTIFIED)</span>
                </div>
              </div>

              {/* PDF Actions */}
              <div className="mt-5 flex justify-between items-center font-sans text-xs">
                <span className="text-slate-400 font-semibold flex items-center gap-1 leading-none">
                  ✓ เอกสารถูกต้องตามเกณฑ์ระเบียบพลาธิการ (Audit Trail Secured)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const printContent = document.getElementById('admin_pdf_printable_area')?.innerHTML;
                      if (printContent) {
                        try {
                          const w = window.open();
                          if (w) {
                            w.document.write(`
                              <!DOCTYPE html>
                              <html>
                                <head>
                                  <title>Print Transfer Note ${adminTransferSelectedPdf.transferNo}</title>
                                  <script src="https://cdn.tailwindcss.com"></script>
                                  <script>
                                    tailwind.config = {
                                      theme: {
                                        extend: {
                                          colors: {
                                            slate: {
                                              805: '#1e293b',
                                              850: '#1e293b',
                                              950: '#0f172a',
                                            }
                                          }
                                        }
                                      }
                                    }
                                  </script>
                                  <link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
                                  <style>
                                    body {
                                      font-family: 'Sarabun', 'Inter', sans-serif;
                                      color: #0f172a;
                                      background-color: white;
                                      print-color-adjust: exact;
                                      -webkit-print-color-adjust: exact;
                                    }
                                    @media print {
                                      @page {
                                        size: A4 portrait;
                                        margin: 0mm !important;
                                      }
                                      body {
                                        margin: 0mm !important;
                                        padding: 10mm 15mm 10mm 15mm !important;
                                      }
                                      img {
                                        max-height: 100px !important;
                                        page-break-inside: avoid;
                                      }
                                    }
                                  </style>
                                </head>
                                <body class="bg-white">
                                  <div class="max-w-[720px] mx-auto print:scale-[0.98] print:origin-top">
                                    ${printContent}
                                  </div>
                                  <script>
                                    window.onload = function() {
                                      var imgs = document.getElementsByTagName('img');
                                      var totalImgs = imgs.length;
                                      var loadedImgs = 0;
                                      
                                      function triggerPrint() {
                                        setTimeout(function() {
                                          window.print();
                                          window.close();
                                        }, 500);
                                      }
                                      
                                      function done() {
                                        loadedImgs++;
                                        if (loadedImgs >= totalImgs) {
                                          triggerPrint();
                                        }
                                      }
                                      
                                      if (totalImgs === 0) {
                                        triggerPrint();
                                      } else {
                                        for (var i = 0; i < totalImgs; i++) {
                                          if (imgs[i].complete) {
                                            done();
                                          } else {
                                            imgs[i].addEventListener('load', done);
                                            imgs[i].addEventListener('error', done);
                                          }
                                        }
                                      }
                                    };
                                  </script>
                                </body>
                              </html>
                            `);
                            w.document.close();
                          } else {
                            window.print();
                          }
                        } catch (err) {
                          window.print();
                        }
                      }
                    }}
                    className="p-1.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-lg border-0 transition-all cursor-pointer shadow-xs"
                  >
                    🖨️ พิมพ์หรือเซฟไฟล์ PDF
                  </button>
                  <button
                    onClick={() => setAdminTransferSelectedPdf(null)}
                    className="p-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-705 font-bold rounded-lg border-0 cursor-pointer text-xs"
                  >
                    ปิดหน้าต่างลอย
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* BRANCH MODAL FORM */}
      {isBranchModalOpen && (
        <div id="modal_branch" className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl animate-in fade-in duration-200">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h4 className="text-sm font-bold text-slate-900">
                {editingBranch ? '✏️ แก้ไขข้อมูลรายชื่อสาขา' : '🏢 เพิ่มรายชื่อสาขาใหม่ (Branch)'}
              </h4>
              <button onClick={() => setIsBranchModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBranch} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">รหัสย่อสาขา (e.g. BR19)</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น BR19"
                  value={branchFormCode}
                  onChange={(e) => setBranchFormCode(e.target.value)}
                  className="w-full border border-slate-250 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">ชื่อเรียกของจุดสาขา</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น สาขาพระราม 2"
                  value={branchFormName}
                  onChange={(e) => setBranchFormName(e.target.value)}
                  className="w-full border border-slate-250 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-medium text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">ชื่อไอดีล็อกอิน (Username)</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น br19"
                    value={branchFormUsername}
                    onChange={(e) => setBranchFormUsername(e.target.value)}
                    className="w-full border border-slate-250 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono font-bold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">รหัสผ่านสำหรับสาขา (Password)</label>
                  <input
                    type="text"
                    required
                    placeholder="รหัสผ่าน"
                    value={branchFormPassword}
                    onChange={(e) => setBranchFormPassword(e.target.value)}
                    className="w-full border border-slate-250 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono text-slate-850"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-105 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsBranchModalOpen(false)}
                  className="bg-slate-100 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer text-slate-600"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-slate-800 cursor-pointer"
                >
                  บันทึกข้อมูล
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ASSET MODAL FORM */}
      {isAssetModalOpen && (
        <div id="modal_asset" className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl animate-in fade-in duration-200">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h4 className="text-sm font-bold text-slate-900">
                {editingAsset ? '✏️ แก้ไขรหัสทรัพย์สินอุปกรณ์' : '⚙️ เพิ่มทรัพย์สินอุปกรณ์ใหม่ (Asset Connection)'}
              </h4>
              <button onClick={() => setIsAssetModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAsset} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">สาขาที่ทำเรื่องสังกัดเพื่อจำกัดเขต</label>
                  <select
                    value={assetFormBranchId}
                    onChange={(e) => handleAssetFormBranchChange(e.target.value)}
                    required
                    className="w-full border border-slate-250 rounded-lg p-2 text-xs focus:outline-none"
                  >
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>[{b.code}] {b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">รหัสทรัพย์สารบัญ (Asset Code)</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น AST-BR01-005"
                    value={assetFormCode}
                    onChange={(e) => setAssetFormCode(e.target.value)}
                    className="w-full border border-slate-250 rounded-lg p-2 text-xs focus:outline-none font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">ชื่อเรียกตัวอุปกรณ์โมเดลหลัก</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น มอเตอร์ไฟฟ้าดูดอากาศพ่นควันหลัก 400W"
                  value={assetFormName}
                  onChange={(e) => setAssetFormName(e.target.value)}
                  className="w-full border border-slate-250 rounded-lg p-2 text-xs focus:outline-none font-medium text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">หมวดวิเคริะห์งาน</label>
                  <select
                    value={assetFormCategory}
                    onChange={(e) => setAssetFormCategory(e.target.value)}
                    className="w-full border border-slate-250 rounded-lg p-2 text-xs focus:outline-none font-bold text-slate-800"
                  >
                    <option value="อุปกรณ์ IT">💻 อุปกรณ์ IT</option>
                    <option value="ระบบ CRM / โปรแกรมขาย">📊 ระบบ CRM / โปรแกรมขาย</option>
                    <option value="อินเตอร์เน็ต">🌐 อินเตอร์เน็ต</option>
                    <option value="ซอฟต์แวร์">💿 ซอฟต์แวร์</option>
                    <option value="IP phone (โทรเครื่องดำ)">📞 IP phone (โทรเครื่องดำ)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">พิกัดสถานะความสมบูรณ์</label>
                  <select
                    value={assetFormStatus}
                    onChange={(e) => setAssetFormStatus(e.target.value as any)}
                    className="w-full border border-slate-250 rounded-lg p-2 text-xs focus:outline-none font-semibold text-slate-700"
                  >
                    <option value="Active">🟢 Active (ปกติพร้อมรับแจ้ง)</option>
                    <option value="Under Maintenance">🟡 Under Maintenance (อยู่ในซ่อม)</option>
                    <option value="Inactive">⚪ Inactive (เลิกใช้งานชั่วคราว)</option>
                  </select>
                </div>
              </div>

              {/* Asset Photo Attachment */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-left">
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-2 font-black leading-tight">📸 รูปภาพประกอบทรัพย์สิน (Asset Photo)</label>
                
                <div className="flex gap-4 items-center">
                  {assetFormImageUrl ? (
                    <div className="relative group w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shadow-sm shrink-0 bg-white flex items-center justify-center">
                      <img src={assetFormImageUrl} alt="Preview input" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      <button
                        type="button"
                        onClick={() => setAssetFormImageUrl('')}
                        className="absolute inset-0 bg-red-600/80 opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-150 border-0 text-white font-extrabold text-[9px] cursor-pointer"
                      >
                        ลบรูป
                      </button>
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-200 shrink-0 flex flex-col items-center justify-center bg-white text-slate-400">
                      <ImageIcon className="w-4 h-4 stroke-[1.5]" />
                      <span className="text-[8px] font-bold mt-1">ไม่มีรูป</span>
                    </div>
                  )}

                  <div className="flex-1 space-y-2">
                    <div>
                      <span className="block text-[10.5px] text-slate-500 font-bold mb-1">อัปโหลดภาพจริงจากเครื่องคอมพิวเตอร์ / เบราว์เซอร์</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setAssetFormImageUrl(reader.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[10px] file:font-bold file:bg-slate-250 file:text-slate-705 sm:cursor-pointer"
                      />
                    </div>

                    <div className="flex gap-1.5 pt-1">
                      <input
                        id="admin_asset_url_field"
                        type="text"
                        placeholder="หรือวาง URL / ป้อนภาพจากทางอ้อม..."
                        value={assetFormImageUrl}
                        onChange={(e) => setAssetFormImageUrl(e.target.value)}
                        className="flex-1 bg-white border border-slate-250 rounded px-2 py-1 text-[10px] font-medium font-mono placeholder-slate-400 focus:outline-[#10a37f]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-105 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAssetModalOpen(false)}
                  className="bg-slate-100 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer text-slate-600"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-slate-800 cursor-pointer"
                >
                  บันทึกข้อมูลทรัพย์สิน
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
