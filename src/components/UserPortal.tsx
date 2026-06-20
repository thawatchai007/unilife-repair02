/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
// @ts-ignore
import companyLogo from '../logo01.jpg';
import { Branch, Asset, MaintenanceTicket, UrgencyLevel, NotificationLog, TicketStatus, NotificationConfig, AssetTransfer, AssetWriteOff } from '../types';
import { generateTicketNo, generateTransferNo } from '../lib/db';
import { 
  ShieldCheck, Calendar, Clock, AlertTriangle, CheckCircle, FileText, Upload, 
  User, Clipboard, Sliders, MapPin, Package, Search, LogIn, LogOut, Mail, Building,
  Image as ImageIcon, Trash2, Bell, BellRing, Info
} from 'lucide-react';

interface UserPortalProps {
  branches: Branch[];
  assets: Asset[];
  tickets: MaintenanceTicket[];
  onSubmitTicket: (ticket: MaintenanceTicket, notificationLogs: NotificationLog[]) => void;
  onUpdateTicket: (ticket: MaintenanceTicket, notificationLogs: NotificationLog[]) => void;
  onEditAsset?: (asset: Asset) => void;
  activeSubTab?: 'create' | 'assets' | 'track' | 'transfer' | 'writeoff';
  onSubTabChange?: (tab: 'create' | 'assets' | 'track' | 'transfer' | 'writeoff') => void;
  loggedInUser: { email: string; branchId: string; username?: string } | null;
  onLogout: () => void;
  assetTransfers?: AssetTransfer[];
  onAddTransfer?: (transfer: AssetTransfer) => void;
  onUpdateTransfer?: (transfer: AssetTransfer) => void;
  writeOffs?: AssetWriteOff[];
  onAddWriteOff?: (writeOff: AssetWriteOff) => void;
}

