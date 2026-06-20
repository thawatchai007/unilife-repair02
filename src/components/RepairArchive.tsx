import { useState, useMemo, useRef, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { MaintenanceTicket, Branch, Asset } from '../types';
import { 
  Search, 
  Building, 
  FileText, 
  Download, 
  Printer, 
  Eye, 
  X, 
  Calendar, 
  Wrench, 
  Tag, 
  ChevronRight, 
  User, 
  Loader2,
  AlertTriangle,
  Layers,
  Sparkles
} from 'lucide-react';
// @ts-ignore
import companyLogo from '../logo01.jpg';

interface RepairArchiveProps {
  tickets: MaintenanceTicket[];
  branches: Branch[];
  assets: Asset[];
  loggedInUser?: { email: string; branchId: string; username: string } | null;
  userRole?: 'user' | 'admin' | 'manager';
}

export default function RepairArchive({ tickets, branches, assets, loggedInUser, userRole }: RepairArchiveProps) {
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  const isAdmin = userRole === 'admin';
  const myBranch = branches.find(b => b.id === loggedInUser?.branchId);

  // Sync selected branch filter for non-admins to prevent circumventing through other logic
  useEffect(() => {
    if (!isAdmin && loggedInUser?.branchId) {
      setSelectedBranchId(loggedInUser.branchId);
    } else if (isAdmin) {
      setSelectedBranchId('All');
    }
  }, [isAdmin, loggedInUser?.branchId]);

  // Selected ticket for modal preview
  const [viewTicket, setViewTicket] = useState<MaintenanceTicket | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  // Print Form overrides / presets (similar to TechnicianPortal to let user tune the preview print result)
  const [printDocNo, setPrintDocNo] = useState('FM-IT-05');
  const [printRevision, setPrintRevision] = useState('00');
  const [printPage, setPrintPage] = useState('1/1');
  const [printEffectiveDate, setPrintEffectiveDate] = useState('04/02/2565');

  // Interactive print fields state
  const [printDate, setPrintDate] = useState('');
  const [printSnCode, setPrintSnCode] = useState('');
  const [printDept, setPrintDept] = useState('');
  const [printIssueDetail, setPrintIssueDetail] = useState('');
  const [printProblemFound, setPrintProblemFound] = useState('');
  const [printActionType, setPrintActionType] = useState<'repair' | 'cannot_repair'>('repair');
  const [printRepairCost, setPrintRepairCost] = useState(0);
  const [printCannotRepairReason, setPrintCannotRepairReason] = useState('');
  const [printAdditionalNotes, setPrintAdditionalNotes] = useState('');
  const [printReporterSign, setPrintReporterSign] = useState('');
  const [printReporterMgrSign, setPrintReporterMgrSign] = useState('');
  const [printRecipientSign, setPrintRecipientSign] = useState('');
  const [printTechSign, setPrintTechSign] = useState('');
  const [printItMgrSign, setPrintItMgrSign] = useState('');
  const [printEvaluation, setPrintEvaluation] = useState<'excellent' | 'satisfied' | 'improve'>('satisfied');
  const [printFeedback, setPrintFeedback] = useState('');

  // Handle row click to open the document
  const handleOpenTicketDoc = (ticket: MaintenanceTicket) => {
    const branch = branches.find(b => b.id === ticket.branchId);
    const asset = assets.find(a => a.id === ticket.assetId);

    // Initial fill from ticket values
    setViewTicket(ticket);
    const formattedDate = ticket.createdAt 
      ? new Date(ticket.createdAt).toLocaleDateString('th-TH', { year: 'numeric', month: 'numeric', day: 'numeric' })
      : '';
    setPrintDate(formattedDate);
    setPrintSnCode(asset?.code || 'CRM-SYS-001');
    setPrintDept(`${branch?.name || 'สำนักงานใหญ่'} (${branch?.code || 'BR01'})`);
    setPrintIssueDetail(ticket.issueDetail || '');
    setPrintProblemFound(ticket.technicianNotes || 'ตรวจสอบพบปัญหาและทำการบำรุงรักษาแก้ไขเรียบร้อย');
    setPrintActionType(ticket.status === 'Resolved' ? 'repair' : 'repair');
    setPrintRepairCost(ticket.spareParts?.reduce((acc, part) => acc + (part.quantity * part.unitPrice), 0) || 0);
    setPrintCannotRepairReason('');
    setPrintAdditionalNotes(ticket.technicianNotes || 'ดำเนินการเรียบร้อยอย่างสมบูรณ์ตามหลักสูตรไอที');
    
    // Auto fill signature names derived from usernames or roles
    setPrintReporterSign(ticket.reporterName || 'พนักงานเขตสาขา');
    setPrintReporterMgrSign('ผู้จัดการประจำเขต');
    setPrintRecipientSign(ticket.assignedTo || 'เจ้าหน้าที่ IT');
    setPrintTechSign(ticket.assignedTo || 'เจ้าหน้าที่ IT');
    setPrintItMgrSign('ผู้อำนวยการส่วนเทคโนโลยี');
    setPrintEvaluation('satisfied');
    setPrintFeedback('ซ่อมซ้ำซ้อนเรียบร้อย อุปกรณ์เสถียรขึ้นมาก');
  };

  // PDF Download Trigger
  const handleDownloadPdf = async () => {
    if (!viewTicket) return;
    setIsDownloadingPdf(true);

    const element = document.getElementById('archive-unilife-print-area-container');
    if (!element) {
      setIsDownloadingPdf(false);
      return;
    }

    try {
      // Temporarily swap responsive hidden classes for html2canvas to guarantee crisp layout ratios
      const originalStyles: HTMLElement[] = [];
      const parentNodes: (Node | null)[] = [];
      const nextSiblings: (Node | null)[] = [];

      // Query any Tailwind grid or hidden class structures if necessary
      const styles = document.getElementsByTagName('style');
      const styleList = Array.from(styles);
      styleList.forEach((el, index) => {
        if (el.innerHTML.includes('oklch') || el.innerHTML.includes('tailwindcss')) {
          originalStyles.push(el);
          parentNodes[index] = el.parentNode;
          nextSiblings[index] = el.nextSibling;
        }
      });

      const tempSafeStyle = document.createElement('style');
      tempSafeStyle.innerHTML = `
        * {
          text-rendering: optimizeLegibility !important;
          -webkit-font-smoothing: antialiased !important;
        }
        #archive-unilife-print-area-container {
          font-family: 'Inter', 'Leelawadee', sans-serif !important;
          color: #000000 !important;
        }
      `;
      document.head.appendChild(tempSafeStyle);

      const canvas = await html2canvas(element, {
        scale: 2.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight, undefined, 'FAST');
      
      const fileName = `ใบงาน_${viewTicket.ticketNo || 'FM-IT-05'}.pdf`;
      pdf.save(fileName);
    } catch (err) {
      console.error('Error generating PDF:', err);
      alert('⚠️ เกิดข้อผิดพลาดขณะส่งออก PDF โปรดลองกดปุ่มดาวน์โหลดอีกครั้งนะคะ');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handlePrintDirect = () => {
    window.print();
  };

  // Filter logic
  const filteredTickets = useMemo(() => {
    return tickets.filter(t => {
      // Security Filter: Non-admins can only see tickets from their own branch
      if (!isAdmin && loggedInUser && t.branchId !== loggedInUser.branchId) {
        return false;
      }

      // Search Box matcher
      const b = branches.find(branch => branch.id === t.branchId);
      const a = assets.find(asset => asset.id === t.assetId);
      const query = searchQuery.toLowerCase();
      
      const matchQuery = 
        t.ticketNo.toLowerCase().includes(query) ||
        t.reporterName.toLowerCase().includes(query) ||
        t.issueDetail.toLowerCase().includes(query) ||
        (b && b.name.toLowerCase().includes(query)) ||
        (a && a.name.toLowerCase().includes(query)) ||
        (a && a.code.toLowerCase().includes(query));

      if (!matchQuery) return false;

      // Branch Filter
      if (selectedBranchId !== 'All' && t.branchId !== selectedBranchId) return false;

      // Status Filter
      if (selectedStatus !== 'All' && t.status !== selectedStatus) return false;

      // Date Filters
      if (filterStartDate) {
        if (!t.createdAt) return false;
        const d = new Date(t.createdAt);
        d.setHours(0, 0, 0, 0);
        const s = new Date(filterStartDate);
        s.setHours(0, 0, 0, 0);
        if (d < s) return false;
      }
      if (filterEndDate) {
        if (!t.createdAt) return false;
        const d = new Date(t.createdAt);
        d.setHours(23, 59, 59, 999);
        const e = new Date(filterEndDate);
        e.setHours(23, 59, 59, 999);
        if (d > e) return false;
      }

      return true;
    });
  }, [tickets, branches, assets, searchQuery, selectedBranchId, selectedStatus, filterStartDate, filterEndDate, isAdmin, loggedInUser]);

  return (
    <div className="space-y-6">
      {/* Search Header Banner Card */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 bottom-0 translate-x-10 translate-y-10 opacity-10">
          <Wrench className="w-64 h-64 text-indigo-400 rotate-12" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 bg-indigo-500/20 text-indigo-300 font-extrabold text-[10px] uppercase px-3 py-1 rounded-full border border-indigo-400/20">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Unilife Document Bureau</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight font-sans text-white">
              คลังสืบค้นเอกสารและใบแจ้งซ่อมระบบสารสนเทศ
            </h2>
            <p className="text-xs text-slate-300 font-medium leading-relaxed">
              สืบค้น เรียกดู ตรวจสอบสถานะการปิดงวดงาน และรับมอบงานซ่อมบำรุงด้วยดีไซน์ฟอร์มมาตรฐาน <strong className="text-amber-400 font-bold">FM-IT-05</strong> พร้อมส่งออกไฟล์ PDF ไปจัดเก็บเป็นประวัติย้อนหลังได้ทันที
            </p>
            {!isAdmin && myBranch && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-md border border-emerald-500/30">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
                <span>แสดงเฉพาะของสาขา: {myBranch.name} ({myBranch.code})</span>
              </div>
            )}
          </div>
          
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 shrink-0 text-center flex flex-col justify-center min-w-[140px]">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">ยอดจัดหมวดงาน</span>
            <strong className="text-2xl font-black text-indigo-300 font-mono mt-1">{filteredTickets.length}</strong>
            <span className="text-[10px] text-emerald-400 font-semibold mt-0.5">ฉบับในฐานข้อมูล</span>
          </div>
        </div>
      </div>

      {/* Advanced Filters Block */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs font-sans space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          
          {/* Search text input */}
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="ค้นหารหัสเอกสาร เช่น MNT-2026-0006, ชื่อผู้งแจ้ง, รายกาอาการเสีย..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-250 hover:border-slate-350 focus:border-indigo-500 focus:bg-white rounded-xl pl-9.5 pr-4 py-2.5 text-xs font-sans font-bold text-slate-800 transition outline-none placeholder:text-slate-400"
            />
          </div>

          {/* Quick Clear button */}
          {(searchQuery || selectedBranchId !== 'All' || selectedStatus !== 'All' || filterStartDate || filterEndDate) && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedBranchId('All');
                setSelectedStatus('All');
                setFilterStartDate('');
                setFilterEndDate('');
              }}
              className="bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 text-xs font-extrabold px-3.5 py-2.5 rounded-xl border border-rose-200 transition shrink-0 cursor-pointer text-center"
            >
              ล้างตัวกรองทั้งหมด (Show All)
            </button>
          )}
        </div>

        {/* Dropdowns row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          
          {/* Branch filter dropdown */}
          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase tracking-wide font-extrabold text-slate-400 flex items-center gap-1">
              <Building className="w-3.5 h-3.5 text-slate-400" />
              <span>กรองด้วยสาขา</span>
            </label>
            {isAdmin ? (
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="w-full bg-white border border-slate-250 rounded-xl p-2.5 font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-550"
              >
                <option value="All">ทุกสาขายูนิไลฟ์ (All)</option>
                {branches.map(b => (
                  <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
                ))}
              </select>
            ) : (
              <div className="w-full bg-slate-100 border border-slate-200 rounded-xl p-2.5 font-bold text-slate-600 flex items-center gap-2">
                <Building className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{myBranch ? `${myBranch.name} (${myBranch.code})` : 'สาขาของท่าน'}</span>
              </div>
            )}
          </div>

          {/* Status filter dropdown */}
          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase tracking-wide font-extrabold text-slate-400 flex items-center gap-1">
              <Wrench className="w-3.5 h-3.5 text-slate-400" />
              <span>สถานะดำเนินการ</span>
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full bg-white border border-slate-250 rounded-xl p-2.5 font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-550"
            >
              <option value="All">ทุกสถานะใบงาน (All)</option>
              <option value="Pending">🔴 รอดำเนินการ (Pending)</option>
              <option value="In Progress">🟡 อยู่ระหว่างซ่อม (In Progress)</option>
              <option value="Resolved">🟢 ซ่อมสำเร็จ/ส่งมอบแล้ว (Resolved)</option>
            </select>
          </div>

          {/* Start Date */}
          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase tracking-wide font-extrabold text-slate-400 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>ตั้งแต่วันที่</span>
            </label>
            <input
              type="date"
              value={filterStartDate}
              onChange={(e) => setFilterStartDate(e.target.value)}
              className="w-full bg-white border border-slate-250 rounded-xl p-2.5 font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-550"
            />
          </div>

          {/* End Date */}
          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase tracking-wide font-extrabold text-slate-400 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>ถึงวันที่</span>
            </label>
            <input
              type="date"
              value={filterEndDate}
              onChange={(e) => setFilterEndDate(e.target.value)}
              className="w-full bg-white border border-slate-250 rounded-xl p-2.5 font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-550"
            />
          </div>

        </div>
      </div>

      {/* Tickets List Board Grid */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-550" />
            <span>รายการเอกสารที่ตรงเงื่อนไข</span>
          </span>
          <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">
            สืบค้นพบ {filteredTickets.length} ฉบับ
          </span>
        </div>

        {filteredTickets.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileText className="w-12 h-12 text-slate-350 mx-auto stroke-1" />
            <div className="text-sm font-extrabold text-slate-750">ไม่พบเอกสารใบงานการซ่อมแซม</div>
            <p className="text-xs text-slate-450 max-w-md mx-auto">
              ขออภัยค่ะ ไม่มีเอกสารใดที่ตรงกับคำสืบค้นรหัสใบงานซ่อม หรือตัวเลือกสาขา/วันที่ระบุไว้ โปรดล้างค่าตัวกรองเพื่อเรียกดูข้อมูลทั้งหมดใหม่อีกครั้งนะคะ
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 overflow-x-auto text-xs">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-slate-50/40 text-[10px] text-slate-450 font-black uppercase tracking-wider border-b border-slate-150">
                  <th className="p-4 px-5">รหัสเอกสาร</th>
                  <th className="p-4">สาขาที่แจ้ง</th>
                  <th className="p-4">ทรัพย์สินที่ชำรุด</th>
                  <th className="p-4">รายละเอียดอาการชำรุด</th>
                  <th className="p-4">ผู้แจ้งเรื่อง</th>
                  <th className="p-4">สถานะ</th>
                  <th className="p-4 text-center">ตัวเลือกเมนู</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTickets.map((t) => {
                  const branch = branches.find(b => b.id === t.branchId);
                  const asset = assets.find(a => a.id === t.assetId);
                  
                  return (
                    <tr 
                      key={t.id} 
                      className="hover:bg-slate-50/50 transition-colors group cursor-pointer"
                      onClick={() => handleOpenTicketDoc(t)}
                    >
                      {/* Ticket Number Badge */}
                      <td className="p-4 px-5 font-black text-indigo-950 font-mono text-xs whitespace-nowrap">
                        <span className="bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-200 text-indigo-950 px-2.5 py-1 rounded-lg group-hover:text-indigo-600 transition">
                          {t.ticketNo}
                        </span>
                      </td>

                      {/* Branch Column */}
                      <td className="p-4 font-bold text-slate-800">
                        <div className="flex items-center gap-1.5">
                          <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <div>
                            <p>{branch?.name || 'สำนักงานใหญ่'}</p>
                            <p className="text-[10px] text-slate-450 font-mono mt-0.5">{branch?.code || 'BR01'}</p>
                          </div>
                        </div>
                      </td>

                      {/* Asset Column */}
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <div>
                            <span className="font-bold text-slate-750 block">{asset?.name || 'อุปกรณ์ทั่วไป'}</span>
                            <span className="font-mono text-[9px] text-slate-500 bg-slate-100 px-1 py-0.5 rounded border border-slate-200 mt-0.5 block w-max">{asset?.code || 'CRM-SYS-001'}</span>
                          </div>
                        </div>
                      </td>

                      {/* Detail Column */}
                      <td className="p-4 text-slate-600 max-w-xs font-semibold leading-relaxed">
                        <p className="truncate" title={t.issueDetail}>{t.issueDetail}</p>
                        <p className="text-[10px] text-slate-450 mt-0.5 font-mono">
                          {t.createdAt ? new Date(t.createdAt).toLocaleDateString('th-TH') : ''}
                        </p>
                      </td>

                      {/* Reporter Column */}
                      <td className="p-4 font-semibold text-slate-700 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>{t.reporterName}</span>
                        </div>
                      </td>

                      {/* Status Column */}
                      <td className="p-4 whitespace-nowrap">
                        {t.status === 'Resolved' && (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 font-extrabold text-[10px] px-2 py-0.5 rounded-full border border-emerald-200">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                            <span>ซ่อมเสร็จ & ส่งมอบแล้ว</span>
                          </span>
                        )}
                        {t.status === 'In Progress' && (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 font-extrabold text-[10px] px-2 py-0.5 rounded-full border border-amber-200">
                            <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                            <span>กำลังดำเนินการ</span>
                          </span>
                        )}
                        {t.status === 'Pending' && (
                          <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 font-extrabold text-[10px] px-2 py-0.5 rounded-full border border-rose-200">
                            <span className="w-1.5 h-1.5 bg-rose-500 rounded-full"></span>
                            <span>รอดำเนินงาน</span>
                          </span>
                        )}
                      </td>

                      {/* Action Option Trigger */}
                      <td className="p-4 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenTicketDoc(t)}
                            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-2.5 py-1.5 rounded-lg border border-indigo-200 transition-colors flex items-center gap-1 max-sm:text-[10px] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>ส่องฟอร์ม FM-IT-05</span>
                          </button>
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

      {/* ================= PRINT PREVIEW & OFFICIAL FM-IT-05 MODAL ================= */}
      {viewTicket && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 print:p-0 print:absolute print:inset-0 print:bg-white animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col md:flex-row border border-slate-200 print:shadow-none print:border-none print:max-h-none print:overflow-visible print:max-w-none">
            
            {/* Left Control Column */}
            <div className="w-full md:w-1/3 bg-slate-50 p-5 border-r border-slate-200 overflow-y-auto flex flex-col justify-between print:hidden">
              <div className="space-y-4">
                <div className="flex items-center space-x-2 pb-3 border-b border-slate-200">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-950 font-sans">คลังเอกสารใบสั่งงาน FM-IT-05</h3>
                    <p className="text-[10px] text-slate-500">ดูข้อมูล ยินยอมการปิด และดึงเอกสารบันทึกลงสู่เครื่อง</p>
                  </div>
                </div>

                {typeof window !== 'undefined' && window.self !== window.top && (
                  <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs leading-relaxed text-amber-900">
                    <div className="flex items-center gap-1.5 font-bold text-amber-800 mb-1">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>คำเตือน: โหมดแสดงหน้าจอ Sandbox iFrame</span>
                    </div>
                    <p className="text-[11px] text-slate-700">
                      เบราว์เซอร์จะบล็อกการทำงานจากภายใน iFrame สำหรับคำสั่งเบราว์เซอร์ลัด 
                      <strong> โปรดเปิดแอปในแท็บใหม่เพื่อพิมพ์/ดาวน์โหลดงานผ่านเบราว์เซอร์อย่างลื่นไหลค่ะ</strong>
                    </p>
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex w-full items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-1.5 px-3 rounded-lg text-xs"
                    >
                      ↗️ สั่งเปิดช่องแท็บใหม่เพื่อพิมพ์งานรวดเร็ว
                    </a>
                  </div>
                )}

                {/* Print Form Customizations */}
                <div className="space-y-3.5 text-xs">
                  <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-3">
                    <span className="text-[10px] font-extrabold text-slate-500 block uppercase">⚙️ ปรับแก้ข้อมูลหน้าฟอร์ม (Interactive Form)</span>
                    
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">วันที่ต้องการอ้างอิง</label>
                      <input
                        type="text"
                        value={printDate}
                        onChange={(e) => setPrintDate(e.target.value)}
                        className="w-full border border-slate-250 bg-white rounded-lg p-2 font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">รหัสทรัพย์สิน / S/N อุปกรณ์</label>
                      <input
                        type="text"
                        value={printSnCode}
                        onChange={(e) => setPrintSnCode(e.target.value)}
                        className="w-full border border-slate-250 bg-white rounded-lg p-2 font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">ส่วนงาน / แผนกผู้แจ้ง</label>
                      <input
                        type="text"
                        value={printDept}
                        onChange={(e) => setPrintDept(e.target.value)}
                        className="w-full border border-slate-250 bg-white rounded-lg p-2 font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">รายละเอียดปัญหาที่ชำรุดเสียหาย</label>
                      <textarea
                        rows={2}
                        value={printIssueDetail}
                        onChange={(e) => setPrintIssueDetail(e.target.value)}
                        className="w-full border border-slate-250 bg-white rounded-lg p-2 font-medium"
                      />
                    </div>
                  </div>

                  {/* IT Only Section block view */}
                  <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-150 space-y-2.5">
                    <span className="text-[10px] font-extrabold text-indigo-950 block uppercase tracking-wide">🔍 ส่วนสำหรับทีม IT ดำเนินการ</span>
                    
                    <div>
                      <label className="block text-[9px] uppercase font-bold text-slate-500 mb-0.5">ปัญหาที่พบ (Troubleshoot)</label>
                      <input
                        type="text"
                        value={printProblemFound}
                        onChange={(e) => setPrintProblemFound(e.target.value)}
                        className="w-full border border-slate-200 bg-white rounded p-1.5 text-xs text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] uppercase font-bold text-slate-500 mb-0.5">ลักษณะแก้ไข / ดำเนินการซ่อม</label>
                      <div className="flex gap-4">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="radio"
                            checked={printActionType === 'repair'}
                            onChange={() => setPrintActionType('repair')}
                          />
                          <span>ซ่อมเปลี่ยนชิ้นส่วน</span>
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="radio"
                            checked={printActionType === 'cannot_repair'}
                            onChange={() => setPrintActionType('cannot_repair')}
                          />
                          <span className="text-red-600">แทงชำรุดซ่อมไม่ได้</span>
                        </label>
                      </div>
                    </div>

                    {printActionType === 'repair' ? (
                      <div>
                        <label className="block text-[9px] uppercase font-bold text-slate-500 mb-0.5">งบค่าอะไหล่/ค่าซ่อม (บาท)</label>
                        <input
                          type="number"
                          value={printRepairCost}
                          onChange={(e) => setPrintRepairCost(parseInt(e.target.value) || 0)}
                          className="w-full border border-slate-200 bg-white rounded p-1.5 text-xs font-mono font-bold"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[9px] uppercase font-bold text-slate-500 mb-0.5">เหตุผลเนื่องจากหมดเสถียรภาพ</label>
                        <input
                          type="text"
                          value={printCannotRepairReason}
                          onChange={(e) => setPrintCannotRepairReason(e.target.value)}
                          className="w-full border border-slate-200 bg-white rounded p-1.5 text-xs text-red-700"
                        />
                      </div>
                    )}
                  </div>

                  {/* Signatures Settings */}
                  <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-150 space-y-2">
                    <span className="text-[10px] font-extrabold text-emerald-950 block uppercase tracking-wide">✍️ ลายเซ็นต์อ้างอิงตรงกระดาษ</span>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div>
                        <label className="block text-slate-550">ผู้ส่งแจ้ง (User)</label>
                        <input
                          type="text"
                          value={printReporterSign}
                          onChange={(e) => setPrintReporterSign(e.target.value)}
                          className="w-full border border-slate-200 bg-white rounded p-1 font-bold text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-550">ผจก.ที่อนุมัติ</label>
                        <input
                          type="text"
                          value={printReporterMgrSign}
                          onChange={(e) => setPrintReporterMgrSign(e.target.value)}
                          className="w-full border border-slate-200 bg-white rounded p-1 font-bold text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-550">ผู้รับเครื่อง (Tech)</label>
                        <input
                          type="text"
                          value={printRecipientSign}
                          onChange={(e) => setPrintRecipientSign(e.target.value)}
                          className="w-full border border-slate-200 bg-white rounded p-1 font-bold text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-550">ผู้อนุมัติ/ผจก.ไอที</label>
                        <input
                          type="text"
                          value={printItMgrSign}
                          onChange={(e) => setPrintItMgrSign(e.target.value)}
                          className="w-full border border-slate-200 bg-white rounded p-1 font-bold text-slate-800"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Satisfaction Assessment */}
                  <div className="bg-amber-50/50 p-3 rounded-xl border border-amber-150 space-y-2">
                    <span className="text-[10px] font-extrabold text-amber-950 block uppercase tracking-wide">⭐ ข้อมูลการประเมินบริการปลายทาง</span>
                    <div className="flex gap-2 text-[10.5px]">
                      {(['excellent', 'satisfied', 'improve'] as const).map((v) => (
                        <label key={v} className="flex items-center gap-0.5 cursor-pointer">
                          <input
                            type="radio"
                            name="pre_eval_active_archive"
                            checked={printEvaluation === v}
                            onChange={() => setPrintEvaluation(v)}
                          />
                          <span>{v === 'excellent' ? 'ดีมาก' : v === 'satisfied' ? 'พอใจ' : 'ปรับปรุง'}</span>
                        </label>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="ความเห็นประเมินเพิ่มเติม..."
                      value={printFeedback}
                      onChange={(e) => setPrintFeedback(e.target.value)}
                      className="w-full border border-slate-200 bg-white p-1 text-[10px] rounded"
                    />
                  </div>

                </div>
              </div>

              {/* Download & Close actions */}
              <div className="pt-4 border-t border-slate-200 flex flex-col gap-3 mt-4 print:hidden">
                <button
                  type="button"
                  disabled={isDownloadingPdf}
                  onClick={handleDownloadPdf}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-500 text-white py-3 px-5 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer shadow-md select-none"
                >
                  {isDownloadingPdf ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>กำลังสร้างแผ่นเอกสาร PDF...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-5 h-5" />
                      <span>ดาวน์โหลดเอกสาร PDF (Save to Machine)</span>
                    </>
                  )}
                </button>

                <div className="flex justify-between items-center text-xs">
                  <button
                    type="button"
                    onClick={() => setViewTicket(null)}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-xl font-bold transition cursor-pointer"
                  >
                    ปิดหน้าต่าง
                  </button>
                  
                  <button
                    type="button"
                    onClick={handlePrintDirect}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 px-4 py-2 rounded-xl font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-slate-500" />
                    <span>ตัวเลือกเครื่องพิมพ์</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Document layout Preview */}
            <div className="w-full md:w-2/3 p-6 overflow-y-auto bg-slate-100 flex justify-center print:p-0 print:bg-white print:w-full">
              <div id="archive-unilife-print-area-container" className="bg-white p-7 shadow-lg border border-slate-300 max-w-[210mm] w-full min-h-[297mm] text-slate-900 text-xs flex flex-col justify-between font-sans relative print:shadow-none print:border-none print:p-0">
                <style dangerouslySetInnerHTML={{ __html: `
                  @media print {
                    body * {
                      visibility: hidden !important;
                    }
                    #archive-unilife-print-area-container, #archive-unilife-print-area-container * {
                      visibility: visible !important;
                    }
                    #archive-unilife-print-area-container {
                      position: absolute !important;
                      left: 0 !important;
                      top: 0 !important;
                      width: 100% !important;
                      padding: 0 !important;
                      margin: 0 !important;
                      border: none !important;
                      box-shadow: none !important;
                      background: white !important;
                    }
                  }
                `}} />

                <div className="w-full bg-white flex flex-col space-y-3">
                  
                  {/* Top Branding Header */}
                  <div className="border-2 border-slate-950 grid grid-cols-12 rounded-xs">
                    <div className="col-span-4 border-r-2 border-slate-950 p-1.5 bg-white flex items-center justify-center">
                      <img 
                        src={companyLogo} 
                        alt="UNILIFE" 
                        className="h-[72px] w-auto max-w-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    <div className="col-span-5 border-r-2 border-slate-950 p-2 text-center flex flex-col justify-center items-center">
                      <h2 className="text-[11px] font-bold text-slate-800 leading-tight">บริษัท ยูนิไลฟ์ อินเตอร์เนชั่นแนล จำกัด</h2>
                      <h1 className="text-[10px] font-extrabold text-slate-950 leading-snug mt-1 border-t border-dashed border-slate-300 pt-1">
                        ใบแจ้งดำเนินการเกี่ยวกับอุปกรณ์เทคโนโลยีสารสนเทศ
                      </h1>
                    </div>

                    <div className="col-span-3 text-[8px] grid grid-rows-4 divide-y divide-slate-950">
                      <div className="grid grid-cols-12 items-center">
                        <span className="col-span-7 px-1.5 font-bold text-slate-700">เลขที่เอกสาร:</span>
                        <span className="col-span-5 px-1 font-bold font-mono text-slate-900">{printDocNo}</span>
                      </div>
                      <div className="grid grid-cols-12 items-center">
                        <span className="col-span-7 px-1.5 font-bold text-slate-700">แก้ไขครั้งที่:</span>
                        <span className="col-span-5 px-1 font-bold font-mono text-slate-900">{printRevision}</span>
                      </div>
                      <div className="grid grid-cols-12 items-center">
                        <span className="col-span-7 px-1.5 font-bold text-slate-700">หน้า:</span>
                        <span className="col-span-5 px-1 font-bold font-mono text-slate-900">{printPage}</span>
                      </div>
                      <div className="grid grid-cols-12 items-center">
                        <span className="col-span-7 px-1.5 font-bold text-slate-700">วันที่มีผลบังคับใช้:</span>
                        <span className="col-span-5 px-1 text-[7px] font-bold font-mono text-slate-900 whitespace-nowrap">{printEffectiveDate}</span>
                      </div>
                    </div>
                  </div>

                  {/* Section 1 Metadata */}
                  <div className="border-2 border-slate-950 text-[10px] rounded-xs divide-y-2 divide-slate-950">
                    <div className="grid grid-cols-12 divide-x-2 divide-slate-950">
                      <div className="col-span-4 p-2 flex items-center">
                        <span className="font-extrabold text-[#113C7A] mr-2">วันที่ (Date):</span>
                        <span className="font-bold text-slate-900 p-0.5 border-b border-dashed border-slate-300">{printDate}</span>
                      </div>
                      <div className="col-span-8 p-2 flex items-center bg-slate-50/50">
                        <span className="font-extrabold text-[#113C7A] mr-2">รหัสงานแจ้งซ่อม (Ticket No):</span>
                        <span className="font-black font-mono text-indigo-950 text-xs bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-sm shadow-3xs">{viewTicket.ticketNo}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-12 divide-x-2 divide-slate-950 col-span-12">
                      <div className="col-span-6 p-2">
                        <span className="font-extrabold text-[#113C7A] mr-2">รหัสทรัพย์สิน / S/N:</span>
                        <span className="font-bold font-mono text-indigo-950 p-0.5 border-b border-dashed border-slate-300">{printSnCode}</span>
                      </div>
                      <div className="col-span-6 p-2">
                        <span className="font-extrabold text-[#113C7A] mr-1">แผนก/ฝ่าย:</span>
                        <span className="font-bold text-slate-900 p-0.5 border-b border-dashed border-slate-300">{printDept}</span>
                      </div>
                    </div>
                  </div>

                  {/* Section 2 Symptom details */}
                  <div className="border-2 border-slate-950 p-3 text-[10px] rounded-xs">
                    <span className="font-extrabold text-[#113C7A] block mb-1">อาการเสีย / รายละเอียดความต้องการชำรุดเสียหาย (Symptom Detail):</span>
                    <p className="min-h-[44px] leading-relaxed text-slate-900 font-medium pl-3 border-l-3 border-[#113C7A] bg-slate-50/50 p-2 rounded-xs">
                      {printIssueDetail || '- ไม่มีอาการผิดปกติระบุไว้ -'}
                    </p>
                  </div>

                  {/* Section 3 Signatures */}
                  <div className="border-2 border-slate-950 grid grid-cols-2 text-[10px] divide-x-2 divide-slate-950 rounded-xs">
                    <div className="grid grid-rows-2 divide-y-2 divide-slate-950">
                      <div className="p-2.5 text-center flex flex-col justify-between h-[82px] bg-slate-50/30">
                        <span className="text-[8.5px] text-[#113C7A] font-extrabold block leading-none">ลงชื่อผู้แจ้ง (Reporter) ซ่อมเพื่อส่งคำขอ</span>
                        <div className="border-b border-dashed border-slate-400 w-2/3 mx-auto pb-0.5 font-bold text-[#113C7A] font-mono whitespace-nowrap overflow-hidden text-[11px]">
                          {printReporterSign ? `( signed: ${printReporterSign} )` : ''}
                        </div>
                        <span className="text-[8.5px] font-bold text-slate-800">ลงชื่อ ................................................................ ผู้แจ้ง</span>
                        <span className="text-[8px] text-slate-600 font-semibold leading-none">( {printReporterSign || '..........................................................'} )</span>
                      </div>

                      <div className="p-2.5 text-center flex flex-col justify-between h-[82px]">
                        <span className="text-[8.5px] text-[#113C7A] font-extrabold block leading-none">ลงชื่อผู้จัดการฝ่ายที่แจ้งอนุมัติ (Manager)</span>
                        <div className="border-b border-slate-200 w-2/3 mx-auto pb-0.5 text-slate-450 italic font-bold">
                          {printReporterMgrSign ? `( ${printReporterMgrSign} )` : ''}
                        </div>
                        <span className="text-[8.5px] font-bold text-slate-800">ลงชื่อ ................................................................ ผู้จัดการต้นสังกัด</span>
                        <span className="text-[8px] text-slate-600 font-semibold leading-none">( {printReporterMgrSign || '..........................................................'} )</span>
                      </div>
                    </div>

                    <div className="grid grid-rows-2 divide-y-2 divide-slate-950">
                      <div className="p-2.5 text-center flex flex-col justify-between h-[82px] bg-slate-50/30">
                        <span className="text-[8.5px] text-[#113C7A] font-extrabold block leading-none">ลงชื่อผู้รับเรื่อง (Recipient / Technician IT)</span>
                        <div className="border-b border-dashed border-slate-400 w-2/3 mx-auto pb-0.5 font-bold text-[#113C7A] font-mono whitespace-nowrap overflow-hidden text-[11px]">
                          {printRecipientSign ? `( checked: ${printRecipientSign} )` : ''}
                        </div>
                        <span className="text-[8.5px] font-bold text-slate-800">ลงชื่อ ................................................................ ผู้รับเรื่อง</span>
                        <span className="text-[8px] text-slate-600 font-semibold leading-none">( {printRecipientSign || '..........................................................'} )</span>
                      </div>

                      <div className="p-2.5 text-center flex flex-col justify-between h-[82px]">
                        <span className="text-[8.5px] text-[#113C7A] font-extrabold block leading-none">ลงชื่อหัวหน้าแผนก IT เพื่ออนุมัติและจัดสรรการทำงาน</span>
                        <div className="border-b border-dashed border-slate-400 w-2/3 mx-auto pb-1 font-extrabold text-[#113C7A] font-sans text-[11px]">
                          {printItMgrSign ? `คุณ ${printItMgrSign}` : ''}
                        </div>
                        <span className="text-[8.5px] font-bold text-slate-800">ลงชื่อ ................................................................ ผู้จัดการฝ่าย IT</span>
                        <span className="text-[8px] text-slate-600 font-semibold leading-none">( {printItMgrSign || '..........................................................'} )</span>
                      </div>
                    </div>
                  </div>

                  {/* IT Only treatment banner */}
                  <div className="bg-[#113C7A] text-white font-black text-[10px] py-1.5 px-3 rounded-xs uppercase tracking-wider flex items-center justify-center gap-1.5 border-2 border-[#113C7A]">
                    <span>เฉพาะเทคโนโลยีสารสนเทศ (IT Only Treatment Progress / Spares sum)</span>
                  </div>

                  {/* Troubleshooting Block */}
                  <div className="border-2 border-slate-950 grid grid-cols-12 divide-y-2 divide-slate-950 text-[10px] rounded-xs">
                    <div className="col-span-12 p-2.5 bg-slate-50/20">
                      <span className="font-extrabold text-[#113C7A] block mb-0.5">ปัญหาที่พบ (Problem Identified):</span>
                      <p className="min-h-[22px] text-slate-950 font-bold bg-white p-1 rounded border border-slate-150 pl-2 border-l-2 border-l-indigo-600 font-sans shadow-2xs">
                        {printProblemFound || 'จากการตรวจเกณฑ์บำรุงรักษา อุปกรณ์ชำรุดในชิ้นส่วนหลัก ได้รับการเยียวยาลดภาระงานแล้ว'}
                      </p>
                    </div>

                    <div className="col-span-12 p-3 grid grid-cols-12 gap-y-2 items-center">
                      <span className="col-span-3 font-extrabold text-[#113C7A]">การดำเนินการ (Action Take):</span>
                      <div className="col-span-9 flex flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold font-mono text-base text-slate-900">{printActionType === 'repair' ? '☑' : '☐'}</span>
                          <span className="font-medium text-slate-800">ซ่อมแซมและเปลี่ยนชิปเช็ตอะไหล่ โดยมีงบประมาณค่าบริการรวม :</span>
                          <span className="underline font-bold text-indigo-950 font-mono text-[11px] bg-slate-100 px-1 rounded border border-slate-200">{printRepairCost.toLocaleString('th-TH')}</span>
                          <span className="font-medium">บาท</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold font-mono text-base text-slate-900">{printActionType === 'cannot_repair' ? '☑' : '☐'}</span>
                          <span className="font-medium text-slate-800">ไม่สามารถดำเนินการชี้ช่องซ่อมคืนสภาพอุปกรณ์ได้ เนื่องจากสาเหตุ:</span>
                          <span className="underline italic text-red-700 font-bold bg-red-50 px-1 rounded border border-red-100/50">{printCannotRepairReason || '...................................................................................................'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="col-span-12 p-2.5 bg-slate-50/20">
                      <span className="font-extrabold text-[#113C7A] block mb-0.5">บันทึกเพิ่มเติม (Additional Technical Notes):</span>
                      <p className="min-h-[22px] text-indigo-950 font-mono font-bold bg-white p-1 rounded border border-slate-150 pl-2 border-l-2 border-l-emerald-600 shadow-2xs leading-relaxed">
                        {printAdditionalNotes || 'ดําเนินการส่งมอบเรียบร้อย สมบูรณ์ประการวิชาชีพเทคโนโลยีสารสนเทศ'}
                      </p>
                    </div>
                  </div>

                  {/* Section 6 Signature action */}
                  <div className="border-2 border-slate-950 grid grid-cols-2 divide-x-2 divide-slate-950 text-[10px] h-[78px] rounded-xs">
                    <div className="p-2 text-center flex flex-col justify-between">
                      <span className="text-[8px] text-[#113C7A] font-extrabold uppercase tracking-wider block leading-none">ลงชื่อช่างเทคนิคผู้ปฏิบัติหน้าที่ซ่อมอุปกรณ์ (Repair Technician)</span>
                      <div className="border-b border-dashed border-slate-400 w-1/2 mx-auto text-[11px] italic font-bold text-[#113C7A] font-mono whitespace-nowrap overflow-hidden">
                        {printTechSign || ''}
                      </div>
                      <span className="text-[8px] font-bold text-slate-855">ลงชื่อ ................................................................ ผู้ดำเนินการ</span>
                      <span className="text-[8px] text-slate-600 font-semibold leading-none">( {printTechSign || '..........................................................'} )</span>
                    </div>

                    <div className="p-2 text-center flex flex-col justify-between">
                      <span className="text-[8px] text-[#113C7A] font-extrabold tracking-wider block leading-none">ลงชื่อหัวหน้าแผนก IT เพื่อลงมติรับคืนเครื่องและอนุมัติปิดงาน</span>
                      <div className="border-b border-dashed border-slate-400 w-1/2 mx-auto text-[11px] font-bold text-[#113C7A] font-sans whitespace-nowrap overflow-hidden">
                        {printItMgrSign || ''}
                      </div>
                      <span className="text-[8px] font-bold text-slate-855">ลงชื่อ ................................................................ ผู้จัดการฝ่าย IT</span>
                      <span className="text-[8px] text-slate-600 font-semibold leading-none">( {printItMgrSign || '..........................................................'} )</span>
                    </div>
                  </div>

                  {/* Satisfaction Header */}
                  <div className="bg-[#113C7A] text-white font-black text-[10px] py-1.5 px-3 rounded-xs uppercase tracking-wider flex items-center justify-center gap-1.5 border-2 border-[#113C7A]">
                    <span>ประเมินการตรวจรับบริการหลังการขาย / SERVICE SATISFACTION EVALUATION</span>
                  </div>

                  {/* Satisfaction Assessment fields */}
                  <div className="border-2 border-slate-950 grid grid-cols-12 divide-y md:divide-y-0 divide-slate-950 md:divide-x-2 text-[10px] items-stretch rounded-xs">
                    <div className="col-span-7 p-3 space-y-3.5 flex flex-col justify-center">
                      <div className="flex items-center gap-4 justify-start">
                        <span className="font-extrabold text-[#113C7A]">ผลประเมินบริการ:</span>
                        <div className="flex items-center gap-3 text-[10px] font-bold">
                          <label className="flex items-center gap-1">
                            <span className="text-sm font-mono leading-none tracking-tight">{printEvaluation === 'excellent' ? '☑' : '☐'}</span>
                            <span className={`${printEvaluation === 'excellent' ? 'font-extrabold text-[#113C7A]' : 'text-slate-500'}`}>ดีมาก (Excellent)</span>
                          </label>
                          <label className="flex items-center gap-1">
                            <span className="text-sm font-mono leading-none tracking-tight">{printEvaluation === 'satisfied' ? '☑' : '☐'}</span>
                            <span className={`${printEvaluation === 'satisfied' ? 'font-extrabold text-[#113C7A]' : 'text-slate-500'}`}>พอใจ (Satisfied)</span>
                          </label>
                          <label className="flex items-center gap-1">
                            <span className="text-sm font-mono leading-none tracking-tight">{printEvaluation === 'improve' ? '☑' : '☐'}</span>
                            <span className={`${printEvaluation === 'improve' ? 'font-extrabold text-red-600' : 'text-slate-500'}`}>ปรับปรุง (Improve)</span>
                          </label>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="font-extrabold text-[#113C7A] block leading-none">ข้อเสนอแนะเพิ่มเติม (Comments / Suggestions):</span>
                        <p className="min-h-[22px] border-b border-dashed border-slate-350 italic text-slate-700 font-bold pt-0.5 font-sans leading-normal">
                          {printFeedback || '……………………………………………………………………………………………………………………………………………………………………'}
                        </p>
                      </div>
                    </div>

                    <div className="col-span-5 p-3 text-center flex flex-col justify-between min-h-[92px] bg-slate-50/20">
                      <span className="text-[8px] text-[#113C7A] font-extrabold block leading-none">ลายมือชื่อพนักงาน/ผู้ใช้บริการตรวจรับส่งมอบปลายทาง</span>
                      <div className="border-b border-dashed border-slate-400 w-3/4 mx-auto text-[11px] italic font-bold font-mono text-[#113C7A] whitespace-nowrap overflow-hidden">
                        {printReporterSign || ''}
                      </div>
                      <span className="text-[8px] font-bold text-slate-855">ลงชื่อ ................................................................ ผู้ใช้บริการปลายทาง</span>
                      <span className="text-[8px] text-slate-600 font-semibold leading-none">( {printReporterSign || '..........................................................'} )</span>
                    </div>
                  </div>

                  {/* Footer metadata */}
                  <div className="flex justify-between items-center text-[7.5px] text-slate-400 pt-0.5 font-mono">
                    <span>ฝ่ายเทคโนโลยีสารสนเทศ • บริษัท ยูนิไลฟ์ อินเตอร์เนชั่นแนล จำกัด</span>
                    <span>Printed via Unilife Digital Hub (FM-IT-05-Rev00)</span>
                  </div>

                </div>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
