/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { Branch, Asset, MaintenanceTicket, NotificationLog, NotificationConfig, AssetTransfer, AssetWriteOff } from './types';
import {
  getBranches,
  saveBranches,
  getAssets,
  saveAssets,
  getTickets,
  saveTickets,
  getNotifications,
  saveNotifications,
  getNotificationConfig,
  saveNotificationConfig,
  getTransfers,
  saveTransfers,
  getWriteOffs,
  saveWriteOffs,
} from './lib/db';

import UserPortal from './components/UserPortal';
import TechnicianPortal from './components/TechnicianPortal';
import AdminDashboard from './components/AdminDashboard';
import SchemaView from './components/SchemaView';
import NotificationConsole from './components/NotificationConsole';
import ManagerDashboard from './components/ManagerDashboard';
import RepairArchive from './components/RepairArchive';
// @ts-ignore
import companyLogo from './logo01.jpg';
import LoginScreen from './components/LoginScreen';

import { Wrench, User, Bell, Database, Users, ShieldAlert, Sliders, CheckCircle, Building, Layers, FileText } from 'lucide-react';

export default function App() {
  // Database States
  const [branches, setBranches] = useState<Branch[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [notificationLogs, setNotificationLogs] = useState<NotificationLog[]>([]);
  const [assetTransfers, setAssetTransfers] = useState<AssetTransfer[]>([]);
  const [writeOffs, setWriteOffs] = useState<AssetWriteOff[]>([]);
  const [notificationConfig, setNotificationConfig] = useState<NotificationConfig>({
    emailEnabled: true,
    emailRecipient: '',
    lineNotifyEnabled: true,
    lineNotifyToken: '',
  });

  // Active Main Subsystem Tab
  const [activeTab, setActiveTab] = useState<'user' | 'tech' | 'admin' | 'notifications' | 'schema' | 'manager' | 'archive'>('user');

  // Navigation within User Portal
  const [userSubTab, setUserSubTab] = useState<'assets' | 'create' | 'track' | 'transfer' | 'writeoff'>('assets');

  // Active sub tab within admin dashboard
  const [adminTab, setAdminTab] = useState<'analytics' | 'tech' | 'branches' | 'assets' | 'transfers' | 'managers'>('analytics');

  // User Session State at App level
  const [loggedInUser, setLoggedInUser] = useState<{ email: string; branchId: string; username: string } | null>(() => {
    const saved = localStorage.getItem('user_portal_session');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  // User Access Mode Role State (Controls sidebar visibility and restricts admin/tech features for normal branch employees)
  const [userRole, setUserRole] = useState<'user' | 'admin' | 'manager'>(() => {
    const saved = localStorage.getItem('system_user_role');
    // Default to 'user' for a ultra-clean, tailor-made user portal interface as requested
    return (saved === 'admin' ? 'admin' : saved === 'manager' ? 'manager' : 'user');
  });

  const handleSetUserRole = (role: 'user' | 'admin' | 'manager') => {
    setUserRole(role);
    localStorage.setItem('system_user_role', role);
    if (role === 'user') {
      setActiveTab('user'); // Auto reset active tab to User Portal for clean UX
      setUserSubTab('assets'); // Reset sub-tab to default assets for clear landing
    } else if (role === 'manager') {
      setActiveTab('manager');
    } else {
      setActiveTab('admin'); // Default admin/tech hub on login
      setAdminTab('analytics');
    }
  };

  const handleMainLogout = () => {
    localStorage.removeItem('user_portal_session');
    localStorage.removeItem('system_user_role');
    setLoggedInUser(null);
    setUserRole('user');
  };

  // Helper to save database mutations back to central server Express API
  const saveToServer = (updatedDb: {
    branches?: Branch[];
    assets?: Asset[];
    tickets?: MaintenanceTicket[];
    notificationLogs?: NotificationLog[];
    notificationConfig?: NotificationConfig;
    assetTransfers?: AssetTransfer[];
    writeOffs?: AssetWriteOff[];
  }) => {
    fetch('/api/db/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedDb)
    }).catch(err => console.error("Failed to sync server update:", err));
  };

  // Sync state with server as chief authority, fallback dynamically to local storage
  const syncDatabaseState = () => {
    fetch('/api/db')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.status === "ok") {
          setBranches(data.db.branches || []);
          setAssets(data.db.assets || []);

          // Seed / merge tickets to prevent local data erasure on server blank states
          const serverTickets = data.db.tickets || [];
          const localTickets = getTickets();
          const mergedTickets = [...serverTickets];
          localTickets.forEach(localTicket => {
            if (!mergedTickets.some(t => t.id === localTicket.id)) {
              mergedTickets.push(localTicket);
            }
          });
          setTickets(mergedTickets);
          saveTickets(mergedTickets);

          // Seed / merge notification logs
          const serverLogs = data.db.notificationLogs || [];
          const localLogs = getNotifications();
          const mergedLogs = [...serverLogs];
          localLogs.forEach(localLog => {
            if (!mergedLogs.some(l => l.id === localLog.id)) {
              mergedLogs.push(localLog);
            }
          });
          setNotificationLogs(mergedLogs);
          saveNotifications(mergedLogs);

          // Seed / merge transfers
          const serverTransfers = data.db.assetTransfers || [];
          const localTransfers = getTransfers();
          const mergedTransfers = [...serverTransfers];
          localTransfers.forEach(localTransfer => {
            if (!mergedTransfers.some(tr => tr.id === localTransfer.id)) {
              mergedTransfers.push(localTransfer);
            }
          });
          setAssetTransfers(mergedTransfers);
          saveTransfers(mergedTransfers);

          // Seed / merge write-offs
          const serverWriteOffs = data.db.writeOffs || [];
          const localWriteOffs = getWriteOffs();
          const mergedWriteOffs = [...serverWriteOffs];
          localWriteOffs.forEach(localWriteOff => {
            if (!mergedWriteOffs.some(wo => wo.id === localWriteOff.id)) {
              mergedWriteOffs.push(localWriteOff);
            }
          });
          setWriteOffs(mergedWriteOffs);
          saveWriteOffs(mergedWriteOffs);

          // Sync back if anything new was merged from local storage
          const hasNewLocalTickets = mergedTickets.length > serverTickets.length;
          const hasNewLocalLogs = mergedLogs.length > serverLogs.length;
          const hasNewLocalTransfers = mergedTransfers.length > serverTransfers.length;
          const hasNewLocalWriteOffs = mergedWriteOffs.length > serverWriteOffs.length;

          if (hasNewLocalTickets || hasNewLocalLogs || hasNewLocalTransfers || hasNewLocalWriteOffs) {
            saveToServer({
              tickets: mergedTickets,
              notificationLogs: mergedLogs,
              assetTransfers: mergedTransfers,
              writeOffs: mergedWriteOffs
            });
          }

          setNotificationConfig(data.db.notificationConfig || { emailEnabled: true, emailRecipient: '', lineNotifyEnabled: true, lineNotifyToken: '' });
          saveBranches(data.db.branches || []);
          saveAssets(data.db.assets || []);
          saveNotificationConfig(data.db.notificationConfig || { emailEnabled: true, emailRecipient: '', lineNotifyEnabled: true, lineNotifyToken: '' });
        } else if (data.success && data.status === "empty") {
          // Bootstrap server database with what we have in localStorage
          const currentBranches = getBranches();
          const currentAssets = getAssets();
          const currentTickets = getTickets();
          const currentLogs = getNotifications();
          const currentConfig = getNotificationConfig();
          const currentTransfers = getTransfers();
          const currentWriteOffs = getWriteOffs();

          fetch('/api/db', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              branches: currentBranches,
              assets: currentAssets,
              tickets: currentTickets,
              notificationLogs: currentLogs,
              notificationConfig: currentConfig,
              assetTransfers: currentTransfers,
              writeOffs: currentWriteOffs
            })
          }).catch(err => console.error("Failed to bootstrap server database:", err));
        }
      })
      .catch(err => {
        console.warn("Server unavailable or offline, standard client-only local storage active:", err);
      });
  };

  // Load database tables from localStorage on mount, and start server sync
  useEffect(() => {
    setBranches(getBranches());
    setAssets(getAssets());
    setTickets(getTickets());
    setNotificationLogs(getNotifications());
    setNotificationConfig(getNotificationConfig());
    setAssetTransfers(getTransfers());
    setWriteOffs(getWriteOffs());
    
    syncDatabaseState();
  }, [activeTab, userSubTab]);

  // Handle real-time synchronization between separate browser tabs/windows or devices
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      const targetKeys = [
        'mnt_db_branches',
        'mnt_db_assets',
        'mnt_db_tickets',
        'mnt_db_notifications',
        'mnt_db_config',
        'mnt_db_transfers',
        'mnt_db_writeoffs'
      ];
      if (e.key && targetKeys.includes(e.key)) {
        setBranches(getBranches());
        setAssets(getAssets());
        setTickets(getTickets());
        setNotificationLogs(getNotifications());
        setNotificationConfig(getNotificationConfig());
        setAssetTransfers(getTransfers());
        setWriteOffs(getWriteOffs());
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('focus', syncDatabaseState);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', syncDatabaseState);
    };
  }, []);

  // --- DATABASE WRITE MUTATORS & CRUD CALLBACKS ---

  const sendRealNotifications = async (newLogs: NotificationLog[]) => {
    const updatedWithStatus = [...newLogs];

    for (let i = 0; i < updatedWithStatus.length; i++) {
      const log = updatedWithStatus[i];
      
      const isLineEnabled = log.type === 'LINE' && notificationConfig.lineNotifyEnabled && !!notificationConfig.lineNotifyToken;
      const isEmailEnabled = log.type === 'EMAIL' && notificationConfig.emailEnabled && !!notificationConfig.emailRecipient;

      if (!isLineEnabled && !isEmailEnabled) {
        continue;
      }

      try {
        const response = await fetch('/api/notify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: log.type,
            message: log.message,
            lineEnabled: log.type === 'LINE' && notificationConfig.lineNotifyEnabled,
            lineToken: notificationConfig.lineNotifyToken,
            lineTargetId: notificationConfig.lineTargetId || '',
            emailEnabled: log.type === 'EMAIL' && notificationConfig.emailEnabled,
            emailRecipient: notificationConfig.emailRecipient,
            ticketNo: log.ticketNo
          })
        });

        const data = await response.json();
        if (response.ok && data.success) {
          if (log.type === 'LINE' && data.results?.line?.success === false) {
             updatedWithStatus[i] = {
               ...log,
               status: 'Failed',
               message: `${log.message}\n\n⚠️ LINE Error: ${data.results?.line?.error || 'Rejected by LINE'}`
             };
          } else {
             updatedWithStatus[i] = {
               ...log,
               status: 'Sent'
             };
          }
        } else {
          updatedWithStatus[i] = {
            ...log,
            status: 'Failed',
            message: `${log.message}\n\n⚠️ HTTP Error: ${data.error || 'Server rejected dispatch'}`
          };
        }
      } catch (err: any) {
        console.error("Error dispatching real notification:", err);
        updatedWithStatus[i] = {
          ...log,
          status: 'Failed',
          message: `${log.message}\n\n⚠️ Network Error: ${err.message || 'Server connection failed'}`
        };
      }
    }

    return updatedWithStatus;
  };

  // User submissions or ticket additions
  const handleAddNewTicket = async (newTicket: MaintenanceTicket, newLogs: NotificationLog[]) => {
    const updatedTickets = [newTicket, ...tickets];
    setTickets(updatedTickets);
    saveTickets(updatedTickets);

    // Merge in real dispatched notification logs
    const dispatchedLogs = await sendRealNotifications(newLogs);
    const updatedLogs = [...dispatchedLogs, ...notificationLogs];
    setNotificationLogs(updatedLogs);
    saveNotifications(updatedLogs);

    saveToServer({ tickets: updatedTickets, notificationLogs: updatedLogs });
  };

  // Technician / Admin Updates
  const handleUpdateTicket = async (updatedTicket: MaintenanceTicket, newLogs: NotificationLog[]) => {
    const updatedTickets = tickets.map(t => (t.id === updatedTicket.id ? updatedTicket : t));
    setTickets(updatedTickets);
    saveTickets(updatedTickets);

    // Merge in real dispatched notification logs
    const dispatchedLogs = await sendRealNotifications(newLogs);
    const updatedLogs = [...dispatchedLogs, ...notificationLogs];
    setNotificationLogs(updatedLogs);
    saveNotifications(updatedLogs);

    saveToServer({ tickets: updatedTickets, notificationLogs: updatedLogs });
  };

  // CRUD for Branches
  const handleAddBranch = (branch: Branch) => {
    // Prevent duplicate code issues
    const isDuplicate = branches.some(b => b.code.toUpperCase() === branch.code.toUpperCase());
    if (isDuplicate) {
      alert(`พบรหัสสาขา '${branch.code}' ซ้อนเร้นอยู่ในประวัติระบบก่อนหน้านี้แล้ว กรุณาป้อนรหัสสาขาตัวย่อที่ไม่ซ้ำกัน`);
      return;
    }
    const updated = [...branches, branch];
    setBranches(updated);
    saveBranches(updated);
    saveToServer({ branches: updated });
  };

  const handleEditBranch = (branch: Branch) => {
    const updated = branches.map(b => (b.id === branch.id ? branch : b));
    setBranches(updated);
    saveBranches(updated);
    saveToServer({ branches: updated });
  };

  const handleDeleteBranch = (id: string): boolean => {
    // Constraint: Can't delete if there are assets linked to this branch
    const hasAssets = assets.some(a => a.branchId === id);
    if (hasAssets) {
      return false; // delete blocked
    }
    const updated = branches.filter(b => b.id !== id);
    setBranches(updated);
    saveBranches(updated);
    saveToServer({ branches: updated });
    return true; // delete success
  };

  // CRUD for Assets
  const handleAddAsset = (asset: Asset) => {
    const isDuplicate = assets.some(a => a.code.toUpperCase() === asset.code.toUpperCase());
    if (isDuplicate) {
      alert(`รหัสทรัพย์สิน '${asset.code}' ถูกลงทะเบียนแล้ว กรุณาใช้รหัสอื่นระบุอุปกรณ์ชิ้นนี้`);
      return;
    }
    const updated = [...assets, asset];
    setAssets(updated);
    saveAssets(updated);
    saveToServer({ assets: updated });
  };

  const handleEditAsset = (asset: Asset) => {
    const updated = assets.map(a => (a.id === asset.id ? asset : a));
    setAssets(updated);
    saveAssets(updated);
    saveToServer({ assets: updated });
  };

  const handleDeleteAsset = (id: string): boolean => {
    // Constraint: Can't delete if tickets are link-backed to it
    const hasTickets = tickets.some(t => t.assetId === id);
    if (hasTickets) {
      return false;
    }
    const updated = assets.filter(a => a.id !== id);
    setAssets(updated);
    saveAssets(updated);
    saveToServer({ assets: updated });
    return true;
  };

  const handleAddNewTransfer = (transfer: AssetTransfer) => {
    const updated = [...assetTransfers, transfer];
    setAssetTransfers(updated);
    saveTransfers(updated);
    saveToServer({ assetTransfers: updated });

    // Set asset status to "Pending Transfer"
    const assetToMove = assets.find(a => a.id === transfer.assetId);
    if (assetToMove) {
      const updatedAsset: Asset = {
        ...assetToMove,
        status: 'Pending Transfer'
      };
      handleEditAsset(updatedAsset);
    }
  };

  const handleUpdateTransfer = (updatedTransfer: AssetTransfer) => {
    const updated = assetTransfers.map(t => (t.id === updatedTransfer.id ? updatedTransfer : t));
    setAssetTransfers(updated);
    saveTransfers(updated);
    saveToServer({ assetTransfers: updated });

    // Auto-update asset branch if transfer is Completed (Status is Completed)
    if (updatedTransfer.status === 'Completed') {
      const assetToMove = assets.find(a => a.id === updatedTransfer.assetId);
      if (assetToMove) {
        const updatedAsset: Asset = {
          ...assetToMove,
          branchId: updatedTransfer.targetBranchId,
          status: 'Active' // Re-activate asset at new branch
        };
        handleEditAsset(updatedAsset);
      }
    } else if (updatedTransfer.status === 'Rejected') {
      // Revert asset status to "Active"
      const assetToMove = assets.find(a => a.id === updatedTransfer.assetId);
      if (assetToMove && assetToMove.status === 'Pending Transfer') {
        const updatedAsset: Asset = {
          ...assetToMove,
          status: 'Active'
        };
        handleEditAsset(updatedAsset);
      }
    }
  };

  const handleAddNewWriteOff = (writeOff: AssetWriteOff) => {
    const updated = [...writeOffs, writeOff];
    setWriteOffs(updated);
    saveWriteOffs(updated);
    saveToServer({ writeOffs: updated });

    // Set asset status to "Pending Disposal"
    const assetToDispose = assets.find(a => a.id === writeOff.assetId);
    if (assetToDispose) {
      const updatedAsset: Asset = {
        ...assetToDispose,
        status: 'Pending Disposal'
      };
      handleEditAsset(updatedAsset);
    }
  };

  const handleUpdateWriteOff = (updatedWriteOff: AssetWriteOff) => {
    const updated = writeOffs.map(w => w.id === updatedWriteOff.id ? updatedWriteOff : w);
    setWriteOffs(updated);
    saveWriteOffs(updated);
    saveToServer({ writeOffs: updated });

    if (updatedWriteOff.status === 'Approved') {
      // Decommission asset
      const assetToDecommission = assets.find(a => a.id === updatedWriteOff.assetId);
      if (assetToDecommission) {
        const updatedAsset: Asset = {
          ...assetToDecommission,
          status: 'Inactive'
        };
        handleEditAsset(updatedAsset);
      }
    } else if (updatedWriteOff.status === 'Rejected') {
      // Revert status to Active
      const assetToReactivate = assets.find(a => a.id === updatedWriteOff.assetId);
      if (assetToReactivate && assetToReactivate.status === 'Pending Disposal') {
        const updatedAsset: Asset = {
          ...assetToReactivate,
          status: 'Active'
        };
        handleEditAsset(updatedAsset);
      }
    }
  };

  // Notification Config saves
  const handleSaveNotificationConfig = (config: NotificationConfig) => {
    setNotificationConfig(config);
    saveNotificationConfig(config);
    saveToServer({ notificationConfig: config });
  };

  const handleClearNotificationLogs = () => {
    setNotificationLogs([]);
    saveNotifications([]);
    saveToServer({ notificationLogs: [] });
  };

  // Mobile menu open state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Compute stats for header display
  const statsSummary = useMemo(() => {
    const total = tickets.length;
    const pending = tickets.filter(t => t.status === 'Pending').length;
    const inProgress = tickets.filter(t => t.status === 'In Progress').length;
    const resolved = tickets.filter(t => t.status === 'Resolved').length;
    return { total, pending, inProgress, resolved };
  }, [tickets]);

  if (!loggedInUser) {
    return (
      <LoginScreen
        branches={branches}
        onLoginSuccess={(session, isAdmin) => {
          setLoggedInUser(session);
          const savedRole = localStorage.getItem('system_user_role');
          if (savedRole === 'manager') {
            handleSetUserRole('manager');
          } else if (isAdmin) {
            handleSetUserRole('admin');
          } else {
            handleSetUserRole('user');
          }
        }}
      />
    );
  }

  return (
    <div id="full_application_wrapper" className="flex flex-col md:flex-row min-h-screen bg-slate-50 text-slate-900 font-sans overflow-x-hidden antialiased">
      
      {/* Mobile Top Navigation Header */}
      <div className="md:hidden flex items-center justify-between bg-slate-900 text-white px-5 py-4 border-b border-slate-800 sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="bg-white p-1 rounded-lg w-9 h-9 flex items-center justify-center shadow-xs overflow-hidden">
            <img src={companyLogo} alt="UNILIFE" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white font-sans">ระบบแจ้งซ่อมยูนิไลฟ์</h1>
            <p className="text-[10px] text-slate-300 font-medium">Unilife International</p>
          </div>
        </div>
        <button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors font-medium text-xs border border-slate-700/60"
        >
          {mobileMenuOpen ? 'ปิดเมนู' : '☰ เมนูระบบ'}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside className={`w-full md:w-64 bg-slate-900 text-white flex flex-col md:fixed md:inset-y-0 md:left-0 z-30 transform transition-transform duration-200 shrink-0 select-none border-r border-slate-800 ${
        mobileMenuOpen ? 'block' : 'hidden md:flex'
      }`}>
        {/* Sidebar Header branding */}
        <div className="p-6 border-b border-slate-800 hidden md:block">
          <div className="flex items-center gap-3">
            <div className="bg-white p-1 rounded-lg w-9 h-9 flex items-center justify-center shadow-md overflow-hidden">
              <img src={companyLogo} alt="UNILIFE" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
            </div>
            <div>
              <h1 className="text-md font-bold tracking-tight text-white font-sans">ระบบแจ้งซ่อมยูนิไลฟ์</h1>
              <p className="text-[10px] text-slate-300 font-medium leading-none mt-1">Unilife International</p>
            </div>
          </div>
        </div>



        {/* Navigation Tabs List */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <div className="text-[10px] uppercase font-bold tracking-widest text-slate-500 px-3 mb-2">พอร์ทัลใช้งาน</div>
          
          {userRole === 'manager' ? (
            <>
              <button
                id="btn_tab_manager_dashboard"
                onClick={() => { setActiveTab('manager'); setMobileMenuOpen(false); }}
                className={`w-full flex-items-center flex items-center gap-3 p-3 rounded-xl transition-all duration-150 cursor-pointer text-left text-xs font-semibold ${
                  activeTab === 'manager'
                    ? 'bg-slate-800 text-rose-300 font-bold border-l-4 border-rose-500 shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Sliders className="w-4 h-4 shrink-0 text-rose-500" />
                <span>แดชบอร์ด ผู้จัดการสาขา</span>
              </button>
            </>
          ) : userRole === 'user' ? (
            <>
              <button
                id="btn_tab_user_repair"
                onClick={() => { 
                  setActiveTab('user'); 
                  setUserSubTab('assets'); 
                  setMobileMenuOpen(false); 
                }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-150 cursor-pointer text-left text-xs font-semibold ${
                  activeTab === 'user' && (userSubTab === 'assets' || userSubTab === 'create')
                    ? 'bg-slate-800 text-amber-400 font-bold border-l-4 border-amber-500 shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <User className="w-4 h-4 shrink-0 text-amber-500" />
                <span>แจ้งซ่อม</span>
              </button>

              <button
                id="btn_tab_user_track"
                onClick={() => { 
                  setActiveTab('user'); 
                  setUserSubTab('track'); 
                  setMobileMenuOpen(false); 
                }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-150 cursor-pointer text-left text-xs font-semibold ${
                  activeTab === 'user' && userSubTab === 'track'
                    ? 'bg-slate-800 text-emerald-300 font-bold border-l-4 border-emerald-500 shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <CheckCircle className="w-4 h-4 shrink-0 text-emerald-500" />
                <span>ติดตามสถานะ</span>
              </button>
            </>
          ) : (
            <>
              <button
                id="btn_tab_admin_analytics"
                onClick={() => { setActiveTab('admin'); setAdminTab('analytics'); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-150 cursor-pointer text-left text-xs font-semibold ${
                  activeTab === 'admin' && adminTab === 'analytics'
                    ? 'bg-slate-800 text-indigo-300 font-bold border-l-4 border-indigo-500 shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Sliders className="w-4 h-4 shrink-0 text-indigo-400" />
                <span>รายงานและสถิติภาพรวม</span>
              </button>

              <button
                id="btn_tab_admin_tech"
                onClick={() => { setActiveTab('admin'); setAdminTab('tech'); setMobileMenuOpen(false); }}
                className={`w-full flex items-center justify-between p-3 rounded-xl transition-all duration-150 cursor-pointer text-left text-xs font-semibold relative ${
                  activeTab === 'admin' && adminTab === 'tech'
                    ? 'bg-slate-800 text-indigo-300 font-bold border-l-4 border-indigo-500 shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Wrench className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>เคสงาน</span>
                </div>
                {statsSummary.pending > 0 && (
                  <span className="bg-red-500 text-white rounded-full text-[9px] font-black px-1.5 py-0.5 min-w-[1.2rem] text-center animate-pulse">
                    {statsSummary.pending}
                  </span>
                )}
              </button>

              <button
                id="btn_tab_admin_branches"
                onClick={() => { setActiveTab('admin'); setAdminTab('branches'); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-150 cursor-pointer text-left text-xs font-semibold ${
                  activeTab === 'admin' && adminTab === 'branches'
                    ? 'bg-slate-800 text-indigo-300 font-bold border-l-4 border-indigo-500 shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Building className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>จัดการสาขา</span>
              </button>

              <button
                id="btn_tab_admin_assets"
                onClick={() => { setActiveTab('admin'); setAdminTab('assets'); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-150 cursor-pointer text-left text-xs font-semibold ${
                  activeTab === 'admin' && adminTab === 'assets'
                    ? 'bg-slate-800 text-indigo-300 font-bold border-l-4 border-indigo-500 shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0 text-amber-400" />
                <span>จัดการทรัพย์สิน</span>
              </button>

              <button
                id="btn_tab_admin_transfers"
                onClick={() => { setActiveTab('admin'); setAdminTab('transfers'); setMobileMenuOpen(false); }}
                className={`w-full flex items-center justify-between p-3 rounded-xl transition-all duration-150 cursor-pointer text-left text-xs font-semibold relative ${
                  activeTab === 'admin' && adminTab === 'transfers'
                    ? 'bg-slate-800 text-indigo-400 font-bold border-l-4 border-indigo-550 shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Sliders className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>โอนย้ายทรัพย์สิน (4-Stages)</span>
                </div>
                {assetTransfers.filter(t => t.status === 'Pending Approval').length > 0 && (
                  <span className="bg-amber-500 text-slate-900 rounded-full text-[9px] font-black px-1.5 py-0.5 min-w-[1.2rem] text-center animate-bounce">
                    {assetTransfers.filter(t => t.status === 'Pending Approval').length}
                  </span>
                )}
              </button>

              <button
                id="btn_tab_admin_managers"
                onClick={() => { setActiveTab('admin'); setAdminTab('managers'); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-150 cursor-pointer text-left text-xs font-semibold ${
                  activeTab === 'admin' && adminTab === 'managers'
                    ? 'bg-slate-800 text-indigo-300 font-bold border-l-4 border-indigo-500 shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Users className="w-4 h-4 shrink-0 text-indigo-400" />
                <span>จัดการผู้จัดการสาขา</span>
              </button>

              <div className="text-[10px] uppercase font-bold tracking-widest text-slate-500 px-3 pt-4 mb-2">โครงสร้าง & ระบบ</div>

              <button
                id="btn_tab_schema"
                onClick={() => { setActiveTab('schema'); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-150 cursor-pointer text-left text-xs font-semibold ${
                  activeTab === 'schema'
                    ? 'bg-slate-800 text-indigo-300 font-bold border-l-4 border-indigo-500 shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Database className="w-4 h-4 shrink-0" />
                <span>โครงสร้าง SQL (3 Tables)</span>
              </button>

              <button
                id="btn_tab_notifications"
                onClick={() => { setActiveTab('notifications'); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-150 cursor-pointer text-left text-xs font-semibold relative ${
                  activeTab === 'notifications'
                    ? 'bg-slate-800 text-indigo-300 font-bold border-l-4 border-indigo-500 shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Bell className="w-4 h-4 shrink-0" />
                <span>ส่งแจ้งเตือน (LINE/Email)</span>
                {notificationLogs.length > 0 && (
                  <span className="absolute right-3 bg-rose-500 text-white rounded-full text-[9px] font-black px-1.5 py-0.5 min-w-[1.2rem] text-center">
                    {notificationLogs.length}
                  </span>
                )}
              </button>
            </>
          )}

          <div className="text-[10px] uppercase font-bold tracking-widest text-[#415a77] px-3 pt-4 border-t border-slate-800/80 mt-4 mb-2">คลังข้อมูลสารสนเทศ</div>
          
          <button
            id="btn_tab_repair_archive"
            onClick={() => { setActiveTab('archive'); setMobileMenuOpen(false); }}
            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-150 cursor-pointer text-left text-xs font-semibold ${
              activeTab === 'archive'
                ? 'bg-slate-800 text-indigo-300 font-bold border-l-4 border-indigo-500 shadow-inner'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0 text-indigo-400" />
            <span>คลังเอกสารใบงานซ่อม</span>
          </button>
        </nav>

        {/* Sidebar Footer info representation */}
        <div className="p-4 border-t border-slate-800 mt-auto bg-slate-950/40 space-y-3">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700/80 flex items-center justify-center font-bold text-slate-300 text-xs shadow-inner uppercase font-mono shrink-0">
                {userRole === 'admin' ? 'AD' : userRole === 'manager' ? 'BM' : (branches.find(b => b.id === loggedInUser?.branchId)?.code || 'BR')}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-200 leading-none truncate">{userRole === 'admin' ? 'Administrator' : userRole === 'manager' ? 'ผู้จัดการสาขาหลัก (BM01)' : 'Branch Staff'}</p>
                <p className="text-[10px] text-slate-400 tracking-wide mt-1 leading-none truncate">{(loggedInUser?.username || 'user').toUpperCase()}</p>
              </div>
            </div>
            
            <button
              onClick={handleMainLogout}
              title="ออกจากระบบ"
              className="p-1 px-2.5 bg-slate-800 hover:bg-rose-950 border border-slate-700/60 hover:border-rose-900 rounded-lg text-[10px] font-bold text-rose-300 hover:text-white transition cursor-pointer flex items-center gap-1 shrink-0"
            >
              Sign out
            </button>
          </div>
          
          <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400 font-semibold font-mono">
            <span>BRANCHES CONNECTED</span>
            <span className="bg-slate-800 text-indigo-400 font-bold px-1.5 py-0.5 rounded border border-slate-800">
              18
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area Container with push offset on desktop */}
      <main className="flex-1 flex flex-col overflow-x-hidden md:pl-64 min-h-screen">
        
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 md:px-8 shrink-0 sticky top-12 md:top-0 z-10 shadow-3xs">
          {/* Breadcrumbs path navigation */}
          <div className="flex items-center gap-2 text-xs md:text-sm text-slate-500 font-medium">
            <span>{userRole === 'user' ? 'Branch Portal' : 'Admin Dashboard'}</span>
            <span className="text-slate-300 font-normal">/</span>
            <span className="text-slate-900 font-semibold uppercase">
              {activeTab === 'user' && 'User Submit Portal'}
              {activeTab === 'tech' && 'Technician Action Hub'}
              {activeTab === 'admin' && '18-Branch Overview'}
              {activeTab === 'schema' && 'SQL Relational Design'}
              {activeTab === 'notifications' && 'Notification Push System'}
            </span>
          </div>

          {/* Quick Stats Badges and Action buttons */}
          <div className="flex items-center gap-2 md:gap-4 select-none">
            {userRole === 'admin' && activeTab !== 'user' && (
              <button 
                onClick={() => setActiveTab('user')}
                className="hidden sm:flex bg-indigo-600 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-2xs cursor-pointer hover:bg-indigo-700 transition"
              >
                + New Maintenance Ticket
              </button>
            )}
            <div className="relative px-2.5 py-1 bg-amber-50 text-amber-700 rounded-full text-[10px] font-bold border border-amber-200/80 animate-pulse">
              {statsSummary.pending > 0 ? `${statsSummary.pending} Active Tickets` : 'System Normal'}
            </div>
          </div>
        </header>

        {/* Content Body Grid */}
        <div className="p-5 md:p-8 flex-1 flex flex-col bg-slate-50 space-y-6">
          
          {/* Render Active Subsystem Tab component */}
          <div className="flex-1">
            {activeTab === 'user' && (
              <UserPortal
                branches={branches}
                assets={assets}
                tickets={tickets}
                onSubmitTicket={handleAddNewTicket}
                onUpdateTicket={handleUpdateTicket}
                onEditAsset={handleEditAsset}
                activeSubTab={userSubTab}
                onSubTabChange={(tab: any) => setUserSubTab(tab)}
                loggedInUser={loggedInUser}
                onLogout={handleMainLogout}
                assetTransfers={assetTransfers}
                onAddTransfer={handleAddNewTransfer}
                onUpdateTransfer={handleUpdateTransfer}
                writeOffs={writeOffs}
                onAddWriteOff={handleAddNewWriteOff}
              />
            )}

            {activeTab === 'manager' && (
              <ManagerDashboard
                branches={branches}
                assets={assets}
                tickets={tickets}
                assetTransfers={assetTransfers}
                writeOffs={writeOffs}
                onUpdateTransfer={handleUpdateTransfer}
                onUpdateWriteOff={handleUpdateWriteOff}
                loggedInUser={loggedInUser}
                onLogout={handleMainLogout}
              />
            )}

            {activeTab === 'admin' && (
              <AdminDashboard
                branches={branches}
                assets={assets}
                tickets={tickets}
                onAddBranch={handleAddBranch}
                onEditBranch={handleEditBranch}
                onDeleteBranch={handleDeleteBranch}
                onAddAsset={handleAddAsset}
                onEditAsset={handleEditAsset}
                onDeleteAsset={handleDeleteAsset}
                onUpdateTicket={handleUpdateTicket}
                adminTab={adminTab}
                setAdminTab={setAdminTab}
                assetTransfers={assetTransfers}
                onUpdateTransfer={handleUpdateTransfer}
              />
            )}

            {activeTab === 'schema' && (
              <SchemaView
                branches={branches}
                assets={assets}
                tickets={tickets}
              />
            )}

            {activeTab === 'notifications' && (
              <NotificationConsole
                logs={notificationLogs}
                config={notificationConfig}
                onSaveConfig={handleSaveNotificationConfig}
                onClearLogs={handleClearNotificationLogs}
              />
            )}

            {activeTab === 'archive' && (
              <RepairArchive
                tickets={tickets}
                branches={branches}
                assets={assets}
                loggedInUser={loggedInUser}
                userRole={userRole}
              />
            )}
          </div>
        </div>

        {/* Traditional Enterprise Footer */}
        <footer className="bg-white border-t border-slate-200 py-5 mt-auto">
          <div className="px-6 md:px-8 flex flex-col md:flex-row items-center justify-between gap-3 text-slate-400 text-xs font-medium">
            <span>© 2026 ระบบแจ้งซ่อมยูนิไลฟ์ - Unilife International. Cascading Asset Verification active.</span>
            <span>LINE Webhook & SQL Integrity verification operational</span>
          </div>
        </footer>

      </main>

    </div>
  );
}