// Preset mock images that represent repair tasks to make the app visually magnificent
const SAMPLE_REPAIR_PHOTOS = [
  { id: 'img_ac', name: 'แอร์น้ำรั่ว/แอร์พัง', url: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&q=80&w=400', category: 'Electrical' },
  { id: 'img_server', name: 'เซิร์ฟเวอร์ขัดข้อง/เครื่องร้อน', url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&q=80&w=400', category: 'IT' },
  { id: 'img_printer', name: 'กระดาษติด/หัวพิมพ์พัง', url: 'https://images.unsplash.com/photo-1612815154855-60aa4c59eaa6?auto=format&fit=crop&q=80&w=400', category: 'IT' },
  { id: 'img_power', name: 'ไฟดับ/ไฟช็อต/ตู้ควบคุมไฟร้อนจัด', url: 'https://images.unsplash.com/photo-1544724569-5f546fd6f2b5?auto=format&fit=crop&q=80&w=400', category: 'Electrical' },
  { id: 'img_keyboard', name: 'ประตูระบบไฟฟ้าค้าง/คีย์การ์ดพัง', url: 'https://images.unsplash.com/photo-1510519138101-570d1dca3d66?auto=format&fit=crop&q=80&w=400', category: 'Facility' },
];

export default function UserPortal({ 
  branches, 
  assets, 
  tickets, 
  onSubmitTicket, 
  onUpdateTicket,
  onEditAsset,
  activeSubTab: activeSubTabProp,
  onSubTabChange,
  loggedInUser,
  onLogout,
  assetTransfers = [],
  onAddTransfer,
  onUpdateTransfer,
  writeOffs = [],
  onAddWriteOff
}: UserPortalProps) {
  // Navigation within User Portal
  const [activeSubTab, _setActiveSubTab] = useState<'create' | 'assets' | 'track' | 'transfer' | 'writeoff'>('assets');

  const setActiveSubTab = (tab: 'create' | 'assets' | 'track' | 'transfer' | 'writeoff') => {
    _setActiveSubTab(tab);
    if (onSubTabChange) {
      onSubTabChange(tab);
    }
  };

  useEffect(() => {
    if (activeSubTabProp) {
      _setActiveSubTab(activeSubTabProp as any);
    }
  }, [activeSubTabProp]);

  // Reporting Form State
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ระบบไอที / อุปกรณ์ IT');
  const [selectedAssetId, setSelectedAssetId] = useState<string>('');
  const [reporterName, setReporterName] = useState<string>('');
  const [buildingName, setBuildingName] = useState<string>('อาคารหลัก / หน้างาน');
  const [urgency, setUrgency] = useState<UrgencyLevel>('Medium');
  const [issueDetail, setIssueDetail] = useState<string>('');
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [customFilePreview, setCustomFilePreview] = useState<string>('');
  const [submitSuccessTicket, setSubmitSuccessTicket] = useState<MaintenanceTicket | null>(null);
  const [shouldShipToBkk, setShouldShipToBkk] = useState<boolean>(false);
  const [outboundTrackingNo, setOutboundTrackingNo] = useState<string>('');

  // Search Tracking State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterStartDate, setFilterStartDate] = useState<string>(''); // YYYY-MM-DD
  const [filterEndDate, setFilterEndDate] = useState<string>(''); // YYYY-MM-DD
  
  // Asset Image Uploading State
  const [imageUploadAsset, setImageUploadAsset] = useState<Asset | null>(null);
  const [selectedZoomImage, setSelectedZoomImage] = useState<string | null>(null);

  // Asset Transfer Workflow Form & History states
  const [transferTab, setTransferTab] = useState<'request' | 'archive'>('request');
  const [transferAssetId, setTransferAssetId] = useState<string>('');
  const [transferTargetBranchId, setTransferTargetBranchId] = useState<string>('');
  const [transferReason, setTransferReason] = useState<string>('');
  const [transferRequesterName, setTransferRequesterName] = useState<string>('');
  const [transferCustomImage, setTransferCustomImage] = useState<string>('');
  const [transferCarrierName, setTransferCarrierName] = useState<string>('');
  const [transferTrackingNo, setTransferTrackingNo] = useState<string>('');
  const [selectedPdfTransfer, setSelectedPdfTransfer] = useState<AssetTransfer | null>(null);
  const [transferSuccessNo, setTransferSuccessNo] = useState<string | null>(null);
  const [receivedImages, setReceivedImages] = useState<Record<string, string>>({});

  // Asset Write-off form state
  const [writeOffAssetId, setWriteOffAssetId] = useState<string>('');
  const [writeOffReason, setWriteOffReason] = useState<string>('');
  const [writeOffRequesterName, setWriteOffRequesterName] = useState<string>('');
  const [writeOffImageUrl, setWriteOffImageUrl] = useState<string>('');
  const [writeOffSuccessNo, setWriteOffSuccessNo] = useState<string | null>(null);

  // --- Dynamic Bell Notifications for the Logged-in Branch ---
  const [showBellDropdown, setShowBellDropdown] = useState<boolean>(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('mnt_read_notification_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const notifications = useMemo(() => {
    if (!loggedInUser) return [];
    
    // Get all tickets belonging exclusively to the logged-in branch
    const branchId = loggedInUser.branchId;
    const branchTickets = tickets.filter(t => t.branchId === branchId);

    const list: Array<{
      id: string;
      ticketId: string;
      ticketNo: string;
      title: string;
      message: string;
      timestamp: string;
      urgency: UrgencyLevel;
      status: TicketStatus;
      type: 'create' | 'logistics' | 'resolved';
      assignedTo?: string;
    }> = [];

    branchTickets.forEach(t => {
      // 1. Initial creation event
      list.push({
        id: `${t.id}_created`,
        ticketId: t.id,
        ticketNo: t.ticketNo,
        title: "📝 รับรายงานแจ้งซ่อมสำเร็จ",
        message: `จัดส่งคำขอเลขที่ ${t.ticketNo} ในหมวดหมู่ "${t.category || 'อุปกรณ์ทั่วไป'}" เข้าสู่ระบบเพื่อประสานงานช่างบำรุงแล้ว`,
        timestamp: t.createdAt,
        urgency: t.urgency,
        status: t.status,
        type: 'create',
        assignedTo: t.assignedTo
      });

      // 2. Logistics history logs (as individual real-time milestones)
      if (t.logisticsHistory && t.logisticsHistory.length > 0) {
        t.logisticsHistory.forEach((lh) => {
          list.push({
            id: `log_${lh.id}`,
            ticketId: t.id,
            ticketNo: t.ticketNo,
            title: `🛰️ อัปเดตพิกัด/ขนส่ง: ${lh.statusText}`,
            message: `${lh.note ? `"${lh.note}" ` : ''}(พิกัดอุปกรณ์: ${lh.locationStatus || 'อยู่ที่สาขา'})`,
            timestamp: lh.timestamp,
            urgency: t.urgency,
            status: t.status,
            type: 'logistics',
            assignedTo: t.assignedTo
          });
        });
      }

      // 3. Maintenance resolved/finished event
      if (t.status === 'Resolved') {
        list.push({
          id: `${t.id}_resolved`,
          ticketId: t.id,
          ticketNo: t.ticketNo,
          title: "✅ เทคนิคดำเนินการซ่อมเเละเเก้ไขสำเร็จ",
          message: `วิศวกรได้แก้ไขปัญหาของ ${t.ticketNo} เสร็จสมบูรณ์แล้ว! รายละเอียดงาน: "${t.technicianNotes || 'ซ่อมแซมเรียบร้อย'}" กรุณาตรวจสอบส่งมอบและกดยืนยันปิดใบงานซ่อมสำเร็จนะคะ`,
          timestamp: t.updatedAt,
          urgency: t.urgency,
          status: t.status,
          type: 'resolved',
          assignedTo: t.assignedTo
        });
      }
    });

    // Sort descending (latest first)
    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [tickets, loggedInUser]);

  const unreadCount = useMemo(() => {
    return notifications.filter(n => !readNotificationIds.includes(n.id)).length;
  }, [notifications, readNotificationIds]);

  const handleMarkAsRead = (id: string) => {
    setReadNotificationIds(prev => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      localStorage.setItem('mnt_read_notification_ids', JSON.stringify(next));
      return next;
    });
  };

  const handleMarkAllAsRead = () => {
    const allIds = notifications.map(n => n.id);
    setReadNotificationIds(allIds);
    localStorage.setItem('mnt_read_notification_ids', JSON.stringify(allIds));
  };

  // Sync state with loggedInUser
  useEffect(() => {
    if (loggedInUser) {
      setSelectedBranchId(loggedInUser.branchId);
      const namePart = loggedInUser.email.split('@')[0];
      
      // Auto-resolve branch name as reporter name requested by user
      const userBranch = branches.find(b => b.id === loggedInUser.branchId);
      let defaultReporter = namePart;
      if (userBranch) {
        let cleanName = userBranch.name.split('(')[0].trim();
        if (!cleanName.startsWith('สาขา')) {
          cleanName = 'สาขา' + cleanName;
        }
        defaultReporter = cleanName;
      }

      if (!reporterName) {
        setReporterName(defaultReporter);
      }
      if (!transferRequesterName) {
        setTransferRequesterName(loggedInUser.username || namePart);
      }
    } else {
      setSelectedBranchId('');
    }
  }, [loggedInUser, branches]);

  // Assets belonging to the active branch (specifically for the "All Assets of My Branch" view)
  const myBranchAssets = useMemo(() => {
    if (!loggedInUser) return [];
    const isAdmin = loggedInUser.username === 'admin01' || loggedInUser.email.includes('admin') || localStorage.getItem('system_user_role') === 'admin';
    if (isAdmin) {
      if (selectedBranchId) {
        return assets.filter(asset => asset.branchId === selectedBranchId);
      }
      return assets;
    }
    return assets.filter(asset => asset.branchId === loggedInUser.branchId);
  }, [loggedInUser, assets, selectedBranchId]);

  // Load tech assets from localStorage to see if any are loaned/assigned to this branch
  const [techAssets, setTechAssets] = useState<any[]>([]);

  useEffect(() => {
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
  }, [activeSubTab]);

  const borrowedTechAssets = useMemo(() => {
    if (!loggedInUser) return [];
    const isAdmin = loggedInUser.username === 'admin01' || loggedInUser.email.includes('admin') || localStorage.getItem('system_user_role') === 'admin';
    const targetBranchId = (isAdmin && selectedBranchId) ? selectedBranchId : loggedInUser.branchId;
    return techAssets.filter(asset => 
      asset.loanedBranchId === targetBranchId
    );
  }, [loggedInUser, techAssets, selectedBranchId]);

  // Cascading logic: Filter active assets belonging ONLY to the selected branch
  const filteredAssets = useMemo(() => {
    if (!selectedBranchId) return [];
    return assets.filter(asset => asset.branchId === selectedBranchId && asset.status === 'Active');
  }, [selectedBranchId, assets]);

  // Handle branch change to reset selected asset
  const handleBranchChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedBranchId(e.target.value);
    setSelectedAssetId('');
  };

  // Handle logout delegating to parent state
  const handleLogout = () => {
    onLogout();
    setSelectedAssetId('');
    setReporterName('');
    setSubmitSuccessTicket(null);
  };

  // Image manual selection or upload simulation
  const handleSelectPresetImage = (url: string) => {
    setCustomFilePreview('');
    setSelectedImage(url);
  };

  const handleCustomFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage('');
        setCustomFilePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isIT = selectedCategory === 'ระบบไอที / อุปกรณ์ IT';
    
    if (!selectedBranchId || (isIT && !selectedAssetId) || !reporterName.trim() || !issueDetail.trim()) {
      alert('กรุณากรอกข้อมูลสำคัญให้ครบถ้วน (' + (isIT ? 'สาขา, ทรัพย์สิน, ชื่อผู้แจ้ง และรายละเอียด' : 'สาขา, ชื่อผู้แจ้ง และรายละเอียด') + ')');
      return;
    }

    const tNo = generateTicketNo(tickets);
    const resolvedAssetId = isIT ? selectedAssetId : '';
    
    // Determine shipping status based on user form selection
    const isShipping = shouldShipToBkk && outboundTrackingNo.trim() !== '';
    const initialLocation = isShipping ? 'Shipping to BKK' : 'At Branch';
    const initialKeeper = isShipping ? 'ผู้ขนส่งพัสดุ' : 'ช่างประจำสาขา';
    
    const newTicket: MaintenanceTicket = {
      id: `t_${Date.now()}`,
      ticketNo: tNo,
      branchId: selectedBranchId,
      assetId: resolvedAssetId,
      category: selectedCategory,
      reporterName: reporterName.trim(),
      issueDetail: issueDetail.trim(),
      urgency,
      imageUrl: customFilePreview || selectedImage || undefined,
      status: 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deviceLocationStatus: initialLocation,
      repairKeeper: initialKeeper,
      trackingNo: isShipping ? outboundTrackingNo.trim() : undefined,
      buildingName: buildingName.trim() || 'อาคารหลัก',
      logisticsHistory: [
        {
          id: `log_init_${Date.now()}`,
          timestamp: new Date().toISOString(),
          statusText: isShipping ? 'เปิดใบงานและอยู่ระหว่างจัดส่งพัสดุ' : 'เปิดใบงานใหม่ในระบบ',
          note: isShipping 
            ? `พนักงานติ๊กส่งเครื่องมาซ่อมกรุงเทพฯ รหัสจัดส่งพัสดุด้านนอกระบุ: ${outboundTrackingNo.trim()}`
            : 'ลงทะเบียนระบบแจ้งซ่อมบำรุงเรียบร้อย พร้อมประสานงานที่ศูนย์หรือหน้างาน',
          locationStatus: initialLocation,
        }
      ]
    };

    // Create realistic LINE & Email notification logs
    const branch = branches.find(b => b.id === selectedBranchId);
    const asset = resolvedAssetId ? assets.find(a => a.id === resolvedAssetId) : undefined;
    const notificationLogs: NotificationLog[] = [];

    // LINE Notification
    const assetSection = asset ? `[${asset.code}] ${asset.name}` : `(งานบริการ: ${selectedCategory})`;
    const fullDetails = `${assetSection} - ${issueDetail}`;
    
    notificationLogs.push({
      id: `nt_line_${Date.now()}`,
      ticketId: newTicket.id,
      ticketNo: tNo,
      type: 'LINE',
      recipient: 'LINE Group Maintenance Service',
      message: `🔔 แจ้งซ่อมใหม่! เลขที่: ${tNo}\n📍 สาขา: ${branch?.name || '(ไม่มีสาขา)'}\n💻 หัวข้อ: ${selectedCategory}\n🔧 รายละเอียด: ${fullDetails}\n🚨 ความด่วน: ${urgency}\n📄 อาคาร: ${buildingName.trim() || 'อาคารหลัก / หน้างาน'}\n👤 ผู้รายงาน: ${reporterName}`,
      status: 'Sent',
      timestamp: new Date().toISOString(),
    });

    // Email Notification
    const assetEmailName = asset ? asset.name : `งานซ่อม ${selectedCategory}`;
    notificationLogs.push({
      id: `nt_mail_${Date.now()}`,
      ticketId: newTicket.id,
      ticketNo: tNo,
      type: 'EMAIL',
      recipient: 'creator.unilife@gmail.com',
      message: `✉️ แจ้งซ่อมใหม่: [${tNo}] ที่สาขา ${branch?.name} ในหมวดหมู่ ${selectedCategory} (${assetEmailName}) ได้รับการลงทะเบียนในระบบเรียบร้อยแล้ว ได้จัดส่งตั๋วให้ทีมช่างเพื่อดำเนินการจัดสรรงานต่อไป`,
      status: 'Sent',
      timestamp: new Date().toISOString(),
    });

    onSubmitTicket(newTicket, notificationLogs);

    setSubmitSuccessTicket(newTicket);
    // Reset form fields
    setSelectedAssetId('');
    setIssueDetail('');
    setSelectedImage('');
    setCustomFilePreview('');
    setShouldShipToBkk(false);
    setOutboundTrackingNo('');
  };

  // User confirms ticket completion (Close case)
  const handleConfirmTicketResolved = (ticket: MaintenanceTicket, userNote: string) => {
    // Build or update logistics history list
    let history = ticket.logisticsHistory || [];

    history = [
      ...history,
      {
        id: `log_usr_${Date.now()}`,
        timestamp: new Date().toISOString(),
        statusText: 'ส่งกลับถึงสาขาปลายทางเรียบร้อย (Returned & Received)',
        note: `พนักงานกดยืนยันรับอุปกรณ์เสร็จภารกิจซ่อมบำรุง: ${userNote}`,
        locationStatus: 'Returned',
      }
    ];

    const updated: MaintenanceTicket = {
      ...ticket,
      status: 'Resolved',
      deviceLocationStatus: 'Returned',
      repairKeeper: `พนักงานสาขา (${loggedInUser?.email?.split('@')[0] || 'Staff'})`,
      logisticsHistory: history,
      updatedAt: new Date().toISOString(),
    };

    // Create realistic LINE & Email notification logs for confirmation
    const branch = branches.find(b => b.id === ticket.branchId);
    const asset = ticket.assetId ? assets.find(a => a.id === ticket.assetId) : undefined;
    const notificationLogs: NotificationLog[] = [];

    // LINE Notification
    const assetString = asset ? `[${asset.code}] ${asset.name}` : `งานหมวดหมู่: ${ticket.category || 'ระบบบริการทั่วไป'}`;
    notificationLogs.push({
      id: `nt_line_res_${Date.now()}`,
      ticketId: ticket.id,
      ticketNo: ticket.ticketNo,
      type: 'LINE',
      recipient: 'LINE Group Maintenance Service',
      message: `✅ ปิดงานซ่อมสมบูรณ์! ใบงานเลขที่: [${ticket.ticketNo}]\n📍 สาขา: ${branch?.name}\n💻 หมวดหมู่: ${ticket.category || 'ระบบไอที'}\n🔧 เรื่อง: ${assetString}\n👤 ผู้กดยืนยันปิดงาน: ${loggedInUser?.email?.split('@')[0] || 'พนักงานสาขา'}\n📝 ดีเทลรับมอบเครื่อง: ${userNote}`,
      status: 'Sent',
      timestamp: new Date().toISOString(),
    });

    // Email Notification
    notificationLogs.push({
      id: `nt_mail_res_${Date.now()}`,
      ticketId: ticket.id,
      ticketNo: ticket.ticketNo,
      type: 'EMAIL',
      recipient: 'creator.unilife@gmail.com',
      message: `✉️ แจ้งปิดงานซ่อมบำรุง: ใบแจ้งเลขที่ [${ticket.ticketNo}] ได้รับการตรวจสอบและกดยืนยันความสมบูรณ์และรับมอบอุปกรณ์เรียบร้อยแล้วโดยผู้ใช้งานในสาขา ${branch?.name} ด้วยบันทึก: "${userNote}"`,
      status: 'Sent',
      timestamp: new Date().toISOString(),
    });

    onUpdateTicket(updated, notificationLogs);
    alert('ยืนยันผลการตรวจสอบและปิิดงานซ่อมบำรุงสำเร็จ!');
  };

  // Searching logic
  const searchedTickets = useMemo(() => {
    const isAdmin = loggedInUser?.username === 'admin01' || loggedInUser?.email.includes('admin') || localStorage.getItem('system_user_role') === 'admin';
    // SECURITY LIMITATION: Only show tickets belonging to the logged-in branch unless administrator
    let myTickets = loggedInUser
      ? (isAdmin ? tickets : tickets.filter(ticket => ticket.branchId === loggedInUser.branchId))
      : [];

    if (filterStartDate) {
      myTickets = myTickets.filter(ticket => {
        if (!ticket.createdAt) return false;
        const d = new Date(ticket.createdAt);
        d.setHours(0,0,0,0);
        const s = new Date(filterStartDate);
        s.setHours(0,0,0,0);
        return d >= s;
      });
    }
    if (filterEndDate) {
      myTickets = myTickets.filter(ticket => {
        if (!ticket.createdAt) return false;
        const d = new Date(ticket.createdAt);
        d.setHours(23,59,59,999);
        const e = new Date(filterEndDate);
        e.setHours(23,59,59,999);
        return d <= e;
      });
    }

    if (!searchQuery.trim()) return myTickets;
    const query = searchQuery.toLowerCase();
    return myTickets.filter(ticket => {
      const b = branches.find(branch => branch.id === ticket.branchId);
      const a = assets.find(asset => asset.id === ticket.assetId);
      return (
        ticket.ticketNo.toLowerCase().includes(query) ||
        ticket.reporterName.toLowerCase().includes(query) ||
        ticket.issueDetail.toLowerCase().includes(query) ||
        (ticket.category || '').toLowerCase().includes(query) ||
        b?.name.toLowerCase().includes(query) ||
        b?.code.toLowerCase().includes(query) ||
        a?.name.toLowerCase().includes(query) ||
        a?.code.toLowerCase().includes(query)
      );
    });
  }, [searchQuery, tickets, branches, assets, loggedInUser, filterStartDate, filterEndDate]);

  // Priority badge styling
  const getUrgencyBadge = (level: UrgencyLevel) => {
    switch (level) {
      case 'Critical':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800 border border-red-200">🔴 Critical</span>;
      case 'High':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-850 border border-orange-200">🟠 High</span>;
      case 'Medium':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 border border-blue-200">🟡 Medium</span>;
      case 'Low':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-700 border border-slate-200">🟢 Low</span>;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: TicketStatus) => {
    switch (status) {
      case 'Pending':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-yellow-50 text-yellow-700 border border-yellow-200">⏳ ได้รับแจ้ง</span>;
      case 'In Progress':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 border border-blue-200">🔧 กำลังซ่อม</span>;
      case 'Resolved':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold font-sans">✅ สำเร็จ</span>;
      default:
        return null;
    }
  };

  if (!loggedInUser) {
    return (
      <div className="p-8 text-center text-slate-505 text-slate-500 font-medium">
        กรุณาเข้าสู่ระบบเพื่อใช้งานส่วนนี้
      </div>
    );
  }

  return (
    <div id="user_portal_wrapper" className="space-y-6">
      {/* Logged in User Bar */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-md border border-slate-800 select-none">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-600 text-white flex items-center justify-center font-bold text-xs shadow-inner uppercase font-mono">
            {branches.find(b => b.id === loggedInUser.branchId)?.code || 'BR'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-white mb-0">ผู้ใช้งานระบบ: {(loggedInUser.username || 'branch').toUpperCase()}</p>
              <span className="text-[9px] bg-amber-500 text-slate-950 font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider font-mono">Branch Activated</span>
            </div>
            <p className="text-xs text-indigo-200 flex items-center gap-1 mt-0.5 mb-0 font-normal">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>ต้นสังกัด: {branches.find(b => b.id === loggedInUser.branchId)?.name || 'สาขาส่วนบุคคล'} ({branches.find(b => b.id === loggedInUser.branchId)?.code})</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-end sm:self-center relative">
          {/* Bell Notification Button */}
          <div className="relative">
            <button
              onClick={() => setShowBellDropdown(!showBellDropdown)}
              className="relative flex items-center justify-center p-2 rounded-lg bg-slate-800 hover:bg-slate-700/80 border border-slate-750 cursor-pointer text-slate-300 hover:text-white transition-all shadow-sm"
              title="กระดิ่งแจ้งเตือนสถานะความก้าวหน้า"
            >
              {unreadCount > 0 ? (
                <BellRing className="w-4 h-4 text-amber-400 animate-bounce" />
              ) : (
                <Bell className="w-4 h-4" />
              )}
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-extrabold text-white animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Dropdown panel */}
            {showBellDropdown && (
              <div 
                className="absolute right-0 mt-2.5 w-80 sm:w-96 bg-white border border-slate-250 rounded-2xl shadow-2xl z-50 animate-fadeIn text-slate-900 flex flex-col font-sans max-h-[460px] overflow-hidden"
                style={{ filter: 'drop-shadow(0 20px 25px rgba(0, 0, 0, 0.15))' }}
              >
                {/* Dropdown Header */}
                <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-850">
                  <div className="flex items-center gap-1.5">
                    <Bell className="w-4 h-4 text-amber-400 font-bold" />
                    <span className="font-bold text-xs">🔔 กระดิ่งแจ้งเตือนสาขา (Notification Area)</span>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllAsRead}
                      className="text-[10px] text-amber-300 hover:text-white bg-slate-800 px-2.5 py-1 rounded font-bold border-0 transition-colors cursor-pointer"
                    >
                      อ่านทั้งหมด
                    </button>
                  )}
                </div>

                {/* Notification List Scroll Area */}
                <div className="overflow-y-auto divide-y divide-slate-100 max-h-[350px]">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2 opacity-55" />
                      <p className="font-medium">ไม่มีรายงานแจ้งอัปเดตงานในสาขานี้</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">ระบบจะเเจ้งเตือนอัตโนมัติเมื่อช่างซ่อมขยับสถานะ</p>
                    </div>
                  ) : (
                    notifications.map((item) => {
                      const isUnread = !readNotificationIds.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleMarkAsRead(item.id)}
                          className={`p-3.5 text-left transition-colors cursor-pointer relative hover:bg-slate-50 ${
                            isUnread ? 'bg-indigo-50/40 border-l-2 border-indigo-500' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1 mb-1">
                            <span className="font-bold text-[12px] text-indigo-950 flex items-center gap-1">
                              {item.title}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono flex items-center shrink-0">
                              <Clock className="w-2.5 h-2.5 mr-0.5" />
                              {new Date(item.timestamp).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          
                          <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                            {item.message}
                          </p>

                          <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100/60">
                            <div className="flex items-center gap-1">
                              <span className="text-[9px] font-bold font-mono text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">
                                💼 {item.ticketNo}
                              </span>
                              {item.status === 'Resolved' && (
                                <span className="text-[9px] font-extrabold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-250 animate-pulse">
                                  ซ่อมเสร็จเเล้ว
                                </span>
                              )}
                            </div>
                            
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMarkAsRead(item.id);
                                setSearchQuery(item.ticketNo);
                                setActiveSubTab('track');
                                setShowBellDropdown(false);
                              }}
                              className="text-[10px] font-bold text-slate-800 hover:text-indigo-700 bg-slate-100 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 px-2.5 py-1 rounded-md transition-all flex items-center gap-0.5"
                            >
                              🔍 ติดตามและประเมิน
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Dropdown Footer */}
                <div className="bg-slate-50 p-2 border-t border-slate-100 text-center">
                  <span className="text-[9px] text-slate-400 font-medium">
                    เฉพาะพนักงานของสาขาต้นสังกัดเดียวกันเท่านั้นที่พบประวัติตรวจสอบได้
                  </span>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-rose-900 border border-slate-75 hover:border-rose-950 rounded-lg text-xs font-semibold text-rose-300 hover:text-white transition-all cursor-pointer shadow-sm shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>ออกจากระบบ (Logout)</span>
          </button>
        </div>
      </div>

      {/* Mini-sub Navigation */}
      <div className="flex bg-slate-100 p-1 rounded-xl max-w-2xl select-none">
        <button
          id="btn_subtab_assets"
          onClick={() => { setActiveSubTab('assets'); }}
          className={`flex-1 py-1.5 px-2 md:py-2 md:px-3 text-center rounded-lg text-xs md:text-sm font-medium transition-all cursor-pointer border-0 ${
            activeSubTab === 'assets' ? 'bg-white text-slate-900 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          📋 ทรัพย์สินสาขาของฉัน
        </button>
        <button
          id="btn_subtab_create"
          onClick={() => { setActiveSubTab('create'); setSubmitSuccessTicket(null); }}
          className={`flex-1 py-1.5 px-2 md:py-2 md:px-3 text-center rounded-lg text-xs md:text-sm font-medium transition-all cursor-pointer border-0 ${
            activeSubTab === 'create' ? 'bg-white text-slate-900 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          📝 ส่งใบซ่อมใหม่
        </button>
        <button
          id="btn_subtab_track"
          onClick={() => setActiveSubTab('track')}
          className={`flex-1 py-1.5 px-2 md:py-2 md:px-3 text-center rounded-lg text-xs md:text-sm font-medium transition-all cursor-pointer border-0 ${
            activeSubTab === 'track' ? 'bg-white text-slate-900 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          🔍 ติดตามสถานะ
        </button>
        <button
          id="btn_subtab_transfer"
          onClick={() => setActiveSubTab('transfer')}
          className={`flex-1 py-1.5 px-2 md:py-2 md:px-3 text-center rounded-lg text-xs md:text-sm font-medium transition-all cursor-pointer border-0 ${
            activeSubTab === 'transfer' ? 'bg-white text-slate-900 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-950'
          }`}
        >
          🚛 โอนย้ายทรัพย์สิน
        </button>
        <button
          id="btn_subtab_writeoff"
          onClick={() => setActiveSubTab('writeoff')}
          className={`flex-1 py-1.5 px-2 md:py-2 md:px-3 text-center rounded-lg text-xs md:text-sm font-medium transition-all cursor-pointer border-0 ${
            activeSubTab === 'writeoff' ? 'bg-white text-slate-900 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          🗑️ ตัดทรัพย์สิน
        </button>
      </div>

      {activeSubTab === 'assets' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 md:p-8">
          <div className="sm:flex sm:items-center sm:justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">ทะเบียนทรัพย์สินทั้งหมดและอุปกรณ์ในสาขา</h2>
              <p className="text-slate-500 text-xs mt-1">
                แสดงระบบเครื่องมือและอุปกรณ์ประจำ <span className="font-bold text-indigo-600">สาขาของคุณ ({branches.find(b => b.id === loggedInUser?.branchId)?.name || 'กำลังโหลด...'})</span> ท่านสามารถกดปุ่ม "แจ้งซ่อมด่วน" เพื่อส่งเรื่องได้ทันที
              </p>
            </div>
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3 mt-3 sm:mt-0 text-xs text-indigo-900 flex items-center gap-2 select-none">
              <Package className="w-4 h-4 text-indigo-600" />
              <span>อุปกรณ์ในสาขาของคุณ: <strong className="font-mono text-sm">{myBranchAssets.length}</strong> ชิ้น</span>
            </div>
          </div>

          {/* ================= 💻 NEW DESIGNED SECTION: เครื่องสำรอง / อุปกรณ์ยืมชั่วคราวจากส่วนกลางหรือช่าง (Spare/Backup borrowable devices assigned to this branch) ================= */}
          <div className="mb-8 p-5 bg-gradient-to-r from-amber-50/70 to-orange-50/50 rounded-2xl border border-amber-200/80 text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-black text-slate-950 flex items-center gap-2">
                  <span className="p-1 bg-amber-500 text-slate-950 rounded-lg text-[10px] font-extrabold leading-none uppercase">
                    💻 Temp Loan
                  </span>
                  <span>เครื่องสำรอง / อุปกรณ์ชั่วคราวจัดสรรจากช่างซ่อม</span>
                </h3>
                <p className="text-[11px] text-slate-600 mt-1">
                  เครื่องพิมพ์สำรอง โน้ตบุ๊ก หรืออุปกรณ์อื่นๆ ที่ช่างผู้เกี่ยวข้องได้นำฝากหรือจัดสรรให้เพื่อใช้งานทดแทนในสาขาระหว่างรอปิดใบงานซ่อมบำรุง
                </p>
              </div>
              <span className="text-[11px] font-bold text-indigo-700 bg-white border border-indigo-200 rounded-lg px-2.5 py-1 self-start sm:self-auto shadow-3xs">
                มีอุปกรณ์ยืมสำรองในสาขานี้: <strong className="font-mono text-xs text-slate-950 font-black">{borrowedTechAssets.length}</strong> อุปกรณ์
              </span>
            </div>

            {borrowedTechAssets.length === 0 ? (
              <div className="text-center py-6 bg-white border border-dashed border-amber-200/50 rounded-xl text-slate-500 text-xs">
                 ไม่มีคอมพิวเตอร์หรือเครื่องพิมพ์สำรองยืมจากส่วนกลางฝากหมุนเวียนอยู่ในสาขาของท่านในภาพรวมขณะนี้
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {borrowedTechAssets.map((asset) => (
                  <div key={asset.id} className="bg-white hover:bg-slate-50 border border-amber-200/70 shadow-3xs p-4 rounded-xl flex gap-4 items-start transition-all">
                    {asset.imageUrl && (
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0 select-none shadow-3xs">
                        <img 
                          src={asset.imageUrl} 
                          alt={asset.name} 
                          className="w-full h-full object-cover cursor-pointer hover:scale-105 transition duration-150" 
                          referrerPolicy="no-referrer"
                          onClick={() => setSelectedZoomImage(asset.imageUrl || null)}
                        />
                      </div>
                    )}
                    <div className="text-left space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2.5">
                        <span className="font-mono text-[9.5px] font-black bg-indigo-100 text-indigo-950 px-1.5 py-0.5 rounded shrink-0">
                          {asset.code}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg shrink-0 ${
                          asset.status === 'Available' ? 'bg-emerald-50 text-emerald-700 border border-emerald-250' :
                          asset.status === 'In Use' ? 'bg-blue-50 text-blue-700 border border-blue-250 animate-pulse' :
                          asset.status === 'Maintenance' ? 'bg-amber-50 text-amber-700 border border-amber-250 font-medium' :
                          'bg-rose-50 text-rose-700 border border-rose-250 font-medium'
                        }`}>
                          {asset.status === 'Available' ? '🔵 ว่างพร้อมสลับใช้' :
                           asset.status === 'In Use' ? '🟢 กำลังยืมหมุนเวียน' :
                           asset.status === 'Maintenance' ? '🟡 ช่างนำซ่อมบำรุง' : '🔴 เครื่องชำรุดรอส่งคืน'}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-xs truncate" title={asset.name}>{asset.name}</h4>
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <span className="text-[10px] font-bold text-slate-600 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">
                          📁 {asset.category}
                        </span>
                        {asset.serialNumber && (
                          <span className="text-[10px] font-mono font-medium text-slate-500 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">
                            S/N: {asset.serialNumber}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500">
                        👤 ผู้ควบคุมสิทธิและนำส่ง: <span className="font-bold text-slate-700">{asset.ownerTechnician}</span>
                      </p>
                      {asset.notes && (
                        <p className="text-[10.5px] text-slate-600 bg-amber-50/40 p-2 rounded-lg border border-amber-100/50 italic leading-snug">
                          💬 บันทึกของเจ้าหน้าที่ IT: {asset.notes}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="overflow-x-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-4">รหัสทรัพย์สิน (Asset Code)</th>
                  <th className="px-6 py-4">ชื่ออุปกรณ์ / รายละเอียด</th>
                  <th className="px-6 py-4">รูปภาพ</th>
                  <th className="px-6 py-4 font-normal">หมวดหมู่</th>
                  <th className="px-6 py-4">สถานะการใช้งาน</th>
                  <th className="px-6 py-4 text-right">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {myBranchAssets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-400">
                      ไม่พบข้อมูลทรัพย์สินผูกระบบในสาขานี้ กรุณาติดต่อแอดมินเพื่อเพิ่มข้อมูลในสาขาของท่าน
                    </td>
                  </tr>
                ) : (
                  myBranchAssets.map((asset) => (
                    <tr key={asset.id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4 font-mono font-bold text-indigo-950">
                        {asset.code}
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {asset.name}
                      </td>
                      <td className="px-6 py-4">
                        {asset.imageUrl ? (
                          <div className="relative group w-12 h-12 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shadow-3xs flex items-center justify-center cursor-pointer">
                            <img src={asset.imageUrl} alt={asset.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            <button
                              type="button"
                              onClick={() => setImageUploadAsset(asset)}
                              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-150 border-0 text-white text-[10px] font-bold cursor-pointer"
                            >
                              แก้ไขรูป
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setImageUploadAsset(asset)}
                            className="inline-flex items-center gap-1 text-[11px] leading-none font-bold text-[#10a37f] hover:text-[#0e8f6f] bg-emerald-50 hover:bg-emerald-100/80 px-2.5 py-1.5 rounded-lg border-0 cursor-pointer transition select-none"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>แนบรูป</span>
                          </button>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-600">
                          {asset.category}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {(() => {
                          const activeTicket = tickets.find(t => t.assetId === asset.id && t.status !== 'Resolved');
                          if (activeTicket) {
                            return (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] bg-red-50 text-red-700 font-bold border border-red-200 animate-pulse">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-600"></span>
                                ส่งซ่อมบำรุง ({activeTicket.status === 'Pending' ? 'ส่งแล้ว/รอดำเนินการ' : 'กำลังซ่อมแซม'})
                              </span>
                            );
                          }

                          if (asset.status === 'Active') {
                            return (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                พร้อมใช้งาน (Active)
                              </span>
                            );
                          } else if (asset.status === 'Under Maintenance') {
                            return (
                              <span className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[11px] bg-red-50 text-red-700 font-bold border border-red-200 animate-pulse">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                                อยู่ระหว่างซ่อมบำรุง
                              </span>
                            );
                          } else {
                            return (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] bg-red-50 text-red-600 font-bold border border-red-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                                ชำรุดเสียหาย (Broken)
                              </span>
                            );
                          }
                        })()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {(() => {
                          const activeTicket = tickets.find(t => t.assetId === asset.id && t.status !== 'Resolved');
                          if (activeTicket) {
                            return (
                              <button
                                onClick={() => {
                                  setSearchQuery(activeTicket.ticketNo);
                                  setActiveSubTab('track');
                                }}
                                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 hover:scale-[1.02] active:scale-[0.98] text-white font-extrabold text-[11px] rounded-lg shadow-2xs transition cursor-pointer border-0 inline-flex items-center gap-1"
                              >
                                🔍 ติดตามสถานะซ่อม
                              </button>
                            );
                          }
                          return (
                            <button
                              onClick={() => {
                                setSelectedAssetId(asset.id);
                                setSelectedBranchId(asset.branchId);
                                setSelectedCategory('ระบบไอที / อุปกรณ์ IT');
                                setSubmitSuccessTicket(null);
                                setActiveSubTab('create');
                              }}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.02] active:scale-[0.98] text-white font-bold text-[11px] rounded-lg shadow-2xs transition cursor-pointer border-0"
                            >
                              🚀 แจ้งซ่อมด่วน
                            </button>
                          );
                        })()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeSubTab === 'create' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main submission Form */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 md:p-8">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-900">แจ้งซ่อมบำรุงและแก้ไขอุปกรณ์องค์กร</h2>
              <p className="text-slate-500 text-xs mt-1">กรุณาระบุข้อมูลตามจริง ระบบผูกการแสดงผลและข้อมูลอุปกรณ์เข้ากับสาขาต้นสังกัดของท่านโดยตรง</p>
            </div>

            {submitSuccessTicket && (
              <div id="sub_success_alert" className="mb-6 p-5 bg-indigo-50/50 border border-indigo-200 rounded-xl flex items-start space-x-3 text-indigo-900 animate-fadeIn">
                <CheckCircle className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-bold text-sm text-indigo-850">ลงทะเบียนสำเร็จ!</p>
                  <p className="mt-1">เลขที่เอกสารของคุณคือ <strong className="font-mono text-indigo-950 text-sm">{submitSuccessTicket.ticketNo}</strong></p>
                  <p className="text-slate-500 mt-1">ระบบส่งข้อมูลแจ้งเตือนไปยังฝ่ายซ่อมบำรุงแล้ว ท่านสามารถใช้หมายเลขนี้ในการติดตามสถานะซ่อมแซมได้ทันที</p>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('track')}
                    className="mt-3 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold text-xs transition border-0 cursor-pointer"
                  >
                    ดูใบงานนี้ทันที
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* 1. Select Branch */}
                <div>
                  <label htmlFor="select_branch" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    1. สาขาที่ดำเนินการ (Branch) <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="select_branch"
                    value={selectedBranchId}
                    onChange={handleBranchChange}
                    required
                    disabled={!(loggedInUser?.username === 'admin01' || loggedInUser?.email.includes('admin') || localStorage.getItem('system_user_role') === 'admin')}
                    className={`w-full border text-sm font-medium focus:outline-none transition-colors rounded-xl px-3 py-2.5 ${
                      (loggedInUser?.username === 'admin01' || loggedInUser?.email.includes('admin') || localStorage.getItem('system_user_role') === 'admin')
                        ? 'bg-white border-slate-200 text-indigo-950 focus:ring-1 focus:ring-indigo-500 cursor-pointer font-bold'
                        : 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <option value="">-- กรุณาเลือกสาขาต้นสังกัด --</option>
                    {branches.map(branch => (
                      <option key={branch.id} value={branch.id}>
                        [{branch.code}] {branch.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-slate-400 mt-1 block font-medium">✓ ล็อกสาขาตามสังกัดบัญชี Gmail ของท่าน</span>
                </div>

                {/* 2.ประเภทการแจ้งซ่อม */}
                <div>
                  <label htmlFor="select_category" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    2. ประเภทการแจ้งซ่อม (Category) <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="select_category"
                    value={selectedCategory}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedCategory(val);
                      if (val !== 'ระบบไอที / อุปกรณ์ IT') {
                        setSelectedAssetId('');
                      }
                    }}
                    required
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold text-indigo-950 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors cursor-pointer"
                  >
                    <option value="ระบบไอที / อุปกรณ์ IT">💻 ระบบไอที / อุปกรณ์ IT</option>
                    <option value="ระบบ CRM / โปรแกรมขาย">📊 ระบบ CRM / โปรแกรมขาย</option>
                    <option value="อินเตอร์เน็ต">🌐 อินเตอร์เน็ต</option>
                    <option value="ซอฟต์แวร์">💿 ซอฟต์แวร์</option>
                    <option value="ip phone">📞 ip phone</option>
                  </select>
                  <span className="text-[10px] text-indigo-600 mt-1 block font-medium">✓ กำหนดหัวข้อหลักของการได้รับความช่วยเหลือ</span>
                </div>

                {/* 3. Select Asset */}
                <div>
                  <label htmlFor="select_asset" className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                    selectedCategory === 'ระบบไอที / อุปกรณ์ IT' ? 'text-slate-700' : 'text-slate-400'
                  }`}>
                    3. รหัสทรัพย์สิน / อุปกรณ์ชำรุด (Asset Code) {selectedCategory === 'ระบบไอที / อุปกรณ์ IT' && <span className="text-red-500">*</span>}
                  </label>
                  <select
                    id="select_asset"
                    value={selectedAssetId}
                    onChange={(e) => setSelectedAssetId(e.target.value)}
                    required={selectedCategory === 'ระบบไอที / อุปกรณ์ IT'}
                    disabled={!selectedBranchId || selectedCategory !== 'ระบบไอที / อุปกรณ์ IT'}
                    className={`w-full border rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors ${
                      selectedCategory === 'ระบบไอที / อุปกรณ์ IT'
                        ? 'bg-white border-slate-250 text-slate-800 cursor-pointer'
                        : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {selectedCategory !== 'ระบบไอที / อุปกรณ์ IT' ? (
                      <option value="">-- ไม่ต้องระบุรหัสทรัพย์สินสำหรับหมวดหมู่นี้ --</option>
                    ) : !selectedBranchId ? (
                      <option value="">(กรุณากรองสาขาก่อนเพื่อเลือกทรัพย์สิน)</option>
                    ) : filteredAssets.length === 0 ? (
                      <option value="">-- ไม่มีทรัพย์สินที่ Active ในสาขานี้ --</option>
                    ) : (
                      <>
                        <option value="">-- เลือกรหัสทรัพย์สิน --</option>
                        {filteredAssets.map(asset => (
                          <option key={asset.id} value={asset.id}>
                            [{asset.code}] {asset.name} ({asset.category})
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                  {selectedCategory === 'ระบบไอที / อุปกรณ์ IT' && selectedBranchId && filteredAssets.length > 0 ? (
                    <span className="text-[10px] text-indigo-700 mt-1 block font-medium">
                      ✓ แสดงอุปกรณ์ที่ผูกในสาขาที่เลือกจำนวน {filteredAssets.length} อุปกรณ์
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-405 mt-1 block font-medium">
                      {selectedCategory === 'ระบบไอที / อุปกรณ์ IT' ? '⌛ กำลังรอข้อมูลอุปกรณ์...' : '✓ ละเว้นรหัสทรัพย์สินสำหรับระบบอื่น'}
                    </span>
                  )}
                </div>
              </div>

              {/* Responder Info and Urgency */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label htmlFor="input_reporter" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    ชื่อผู้แจ้ง / ติดต่อประสานงาน <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                    <input
                      id="input_reporter"
                      type="text"
                      placeholder="เช่น คุณปสม หรือ ช่างเทคนิคสาขา"
                      value={reporterName}
                      onChange={(e) => setReporterName(e.target.value)}
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="input_building" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    อาคาร / แผนก / ชั้น <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Building className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                    <input
                      id="input_building"
                      type="text"
                      placeholder="เช่น อาคาร A แผนกคลังสินค้า"
                      value={buildingName}
                      onChange={(e) => setBuildingName(e.target.value)}
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="select_urgency" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    ระดับความเร่งด่วน (Urgency) <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {(['Low', 'Medium', 'High', 'Critical'] as UrgencyLevel[]).map((level) => {
                      const isActive = urgency === level;
                      let colorClass = '';
                      if (level === 'Low') colorClass = isActive ? 'bg-slate-200 text-slate-900 border-slate-400 font-bold' : 'hover:bg-slate-100 bg-slate-50 text-slate-600 border-slate-200';
                      if (level === 'Medium') colorClass = isActive ? 'bg-blue-100 text-blue-900 border-blue-400 font-bold' : 'hover:bg-blue-50 bg-slate-50 text-slate-600 border-slate-200';
                      if (level === 'High') colorClass = isActive ? 'bg-orange-100 text-orange-950 border-orange-400 font-bold' : 'hover:bg-orange-50 bg-slate-50 text-slate-600 border-slate-200';
                      if (level === 'Critical') colorClass = isActive ? 'bg-red-500 text-white border-red-600 font-bold' : 'hover:bg-red-50 bg-slate-50 text-slate-600 border-slate-200';

                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setUrgency(level)}
                          className={`py-2 px-0.5 text-center rounded-lg border text-[11px] cursor-pointer transition ${colorClass}`}
                        >
                          {level}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Fault detail */}
              <div>
                <label htmlFor="input_detail" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                  รายละเอียดอาการชำรุด / ปัญหาบกพร่องที่พบ <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="input_detail"
                  rows={4}
                  required
                  placeholder="กรุณาระบุอาการโดยละเอียด เช่น จอดำเปิดไม่ติด, แอร์มีน้ำหยดตลอดเวลา, หรือปุ่มกดคีย์การ์ดสแกนนิ้วไม่ตอบสนอง..."
                  value={issueDetail}
                  onChange={(e) => setIssueDetail(e.target.value)}
                  className="w-full bg-slate-55 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 font-normal shadow-2xs"
                />
              </div>

              {/* Optional Shipping Status and outbound package ID */}
              <div id="shipping_to_bkk_container" className="bg-amber-50/50 hover:bg-amber-50 border border-amber-200 p-4.5 rounded-2xl transition duration-150 space-y-3.5">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={shouldShipToBkk}
                    onChange={(e) => setShouldShipToBkk(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                  />
                  <div>
                    <span className="block text-xs font-bold text-slate-850 font-sans">
                      📦 ต้องการจัดส่งเครื่องชำรุดเข้ามาตรวจซ่อมที่กรุงเทพฯ (BKK Center)?
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium block mt-0.5 leading-normal">
                      ติ๊กเลือกเมื่อต้องการส่งทรัพย์สินผ่านคูเรียร์บริษัทขนส่ง ระบบจะปรับพิกัดเป็น "อยู่ระหว่างการจัดส่งพัสดุมาศูนย์ซ่อม กทม." ทันที
                    </span>
                  </div>
                </label>

                {shouldShipToBkk && (
                  <div className="pt-2.5 border-t border-amber-200/50 animate-fadeIn">
                    <label htmlFor="outbound_tracking" className="block text-[10.5px] font-black uppercase tracking-wider text-slate-700 mb-1.5 font-sans">
                      รหัสหรือหมายเลขพัสดุจัดส่ง (Parcel ID / Courier Tracking Number) <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="outbound_tracking"
                      type="text"
                      required={shouldShipToBkk}
                      placeholder="ป้อนรหัสเลขพัสดุจัดส่ง เช่น TH0982512345 หรือ KEX1234455"
                      value={outboundTrackingNo}
                      onChange={(e) => setOutboundTrackingNo(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-mono font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                    <p className="text-[10px] text-amber-900 font-medium mt-1 leading-normal font-sans">
                      ℹ️ เมื่อกดยืนยันบันทึกใบงาน เครื่องจะถูกตั้งค่าเป็นพิกัดรอนำส่งและอยู่คิวงานจัดส่งศูนย์ซ่อมกรุงเทพฯ ทันที
                    </p>
                  </div>
                )}
              </div>

              {/* Photo attachment selection */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
                  รูปภาพประกอบ (เลือกภาพประกอบหรืออัปโหลดไฟล์)
                </label>
                
                {/* Preset pictures list matching categories */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
                  {SAMPLE_REPAIR_PHOTOS.map((photo) => {
                    const isSelected = selectedImage === photo.url;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => handleSelectPresetImage(photo.url)}
                        className={`group relative aspect-[4/3] rounded-xl overflow-hidden border-2 text-left transition duration-150 p-0 cursor-pointer ${
                          isSelected ? 'border-indigo-600 ring-2 ring-indigo-100' : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <img
                          src={photo.url}
                          alt={photo.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition group-hover:scale-105"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-slate-900/70 p-1 text-center">
                          <span className="text-[9px] text-white font-medium block truncate">
                            {photo.name}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Drag & Drop / File chooser box */}
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <label className="w-full sm:w-auto shrink-0">
                    <span className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition cursor-pointer flex items-center justify-center gap-1.5">
                      <Upload className="w-4 h-4 text-slate-500" />
                      <span>อัปโหลดรูปภาพด้วยตัวเอง</span>
                    </span>
                    <input
                      type="file"
                      id="custom_photo_upload"
                      accept="image/*"
                      onChange={handleCustomFileUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[10px] text-slate-400 font-normal">
                    หรือ อัปโหลดรูปภาพจริงจากหน้างาน (.jpg, .png) เพื่อใช้ในการวินิจฉัยปัญหาของทีมช่าง
                  </p>
                </div>

                {/* Preview of active photo selection */}
                {(selectedImage || customFilePreview) && (
                  <div className="mt-4 relative inline-block border border-slate-200 rounded-xl p-2.5 bg-slate-50">
                    <img
                      src={customFilePreview || selectedImage}
                      alt="Selected asset preview"
                      referrerPolicy="no-referrer"
                      className="max-h-45 rounded-lg object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => { setSelectedImage(''); setCustomFilePreview(''); }}
                      className="absolute -top-1.5 -right-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold leading-none cursor-pointer border-0"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>

              {/* Submit triggers */}
              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3.5 rounded-xl text-sm font-extrabold transition shadow-md hover:shadow-emerald-200/50 flex items-center space-x-2 cursor-pointer border-0 font-sans active:scale-[0.98]"
                >
                  <FileText className="w-4 h-4" />
                  <span>บันทึกและส่งข้อมูลแจ้งซ่อม</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right sidebar: Quick Info / Guideline */}
          <div className="space-y-6">
            <div className="bg-slate-900 text-slate-100 rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute right-0 top-0 w-24 h-24 bg-white/5 rounded-full blur-2xl translate-x-5 -translate-y-5" />
              <ShieldCheck className="w-8 h-8 text-emerald-400 mb-4" />
              <h3 className="text-md font-bold mb-2 text-white">ระบบจัดการควบคุมทรัพย์สินรายสาขา</h3>
              <p className="text-slate-300 text-xs leading-relaxed font-normal">
                เพื่อความปลอดภัยสูงสุดและป้องกันความผิดพลาด ข้อมูลทรัพย์สินจะถูกผูกเข้ากับสาขาที่ล็อกอินผ่านบัญชี Gmail โดยตรง 
                ระบบป้องกันมิให้ผู้ใช้นอกสาขาเข้าถึงทะเบียนอุปกรณ์ภายใน หรือทำการเปิดใบแจ้งซ่อมสลับสาขาเป็นอันขาด
              </p>
              <div className="mt-4 border-t border-white/10 pt-4 text-xs space-y-2 text-slate-300">
                <div className="flex justify-between font-sans">
                  <span>ผู้ใช้ปัจจุบัน:</span>
                  <span className="font-bold text-white">{loggedInUser.email}</span>
                </div>
                <div className="flex justify-between">
                  <span>สาขาที่ควบคุม:</span>
                  <span className="text-indigo-305 font-bold">{branches.find(b => b.id === loggedInUser.branchId)?.name}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
              <h4 className="text-sm font-bold text-slate-800 mb-3 flex items-center space-x-1.5">
                <Clock className="w-4 h-4 text-indigo-500" />
                <span>ขั้นตอนคัดกรองความเร่งด่วน</span>
              </h4>
              <ul className="space-y-3.5 text-xs text-slate-600 font-sans">
                <li className="flex items-start space-x-2">
                  <span className="w-2 h-2 rounded-full bg-red-500 shrink-0 mt-1.5" />
                  <div>
                    <strong className="text-red-700 font-semibold">Critical:</strong> กระทบการทำงานโดยรวมของทั้งสาขา (เช่น เซิร์ฟเวอร์หลักพัง ไฟดับทั้งตู้ควบคุม)
                    <p className="text-[10px] text-slate-500 font-medium">เข้าถึงใน 30 นาที</p>
                  </div>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0 mt-1.5" />
                  <div>
                    <strong className="text-orange-700 font-semibold">High:</strong> กระทบงานจุดสำคัญแต่ยังมีระบบสำรอง (เช่น แอร์ห้องประชุมไหม้ ประตูคีย์การ์ดสแกนใบหน้าไม่เปิด)
                    <p className="text-[10px] text-slate-500 font-medium">เข้าถึงใน 2 ชั่วโมง</p>
                  </div>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-1.5" />
                  <div>
                    <strong className="text-blue-700 font-semibold">Medium:</strong> อุปกรณ์ส่วนบุคคลค้างชำรุด งานขันตกบกพร่องเป็นระยะ
                    <p className="text-[10px] text-slate-500 font-medium">เข้าถึงใน 1 วันทำการ</p>
                  </div>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0 mt-1.5" />
                  <div>
                    <strong className="text-slate-700 font-semibold">Low:</strong> ปัญหาด้านความสวยงาม ชิ้นส่วนเสียหายเล็กน้อย
                    <p className="text-[10px] text-slate-500 font-medium">คิวแก้ไขถัดไป</p>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      ) : activeSubTab === 'track' ? (
        /* Status Tracking View */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 md:p-8 animate-fadeIn">
          <div className="sm:flex sm:items-center sm:justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900 font-sans">ตรวจสอบสถานะใบแจ้งซ่อมบำรุง</h2>
              <p className="text-slate-500 text-xs mt-1">สืบค้นเลขใบรับซ่อม ตรวจสอบประวัติการซ่อมแซม และข้อความแจ้งความก้าวหน้าจากทีมช่าง</p>
            </div>
            <div className="mt-3 sm:mt-0 relative max-w-xs w-full sm:w-72">
              <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="ค้นหา เลขใบงาน, ชื่อผู้แจ้ง..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 font-medium"
              />
            </div>
          </div>

          {/* Historical Date Filter Bar */}
          <div className="bg-white rounded-xl p-3.5 border border-slate-200/80 shadow-xs mb-6 flex flex-wrap items-center justify-between gap-3 font-sans">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-550 shrink-0" />
              <span className="font-semibold text-slate-700 text-xs">📅 ค้นหาย้อนหลังด้วยระบุช่วงวันที่ (Historical Date Lookup Range):</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Start Date */}
              <div className="flex items-center border border-slate-250 rounded-lg overflow-hidden bg-white shadow-3xs">
                <span className="bg-slate-100 text-slate-700 px-3 py-1.5 text-xs font-bold border-r border-slate-200">
                  ตั้งแต่
                </span>
                <input
                  type="date"
                  value={filterStartDate}
                  onChange={(e) => setFilterStartDate(e.target.value)}
                  className="bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 font-sans focus:outline-none cursor-pointer"
                />
              </div>

              {/* End Date */}
              <div className="flex items-center border border-slate-250 rounded-lg overflow-hidden bg-white shadow-3xs">
                <span className="bg-slate-100 text-slate-700 px-3 py-1.5 text-xs font-bold border-r border-slate-200">
                  ถึงวันที่
                </span>
                <input
                  type="date"
                  value={filterEndDate}
                  onChange={(e) => setFilterEndDate(e.target.value)}
                  className="bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 font-sans focus:outline-none cursor-pointer"
                />
              </div>

              {(filterStartDate || filterEndDate) && (
                <button
                  type="button"
                  onClick={() => { setFilterStartDate(''); setFilterEndDate(''); }}
                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-3 py-1.5 text-xs rounded-lg border border-rose-200 transition-colors cursor-pointer shrink-0 font-sans"
                >
                  แสดงทั้งหมด (All)
                </button>
              )}
            </div>
          </div>

          {searchedTickets.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-xl border border-slate-200/50">
              <Clipboard className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-slate-700 font-semibold">ไม่พบรายการใบแจ้งซ่อมบำรุงในระบบ</p>
              <p className="text-slate-400 text-xs mt-1">ลองลบล้างค่าคำค้นหา หรือกรอกข้อมูลใบแจ้งของท่านที่ถูกต้อง</p>
            </div>
          ) : (
            <div className="space-y-4">
              {searchedTickets.map((ticket) => {
                const branch = branches.find(b => b.id === ticket.branchId);
                const asset = assets.find(a => a.id === ticket.assetId);

                return (
                  <div key={ticket.id} className="border border-slate-200 rounded-xl p-5 hover:border-indigo-200 transition-all bg-white hover:shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-3 mb-4">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-sm font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md">
                          {ticket.ticketNo}
                        </span>
                        <div className="text-xs text-slate-400 flex items-center space-x-1 font-mono">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{new Date(ticket.createdAt).toLocaleDateString('th-TH')}</span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {getUrgencyBadge(ticket.urgency)}
                        {getStatusBadge(ticket.status)}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="md:col-span-2 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                            <span className="block text-slate-400 font-semibold mb-0.5 font-sans">สาขาที่เข้าซ่อม</span>
                            <span className="font-sans font-bold text-slate-850 text-xs flex items-center">
                              <MapPin className="w-3.5 h-3.5 text-indigo-500 mr-1 shrink-0" />
                              [{branch?.code}] {branch?.name}
                            </span>
                          </div>
                          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                            <span className="block text-slate-400 font-semibold mb-0.5 font-sans">พิกัดรหัสอุปกรณ์ทรัพย์สิน</span>
                            <span className="font-sans font-bold text-slate-850 text-xs font-mono flex items-center">
                              <Package className="w-3.5 h-3.5 text-indigo-500 mr-1 shrink-0" />
                              <span className="font-sans font-bold">
                                {asset ? `[${asset.code}] ${asset.name}` : `${ticket.category || 'ระบบบริการทั่วไป'} (ไม่มีรหัสทรัพย์สิน)`}
                              </span>
                            </span>
                          </div>
                          <div className="bg-amber-50/70 p-2.5 rounded-lg border border-amber-200 flex flex-col justify-between">
                            <span className="block text-amber-800 font-extrabold mb-0.5 font-sans flex items-center gap-1 text-[10px] uppercase tracking-wide">
                              <span className="inline-block w-1.5 h-1.5 bg-amber-500 rounded-full animate-ping shrink-0" />
                              ผู้ถือครอง / พิกัดอุปกรณ์ตอนนี้
                            </span>
                            <span className="font-sans font-extrabold text-slate-900 text-xs flex items-center mt-0.5">
                              👤 {ticket.repairKeeper || 'ช่างประจำสาขา'}
                            </span>
                            <span className="text-[10px] text-amber-900 font-medium block mt-0.5">
                              ({(() => {
                                switch (ticket.deviceLocationStatus) {
                                  case 'At Branch': return 'อยู่ที่สาขาต้นทาง';
                                  case 'Shipping to BKK': return 'จัดส่งไปกรุงเทพฯ';
                                  case 'In BKK Center': return 'อยู่ที่ศูนย์ซ่อมกรุงเทพฯ';
                                  case 'Shipping Back': return 'อยู่จัดส่งกลับสาขา';
                                  case 'Returned': return 'ส่งถึงสาขาและได้รับแล้ว';
                                  default: return 'อยู่ที่สาขาต้นทาง';
                                }
                              })()})
                            </span>
                          </div>
                        </div>

                        <div>
                          <span className="text-xs font-semibold text-slate-400 block mb-1">รายละเอียดชำรุด</span>
                          <p className="text-slate-700 text-xs bg-slate-50 p-3 rounded-lg border border-slate-100 leading-relaxed font-normal">
                            {ticket.issueDetail}
                          </p>
                        </div>

                        {/* 🚚 Beautiful Physical Logistics Stepper and Logs */}
                        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200/80 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                              <span className="text-lg">🚚</span>
                              <div>
                                <span className="text-xs font-bold text-slate-800 block">พิกัดและการนำส่งบำรุงรักษาเครื่อง</span>
                                <span className="text-[10px] text-slate-500 font-normal">แสดงประวัติเส้นทางกรณีเคสที่ต้องนำเครื่องเข้ากรุงเทพฯ</span>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2 text-[10px]">
                              {ticket.repairKeeper && (
                                <span className="bg-amber-50 text-amber-800 font-bold px-2 py-0.5 rounded border border-amber-200">
                                  ผู้ดูแลตอนนี้: {ticket.repairKeeper}
                                </span>
                              )}
                              {ticket.trackingNo && (
                                <span className="bg-indigo-50 text-indigo-800 font-bold font-mono px-2 py-0.5 rounded border border-indigo-200">
                                  เลขพัสดุส่งไป: {ticket.trackingNo}
                                </span>
                              )}
                              {ticket.returnTrackingNo && (
                                <span className="bg-emerald-50 text-emerald-800 font-bold font-mono px-2 py-0.5 rounded border border-emerald-200 animate-pulse">
                                  เลขพัสดุส่งกลับ: {ticket.returnTrackingNo}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Stepper circles */}
                          {(() => {
                            const steps = [
                              { key: 'At Branch', idx: 0, label: 'อยู่ที่สาขา', icon: '🏢' },
                              { key: 'Shipping to BKK', idx: 1, label: 'ส่งกรุงเทพฯ', icon: '🚚' },
                              { key: 'In BKK Center', idx: 2, label: 'ช่างกรุงเทพฯ', icon: '🛠️' },
                              { key: 'Shipping Back', idx: 3, label: 'ส่งคืนสาขา', icon: '📦' },
                              { key: 'Returned', idx: 4, label: 'พร้อมติดตั้ง', icon: '✅' },
                            ];
                            const currentStatus = ticket.deviceLocationStatus || 'At Branch';
                            const currentIdx = steps.find(s => s.key === currentStatus)?.idx ?? 0;

                            return (
                              <div className="relative pt-2 pb-1.5 select-none">
                                {/* Bar background */}
                                <div className="absolute top-6 left-6 right-6 h-1 bg-slate-200 -z-10 rounded-full hidden sm:block" />
                                {/* Active progress bar */}
                                <div 
                                  className="absolute top-6 left-6 h-1 bg-amber-500 -z-10 rounded-full transition-all duration-550 hidden sm:block"
                                  style={{ width: `${(currentIdx / 4) * 100}%` }}
                                />

                                {/* Steps Grid split */}
                                <div className="grid grid-cols-5 gap-1 text-center">
                                  {steps.map((st) => {
                                    const isCompleted = st.idx <= currentIdx;
                                    const isActive = st.idx === currentIdx;
                                    return (
                                      <div key={st.key} className="flex flex-col items-center">
                                        <div className="h-8 flex items-center justify-center">
                                          {isCompleted ? (
                                            <span className="text-[10px] font-extrabold text-indigo-900 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded font-mono shadow-4xs">
                                              📅 {(() => {
                                                const ts = st.key === 'At Branch' 
                                                  ? ticket.createdAt 
                                                  : ticket.logisticsHistory?.find(h => h.locationStatus === st.key || (st.key === 'Returned' && h.locationStatus === 'Returned'))?.timestamp;
                                                return ts ? new Date(ts).toLocaleDateString('th-TH') : '—';
                                              })()}
                                            </span>
                                          ) : (
                                            <span className="text-[10px] text-slate-400 font-extrabold">—</span>
                                          )}
                                        </div>
                                        <span className={`text-[10px] mt-2 font-black tracking-tight block truncate max-w-full ${
                                          isActive ? 'text-amber-600 font-extrabold' :
                                          isCompleted ? 'text-slate-705 font-bold' : 'text-slate-400'
                                        }`}>
                                          {st.label}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Historical Log list rendering */}
                          <div className="bg-white p-3 rounded-lg border border-slate-200/80 space-y-2 text-xs">
                            <span className="font-bold text-[10px] text-slate-400 uppercase tracking-widest block font-sans">
                              📜 ประวัติพิกัดการขนส่งเครื่อง (Logistics & Workshop Log)
                            </span>
                            {ticket.logisticsHistory && ticket.logisticsHistory.length > 0 ? (
                              <div className="space-y-2.5 max-h-36 overflow-y-auto pr-1">
                                {[...ticket.logisticsHistory].reverse().map((h, i) => (
                                  <div key={h.id || i} className="flex items-start gap-2.5 text-[11px] leading-relaxed border-b border-slate-50 pb-2 last:border-b-0 font-sans">
                                    <span className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-550 font-black shrink-0 text-[10px] font-mono mt-0.5">
                                      📅 {new Date(h.timestamp).toLocaleDateString('th-TH')}
                                    </span>
                                    <div>
                                      <span className="font-bold text-slate-850 block mb-0.5">🛡️ {h.statusText}</span>
                                      <p className="text-slate-500 font-normal leading-normal">{h.note}</p>
                                    </div>
                                    <span className="text-[9px] text-slate-400 ml-auto font-mono">
                                      {new Date(h.timestamp).toLocaleDateString('th-TH')}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="py-3 text-center text-[10px] text-slate-400">
                                ℹ️ เครื่องอยู่ระหว่างใช้งาน/ตรวจสอบปกติที่พิกัดสาขาต้นทาง (ยังไม่ได้เปิดรอบเคลื่อนย้ายส่งช่างกรุงเทพฯ)
                              </div>
                            )}
                          </div>
                        </div>

                        {ticket.technicianNotes && (
                          <div className="mt-2.5 p-3.5 bg-indigo-50/30 border border-indigo-200 rounded-xl">
                            <span className="text-[10px] uppercase font-black text-indigo-805 tracking-wider block mb-1 font-sans">วิธีการแก้ไข (โดยช่างประจำหน่วย)</span>
                            <p className="text-slate-800 text-xs font-medium leading-relaxed">
                              {ticket.technicianNotes}
                            </p>
                            {ticket.spareParts && ticket.spareParts.length > 0 && (
                              <div className="mt-2 text-xs border-t border-indigo-100/50 pt-2 font-mono">
                                <span className="font-bold text-[10px] text-slate-500 uppercase tracking-wider block mb-1 font-sans">🔧 อะไหล่สำรองที่ใช้งาน</span>
                                <div className="space-y-1">
                                  {ticket.spareParts.map((part) => (
                                    <div key={part.id} className="flex justify-between items-center bg-white px-2 py-1 rounded text-[11px] border border-slate-100 text-slate-600">
                                      <span>{part.name}</span>
                                      <span>จำนวน {part.quantity} ชิ้น (ราคารวม {part.quantity * part.unitPrice} บาท)</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* 🏁 User Confirmation Action Block */}
                        {ticket.status !== 'Resolved' && (
                          <div className="bg-emerald-50/60 p-4.5 rounded-xl border border-emerald-200 space-y-3 mt-3 shadow-3xs">
                            <div className="flex items-start gap-2.5">
                              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                              <div>
                                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">
                                  🏁 ยืนยันผลการซ่อมและได้รับของเรียบร้อย (Branch Sign-Off)
                                </h4>
                                <p className="text-[10px] text-slate-500 font-medium leading-normal mt-1">
                                  หากได้รับเครื่องและติดตั้งใช้งานจริงเรียบร้อยแล้ว กรุณากดยืนยันปุ่มงานเสร็จเพื่อปิดเคสอย่างสมบูรณ์ ระบบจะส่งสัญญาณแจ้งเตือน LINE และบันทึกเข้าระบบเซิร์ฟเวอร์หลักโดยตรง
                                </p>
                              </div>
                            </div>
                            
                            <div className="flex flex-col sm:flex-row gap-2.5 pt-1.5">
                              <div className="flex-1">
                                <input
                                  id={`confirm_note_${ticket.id}`}
                                  type="text"
                                  placeholder="ระบุข้อเสนอแนะหรือคอมเมนต์ถึงช่าง เช่น 'หน้าจอปกติ เปิดใช้งานเรียบร้อยค่ะ'..."
                                  className="w-full bg-white border border-slate-200 rounded-lg py-1.5 px-3 text-xs focus:ring-1 focus:ring-emerald-500 text-slate-800 font-medium placeholder-slate-400"
                                />
                              </div>
                              <button
                                onClick={() => {
                                  const noteEl = document.getElementById(`confirm_note_${ticket.id}`) as HTMLInputElement;
                                  const userNote = noteEl?.value?.trim() || 'พนักงานตรวจเช็คแล้ว อุปกรณ์ใช้งานได้ปกติดีเยี่ยมค่ะ';
                                  handleConfirmTicketResolved(ticket, userNote);
                                }}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 hover:scale-[1.01] active:scale-[0.99] transition text-white font-extrabold text-xs rounded-lg shadow-sm cursor-pointer border-0 inline-flex items-center justify-center gap-1.5 shrink-0"
                              >
                                <span>✅ ยืนยันงานเสร็จสมบูรณ์ & ปิดงาน</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {ticket.status === 'Resolved' && (
                          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold shrink-0">
                                ✓
                              </div>
                              <div>
                                <span className="font-extrabold text-slate-800 block">ใบงานนี้ได้รับการปิดงานเรียบร้อยแล้ว</span>
                                <span className="text-[10px] text-slate-400 font-medium">บันทึกสำเร็จเมื่อ: {new Date(ticket.updatedAt).toLocaleString('th-TH')}</span>
                              </div>
                            </div>
                            <span className="bg-emerald-100 text-emerald-800 font-black px-2.5 py-1 rounded-md text-[10px] tracking-wide shrink-0">
                              ✓ CLOSE CASE COMPLETE
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Photo preview of reported issue */}
                      <div className="flex flex-col items-center justify-center border border-slate-100 rounded-xl p-3 bg-slate-50/50">
                        {ticket.imageUrl ? (
                          <div className="text-center w-full">
                            <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1.5 font-sans">รูปประกอบความเสียหาย</span>
                            <img
                              src={ticket.imageUrl}
                              alt="Damaged component info"
                              referrerPolicy="no-referrer"
                              className="max-h-36 rounded-lg object-cover mx-auto shadow-xs"
                            />
                          </div>
                        ) : (
                          <div className="text-center">
                            <span className="block text-slate-400 text-xs font-medium">ไม่ได้แนบรูปถ่ายประกอบ</span>
                            <span className="text-[10px] text-slate-400 mt-1 block">(เจ้าหน้าที่ประเมินหน้างาน)</span>
                          </div>
                        )}

                        <div className="w-full mt-4 border-t border-slate-100 pt-3 text-center text-[10px] text-slate-550 font-bold font-sans">
                          {ticket.assignedTo ? (
                            <span>👤 ช่างผู้มอบหมาย: <span className="text-indigo-750 font-black">{ticket.assignedTo}</span></span>
                          ) : (
                            <span className="text-yellow-600">👤 ช่างประจำสถานี: (ระบบกำลังจัดสรรคิวงาน)</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : activeSubTab === 'transfer' ? (
        /* 🚛 SYSTEM DIGITAL ASSET TRANSFER WORKFLOW (4-STAGES PAPERLESS) */
        <div className="space-y-6 animate-fadeIn">
          {/* Main system explanation card */}
          <div className="bg-gradient-to-r from-teal-900 to-emerald-950 text-white rounded-2xl p-6 md:p-8 border border-emerald-800 shadow-lg relative overflow-hidden">
            <div className="absolute right-0 top-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl translate-x-12 -translate-y-12" />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              <div className="space-y-2 max-w-2xl">
                <span className="bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-extrabold px-3 py-1 rounded-full text-[10px] tracking-wider uppercase">
                  ⚡ 4-STAGES PAPERLESS DIGITAL WORKFLOW
                </span>
                <h2 className="text-2xl font-bold tracking-tight">ระบบโอนย้ายทรัพย์สินดิจิทัล (Asset Transfer System)</h2>
                <p className="text-emerald-100/80 text-xs leading-relaxed font-sans">
                  ลดปริมาณการพิมพ์รวดเร็วและตรวจสอบได้ 100% ดึงชื่อพิกัด อุปกรณ์ และสาขาเข้าศูนย์กลางอัตโนมัติ 
                  พร้อมลงลายมือชื่อดิจิทัลอนุมัติออนไลน์และออกเอกสารใบโอน (Auto-Generated PDF) บันทึกลง Cloud Storage สำหรับตรวจสอบย้อนหลัง (Audit Trail)
                </p>
              </div>
              <div className="flex gap-2.5 shrink-0 self-start md:self-center font-mono text-xs">
                <div className="bg-white/10 px-4 py-3 rounded-xl border border-white/5 text-center">
                  <span className="block text-[20px]">📋</span>
                  <span className="text-[10px] text-teal-300 font-bold block mt-1 uppercase">1. REQUEST</span>
                </div>
                <div className="bg-white/10 px-4 py-3 rounded-xl border border-white/5 text-center">
                  <span className="block text-[20px]">🛡️</span>
                  <span className="text-[10px] text-teal-300 font-bold block mt-1 uppercase">2. APPROVE</span>
                </div>
                <div className="bg-white/10 px-4 py-3 rounded-xl border border-white/5 text-center">
                  <span className="block text-[20px]">📦</span>
                  <span className="text-[10px] text-teal-303 font-bold block mt-1 uppercase">3. RECEIVE</span>
                </div>
                <div className="bg-white/10 px-4 py-3 rounded-xl border border-white/5 text-center">
                  <span className="block text-[20px]">📥</span>
                  <span className="text-[10px] text-teal-305 font-bold block mt-1 uppercase">4. ARCHIVE</span>
                </div>
              </div>
            </div>
          </div>

          {/* Workflow secondary navigation buttons */}
          <div className="flex border-b border-slate-200">
            <button
              onClick={() => { setTransferTab('request'); setTransferSuccessNo(null); }}
              className={`pb-4 px-6 text-sm font-bold border-b-2 cursor-pointer transition ${
                transferTab === 'request'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              📝 ทำเรื่องส่งโอนย้ายใหม่ (Stage 1: Submit Request)
            </button>
            <button
              onClick={() => { setTransferTab('archive'); setTransferSuccessNo(null); }}
              className={`pb-4 px-6 text-sm font-bold border-b-2 cursor-pointer transition ${
                transferTab === 'archive'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              📂 ข้อมูลเอกสาร & ใบโอนย้ายในสาขา (Archives & Approvals)
            </button>
          </div>

          {transferTab === 'request' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Form implementation */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 md:p-8 space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">เอกสารใบคำขอโอนย้ายทรัพย์สินระว่างสาขา</h3>
                  <p className="text-slate-500 text-xs mt-1">
                    การทำคำขอนี้จะระงับสถานะอุปกรณ์เป็น "Pending Transfer (รอโอนย้าย)" เพื่อรอผลพิจารณาอนุมัติจากสำนักงานใหญ่ด้านเทคนิค
                  </p>
                </div>

                {transferSuccessNo && (
                  <div className="p-5 bg-emerald-50 border border-emerald-250 text-emerald-950 rounded-xl flex items-start space-x-3">
                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <p className="font-bold text-sm text-emerald-900">ลงทะเบียนสำเร็จ!</p>
                      <p className="mt-1">ระบบสร้างเอกสารแจ้งเรื่องเลขที่ <strong className="font-mono text-emerald-950 text-sm bg-white px-2 py-0.5 rounded border border-emerald-200">{transferSuccessNo}</strong> เรียบร้อยแล้ว</p>
                      <p className="text-slate-500 mt-1">ผู้จัดการกองกลางทางระบบได้รับตัวรับส่งสถิติเรียบร้อย กรุณาแจ้งหน่วยปลายทางรอรับของและยืนยันรับเข้าคลัง</p>
                      <button
                        onClick={() => setTransferTab('archive')}
                        className="mt-3 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold transition border-0 cursor-pointer"
                      >
                        สืบค้นตรวจสอบสถานะเอกสาร
                      </button>
                    </div>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!transferAssetId) {
                      alert('กรุณาเลือกอุปกรณ์/ทรัพย์สินที่ต้องการโอนย้ายก่อนครับ');
                      return;
                    }
                    if (!transferTargetBranchId) {
                      alert('กรุณาเลือกสาขาปลายทางที่ต้องการส่งของไปส่งติดตั้งครับ');
                      return;
                    }
                    if (!transferReason.trim()) {
                      alert('กรุณากรอกเหตุผลหรือคำอธิบายความจำเป็นในการโอนย้ายด้วยครับ');
                      return;
                    }

                    const selectedAsset = assets.find(a => a.id === transferAssetId);
                    if (!selectedAsset) return;

                    const newNo = generateTransferNo(assetTransfers);
                    const newTransfer: AssetTransfer = {
                      id: crypto.randomUUID(),
                      transferNo: newNo,
                      assetId: selectedAsset.id,
                      assetCode: selectedAsset.code,
                      assetName: selectedAsset.name,
                      category: selectedAsset.category,
                      sourceBranchId: loggedInUser?.branchId || '',
                      targetBranchId: transferTargetBranchId,
                      reason: transferReason,
                      status: 'Pending Approval',
                      requesterName: transferRequesterName || 'พนักงานสาขา',
                      beforeTransferImageUrl: transferCustomImage || selectedAsset.imageUrl,
                      carrierName: transferCarrierName.trim() || undefined,
                      trackingNo: transferTrackingNo.trim() || undefined,
                      createdAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString()
                    };

                    if (onAddTransfer) {
                      onAddTransfer(newTransfer);
                    }
                    setTransferSuccessNo(newNo);
                    setTransferAssetId('');
                    setTransferReason('');
                    setTransferCustomImage('');
                    setTransferCarrierName('');
                    setTransferTrackingNo('');
                  }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-705 mb-1.5">สาขาต้นทาง (สิทธิ์ของคุณ)</label>
                      <input
                        type="text"
                        readOnly
                        value={branches.find(b => b.id === loggedInUser?.branchId)?.name || ''}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-500 font-bold focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-705 mb-1.5">ผู้ทำเรื่องโอนย้าย</label>
                      <input
                        type="text"
                        value={transferRequesterName}
                        onChange={(e) => setTransferRequesterName(e.target.value)}
                        placeholder="ระบุชื่อเจ้าหน้าที่ผู้ประสานงาน..."
                        className="w-full bg-white border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded-lg p-2.5 text-xs text-slate-800 font-medium"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-705 mb-1.5">🎯 เลือกทรัพย์สินของสาขาที่ต้องการโอน (ดึงข้อมูลอัตโนมัติ)</label>
                    <select
                      value={transferAssetId}
                      onChange={(e) => setTransferAssetId(e.target.value)}
                      className="w-full bg-white border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded-lg p-2.5 text-xs text-slate-700 font-bold cursor-pointer"
                    >
                      <option value="">-- กรุณาเลือกอุปกรณ์ในเครื่องมือของท่าน --</option>
                      {assets
                        .filter(a => a.branchId === loggedInUser?.branchId && a.status !== 'Pending Transfer')
                        .map(a => (
                          <option key={a.id} value={a.id}>
                            [{a.code}] - {a.name} ({a.category}) - สถานะ: {a.status}
                          </option>
                        ))}
                    </select>
                    {transferAssetId && (() => {
                      const ast = assets.find(a => a.id === transferAssetId);
                      if (!ast) return null;
                      return (
                        <div className="mt-2.5 p-3 bg-emerald-50/55 rounded-lg border border-emerald-100 flex items-center gap-3 text-xs leading-none">
                          <span className="text-[18px]">📱</span>
                          <div>
                            <span className="font-extrabold text-emerald-900 block">{ast.name}</span>
                            <span className="text-[10px] text-emerald-600 block mt-1 font-mono">CODE ID: {ast.code} | CATEGORY: {ast.category}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-705 mb-1.5">📍 เลือกสาขาปลายทาง (Destination Branch)</label>
                    <select
                      value={transferTargetBranchId}
                      onChange={(e) => setTransferTargetBranchId(e.target.value)}
                      className="w-full bg-white border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded-lg p-2.5 text-xs text-slate-705 font-bold cursor-pointer"
                    >
                      <option value="">-- กรุณาเลือกสาขาปลายทาง --</option>
                      {branches
                        .filter(b => b.id !== loggedInUser?.branchId)
                        .map(b => (
                          <option key={b.id} value={b.id}>
                            สาขา{b.name} (รหัส: {b.code})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-705 mb-1.5">📝 เหตุผลและวัตถุประสงค์ความต้องการจัดสรร</label>
                    <textarea
                      rows={3}
                      value={transferReason}
                      onChange={(e) => setTransferReason(e.target.value)}
                      placeholder="ระบุจุดประสงค์ เช่น 'ย้ายสาขาพนักงานประจำเขต หรือทดสอบจัดแสดงสินค้า', 'ปิดย้ายระบบชำรุดทดแทนใหม่'..."
                      className="w-full bg-white border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded-lg p-2.5 text-xs text-slate-800 font-medium leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-705 mb-1.5">📦 เลขพัสดุ / ช่องทางจัดส่งติดตามสินค้า (สำหรับตรวจสอบ)</label>
                      <input
                        type="text"
                        value={transferTrackingNo}
                        onChange={(e) => setTransferTrackingNo(e.target.value)}
                        placeholder="เช่น Thaiload, Kerry, Flash, รหัสตู้ หรือฝากรถตู้ประจำทาง..."
                        className="w-full bg-white border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded-lg p-2.5 text-xs text-slate-800 font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-705 mb-1.5">👤 ผู้ขนส่ง / ฝากชื่อเจ้าหน้าที่นำส่ง (Carrier)</label>
                      <input
                        type="text"
                        value={transferCarrierName}
                        onChange={(e) => setTransferCarrierName(e.target.value)}
                        placeholder="ระบุคนขับรถ, ชื่อพนักงานส่งมอบ หรือ ชื่อขนส่งภายนอก..."
                        className="w-full bg-white border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded-lg p-2.5 text-xs text-slate-800 font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-705 mb-1.5">📸 แนบรูปภาพถ่ายความเรียบร้อย สภาพเครื่องจริงก่อนโอนย้าย *</label>
                    <div className="flex flex-col sm:flex-row gap-4 items-center bg-slate-50 p-4 border border-slate-200 rounded-xl">
                      <label className="w-full sm:w-auto shrink-0">
                        <span className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition cursor-pointer flex items-center justify-center gap-1.5 shadow-3xs">
                          <Upload className="w-4 h-4 text-slate-500" />
                          <span>แนบไฟล์ภาพถ่าย</span>
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setTransferCustomImage(reader.result as string);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                      <p className="text-[10px] text-slate-400 font-normal leading-relaxed">
                        อัปเลือกรูปภาพถ่ายจริงพัสดุหรืออุปกรณ์เพื่อยืนยันริ้วรอยเดิม สภาพตัวเครื่อง ความสมบูรณ์ ณ ต้นทาง (หากไม่แนบรูปใหม่ ระบบจะตรวจอ้างอิงและดึงรูปหลักที่มีอยู่ในทะเบียนมาใส่ให้ทันที)
                      </p>
                    </div>

                    {(transferCustomImage || (transferAssetId && assets.find(a => a.id === transferAssetId)?.imageUrl)) && (
                      <div className="mt-3 relative inline-block border border-slate-200 rounded-xl p-2.5 bg-white shadow-3xs">
                        <span className="block text-[9px] text-slate-450 font-black mb-1.5 uppercase tracking-wide">
                          {transferCustomImage ? '📸 รูปภาพสภาพจริงพึ่งอัปโหลด' : '📋 รูปภาพหลักในสารบบทะเบียน'}
                        </span>
                        <img
                          src={transferCustomImage || assets.find(a => a.id === transferAssetId)?.imageUrl}
                          alt="Before transfer preview"
                          className="max-h-40 rounded-lg object-contain border border-slate-100"
                        />
                        {transferCustomImage && (
                          <button
                            type="button"
                            onClick={() => setTransferCustomImage('')}
                            className="absolute -top-1.5 -right-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-bold leading-none cursor-pointer border-0"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border-0 cursor-pointer"
                    >
                      🚀 ยืนยันคำร้องขอเชื่อมโยงส่งโอนเครื่อง
                    </button>
                  </div>
                </form>
              </div>

              {/* Guidelines sidebar */}
              <div className="bg-slate-900 text-slate-100 rounded-2xl p-6 relative overflow-hidden h-fit">
                <div className="absolute right-0 top-0 w-24 h-24 bg-white/5 rounded-full blur-2xl translate-x-5 -translate-y-5" />
                <span className="text-xl">🛡️</span>
                <h4 className="text-sm font-bold mt-2 text-white">กติกาการเคลื่อนย้ายและระบุสินทรัพย์</h4>
                <p className="text-slate-300 text-xs leading-relaxed font-sans mt-2">
                  ระบบปฏิบัติตามมาตรฐานการควบคุมคลังและการตรวจสอบงบการเงิน สินทรัพย์ห้ามนอกรหัสโยกย้ายด้วยตนเองโดยไร้การตรวจสอบ
                </p>
                <div className="mt-4 border-t border-white/10 pt-4 text-[11px] space-y-3 text-slate-400">
                  <div className="flex gap-2">
                    <span className="text-emerald-400 font-bold shrink-0">Stage 1:</span>
                    <span>ผู้ร้องขอจัดตั้งเรื่องโอนผ่านระบบ จะเปลี่ยนแปลงสัญญาสินทรัพย์เป็นส้ม รอการพิจารณา</span>
                  </div>
                  <div className="flex gap-2 font-semibold text-slate-300">
                    <span className="text-emerald-400 font-bold shrink-0">Stage 2:</span>
                    <span>ผู้ดูแลจากส่วนกลางเข้าตรวจสอบ แผนกที่เหมาะสมและกดเลือกอนุมัติออนไลน์</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-emerald-400 font-bold shrink-0">Stage 3:</span>
                    <span>ของถึงที่หมาย ปลายทางตรวจสอบความเรียบร้อยสภาพจริง และรับของเข้ารหัสสาขาตนเองทันที</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-emerald-400 font-bold shrink-0">Stage 4:</span>
                    <span>ระบบล็อคลายเซ็น ออกใบโอนเป็น PDF ลง Cloud ตรวจสอบตรวจสอบได้ตลอดกาล</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Historical / Queue lookup */
            <div className="bg-white rounded-2xl border border-slate-205 shadow-xs p-5 md:p-7 space-y-5">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">ทะเบียนเอกสารการโอนย้ายเข้า-ออก ทรัพย์สินประจำเขต</h3>
                <p className="text-slate-500 text-xs">รายการแสดงใบขอโอนย้ายที่เชื่อมโยงกับสาขาของคุณ ทั้งส่งออกและรับเข้า</p>
              </div>

              {(() => {
                const isAdmin = loggedInUser?.username === 'admin01' || 
                                loggedInUser?.email?.includes('admin') || 
                                localStorage.getItem('system_user_role') === 'admin';

                const branchTransfers = assetTransfers.filter(t => 
                  isAdmin || 
                  t.sourceBranchId === loggedInUser?.branchId || 
                  t.targetBranchId === loggedInUser?.branchId
                );

                if (branchTransfers.length === 0) {
                  return (
                    <div className="text-center py-10 bg-slate-50 border border-slate-200/50 rounded-xl">
                      <span className="block text-2xl mb-2">🚛</span>
                      <p className="text-slate-500 text-xs font-bold">ไม่มีรายการคำขอโอนย้ายทรัพย์สินใดๆ ในประวัติประจำสาขาขณะนี้</p>
                      <p className="text-slate-400 text-[10px] mt-0.5">คุณสามารถแจ้งส่งคำขอเพื่อโอนย้ายของจำพวกล็อกไอที AC เครื่องเสียง ไปต่างสาขาได้ด้วยเมนูด้านบน</p>
                    </div>
                  );
                }

                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-600 border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          <th className="py-2.5 px-3">เลขที่ใบงาน</th>
                          <th className="py-2.5 px-3">ข้อมูลทรัพย์สิน</th>
                          <th className="py-2.5 px-3">เส้นทางโอนย้าย</th>
                          <th className="py-2.5 px-3">เหตุผลความจำเป็น</th>
                          <th className="py-2.5 px-3">สถานะขั้นตอน</th>
                          <th className="py-2.5 px-3">การดำเนินการ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {branchTransfers.map((t) => {
                          const srcName = branches.find(b => b.id === t.sourceBranchId)?.name || 'สาขาต้นทาง';
                          const tgtName = branches.find(b => b.id === t.targetBranchId)?.name || 'สาขาปลายทาง';
                          const isIncoming = t.targetBranchId === loggedInUser?.branchId;

                          return (
                            <tr key={t.id} className="border-b border-slate-100/70 hover:bg-slate-55 transition">
                              <td className="py-3 px-3">
                                <span className="font-mono font-bold text-slate-900 block">{t.transferNo}</span>
                                <span className="text-[9px] text-slate-400 block mt-0.5">{new Date(t.createdAt).toLocaleDateString('th-TH')}</span>
                              </td>
                              <td className="py-3 px-3 font-sans">
                                <div className="flex items-center gap-2">
                                  {t.beforeTransferImageUrl && (
                                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-50 relative group">
                                      <img
                                        src={t.beforeTransferImageUrl}
                                        alt={t.assetName}
                                        className="w-full h-full object-cover cursor-pointer transition group-hover:scale-110"
                                        onClick={() => setSelectedZoomImage(t.beforeTransferImageUrl || null)}
                                        referrerPolicy="no-referrer"
                                      />
                                    </div>
                                  )}
                                  <div>
                                    <span className="font-black text-slate-800 text-[11px] block">{t.assetName}</span>
                                    <span className="text-[10px] text-slate-400 block font-mono">CODE: {t.assetCode}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-3">
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                                  <span className="text-teal-700 font-bold">{srcName}</span>
                                  <span className="text-slate-400">➡️</span>
                                  <span className="text-emerald-700 font-bold">{tgtName}</span>
                                </div>
                                <span className="text-[9px] text-slate-400 block mt-0.5 font-mono capitalize">
                                  Requester: {t.requesterName}
                                </span>
                                {(t.trackingNo || t.carrierName) && (
                                  <div className="mt-1 p-1.5 bg-slate-50 border border-slate-200/60 rounded-lg text-[9px] text-slate-550 space-y-0.5 max-w-[180px]">
                                    {t.trackingNo && <div className="truncate">📦 เลขพัสดุ: <span className="font-bold font-mono text-indigo-700 select-all">{t.trackingNo}</span></div>}
                                    {t.carrierName && <div className="truncate">👤 ผู้ขนส่ง: <span className="font-bold text-slate-800">{t.carrierName}</span></div>}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3 max-w-xs truncate">
                                <span className="text-slate-700 block text-[11px]">{t.reason}</span>
                              </td>
                              <td className="py-3 px-3">
                                {t.status === 'Pending Approval' && (
                                  <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-[10px] font-bold block w-fit">
                                    {isIncoming ? '⏳คำเสนอโอนย้ายเข้า (รอท่านรับทราบ)' : '⏳รอปลายทางรับทราบ (Stage 2)'}
                                  </span>
                                )}
                                {t.status === 'Approved' && (
                                  <div className="space-y-1">
                                    <span className="px-2 py-0.5 bg-sky-50 text-sky-700 border border-sky-200 rounded-full text-[10px] font-bold block w-fit animate-pulse font-sans">
                                      🚚 ระหว่างจัดส่ง (Stage 3)
                                    </span>
                                    {!isIncoming && (
                                      <span className="text-[10px] text-emerald-600 font-extrabold flex items-center gap-1 font-sans">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
                                        ปลายทางรับทราบการโอนย้ายแล้ว
                                      </span>
                                    )}
                                  </div>
                                )}
                                {t.status === 'Completed' && (
                                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-250 rounded-full text-[10px] font-bold inline-flex items-center gap-0.5 w-fit font-sans">
                                    ✓ ถึงผู้รับแล้ว
                                  </span>
                                )}
                                {t.status === 'Rejected' && (
                                  <span className="px-2 py-0.5 bg-rose-50 text-rose-750 border border-rose-250 rounded-full text-[10px] font-bold block w-fit font-sans">
                                    ✕ คัดค้าน/ส่งคืนคำร้อง
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3">
                                {/* Wait state: Requires manager approval first, display warning banner for both source and destination */}
                                {t.status === 'Pending Approval' && t.managerApproval !== 'Approved' && (
                                  <div className="bg-red-50 p-3 rounded-xl border border-red-200 w-64 space-y-1 text-center shadow-3xs">
                                    <div className="flex items-center justify-center gap-1.5 font-extrabold text-red-600 text-xs">
                                      <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-650"></span>
                                      </span>
                                      <span className="font-sans">🔴 รอผู้จัดการเขตอนุมัติ</span>
                                    </div>
                                    <p className="text-[9px] text-slate-500 font-medium font-sans leading-normal">
                                      ใบเสนอโอนย้ายนี้อยู่ระหว่างรอการตรวจสอบและอนุมัติจากผู้จัดการพลาธิการเขต
                                    </p>
                                  </div>
                                )}

                                {/* Stage 2: Target branch acknowledges receipt of proposed transfer - visible ONLY after manager approval */}
                                {t.status === 'Pending Approval' && t.managerApproval === 'Approved' && isIncoming && (
                                  <div className="bg-amber-50/50 p-2.5 rounded-xl border border-amber-200 w-64 space-y-2">
                                    <p className="text-[10px] text-amber-850 font-bold leading-tight">
                                      🔔 เสนอโอนย้ายทรัพย์สินเข้ามาที่สาขาของท่าน
                                    </p>
                                    <button
                                      onClick={() => {
                                        const updated: AssetTransfer = {
                                          ...t,
                                          status: 'Approved',
                                          approvedBy: loggedInUser?.username || loggedInUser?.email || `ผู้จัดการสาขา ${tgtName}`,
                                          approvedAt: new Date().toISOString()
                                        };
                                        if (onUpdateTransfer) {
                                          onUpdateTransfer(updated);
                                          alert(`🌱 รับทราบเรื่องเรียบร้อย!\n\nสถานะปรับเปลี่ยนเป็น 'ระหว่างจัดส่ง (Stage 3)' เมื่อพัสดุและตัวทรัพย์สินถูกจัดส่งมาถึงจริง กรุณากดปุ่มถ่ายภาพแนบสภาพตัวเครื่องที่มาถึงเพื่อตรวจรับเข้าบัญชีสาขาครับ`);
                                        }
                                      }}
                                      className="w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-extrabold rounded-lg border-0 cursor-pointer shadow-3xs transition active:scale-95 flex items-center justify-center gap-1.5"
                                    >
                                      📋 กดรับทราบข้อเสนอโอนย้าย
                                    </button>
                                  </div>
                                )}

                                {/* Stage 3: Target branch uploads a photo of arrived device and accepts */}
                                {t.status === 'Approved' && isIncoming && (
                                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 w-64 space-y-2 shadow-2xs">
                                    <div className="flex items-center gap-1">
                                      <span className="text-xs">🚚</span>
                                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider block font-sans">ตรวจสอบสภาพจริงเพื่อนำเข้าคลัง:</span>
                                    </div>

                                    {/* Received photo state upload */}
                                    <div className="space-y-1">
                                      <label className="block text-[8px] font-extrabold text-slate-500 uppercase">1. ถ่ายภาพหรือแนบรูปสภาพเครื่องจริงที่มาถึง *</label>
                                      <div className="flex items-center gap-1.5">
                                        <label className="shrink-0 bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded text-[9px] font-bold text-slate-705 cursor-pointer transition">
                                          <span>เลือกภาพถ่าย</span>
                                          <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              if (file) {
                                                const reader = new FileReader();
                                                reader.onloadend = () => {
                                                  setReceivedImages(prev => ({ ...prev, [t.id]: reader.result as string }));
                                                };
                                                reader.readAsDataURL(file);
                                              }
                                            }}
                                            className="hidden"
                                          />
                                        </label>
                                        <span className="text-[9px] text-slate-400 truncate max-w-[120px]">
                                          {receivedImages[t.id] ? '✓ ดึงรูปภาพสำเร็จ' : 'ยังไม่ได้ระบุรูปภาพ'}
                                        </span>
                                      </div>

                                      {receivedImages[t.id] && (
                                        <div className="mt-1 relative inline-block">
                                          <img
                                            src={receivedImages[t.id]}
                                            alt="Arrived condition check"
                                            className="max-h-20 rounded border border-slate-200 object-contain bg-white"
                                          />
                                          <button
                                            type="button"
                                            onClick={() => setReceivedImages(prev => {
                                              const copy = { ...prev };
                                              delete copy[t.id];
                                              return copy;
                                            })}
                                            className="absolute -top-1 -right-1 bg-red-600 hover:bg-red-700 text-white rounded-full w-4 h-4 flex items-center justify-center text-[9px] leading-none cursor-pointer border-0"
                                          >
                                            ×
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                    
                                    <div className="space-y-1 mt-1">
                                      <label className="block text-[8px] font-extrabold text-slate-500 uppercase">2. สภาพประเมินปลายทาง</label>
                                      <select
                                        id={`rating_${t.id}`}
                                        className="bg-white border border-slate-200 rounded p-1 text-[10px] text-slate-705 font-bold focus:outline-none cursor-pointer w-full"
                                      >
                                        <option value="Excellent">ดีเยี่ยม (Excellent)</option>
                                        <option value="Good">สภาพใช้งานได้ดี (Good)</option>
                                        <option value="Fair">พอใช้ (Fair)</option>
                                        <option value="Poor">ชำรุด/ต้องนำซ่อม (Poor)</option>
                                      </select>
                                    </div>

                                    <div className="space-y-1">
                                      <label className="block text-[8px] font-extrabold text-slate-500 uppercase">3. เติมบันทึกรายละเอียดปลายทาง</label>
                                      <input
                                        id={`note_${t.id}`}
                                        type="text"
                                        placeholder="ตัวอย่างเช่น 'ตรวจสภาพจริงแล้วปัดฝุ่นใช้งานได้ดี'..."
                                        className="w-full bg-white border border-slate-200 rounded p-1 text-[10px] focus:outline-none text-slate-705 font-medium"
                                      />
                                    </div>

                                    <button
                                      onClick={() => {
                                        if (!receivedImages[t.id]) {
                                          alert('⚠️ กรุณากดปุ่มถ่ายภาพหรือเลือกไฟล์รูปภาพเพื่อแนบประเมิน "สภาพตัวเครื่องกลหลังส่งมาถึง" ก่อนรับมอบเข้าระบบครับ!');
                                          return;
                                        }

                                        const ratingEl = document.getElementById(`rating_${t.id}`) as HTMLSelectElement;
                                        const noteEl = document.getElementById(`note_${t.id}`) as HTMLInputElement;

                                        const updated: AssetTransfer = {
                                          ...t,
                                          status: 'Completed',
                                          receivedBy: loggedInUser?.username || loggedInUser?.email || `ผู้รับปลายทางสาขา ${tgtName}`,
                                          receivedAt: new Date().toISOString(),
                                          conditionRating: (ratingEl?.value || 'Good') as any,
                                          receiverNote: noteEl?.value || 'ได้รับสภาพพัสดุเรียบร้อยดี พร้อมดำเนินใช้งานต่อ',
                                          afterTransferImageUrl: receivedImages[t.id]
                                        };

                                        if (onUpdateTransfer) {
                                          onUpdateTransfer(updated);
                                          // Custom user confirm / receipt popup as requested
                                          alert(`🎉 ยืนยันการรับเข้าทรัพย์สินเรียบร้อย!\n\n- รหัสทรัพย์สิน: ${t.assetCode}\n- ชื่อสินทรัพย์: ${t.assetName}\n\nระบบโอนล้างข้อมูลที่อยู่จัดสังกัด ให้ย้ายเข้าสู่คลังอย่างเป็นทางการของ "${tgtName}" เรียบร้อยแล้ว สภาพเครื่องและรูปถ่ายสภาพจริง ณ ปลายทาง ได้ถูกบันทึกลงสารบัญระบบพลาธิการเรียบร้อยแล้วครับ!`);
                                        }
                                      }}
                                      className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-extrabold rounded-lg border-0 cursor-pointer shadow-3xs transition hover:scale-102 active:scale-95"
                                    >
                                      ✓ ยืนยันรับทรัพย์เข้าสาขา
                                    </button>
                                  </div>
                                )}

                                {/* Outgoing Stage 2 feedback */}
                                {t.status === 'Pending Approval' && t.managerApproval === 'Approved' && !isIncoming && (
                                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-400 font-sans text-[10px] italic">
                                    ⏳ รอสาขาปลายทาง ({tgtName}) ตรวจทานเพื่อกด "รับทราบเรื่อง"
                                  </div>
                                )}

                                {/* Outgoing Stage 3 feedback */}
                                {t.status === 'Approved' && !isIncoming && (
                                  <div className="bg-emerald-50/50 border border-emerald-200 rounded-lg p-2.5 text-slate-700 font-sans text-[10.5px] space-y-1 shadow-3xs">
                                    <div className="flex items-center gap-1.5 font-bold text-emerald-700">
                                      <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                                      </span>
                                      <span>🟢 ปลายทางรับทราบการโอนย้ายแล้ว</span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                                      🚚 สินค้าอยู่ระหว่างการขนส่ง/ส่งออก คอยสาขาปลายทาง ({tgtName}) ตรวจสอบสภาพจริงเพื่อกด "รับเครื่องเข้าคลัง" และปิดใบโอนย้าย
                                    </p>
                                  </div>
                                )}

                                {/* Stage 4 view: Digital Archive Invoice PDF simulation */}
                                {t.status === 'Completed' && (
                                  <button
                                    onClick={() => setSelectedPdfTransfer(t)}
                                    className="p-1 px-2.5 bg-slate-900 text-white hover:bg-slate-800 border border-slate-700 hover:border-slate-500 rounded text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer font-sans"
                                  >
                                    🖨️ ใบส่งมอบ (Simulated PDF)
                                  </button>
                                )}

                                {/* Admin Center override actions in list for testability */}
                                {t.status === 'Pending Approval' && (localStorage.getItem('system_user_role') === 'admin') && (
                                  <div className="flex gap-1 mt-1.5 pt-1.5 border-t border-slate-100">
                                    <button
                                      onClick={() => {
                                        const updated: AssetTransfer = {
                                          ...t,
                                          status: 'Approved',
                                          approvedBy: loggedInUser?.username || loggedInUser?.email || 'Admin Bypass',
                                          approvedAt: new Date().toISOString()
                                        };
                                        if (onUpdateTransfer) {
                                          onUpdateTransfer(updated);
                                          alert('แอดมินอนุมัติ bypass ให้ไปที่สาขาปลายทางจัดส่งเรียบร้อย!');
                                        }
                                      }}
                                      className="p-1 px-2 bg-indigo-650 text-white rounded text-[9px] hover:bg-indigo-700 font-bold border-0 cursor-pointer"
                                      title="Admin Bypass"
                                    >
                                      ✓ อนุมัติแทนปลายทาง (Bypass)
                                    </button>
                                  </div>
                                )}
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
          )}
        </div>
      ) : activeSubTab === 'writeoff' ? (
        /* 🗑️ SYSTEM DIGITAL ASSET WRITE-OFF SYSTEM (BRANCH PORTAL SECTION) */
        <div className="space-y-6 animate-fadeIn">
          {/* Header Card */}
          <div className="bg-gradient-to-r from-rose-950 to-slate-900 text-white rounded-2xl p-6 md:p-8 border border-rose-900 shadow-lg relative overflow-hidden">
            <div className="absolute right-0 top-0 w-64 h-64 bg-rose-500/10 rounded-full blur-3xl translate-x-12 -translate-y-12" />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              <div className="space-y-2 max-w-2xl font-sans">
                <span className="bg-rose-500/20 border border-rose-500/30 text-rose-300 font-extrabold px-3 py-1 rounded-full text-[10px] tracking-wider uppercase">
                  🗑️ Asset Decommissioning & Write-off
                </span>
                <h2 className="text-xl md:text-2xl font-black tracking-tight">ระบบจำหน่ายและส่งเรื่องตัดจำหน่ายทรัพย์สิน (Asset Write-off Request)</h2>
                <p className="text-rose-100/80 text-xs leading-relaxed font-sans font-medium">
                  พนักงานสาขาสามารถยื่นแบบฟอร์มเพื่อเสนอตัดจำหน่ายทรัพย์สินชำรุดเสียหายเชิงพลาธิการอย่างถาวร 
                  ส่งรายงานคำร้องตรงเข้ากล่องแดชบอร์ดผู้จัดการสาขายูนิไลฟ์ (BM01) เพื่อตรวจสอบความถูกต้องและอนุมัติการลดยอดบัญชี
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left side: Submission Form */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (!writeOffAssetId) {
                  alert('กรุณาเลือกอุปกรณ์/ทรัพย์สินที่ต้องการตัดจำหน่ายก่อนครับ');
                  return;
                }
                if (!writeOffReason.trim()) {
                  alert('กรุณากรอกสาเหตุการชำรุดเพื่อเสนอขออนุมัติด้วยครับ');
                  return;
                }
                if (!writeOffRequesterName.trim()) {
                  alert('กรุณากรอกชื่อพนักงานผู้ส่งคำเสนอด้วยครับ');
                  return;
                }

                const targetAsset = assets.find(a => a.id === writeOffAssetId);
                if (!targetAsset) return;

                const year = new Date().getFullYear();
                const prefix = `WOF-${year}-`;
                const yearWriteOffs = writeOffs.filter(w => w.writeOffNo.startsWith(prefix));
                const nextNum = yearWriteOffs.length + 1;
                const newNo = `${prefix}${String(nextNum).padStart(4, '0')}`;

                const newWriteOff: AssetWriteOff = {
                  id: crypto.randomUUID(),
                  writeOffNo: newNo,
                  assetId: targetAsset.id,
                  assetCode: targetAsset.code,
                  assetName: targetAsset.name,
                  category: targetAsset.category,
                  branchId: loggedInUser?.branchId || '',
                  reason: writeOffReason,
                  status: 'Pending Approval',
                  requesterName: writeOffRequesterName,
                  imageUrl: writeOffImageUrl || targetAsset.imageUrl,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString()
                };

                if (onAddWriteOff) {
                  onAddWriteOff(newWriteOff);
                  setWriteOffSuccessNo(newNo);
                  // Clear form
                  setWriteOffAssetId('');
                  setWriteOffReason('');
                  setWriteOffRequesterName('');
                  setWriteOffImageUrl('');
                }
              }}
              className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs lg:col-span-5 space-y-4 font-sans border-t-2 border-t-rose-600"
            >
              <h3 className="text-xs font-black text-slate-850 uppercase tracking-wider border-b border-slate-100 pb-2.5 flex items-center gap-1.5 select-none">
                <Trash2 className="w-5 h-5 text-rose-600 shrink-0" />
                <span>ยื่นแบบคำขอจำหน่ายครุภัณฑ์สาขา</span>
              </h3>

              {writeOffSuccessNo && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-250 rounded-xl text-emerald-900 text-xs font-bold leading-normal">
                  🎉 ยื่นคำขอโอนล้างจำหน่ายสำเร็จ! เลขคำร้อง: <b>{writeOffSuccessNo}</b> จะจัดเก็บในสารบัญและแจ้งเตือนผู้จัดการสาขาหลัก (BM01) ทันที
                </div>
              )}

              {/* Asset selection drop-down list */}
              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1.5">🎯 เลือกทรัพย์สินภายในสาขา (ดึงข้อมูลอัตโนมัติ)</label>
                <select
                  value={writeOffAssetId}
                  onChange={(e) => {
                    setWriteOffAssetId(e.target.value);
                    const selected = assets.find(a => a.id === e.target.value);
                    if (selected && selected.imageUrl) {
                      setWriteOffImageUrl(selected.imageUrl);
                    }
                  }}
                  className="w-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 p-2.5 rounded-xl cursor-pointer focus:outline-none focus:border-rose-500"
                >
                  <option value="">-- เลือกรหัสทรัพย์สินของสาขาท่าน --</option>
                  {assets
                    .filter(a => a.branchId === loggedInUser?.branchId && a.status !== 'Inactive')
                    .map(a => (
                      <option key={a.id} value={a.id}>
                        [ {a.code} ] : {a.name} ({a.category})
                      </option>
                    ))
                  }
                </select>
              </div>

              {/* Input Requester's name */}
              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1.5">👤 ชื่ออันดับพนักงานผู้ทำรายงานคลัง</label>
                <input
                  type="text"
                  required
                  value={writeOffRequesterName}
                  onChange={(e) => setWriteOffRequesterName(e.target.value)}
                  placeholder="ตัวอย่าง: นายวันชัย เจริญรุ่งพงษ์ (หัวหน้าสาขา)"
                  className="w-full bg-slate-50 border border-slate-200 text-xs text-slate-800 p-2.5 rounded-xl focus:outline-none focus:border-rose-500 font-semibold"
                />
              </div>

              {/* Detailed reason for write off */}
              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1.5">📝 บันทึกสภาพความพังเสียหายเชิงประจักษ์</label>
                <textarea
                  required
                  value={writeOffReason}
                  onChange={(e) => setWriteOffReason(e.target.value)}
                  placeholder="ระบุสาเหตุอย่างละเอียด เช่น 'ถังทำน้ำเย็นกระแสไฟฟ้าช็อตรั่วซึม แผ่นพลาสติกฉีกขาดทั้งตู้ ซ่อมไม่คุ้มค่าในการใช้งาน', 'จอเซิร์ฟเวอร์แตกเสียหายถาวรจากการเคลื่อนย้ายส่งของ'..."
                  className="w-full min-h-[90px] bg-slate-50 border border-slate-200 text-xs text-slate-800 p-2.5 rounded-xl focus:outline-none focus:border-rose-500 font-medium"
                />
              </div>

              {/* Photo Upload preset option */}
              <div className="space-y-2">
                <label className="block text-[11px] font-extrabold text-slate-700">📸 ภาพถ่ายหลักฐานความชำรุดเสียหาย</label>
                <input
                  type="text"
                  value={writeOffImageUrl}
                  onChange={(e) => setWriteOffImageUrl(e.target.value)}
                  placeholder="ลิ้งก์ URL รูปภาพ (หรือเลือกรูปจำลองด้านล่าง)"
                  className="w-full bg-slate-50 border border-slate-200 text-xs text-slate-800 p-2 rounded-lg font-medium"
                />
                {writeOffImageUrl && (
                  <div className="relative rounded-xl border border-dashed border-rose-220 overflow-hidden max-h-24 bg-slate-50">
                    <img 
                      src={writeOffImageUrl} 
                      alt="Write-off target" 
                      className="w-full h-24 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
                <div className="grid grid-cols-5 gap-1.5 border-t border-slate-100 pt-2 select-none">
                  {SAMPLE_REPAIR_PHOTOS.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setWriteOffImageUrl(p.url)}
                      className="h-8 rounded overflow-hidden opacity-80 hover:opacity-100 border border-slate-200 cursor-pointer"
                    >
                      <img src={p.url} className="w-full h-full object-cover" referrerpolicy="no-referrer" />
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold rounded-xl border-0 cursor-pointer shadow-3xs"
              >
                📥 ยื่นความเห็นขอตัดจำหน่ายทรัพย์สิน
              </button>
            </form>

            {/* Right side: History List */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs lg:col-span-7 space-y-4 font-sans">
              <div>
                <h3 className="text-xs font-black text-slate-850 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2.5">
                  <FileText className="w-5 h-5 text-indigo-650 shrink-0" />
                  <span>สมุดแบบคำขอตัดจำหน่ายของสาขา</span>
                </h3>
                <p className="text-[10px] text-slate-400 mt-1">ประวัติเรื่องและสถานภาพลายเซ็นพิจารณาถอนทรัพย์สิน</p>
              </div>

              {writeOffs.filter(w => w.branchId === loggedInUser?.branchId).length === 0 ? (
                <div className="text-center py-20 text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                  <p className="font-bold text-xs text-slate-500">ยังไม่เคยมีเอกสารยื่นขอล้างบัญชีหรือครุภัณฑ์ใดๆ ในเขตสาขานี้</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                  {writeOffs
                    .filter(w => w.branchId === loggedInUser?.branchId)
                    .map(w => (
                      <div 
                        key={w.id} 
                        className={`p-4 rounded-xl border ${
                          w.status === 'Approved' ? 'border-rose-200 bg-rose-50/5' :
                          w.status === 'Rejected' ? 'border-slate-300 bg-slate-50/10' :
                          'border-amber-200 bg-amber-50/10'
                        } space-y-2`}
                      >
                        <div className="flex justify-between items-center bg-white/50 border-b border-dashed pb-2">
                          <span className="font-mono text-xs font-black text-slate-800">{w.writeOffNo}</span>
                          <span className={`px-2.5 py-0.5 text-[9px] font-extrabold rounded ${
                            w.status === 'Pending Approval' ? 'bg-amber-100 text-amber-800' :
                            w.status === 'Approved' ? 'bg-rose-100 text-rose-800' :
                            'bg-slate-100 text-slate-600'
                          }`}>
                            {w.status === 'Pending Approval' ? '⏳ รอผู้จัดการตรวจสอบ' :
                             w.status === 'Approved' ? '✕ ได้สั่งจำหน่ายสมบูรณ์' :
                             '✕ ส่งคำแนะนำแก้คืน'
                            }
                          </span>
                        </div>

                        <div className="text-xs space-y-1.5">
                          <p className="font-bold text-slate-800">เครื่องครุภัณฑ์: <span className="font-extrabold text-slate-900">{w.assetName} (รหัส: {w.assetCode})</span></p>
                          <p className="text-[11px] leading-relaxed text-slate-600 font-semibold">เหตุผล: <span className="italic text-slate-800">"{w.reason}"</span></p>
                          
                          {w.managerNotes && (
                            <div className="bg-rose-50 p-2 border border-rose-100 rounded text-[9.5px] text-rose-700 font-extrabold my-2 leading-relaxed">
                              📝 <b>ความเห็นผู้ตรวจสอบคำร้อง:</b> <span className="italic text-rose-900">"{w.managerNotes}"</span>
                            </div>
                          )}

                          <div className="text-[9px] text-slate-400 font-bold flex justify-between items-center pt-1 border-t border-dashed mt-2">
                            <span>📅 ส่งเรื่องเมื่อ: {new Date(w.createdAt).toLocaleDateString('th-TH')}</span>
                            {w.approvedBy && (
                              <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 font-extrabold">อนุมัติโดย: {w.approvedBy}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  }
                </div>
              )}
            </div>

          </div>
        </div>
      ) : null}

      {/* 📥 STAGE 4: AUTOGENERATED PDF OFFICIAL DOCUMENT VIEW */}
      {selectedPdfTransfer && (() => {
        const srcName = branches.find(b => b.id === selectedPdfTransfer.sourceBranchId)?.name || 'สาขาต้นทาง';
        const tgtName = branches.find(b => b.id === selectedPdfTransfer.targetBranchId)?.name || 'สาขาปลายทาง';
        const docDate = new Date(selectedPdfTransfer.createdAt).toLocaleDateString('th-TH', { 
          day: 'numeric', month: 'long', year: 'numeric' 
        });

        return (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl border border-slate-300 max-w-2xl w-full p-5 md:p-7 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
              {/* Modal close header */}
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-6 font-sans">
                <div>
                  <h4 className="text-sm font-black text-slate-850">📄 ใบโอนย้ายทรัพย์สินดิจิทัลสำเร็จ - จัดเก็บใน Cloud Storage เรียบร้อย</h4>
                  <p className="text-[9px] text-slate-400 mt-0.5">Hash SHA-255 SHA-256: static.unilife.co.th/vault/{selectedPdfTransfer.transferNo}.pdf</p>
                </div>
                <button 
                  onClick={() => setSelectedPdfTransfer(null)}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer text-sm font-black border-0 bg-transparent"
                >
                  ✕
                </button>
              </div>

              {/* PDF printable simulated canvas */}
              <div id="pdf_printable_area" className="bg-white border-2 border-double border-slate-800 p-6 font-sans text-slate-950 max-h-[50vh] overflow-y-auto print:max-h-none print:border-none shadow-inner select-all relative">
                {/* Watermark sign */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[40px] font-black text-emerald-600/10 -rotate-12 select-none border-4 border-emerald-600/10 p-4 rounded-xl uppercase">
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
                      <p className="text-[9px] text-slate-505 font-medium">สำนักงานใหญ่: อาคารยูนิไลฟ์ กรุงเทพฯ | Email: asset-audit@unilife.co.th</p>
                      <p className="text-[10px] text-slate-850 font-bold uppercase underline">ใบคำสั่งโอนย้ายทรัพย์สินและอุปกรณ์ (Asset Transfer Note)</p>
                    </div>
                  </div>
                  <div className="text-right space-y-0.5 leading-none">
                    <p className="text-[9px] font-bold text-slate-400">เลขที่เอกสาร / Doc No:</p>
                    <p className="text-xs font-black text-indigo-750 font-mono bg-slate-50 px-1 border border-slate-200 rounded">{selectedPdfTransfer.transferNo}</p>
                    <p className="text-[9px] text-slate-505 font-medium pt-1">วันที่ผ่านรายวัน: {docDate}</p>
                  </div>
                </div>

                {/* Subtitle source and destinations */}
                <div className="grid grid-cols-2 gap-4 mt-4 border-b border-slate-800 pb-4 text-[9px] leading-relaxed">
                  <div>
                    <h5 className="font-bold uppercase text-slate-400">หน่วยต้นสังกัดผู้มอบหมาย / ORIGIN BRANCH</h5>
                    <p className="font-extrabold text-slate-900">พิกัดสาขา: <span className="underline">สาขา{srcName}</span></p>
                    <p className="font-medium text-slate-650">ลงชื่อผู้เปิดคำร้อง: {selectedPdfTransfer.requesterName}</p>
                    <p className="font-medium text-slate-500">วันทำเรื่องจัดส่ง: {new Date(selectedPdfTransfer.createdAt).toLocaleDateString('th-TH')}</p>
                  </div>
                  <div>
                    <h5 className="font-bold uppercase text-slate-400">หน่วยต้นสังกัดผู้รับมอบ / DESTINATION BRANCH</h5>
                    <p className="font-extrabold text-slate-900">พิกัดสาขา: <span className="underline">สาขา{tgtName}</span></p>
                    <p className="font-medium text-slate-650">ลงชื่อผู้ยืนยันรับเข้า: {selectedPdfTransfer.receivedBy || '-'}</p>
                    <p className="font-medium text-slate-505">วันเซ็นเสร็จสมบูรณ์: {selectedPdfTransfer.receivedAt ? new Date(selectedPdfTransfer.receivedAt).toLocaleDateString('th-TH') : '-'}</p>
                  </div>
                </div>

                {/* Content grid table */}
                <div className="mt-4">
                  <div className="border border-slate-800">
                    <div className="grid grid-cols-12 bg-slate-50 font-bold text-[8px] uppercase text-slate-700 border-b border-slate-800">
                      <div className="col-span-1 py-1 px-1.5 border-r border-slate-800">ลำดับ</div>
                      <div className="col-span-3 py-1 px-1.5 border-r border-slate-805 col-span-3">รหัสทรัพย์สิน</div>
                      <div className="col-span-4 py-1 px-1.5 border-r border-slate-850">ชื่อทรัพย์สิน / รายละเอียดเชิงกล</div>
                      <div className="col-span-2 py-1 px-1.5 border-r border-slate-805">หมวดหมู่</div>
                      <div className="col-span-2 py-1 px-1.5">สภาพหลังรับมอบ</div>
                    </div>
                    <div className="grid grid-cols-12 text-[9px] text-slate-900 font-medium">
                      <div className="col-span-1 py-1.5 px-1.5 border-r border-slate-800 font-mono flex items-center justify-center">1</div>
                      <div className="col-span-3 py-1.5 px-1.5 border-r border-slate-800 font-mono font-bold text-slate-805 flex items-center">{selectedPdfTransfer.assetCode}</div>
                      <div className="col-span-4 py-1.5 px-1.5 border-r border-slate-800 text-slate-950 font-black flex items-center gap-2">
                        {selectedPdfTransfer.beforeTransferImageUrl && (
                          <img
                            src={selectedPdfTransfer.beforeTransferImageUrl}
                            alt="Preview"
                            className="w-8 h-8 rounded border border-slate-200 object-cover shrink-0 print:w-12 print:h-12"
                            referrerPolicy="no-referrer"
                          />
                        )}
                        <span>{selectedPdfTransfer.assetName}</span>
                      </div>
                      <div className="col-span-2 py-1.5 px-1.5 border-r border-slate-800 flex items-center">{selectedPdfTransfer.category}</div>
                      <div className="col-span-2 py-1.5 px-1.5 font-bold text-emerald-700 flex items-center">{selectedPdfTransfer.conditionRating || 'Good'}</div>
                    </div>
                  </div>
                </div>

                {/* Purpose text box */}
                <div className="mt-4 p-3 border border-slate-400 rounded bg-slate-50 text-[9px] leading-relaxed">
                  <p className="font-bold underline text-slate-800">วัตถุประสงค์ / หมายเหตุการเคลื่อนย้ายและมอบหมายงาน:</p>
                  <p className="text-slate-700 font-medium mt-1">{selectedPdfTransfer.reason}</p>
                  {(selectedPdfTransfer.trackingNo || selectedPdfTransfer.carrierName) && (
                    <div className="mt-2 text-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-dashed border-slate-300">
                      {selectedPdfTransfer.trackingNo && (
                        <div>
                          <strong>📦 เลขพัสดุ / รหัสติดตาม:</strong> <span className="font-mono bg-white px-1 border border-slate-300 rounded font-bold">{selectedPdfTransfer.trackingNo}</span>
                        </div>
                      )}
                      {selectedPdfTransfer.carrierName && (
                        <div>
                          <strong>👤 ขนถ่ายจัดส่งโดย:</strong> <span className="underline font-bold text-slate-850">{selectedPdfTransfer.carrierName}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {selectedPdfTransfer.receiverNote && (
                    <p className="text-slate-600 font-normal italic mt-2.5 pt-2 border-t border-slate-205">
                      📌 หมายเหตุเจ้าหน้าที่ฝั่งปลายทาง: "{selectedPdfTransfer.receiverNote}"
                    </p>
                  )}
                </div>

                {/* Visual Sighted Evidence (Before & After comparison photos) */}
                <div className="mt-4 border border-slate-400 p-2 rounded bg-slate-50">
                  <p className="font-bold underline text-slate-800 text-[8px] mb-2 uppercase tracking-wide">📷 หลักฐานภาพถ่ายเปรียบเทียบสภาพสิ่งของโอนย้าย (Sender vs Receiver Sighted Quality Check)</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center bg-white p-1.5 border border-slate-200 rounded">
                      <span className="block text-[8px] text-slate-500 font-extrabold mb-1 uppercase">📸 1. สภาพต้นทาง (ก่อนจัดส่ง)</span>
                      {selectedPdfTransfer.beforeTransferImageUrl ? (
                        <img
                          src={selectedPdfTransfer.beforeTransferImageUrl}
                          alt="Before departure"
                          className="max-h-24 rounded object-contain mx-auto border border-slate-200 bg-slate-50 print:max-h-24"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="text-[8px] text-slate-400 italic block py-4 bg-slate-50 rounded">ไม่มีภาพถ่ายในระบบ</span>
                      )}
                    </div>
                    <div className="text-center bg-white p-1.5 border border-slate-200 rounded">
                      <span className="block text-[8px] text-slate-500 font-extrabold mb-1 uppercase">📸 2. สภาพปลายทาง (หลังจัดส่งถึง)</span>
                      {selectedPdfTransfer.afterTransferImageUrl ? (
                        <img
                          src={selectedPdfTransfer.afterTransferImageUrl}
                          alt="After arrival"
                          className="max-h-24 rounded object-contain mx-auto border border-slate-200 bg-slate-50 print:max-h-24"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="text-[8px] text-slate-400 italic block py-4 bg-slate-50 rounded">รอเจ้าหน้าที่ปลายทางป้อนภาพ</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Verified cloud footer signature blocks */}
                <div className="grid grid-cols-4 gap-2 mt-4 text-center text-[8px] font-bold text-slate-800 leading-normal">
                  <div className="p-2 border border-slate-400 rounded bg-slate-50 flex flex-col justify-center items-center">
                    <span className="block text-slate-400 text-[8px] uppercase tracking-wider">ต้นสังกัดส่งมอบ (Sender)</span>
                    <span className="block font-black text-slate-850 font-mono mt-2 text-[10px] underline">✓ {selectedPdfTransfer.requesterName}</span>
                    <span className="block text-[9px] font-extrabold text-slate-900 font-mono mt-2">
                      📅 {new Date(selectedPdfTransfer.createdAt).toLocaleDateString('th-TH')}
                    </span>
                  </div>
                  <div className="p-2 border border-slate-400 rounded bg-slate-50 flex flex-col justify-center items-center">
                    <span className="block text-slate-400 text-[8px] uppercase tracking-wider">ผู้อนุมัติ (ผู้จัดการสาขาต้นทาง)</span>
                    <span className="block font-black text-rose-800 font-mono mt-2 text-[10px] underline">✓ {selectedPdfTransfer.managerApprovedBy || 'BM01'}</span>
                    <span className="block text-[9px] font-extrabold text-slate-900 font-mono mt-2">
                      {selectedPdfTransfer.managerApprovedAt ? (
                        `📅 ${new Date(selectedPdfTransfer.managerApprovedAt).toLocaleDateString('th-TH')}`
                      ) : (
                        '— รอยืนยันอนุมัติ —'
                      )}
                    </span>
                  </div>
                  <div className="p-2 border border-slate-400 rounded bg-slate-50 flex flex-col justify-center items-center">
                    <span className="block text-slate-400 text-[8px] uppercase tracking-wider">สาขาปลายอนุมัติคำร้อง (HQ Approver)</span>
                    <span className="block font-black text-indigo-800 font-mono mt-2 text-[10px] underline">✓ {selectedPdfTransfer.approvedBy || 'ADMIN_CENTER'}</span>
                    <span className="block text-[9px] font-extrabold text-slate-900 font-mono mt-2">
                      {selectedPdfTransfer.approvedAt ? (
                        `📅 ${new Date(selectedPdfTransfer.approvedAt).toLocaleDateString('th-TH')}`
                      ) : (
                        '— รอยืนยันอนุมัติ —'
                      )}
                    </span>
                  </div>
                  <div className="p-2 border border-slate-400 rounded bg-slate-50 flex flex-col justify-center items-center">
                    <span className="block text-slate-400 text-[8px] uppercase tracking-wider">สาขาปลายผู้รับของ (Receiver)</span>
                    <span className="block font-black text-slate-850 font-mono mt-2 text-[10px] underline">✓ {selectedPdfTransfer.receivedBy || 'PENDING'}</span>
                    <span className="block text-[9px] font-extrabold text-slate-900 font-mono mt-2">
                      {selectedPdfTransfer.receivedAt ? (
                        `📅 ${new Date(selectedPdfTransfer.receivedAt).toLocaleDateString('th-TH')}`
                      ) : (
                        '— รอตรวจรับเข้าคลัง —'
                      )}
                    </span>
                  </div>
                </div>

                {/* Cloud storage digital footer */}
                <div className="mt-5 border-t border-slate-300 pt-3 text-[8px] text-slate-400 font-mono flex items-center justify-between">
                  <span>SYSTEM UNIQUE UID: {selectedPdfTransfer.id}</span>
                  <span>CLOUD LEDGER BLOB ADAPTER V1 (SECURED BY UNILIFE TRUST CERTIFIED)</span>
                </div>
              </div>

              {/* PDF Actions */}
              <div className="mt-5 flex justify-between items-center font-sans text-xs">
                <span className="text-slate-500 font-semibold flex items-center gap-1 leading-none">
                  ✓ เอกสารถูกต้องตามพิกัดสรรพากร (Audit Trail Verified)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const printContent = document.getElementById('pdf_printable_area')?.innerHTML;
                      if (printContent) {
                        try {
                          const w = window.open();
                          if (w) {
                            w.document.write(`
                              <!DOCTYPE html>
                              <html>
                                <head>
                                  <title>Print Transfer Note \${selectedPdfTransfer.transferNo}</title>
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
                                    \${printContent}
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
                    🖨️ พิมพ์หรือบันทึก PDF
                  </button>
                  <button
                    onClick={() => setSelectedPdfTransfer(null)}
                    className="p-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg border-0 cursor-pointer text-xs"
                  >
                    ปิดหน้าต่างลอย
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL FOR ATTACHING/EDITING ASSET PHOTO */}
      {imageUploadAsset && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 relative">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-3.5 border-b border-slate-100 mb-4">
              <div>
                <h4 className="text-sm font-extrabold text-[#022c22]">📸 แนบรูปภาพทรัพย์สิน / อุปกรณ์</h4>
                <p className="text-[10px] text-slate-400 mt-0.5">อัปเดตหรือเพิ่มรูปแบบความคมชัดให้สอดคล้องกับรหัสทรัพย์สิน</p>
              </div>
              <button 
                type="button"
                onClick={() => setImageUploadAsset(null)} 
                className="text-slate-400 hover:text-[#e11d48] cursor-pointer text-sm font-bold border-0 bg-transparent"
              >
                ✕
              </button>
            </div>

            {/* Modal Information Alert */}
             <div className="bg-emerald-50 text-emerald-800 p-3 rounded-xl border border-emerald-100 text-xs font-semibold mb-4 leading-relaxed">
                <span className="font-extrabold block mb-0.5">ℹ️ ข้อมูลเครื่องมือ: {imageUploadAsset.name}</span>
                <span className="font-mono text-[10px] bg-white px-1.5 py-0.5 rounded border border-emerald-200">
                   รหัส: {imageUploadAsset.code}
                </span>
                <span className="text-[10px] text-emerald-600 block mt-1">
                   * รูปแนบจะแสดงผลทันทีในการวิเคราะห์ฝั่ง Admin เพื่อประกอบข้อมูลการตัดสินใจดูแลรักษา
                </span>
             </div>

             {/* Image Display & Selection controls */}
             <div className="space-y-4">
                {imageUploadAsset.imageUrl ? (
                  <div className="text-center">
                    <span className="text-[10px] text-slate-400 font-bold block mb-1.5">รูปปัจจุบันที่แนบอยู่:</span>
                    <div className="relative group max-w-xs mx-auto rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                      <img 
                        src={imageUploadAsset.imageUrl} 
                        alt="Current asset" 
                        className="w-full max-h-48 object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-150">
                        <button
                          type="button"
                          onClick={() => {
                            if (onEditAsset) {
                              onEditAsset({ ...imageUploadAsset, imageUrl: '' });
                              setImageUploadAsset({ ...imageUploadAsset, imageUrl: '' });
                            }
                          }}
                          className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-[10px] rounded-lg border-0 cursor-pointer shadow-md"
                        >
                          ลบรูปภาพนี้
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center bg-slate-50/50 hover:bg-slate-50 transition">
                    <div className="flex flex-col items-center">
                      <div className="w-10 h-10 rounded-full bg-slate-150 flex items-center justify-center text-slate-400 mb-2">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                      <span className="text-slate-500 font-bold text-xs">ยังไม่มีภาพประกอบ</span>
                      <span className="text-[10px] text-slate-400 mt-1">อัปโหลดภาพจริงหรือเลือกภาพตัวอย่าง</span>
                    </div>
                  </div>
                )}

                {/* Source upload choices */}
                <div className="space-y-3 pt-1">
                   <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                         อัปโหลดไฟล์ภาพจากเครื่อง / ถ่ายภาพ (Camera)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              const base64data = reader.result as string;
                              if (onEditAsset) {
                                onEditAsset({ ...imageUploadAsset, imageUrl: base64data });
                                setImageUploadAsset({ ...imageUploadAsset, imageUrl: base64data });
                              }
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 file:cursor-pointer"
                      />
                   </div>

                   <div className="border-t border-slate-100 pt-3">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                         หรือ กรอก URL ของรูปภาพโดยตรง
                      </label>
                      <div className="flex gap-2">
                         <input
                           id="asset_url_input"
                           type="text"
                           placeholder="https://images.unsplash.com/..."
                           defaultValue={imageUploadAsset.imageUrl || ''}
                           className="flex-1 bg-white border border-slate-250 rounded-lg py-1.5 px-3 text-xs focus:ring-1 focus:ring-emerald-500 text-slate-800 font-medium font-mono placeholder-slate-400"
                         />
                         <button
                           type="button"
                           onClick={() => {
                             const val = (document.getElementById('asset_url_input') as HTMLInputElement)?.value?.trim();
                             if (val && onEditAsset) {
                               onEditAsset({ ...imageUploadAsset, imageUrl: val });
                               setImageUploadAsset({ ...imageUploadAsset, imageUrl: val });
                             }
                           }}
                           className="px-3 py-1.5 bg-[#10a37f] hover:bg-[#0e8f6f] text-white font-bold text-xs rounded-lg border-0 cursor-pointer transition shrink-0"
                         >
                            ดึงข้อมูล
                         </button>
                      </div>
                   </div>

                   {/* Beautiful presets representing assets */}
                   <div className="border-t border-slate-100 pt-3">
                     <span className="block text-[10px] uppercase font-bold text-slate-400 mb-2">เลือกใช้ภาพตัวอย่างอุปกรณ์สว่างใส</span>
                     <div className="grid grid-cols-5 gap-2">
                        {SAMPLE_REPAIR_PHOTOS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              if (onEditAsset) {
                                onEditAsset({ ...imageUploadAsset, imageUrl: p.url });
                                setImageUploadAsset({ ...imageUploadAsset, imageUrl: p.url });
                              }
                            }}
                            className="group relative h-10 rounded-lg border border-slate-250 overflow-hidden cursor-pointer hover:border-[#10a37f] transition flex items-center justify-center bg-slate-100"
                          >
                            <img src={p.url} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-150" referrerPolicy="no-referrer" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-100">
                              <span className="text-[9px] text-white font-bold">เลือก</span>
                            </div>
                          </button>
                        ))}
                     </div>
                   </div>
                </div>
             </div>

             {/* Modal Footer actions */}
             <div className="mt-6 border-t border-slate-100 pt-4 text-right">
                <button
                  type="button"
                  onClick={() => setImageUploadAsset(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-205 text-slate-705 font-bold text-xs rounded-lg transition border-0 cursor-pointer"
                >
                   ปิดหน้าต่างเรียบร้อย
                </button>
             </div>
          </div>
        </div>
      )}
      
      {/* MAGNIFIER MODAL FOR SELECTIVE PREVIEW */}
      {selectedZoomImage && (
        <div 
          className="fixed inset-0 z-55 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setSelectedZoomImage(null)}
        >
          <div className="relative max-w-3xl w-full flex flex-col items-center animate-in fade-in zoom-in-95 duration-150">
            <button
              type="button"
              className="absolute -top-10 right-0 bg-white/20 hover:bg-white/40 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm border-0 cursor-pointer"
              onClick={() => setSelectedZoomImage(null)}
            >
              ✕
            </button>
            <img 
              src={selectedZoomImage} 
              alt="Zoomed Preview" 
              className="max-h-[80vh] w-auto max-w-full rounded-2xl shadow-2xl border border-white/10 object-contain selection:bg-transparent"
              referrerPolicy="no-referrer"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
