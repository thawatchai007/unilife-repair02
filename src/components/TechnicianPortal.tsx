/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Branch, Asset, MaintenanceTicket, TicketStatus, SparePart, NotificationLog, TechAsset } from '../types';
import { KeyRound, ShieldAlert, CheckCircle, Clock, Save, Plus, Trash, AlertOctagon, UserPlus, FileEdit, Truck, History, MapPin, AlertTriangle, Printer, FileText, CheckSquare, Square, Download, Loader2, Laptop, Search, Database, Image as ImageIcon } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
// @ts-ignore
import companyLogo from '../logo01.jpg';

interface TechnicianPortalProps {
  branches: Branch[];
  assets: Asset[];
  tickets: MaintenanceTicket[];
  onUpdateTicket: (updatedTicket: MaintenanceTicket, notificationLogs: NotificationLog[]) => void;
}

const isTechClosable = (category?: string, assetId?: string) => {
  // If there is no registered asset code (assetId is empty/undefined), this is a general ticket/ordinary repair, tech can close it.
  if (!assetId || assetId.trim() === '') {
    return true;
  }

  if (!category) return true;
  const c = category.trim().toLowerCase();

  // If the category belongs to physical IT equipment / device status and has a registered asset, it must be closed by the branch.
  const isITEquipment = 
    c.includes('it') || 
    c.includes('ไอที') || 
    c.includes('คอมพิวเตอร์') ||
    c.includes('hardware') ||
    c.includes('อุปกรณ์ it') ||
    c.includes('เครื่องคอมพิวเตอร์');

  if (isITEquipment) {
    return false; // MUST be closed by the branch
  }

  // General repairs and other non-IT-asset tickets can be closed by technicians.
  return true;
};

export default function TechnicianPortal({ 
  branches, 
  assets, 
  tickets, 
  onUpdateTicket
}: TechnicianPortalProps) {
  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [technicianName, setTechnicianName] = useState<string>('เจ้าหน้าที่ IT');

  // --- Technician Personal Spare Assets States & Handlers ---
  const [techTab, setTechTab] = useState<'tickets' | 'assets'>('tickets');
  const [techAssets, setTechAssets] = useState<TechAsset[]>(() => {
    const saved = localStorage.getItem('mnt_db_tech_assets_v1');
    if (saved) return JSON.parse(saved);
    const initial: TechAsset[] = [
      { id: 'ta_1', code: 'TECH-SPARE-001', name: 'Notebook Lenovo ThinkPad L14 (เจ้าหน้าที่ IT)', category: 'อุปกรณ์ IT', serialNumber: 'PF3A7XYZ01', ownerTechnician: 'เจ้าหน้าที่ IT', status: 'Available', createdAt: new Date().toISOString(), notes: 'เครื่องสำรองหลักพกพาพาส่งมอบ' },
      { id: 'ta_2', code: 'TECH-SPARE-002', name: 'Printer HP LaserJet Pro M12w', category: 'เครื่องพิมพ์', serialNumber: 'CNB8D12345', ownerTechnician: 'เจ้าหน้าที่ IT', status: 'Available', createdAt: new Date().toISOString(), notes: 'เครื่องพิมพ์เลเซอร์ทดแทนสาขาระหว่างซ่อมหลัก' },
      { id: 'ta_3', code: 'TECH-SPARE-003', name: 'UPS APC Easy UPS 1000VA', category: 'เครื่องสำรองไฟ (UPS)', serialNumber: 'BB091244510', ownerTechnician: 'เจ้าหน้าที่ IT', status: 'In Use', createdAt: new Date().toISOString(), notes: 'สาขากาฬสินธุ์ขอใช้ชั่วคราว', loanedBranchId: 'b3' },
      { id: 'ta_4', code: 'TECH-SPARE-004', name: 'Wireless Router ASUS RT-AX53U', category: 'อุปกรณ์เครือข่าย', serialNumber: 'L7N0IL000213', ownerTechnician: 'เจ้าหน้าที่ IT สุรพล', status: 'Available', createdAt: new Date().toISOString(), notes: 'เราเตอร์ Wi-Fi พกพาสำรองเคสเน็ตสำนักงานล่ม' }
    ];
    localStorage.setItem('mnt_db_tech_assets_v1', JSON.stringify(initial));
    return initial;
  });

  const saveAndNotifyTechAssets = (updated: TechAsset[]) => {
    setTechAssets(updated);
    localStorage.setItem('mnt_db_tech_assets_v1', JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));
  };

  const [newTechAssetCode, setNewTechAssetCode] = useState<string>('');
  const [newTechAssetName, setNewTechAssetName] = useState<string>('');
  const [newTechAssetCategory, setNewTechAssetCategory] = useState<string>('อุปกรณ์ IT');
  const [newTechAssetSerial, setNewTechAssetSerial] = useState<string>('');
  const [newTechAssetNotes, setNewTechAssetNotes] = useState<string>('');
  const [newTechAssetStatus, setNewTechAssetStatus] = useState<'Available' | 'In Use' | 'Maintenance' | 'Broken'>('Available');
  const [newTechLoanedBranchId, setNewTechLoanedBranchId] = useState<string>('');
  const [techAssetSearchQuery, setTechAssetSearchQuery] = useState<string>('');
  const [newTechAssetImageUrl, setNewTechAssetImageUrl] = useState<string>('');
  const [imageUploadTechAsset, setImageUploadTechAsset] = useState<TechAsset | null>(null);

  const handleAddTechAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTechAssetCode.trim() || !newTechAssetName.trim()) {
      alert('กรุณากรอกรหัสพิกัดและชื่อประเภททรัพย์สินให้ครบถ้วนก่อนตรวจสอบ!');
      return;
    }

    const isDuplicate = techAssets.some(
      (a) => a.code.toUpperCase() === newTechAssetCode.trim().toUpperCase()
    );
    if (isDuplicate) {
      alert(`รหัสพิกัดทรัพย์สิน "${newTechAssetCode.trim().toUpperCase()}" มีอยู่ในระบบแล้ว!`);
      return;
    }

    const finalStatus = newTechLoanedBranchId ? 'In Use' : newTechAssetStatus;

    const newAsset: TechAsset = {
      id: `ta_${Date.now()}`,
      code: newTechAssetCode.trim().toUpperCase(),
      name: newTechAssetName.trim(),
      category: newTechAssetCategory,
      serialNumber: newTechAssetSerial.trim() || undefined,
      ownerTechnician: technicianName.trim() || 'เจ้าหน้าที่ IT ประจำตัว',
      status: finalStatus,
      notes: newTechAssetNotes.trim() || undefined,
      loanedBranchId: newTechLoanedBranchId || undefined,
      imageUrl: newTechAssetImageUrl.trim() || undefined,
      createdAt: new Date().toISOString()
    };

    const updated = [...techAssets, newAsset];
    saveAndNotifyTechAssets(updated);

    setNewTechAssetCode('');
    setNewTechAssetName('');
    setNewTechAssetSerial('');
    setNewTechAssetNotes('');
    setNewTechAssetStatus('Available');
    setNewTechLoanedBranchId('');
    setNewTechAssetImageUrl('');
    alert(`เพิ่มเครื่องสำรองส่วนตัวของ "${technicianName}" เข้าคลังและผูกสิทธิสำเร็จ!`);
  };

  const handleDeleteTechAsset = (id: string) => {
    if (confirm('คุณต้องการลบทรัพย์สินส่วนตัวนี้ออกจากคลังหรือไม่?')) {
      const updated = techAssets.filter(item => item.id !== id);
      saveAndNotifyTechAssets(updated);
    }
  };

  const handleChangeTechAssetStatus = (id: string, newStatus: 'Available' | 'In Use' | 'Maintenance' | 'Broken') => {
    const updated = techAssets.map(item => {
      if (item.id === id) {
        return { 
          ...item, 
          status: newStatus,
          loanedBranchId: newStatus === 'In Use' ? item.loanedBranchId : undefined
        };
      }
      return item;
    });
    saveAndNotifyTechAssets(updated);
  };

  const handleChangeTechAssetBranch = (id: string, branchId: string) => {
    const updated = techAssets.map(item => {
      if (item.id === id) {
        return {
          ...item,
          loanedBranchId: branchId || undefined,
          status: branchId ? 'In Use' : 'Available' as any
        };
      }
      return item;
    });
    saveAndNotifyTechAssets(updated);
  };


  // Spare Parts Form builders inside technician editor
  const [rawNotes, setRawNotes] = useState<string>('');
  const [rawStatus, setRawStatus] = useState<TicketStatus>('Pending');
  const [sparePartsList, setSparePartsList] = useState<SparePart[]>([]);

  // Physical Location & Logistics State
  const [locationStatus, setLocationStatus] = useState<'At Branch' | 'Shipping to BKK' | 'In BKK Center' | 'Shipping Back' | 'Returned'>('At Branch');
  const [keeper, setKeeper] = useState<string>('');
  const [trackingNo, setTrackingNo] = useState<string>('');
  const [returnTrackingNo, setReturnTrackingNo] = useState<string>('');
  const [newLogisticsNote, setNewLogisticsNote] = useState<string>('');

  // Add individual spare part temp
  const [partName, setPartName] = useState<string>('');
  const [partQty, setPartQty] = useState<number>(1);
  const [partPrice, setPartPrice] = useState<number>(100);

  // Filter out the selected ticket to edit
  const activeEditTicket = tickets.find(t => t.id === selectedTicketId);

  // Filter filters for technician board
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [filterUrgency, setFilterUrgency] = useState<string>('All');
  const [filterBranch, setFilterBranch] = useState<string>('All');
  const [filterStartDate, setFilterStartDate] = useState<string>(''); // YYYY-MM-DD format
  const [filterEndDate, setFilterEndDate] = useState<string>(''); // YYYY-MM-DD format

  // --- Unilife FM-IT-05 Print Form State ---
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printDocNo, setPrintDocNo] = useState('FM-IT-05');
  const [printRevision, setPrintRevision] = useState('00');
  const [printPage, setPrintPage] = useState('1/1');
  const [printEffectiveDate, setPrintEffectiveDate] = useState('04/02/2565');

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
  const [printRecipientSign, setPrintRecipientSign] = useState('');
  const [printReporterMgrSign, setPrintReporterMgrSign] = useState('');
  const [printItMgrSign, setPrintItMgrSign] = useState('');
  const [printTechSign, setPrintTechSign] = useState('');

  const [printEvaluation, setPrintEvaluation] = useState<'excellent' | 'satisfied' | 'improve' | null>('excellent');
  const [printFeedback, setPrintFeedback] = useState('');

  const handleOpenPrintModal = () => {
    if (!activeEditTicket) return;
    const b = branches.find(branch => branch.id === activeEditTicket.branchId);
    const a = assets.find(asset => asset.id === activeEditTicket.assetId);
    
    // Set default initial values based on current ticket metadata
    const createdDate = new Date(activeEditTicket.createdAt);
    setPrintDate(createdDate.toLocaleDateString('th-TH', { year: 'numeric', month: 'numeric', day: 'numeric' }));
    
    setPrintSnCode(a ? `${a.code} ${a.name === 'โทรศัพท์ IP PHONE' || a.name === 'โทรศัพท์ Panasonic รุ่น KX-T2371' ? '' : `(${a.name})`}` : `${activeEditTicket.category || 'ระบบบริการทั่วไป'} (ไม่มีรหัสทรัพย์สิน)`);
    setPrintDept(b ? `${b.name} (${b.code})` : 'ฝ่ายคลัง/ฝ่ายสาขา');
    setPrintIssueDetail(activeEditTicket.issueDetail || '');
    
    // Pre-calculated total cost
    const totalCost = (activeEditTicket.spareParts || []).reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0);
    setPrintRepairCost(totalCost);
    setPrintActionType(totalCost > 0 ? 'repair' : 'repair');

    // Auto-formulate troubleshooting or resolution brief
    setPrintProblemFound(activeEditTicket.technicianNotes || 'จากการตรวจสอบ อุปกรณ์ชำรุดขัดข้อง ทีมช่างได้ทำการแก้ไขปรับปรุงเพื่อให้สามารถทำงานได้ตามปกติแล้ว');
    const partsUsed = (activeEditTicket.spareParts || []).map(p => `${p.name} (${p.quantity} ชิ้น)`).join(', ');
    setPrintAdditionalNotes(partsUsed ? `ใช้อะไหล่ทดแทน: ${partsUsed}` : 'ดำเนินการทำความสะอาด ตรวจเช็คระบบไฟฟ้า และอัปเดตซอฟต์แวร์');
    
    setPrintReporterSign(activeEditTicket.reporterName || '');
    setPrintRecipientSign(activeEditTicket.assignedTo || technicianName);
    setPrintTechSign(activeEditTicket.assignedTo || technicianName);
    setPrintReporterMgrSign('');
    setPrintFeedback('');
    setPrintEvaluation('excellent');

    setIsPrintModalOpen(true);
  };

  const handlePrintDirect = () => {
    const element = document.getElementById('unilife-print-area-container');
    if (!element) {
      alert('⚠️ ไม่พบข้อมูลโครงสร้างเอกสารสำหรับการพิมพ์ค่ะ');
      return;
    }

    try {
      // Create a temporary hidden iframe for clean isolated document printing
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentWindow?.document || iframe.contentDocument;
      if (!iframeDoc) {
        alert('⚠️ ไม่สามารถเปิดช่องสัญญาณพิมพ์ในเบราว์เซอร์นี้ได้ค่ะ');
        return;
      }

      // Copy stylesheet rules to the iframe so styles are correctly inherited in the print window
      let stylesHtml = '';
      
      // Copy all style blocks from the host document
      const styleTags = document.querySelectorAll('style');
      styleTags.forEach(style => {
        let cssText = style.innerHTML;
        // Clean and fallback OKLCH variables in dev style sheets for printing
        cssText = cssText.replace(/oklch\(([^)]+)\)/gi, (match, contents) => {
          const parts = contents.trim().split(/\s+/);
          const firstPart = parts[0];
          let lightness = 0.5;
          if (firstPart) {
            const val = parseFloat(firstPart);
            if (!isNaN(val)) {
              lightness = firstPart.includes('%') ? val / 100 : val;
            }
          }
          if (lightness > 0.82) return 'rgb(248, 250, 252)'; // slate-50
          if (lightness > 0.65) return 'rgb(226, 232, 240)'; // slate-200
          if (lightness > 0.45) return 'rgb(148, 163, 184)'; // slate-400
          if (lightness > 0.3) return 'rgb(71, 85, 105)';   // slate-600
          return 'rgb(15, 23, 42)';                         // slate-900
        });
        cssText = cssText.replace(/oklab\(([^)]+)\)/gi, (match, contents) => {
          const parts = contents.trim().split(/\s+/);
          const firstPart = parts[0];
          let lightness = 0.5;
          if (firstPart) {
            const val = parseFloat(firstPart);
            if (!isNaN(val)) {
              lightness = firstPart.includes('%') ? val / 100 : val;
            }
          }
          if (lightness > 0.82) return 'rgb(248, 250, 252)';
          if (lightness > 0.65) return 'rgb(226, 232, 240)';
          if (lightness > 0.45) return 'rgb(148, 163, 184)';
          if (lightness > 0.3) return 'rgb(71, 85, 105)';
          return 'rgb(15, 23, 42)';
        });
        cssText = cssText.replace(/oklch\([^)]+\)/gi, 'rgb(71, 85, 105)');
        cssText = cssText.replace(/oklab\([^)]+\)/gi, 'rgb(71, 85, 105)');
        
        stylesHtml += `<style>${cssText}</style>`;
      });

      // Also grab external stylesheet links
      const linkTags = document.querySelectorAll('link[rel="stylesheet"]');
      linkTags.forEach(link => {
        stylesHtml += link.outerHTML;
      });

      // HTML template rendering
      iframeDoc.open();
      iframeDoc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <title>พิมพ์ใบแจ้งซ่อมบำรุง - UNILIFE</title>
            ${stylesHtml}
            <style>
              @page {
                size: a4 portrait;
                margin: 6mm 10mm 6mm 10mm;
              }
              body {
                background-color: white !important;
                color: black !important;
                margin: 0 !important;
                padding: 0 !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              #unilife-print-area-wrapper {
                display: flex;
                justify-content: center;
                align-items: flex-start;
                width: 100%;
                background: white !important;
              }
              #unilife-print-area-container {
                box-shadow: none !important;
                border: none !important;
                padding: 0 !important;
                margin: 0 !important;
                width: 100% !important;
                max-width: none !important;
                min-height: auto !important;
                background: white !important;
              }
            </style>
          </head>
          <body>
            <div id="unilife-print-area-wrapper">
              <div id="unilife-print-area-container">
                ${element.innerHTML}
              </div>
            </div>
            <script>
              window.onload = function() {
                setTimeout(function() {
                  window.print();
                  setTimeout(function() {
                    window.parent.document.body.removeChild(window.frameElement);
                  }, 1500);
                }, 500);
              };
            </script>
          </body>
        </html>
      `);
      iframeDoc.close();
    } catch (printErr) {
      console.error('Direct print failed:', printErr);
      alert('⚠️ ไม่สามารถสั่งพิมพ์ตรงได้ ระบบจะพยายามเรียกระบบ Print ดีฟอลต์ของเครื่องแทนนะคะ');
      try {
        window.print();
      } catch (e) {
        console.error('Default fallback window.print failed:', e);
      }
    }
  };

  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    const element = document.getElementById('unilife-print-area-container');
    if (!element) return;
    setIsDownloadingPdf(true);

    const originalStyles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'));
    const parentNodes = originalStyles.map(el => el.parentNode);
    const nextSiblings = originalStyles.map(el => el.nextSibling);

    const tempSafeStyle = document.createElement('style');
    tempSafeStyle.id = 'temp-html2canvas-safe-styles';

    try {
      let combinedCss = '';

      // Prepare cleaned stylesheet content
      for (const style of originalStyles) {
        if (style.tagName.toLowerCase() === 'style') {
          let text = style.textContent || '';
          text = text.replace(/oklch\(([^)]+)\)/gi, 'rgb(71, 85, 105)');
          text = text.replace(/oklab\(([^)]+)\)/gi, 'rgb(71, 85, 105)');
          text = text.replace(/oklch\([^)]+\)/gi, 'rgb(71, 85, 105)');
          text = text.replace(/oklab\([^)]+\)/gi, 'rgb(71, 85, 105)');
          combinedCss += '\n' + text;
        } else if (style.tagName.toLowerCase() === 'link') {
          const href = (style as HTMLLinkElement).href;
          if (href && href.startsWith(window.location.origin)) {
            try {
              const res = await fetch(href);
              if (res.ok) {
                let text = await res.text();
                text = text.replace(/oklch\(([^)]+)\)/gi, 'rgb(71, 85, 105)');
                text = text.replace(/oklab\(([^)]+)\)/gi, 'rgb(71, 85, 105)');
                text = text.replace(/oklch\([^)]+\)/gi, 'rgb(71, 85, 105)');
                text = text.replace(/oklab\([^)]+\)/gi, 'rgb(71, 85, 105)');
                combinedCss += '\n' + text;
              }
            } catch (err) {
              console.warn('Failed to fetch link style for html2canvas sanitization:', err);
            }
          }
        }
      }

      tempSafeStyle.textContent = combinedCss;
      document.head.appendChild(tempSafeStyle);

      // Remove the original styles from the DOM completely so html2canvas doesn't see them
      originalStyles.forEach(el => {
        if (el.parentNode) {
          el.parentNode.removeChild(el);
        }
      });

      // Create high-res canvas (scale 2.5) for crisp rendering of the form including small Thai text
      const canvas = await html2canvas(element, {
        scale: 2.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        onclone: (clonedDoc) => {
          // Safeguard inline elements inside the cloned documents
          const inlineStyleEls = Array.from(clonedDoc.querySelectorAll('[style]'));
          inlineStyleEls.forEach(el => {
            const htmlEl = el as HTMLElement;
            let styleAttr = htmlEl.getAttribute('style') || '';
            if (styleAttr.includes('oklch') || styleAttr.includes('oklab')) {
              styleAttr = styleAttr.replace(/oklch\([^)]+\)/gi, 'rgb(15, 23, 42)');
              styleAttr = styleAttr.replace(/oklab\([^)]+\)/gi, 'rgb(15, 23, 42)');
              htmlEl.setAttribute('style', styleAttr);
            }
          });
        }
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 210; // A4 standard width (mm)
      const pageHeight = 297; // A4 standard height (mm)
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight, undefined, 'FAST');
      
      const fileName = `ใบงาน_${activeEditTicket?.ticketNo || 'FM-IT-05'}.pdf`;
      pdf.save(fileName);
    } catch (err) {
      console.error('Error generating PDF:', err);
      alert('⚠️ เกิดข้อผิดพลาดขณะส่งออก PDF โปรดลองกดปุ่มดาวน์โหลดอีกครั้งนะคะ');
    } finally {
      // Restore all original styles in their precise original DOM positions
      originalStyles.forEach((el, index) => {
        const parent = parentNodes[index];
        const next = nextSiblings[index];
        if (parent) {
          if (next) {
            parent.insertBefore(el, next);
          } else {
            parent.appendChild(el);
          }
        }
      });
      // Remove temporary styles
      if (tempSafeStyle.parentNode) {
        tempSafeStyle.parentNode.removeChild(tempSafeStyle);
      }
      setIsDownloadingPdf(false);
    }
  };

  const filteredTickets = tickets.filter(t => {
    if (filterStatus !== 'All' && t.status !== filterStatus) return false;
    if (filterUrgency !== 'All' && t.urgency !== filterUrgency) return false;
    if (filterBranch !== 'All' && t.branchId !== filterBranch) return false;
    
    if (filterStartDate) {
      if (!t.createdAt) return false;
      const d = new Date(t.createdAt);
      d.setHours(0,0,0,0);
      const s = new Date(filterStartDate);
      s.setHours(0,0,0,0);
      if (d < s) return false;
    }
    if (filterEndDate) {
      if (!t.createdAt) return false;
      const d = new Date(t.createdAt);
      d.setHours(23,59,59,999);
      const e = new Date(filterEndDate);
      e.setHours(23,59,59,999);
      if (d > e) return false;
    }
    return true;
  });

  // Open ticket work screen
  const handleOpenTicketEdit = (ticket: MaintenanceTicket) => {
    setSelectedTicketId(ticket.id);
    setRawNotes(ticket.technicianNotes || '');
    setRawStatus(ticket.status);
    setSparePartsList(ticket.spareParts || []);
    setTechnicianName(ticket.assignedTo || 'เจ้าหน้าที่ IT');
    
    // Initialize logistics info
    setLocationStatus(ticket.deviceLocationStatus || 'At Branch');
    setKeeper(ticket.repairKeeper || 'ช่างประจำสาขา');
    setTrackingNo(ticket.trackingNo || '');
    setReturnTrackingNo(ticket.returnTrackingNo || '');
    setNewLogisticsNote('');
  };

  // Add temp spare part to table list
  const handleAddSparePart = () => {
    if (!partName.trim()) return;
    const newPart: SparePart = {
      id: `p_${Date.now()}`,
      name: partName.trim(),
      quantity: partQty,
      unitPrice: partPrice,
    };
    setSparePartsList(prev => [...prev, newPart]);
    setPartName('');
    setPartQty(1);
    setPartPrice(100);
  };

  // Remove spare part
  const handleRemoveSparePart = (id: string) => {
    setSparePartsList(prev => prev.filter(p => p.id !== id));
  };

  // Save technician updates
  const handleSaveChanges = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEditTicket) return;

    const b = branches.find(branch => branch.id === activeEditTicket.branchId);
    const a = assets.find(asset => asset.id === activeEditTicket.assetId);

    const ticketCategory = activeEditTicket.category || (a ? a.category : '') || 'ระบบไอที / อุปกรณ์ IT';
    const techCanResolve = isTechClosable(ticketCategory, activeEditTicket.assetId);

    if (rawStatus === 'Resolved' && !techCanResolve) {
      alert('⚠️ สำหรับอุปกรณ์ IT ที่มีรหัสทรัพย์สิน จะต้องให้ผู้ส่งซ่อม (User) ในสาขา กดยืนยันตรวจรับและส่งมอบอุปกรณ์เพื่อปิดใบงานด้วยตัวเขาเองเท่านั้น ส่วนการแจ้งซ่อมทั่วไป ช่างสามารถลงความเห็นปิดงานได้ทันทีค่ะ');
      return;
    }

    // Build or update logistics history list
    let history = activeEditTicket.logisticsHistory || [];
    const prevLocationStatus = activeEditTicket.deviceLocationStatus || 'At Branch';
    const hasStatusChanged = prevLocationStatus !== locationStatus;
    const hasLogNotes = newLogisticsNote.trim().length > 0;

    if (hasStatusChanged || hasLogNotes || history.length === 0) {
      const statusLabels: Record<string, string> = {
        'At Branch': 'อยู่ที่สาขา (At Branch)',
        'Shipping to BKK': 'ส่งไปกรุงเทพ (In Transit to BKK)',
        'In BKK Center': 'อยู่ที่ศูนย์ซ่อมกรุงเทพ (At BKK Center / Under Repair)',
        'Shipping Back': 'ส่งกลับสาขา (In Transit Back to Branch)',
        'Returned': 'ส่งกลับถึงสาขาปลายทางเรียบร้อย (Returned & Received)'
      };

      const finalLogText = hasLogNotes
        ? newLogisticsNote.trim()
        : `ปรับเปลี่ยนสถานะตำแหน่งพิกัด: ${statusLabels[locationStatus] || locationStatus}`;

      history = [
        ...history,
        {
          id: `log_${Date.now()}`,
          timestamp: new Date().toISOString(),
          statusText: statusLabels[locationStatus] || locationStatus,
          note: finalLogText,
          locationStatus: locationStatus,
        }
      ];
    }

    const updated: MaintenanceTicket = {
      ...activeEditTicket,
      status: rawStatus,
      technicianNotes: rawNotes,
      spareParts: sparePartsList,
      assignedTo: technicianName,
      deviceLocationStatus: locationStatus,
      repairKeeper: keeper.trim() || 'ช่างประจำสาขา',
      trackingNo: trackingNo.trim(),
      returnTrackingNo: returnTrackingNo.trim(),
      logisticsHistory: history,
      updatedAt: new Date().toISOString(),
    };

    // Prepare notifications triggered by technician status change
    const notificationLogs: NotificationLog[] = [];

    // Notify changed status to LINE Alert groups
    notificationLogs.push({
      id: `nt_tech_line_${Date.now()}`,
      ticketId: updated.id,
      ticketNo: updated.ticketNo,
      type: 'LINE',
      recipient: 'LINE Group Maintenance Service',
      message: `📢 อัปเดตใบงานเลขที่ [${updated.ticketNo}]\n📍 สาขา: ${b?.name}\n⚙️ สถานะใหม่: ${rawStatus}\n🚚 ตำแหน่งอุปกรณ์: ${updated.deviceLocationStatus || 'อยู่ที่สาขา'}\n📦 ผู้ถือครองขณะนี้: ${updated.repairKeeper}\n👤 ผู้ดำเนินการ: ${technicianName}\n📝 บันทึกซ่อม: ${rawNotes || '(ไม่มีบันทึก)'}${
        updated.trackingNo ? `\n📦 เลขจัดส่งคลังกรุงเทพฯ (Kerry/Flash): ${updated.trackingNo}` : ''
      }${
        updated.returnTrackingNo ? `\n📦 เลขจัดส่งส่งกลับคืนสาขา: ${updated.returnTrackingNo}` : ''
      }${
        sparePartsList.length > 0 ? `\n🔧 อะไหล่ใช้ซ่อม: ${sparePartsList.map(p => `${p.name}x${p.quantity}`).join(', ')}` : ''
      }`,
      status: 'Sent',
      timestamp: new Date().toISOString(),
    });

    // Notify reporter over simulation E-mail logs
    notificationLogs.push({
      id: `nt_tech_mail_${Date.now()}`,
      ticketId: updated.id,
      ticketNo: updated.ticketNo,
      type: 'EMAIL',
      recipient: 'creator.unilife@gmail.com',
      message: `✉️ แจ้งเตือนสถานะซ่อมแซม: ใบแจ้งเลขที่ [${updated.ticketNo}] สำหรับอุปกรณ์ ${a?.name} ในสาขา ${b?.name} บัดนี้ได้รับการเปลี่ยนสถานะเป็น "${rawStatus}" และตำแหน่งอุปกรณ์ระบุเป็น "${locationStatus}" โดยช่างประจำทีม มีดีเทล: ${rawNotes || 'รอดำเนินงาน'}`,
      status: 'Sent',
      timestamp: new Date().toISOString(),
    });

    onUpdateTicket(updated, notificationLogs);
    setSelectedTicketId('');
    alert('อัปเดตสถานะบำรุงรักษาและพิกัดตำแหน่งอุปกรณ์เรียบร้อย!');
  };

  const filteredTechAssets = techAssets.filter(asset => {
    const matchesTech = asset.ownerTechnician.trim().toLowerCase() === technicianName.trim().toLowerCase();
    if (!matchesTech) return false;
    if (techAssetSearchQuery.trim()) {
      const q = techAssetSearchQuery.trim().toLowerCase();
      return (
        asset.code.toLowerCase().includes(q) ||
        asset.name.toLowerCase().includes(q) ||
        (asset.serialNumber && asset.serialNumber.toLowerCase().includes(q)) ||
        asset.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* 🧭 Sub-tab selection menu */}
      <div className="flex bg-slate-100 p-1 rounded-xl max-w-xl shadow-inner print:hidden">
        <button
          type="button"
          onClick={() => setTechTab('tickets')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
            techTab === 'tickets'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          📋 จัดการใบซ่อม/ควบคุมงาน ({tickets.length} เคส)
        </button>
        <button
          type="button"
          onClick={() => setTechTab('assets')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
            techTab === 'assets'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          💻 คลังเครื่องสำรองของฉัน ({techAssets.filter(item => item.ownerTechnician.trim().toLowerCase() === technicianName.trim().toLowerCase()).length} เครื่อง)
        </button>
      </div>

      {techTab === 'tickets' ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8" id="technician_portal_grid">
          {/* List / Queue column */}
          <div className="xl:col-span-1 bg-white border border-slate-200/80 rounded-2xl shadow-xs p-5 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-1.5">
                <KeyRound className="w-5 h-5 text-indigo-550" />
                <span>กระดานรับงานสำหรับช่างเทคนิค</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                เปลี่ยนสถานะ ชี้แจงวิธีซ่อมแซม และสรุปค่าใช้จ่ายวัสดุอะไหล่ใช้สอย
              </p>
            </div>

            {/* Filter controls */}
            <div className="grid grid-cols-2 gap-2.5 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-100">
              <div>
                <label className="block text-[10px] uppercase font-semibold text-slate-500 mb-1">สถานะ (Status)</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-1.5 font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
                >
                  <option value="All">ทั้งหมด (All)</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase font-semibold text-slate-500 mb-1">ความรุนแรง (Urgency)</label>
                <select
                  value={filterUrgency}
                  onChange={(e) => setFilterUrgency(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-1.5 font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
                >
                  <option value="All">ทั้งหมด (All)</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-[10px] uppercase font-semibold text-slate-500 mb-1">สาขา / สำนักงาน (Branch filter)</label>
                <select
                  value={filterBranch}
                  onChange={(e) => setFilterBranch(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-1.5 font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer font-sans"
                >
                  <option value="All">ทุกสาขา ทุกเคสทำงาน (Show All Branches)</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.code} - {b.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Single custom date lookup styled like reference screenshot */}
              <div className="col-span-2 border-t border-slate-200/60 pt-2.5 mt-1 space-y-2 font-sans">
                <label className="block text-[10px] uppercase font-bold text-slate-650 flex items-center gap-1.5">
                  <span>📅 เรียกดูเครื่องย้อนหลังด้วยระบุช่วงวันที่</span>
                </label>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    {/* Start Date */}
                    <div className="flex-1 flex items-center border border-slate-250 rounded-lg overflow-hidden bg-white shadow-3xs">
                      <span className="bg-slate-100 text-slate-650 px-2.5 py-1.5 text-xs font-bold border-r border-slate-200 shrink-0">
                        ตั้งแต่
                      </span>
                      <input
                        type="date"
                        value={filterStartDate}
                        onChange={(e) => setFilterStartDate(e.target.value)}
                        className="w-full bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 font-sans focus:outline-none cursor-pointer"
                      />
                    </div>

                    {/* End Date */}
                    <div className="flex-1 flex items-center border border-slate-250 rounded-lg overflow-hidden bg-white shadow-3xs">
                      <span className="bg-slate-100 text-slate-650 px-2.5 py-1.5 text-xs font-bold border-r border-slate-200 shrink-0">
                        ถึงวันที่
                      </span>
                      <input
                        type="date"
                        value={filterEndDate}
                        onChange={(e) => setFilterEndDate(e.target.value)}
                        className="w-full bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 font-sans focus:outline-none cursor-pointer"
                      />
                    </div>
                  </div>

                  {(filterStartDate || filterEndDate) && (
                    <button
                      type="button"
                      onClick={() => { setFilterStartDate(''); setFilterEndDate(''); }}
                      className="w-full bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 text-xs font-extrabold py-2 rounded-lg border border-rose-200 cursor-pointer transition-all font-sans text-center"
                    >
                      ล้างค่าทั้งหมด (Show All)
                    </button>
                  )}
                </div>
              </div>
            </div>

        {/* Dynamic Ticket display */}
        <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
          {filteredTickets.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <span className="text-xs text-slate-400 font-medium">ไม่พบเคสแจ้งซ่อมตามประเภทตัวกรอง</span>
            </div>
          ) : (
            filteredTickets.map((ticket) => {
              const b = branches.find(branch => branch.id === ticket.branchId);
              const a = assets.find(asset => asset.id === ticket.assetId);
              const isSelected = selectedTicketId === ticket.id;

              return (
                <div
                  key={ticket.id}
                  onClick={() => handleOpenTicketEdit(ticket)}
                  className={`border text-left rounded-xl p-4 transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/20 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-350 hover:shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2.5 py-0.5 rounded">
                      {ticket.ticketNo}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 font-bold rounded-full ${
                      ticket.urgency === 'Critical' ? 'bg-red-100 text-red-700' :
                      ticket.urgency === 'High' ? 'bg-orange-100 text-orange-850' :
                      ticket.urgency === 'Medium' ? 'bg-blue-100 text-blue-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {ticket.urgency}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-slate-800 truncate">
                    {a ? `${a.name}` : `${ticket.category || 'ระบบบริการทั่วไป'} (ไม่มีรหัสทรัพย์สิน)`}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 flex items-center">
                    📍 {b?.code} • {b?.name}
                  </p>
                  <p className="text-[11px] text-slate-600 line-clamp-1 mt-1 font-normal bg-slate-50 p-1.5 rounded">
                    อาการ: {ticket.issueDetail}
                  </p>

                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100 text-[10px]">
                    <span className={`flex items-center gap-1 font-bold ${
                      ticket.status === 'Pending' ? 'text-yellow-600' :
                      ticket.status === 'In Progress' ? 'text-indigo-600' :
                      'text-emerald-600'
                    }`}>
                      {ticket.status === 'Pending' && <Clock className="w-3 h-3" />}
                      {ticket.status === 'In Progress' && <FileEdit className="w-3 h-3" />}
                      {ticket.status === 'Resolved' && <CheckCircle className="w-3 h-3" />}
                      {ticket.status}
                    </span>
                    <span className="text-slate-400">
                      โดย: {ticket.assignedTo || 'ยังไม่กำหนดช่าง'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Editor/Work-bench column */}
      <div className="xl:col-span-2 bg-white border border-slate-200/80 rounded-2xl shadow-xs p-6">
        {activeEditTicket ? (
          <form onSubmit={handleSaveChanges} className="space-y-6">
            <div className="flex flex-wrap justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-100 gap-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">กำลังดำเนินการแก้ไขใบงาน</span>
                <span className="text-sm font-bold text-slate-800 font-mono flex items-center">
                  🛠️ {activeEditTicket.ticketNo}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">ผู้แจ้งใบงาน:</span>
                <span className="text-xs bg-slate-200 px-2.5 py-1 rounded font-bold text-slate-800">
                  {activeEditTicket.reporterName}
                </span>
              </div>
            </div>

            {/* Quick Diagnostic card */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 text-xs space-y-4">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wide border-b border-slate-200/80 pb-2 block">
                📋 รายละเอียดอาการแจ้งซ่อมทั้งหมดจากสาขา (Complete Repair Report Details)
              </span>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6">
                <div>
                  <span className="font-semibold text-slate-400 block mb-0.5">📍 สาขาที่แจ้งซ่อม / Branch</span>
                  <span className="font-bold text-slate-800 text-[13px] bg-slate-100 px-2 py-1 rounded inline-block">
                    {(() => {
                      const branch = branches.find(b => b.id === activeEditTicket.branchId);
                      return branch ? `[${branch.code}] ${branch.name}` : '(ไม่พบข้อมูลสาขา)';
                    })()}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 block mb-0.5">📂 หมวดหมู่ประเภทงาน / Category</span>
                  <span className="font-bold text-slate-800 text-[13px] block mt-1">
                    📦 {activeEditTicket.category || 'ระบบบริการทั่วไป'}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 block mb-0.5">🏢 อาคาร / สถานที่ (Building Location)</span>
                  <span className="font-bold text-slate-800 text-[13px] block mt-1">
                    🏢 {activeEditTicket.buildingName || 'อาคารหลัก / ติดตั้งทั่วไป'}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 block mb-0.5">👤 ชื่อผู้แจ้งซ่อม / Reporter</span>
                  <span className="font-bold text-slate-800 text-[13px] block mt-1">
                    👤 {activeEditTicket.reporterName}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 block mb-0.5">🚨 ระดับความด่วน / Urgency</span>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold font-mono mt-0.5 ${
                    activeEditTicket.urgency === 'Critical' ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                    activeEditTicket.urgency === 'High' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                    activeEditTicket.urgency === 'Medium' ? 'bg-sky-100 text-sky-800 border border-sky-200' :
                    'bg-slate-100 text-slate-700 border border-slate-200'
                  }`}>
                    {activeEditTicket.urgency === 'Critical' ? '⚠️ CRITICAL (วิกฤต)' :
                     activeEditTicket.urgency === 'High' ? '🔥 HIGH (สูง)' :
                     activeEditTicket.urgency === 'Medium' ? '⚡ MEDIUM (กลาง)' :
                     '⚙️ LOW (ทั่วไป)'}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 block mb-0.5">📦 สถานะพิกัดอุปกรณ์ / Device Location</span>
                  <span className="font-bold text-indigo-700 text-[13px] block mt-1">
                    🛰️ {(() => {
                      switch (activeEditTicket.deviceLocationStatus) {
                        case 'At Branch': return 'อยู่ที่สาขา (At Branch)';
                        case 'Shipping to BKK': return 'อยู่ระหว่างจัดส่งมา กทม. (Shipping to BKK)';
                        case 'In BKK Center': return 'ถึงคลัง/ศูนย์ซ่อม กทม. แล้ว (In BKK Center)';
                        case 'Shipping Back': return 'อยู่ระหว่างส่งกลับสาขา (Shipping Back)';
                        case 'Returned': return 'ส่งมอบและคืนสาขาเรียบร้อย (Returned)';
                        default: return 'ระบุสถานะ ณ สาขา (At Branch)';
                      }
                    })()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200/50">
                <div>
                  <span className="font-semibold text-slate-400 block mb-1">🛠️ ทรัพย์สินอุปกรณ์ที่ชำรุด / Repairing Asset</span>
                  <span className="font-extrabold text-indigo-800 text-[13px] bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl block">
                    {(() => {
                      const ast = assets.find(a => a.id === activeEditTicket.assetId);
                      return ast ? `🔍 [${ast.code}] ${ast.name}` : `⚠️ ${activeEditTicket.category || 'ระบบบริการทั่วไป'} (ไม่มีรหัสทรัพย์สินในระบบ)`;
                    })()}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 block mb-1">📬 เลขพัสดุรับเข้าขามา (Inbound Shipping Tracking)</span>
                  <span className="font-bold font-mono text-slate-800 text-[13px] bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl block">
                    🚛 {activeEditTicket.trackingNo ? activeEditTicket.trackingNo : 'ไม่มีข้อมูลการจัดส่งพัสดุ (กรณีดำเนินการตรวจซ่อมที่สาขา)'}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200/50">
                <span className="font-semibold text-slate-500 block mb-1.5 flex items-center gap-1">
                  💬 คำชี้แจงอาการบกพร่องและรายละเอียดปัญหา (Reporter's Fault Description)
                </span>
                <p className="text-slate-800 text-xs font-normal bg-amber-50/50 text-amber-950 p-4 rounded-xl border border-amber-100 leading-relaxed italic">
                  "{activeEditTicket.issueDetail}"
                </p>
              </div>

              {activeEditTicket.imageUrl && (
                <div className="pt-2 border-t border-slate-200/50">
                  <span className="font-semibold text-slate-400 block mb-1.5">🖼️ ภาพถ่ายอาการชำรุดประกอบพิจารณา:</span>
                  <div className="relative group max-w-sm rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-white">
                    <img
                      src={activeEditTicket.imageUrl}
                      alt="Fault point attachment"
                      referrerPolicy="no-referrer"
                      className="max-h-56 w-auto object-contain p-1 rounded mx-auto group-hover:scale-103 transition-transform duration-300"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Technician Settings section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  👤 ช่างผู้ควบคุมงาน (Assign Technician)
                </label>
                <input
                  type="text"
                  required
                  value={technicianName}
                  onChange={(e) => setTechnicianName(e.target.value)}
                  placeholder="สลักจิต ช่างบริการสากล"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  ⚙️ ปรับปรุงความคืบหน้าสถานะ (Change Status)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Pending', 'In Progress', 'Resolved'] as TicketStatus[]).map((st) => {
                    const ticketCategory = activeEditTicket.category || (assets.find(as => as.id === activeEditTicket.assetId)?.category) || 'ระบบไอที / อุปกรณ์ IT';
                    const techCanResolve = isTechClosable(ticketCategory, activeEditTicket.assetId);
                    const isBtnDisabled = st === 'Resolved' && !techCanResolve;

                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={isBtnDisabled}
                        onClick={() => {
                          if (!isBtnDisabled) {
                            setRawStatus(st);
                            if (st === 'In Progress') {
                              // Auto update location status to In BKK Center and assign technician as keeper
                              setLocationStatus('In BKK Center');
                              setKeeper(`ช่างกรุงเทพฯ (${technicianName || 'ทีมเทคนิคพิเศษ'})`);
                            }
                          }
                        }}
                        className={`py-2 px-1 rounded-lg border text-xs transition text-center font-bold ${
                          isBtnDisabled
                            ? 'bg-slate-100 text-slate-400 border-slate-200 opacity-60 cursor-not-allowed'
                            : rawStatus === st
                              ? st === 'Pending' ? 'bg-yellow-150 text-yellow-800 border-yellow-400 font-extrabold' :
                                st === 'In Progress' ? 'bg-indigo-100 text-indigo-800 border-indigo-400 font-extrabold' :
                                'bg-emerald-100 text-emerald-800 border-emerald-400 font-extrabold'
                              : 'bg-slate-50 text-slate-600 border-slate-250 hover:bg-slate-100 cursor-pointer'
                        }`}
                        title={isBtnDisabled ? 'กรณี อุปกรณ์ IT (Hardware) ที่มีรหัสทรัพย์สิน ต้องให้ User ในสาขาเป็นผู้กดยืนยันปิดงานซ่อมด้วยตัวเองเท่านั้น' : ''}
                      >
                        {st === 'Resolved' && isBtnDisabled ? '🔒 Resolved (User Only)' : st}
                      </button>
                    );
                  })}
                </div>
                {(() => {
                  const ticketCategory = activeEditTicket.category || (assets.find(as => as.id === activeEditTicket.assetId)?.category) || 'ระบบไอที / อุปกรณ์ IT';
                  const techCanResolve = isTechClosable(ticketCategory, activeEditTicket.assetId);
                  if (!techCanResolve) {
                    return (
                      <div className="mt-2 text-[10px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200 leading-normal flex items-start gap-1 font-medium font-sans animate-fade-in">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          กรณี <strong>อุปกรณ์ IT ที่มีรหัสทรัพย์สิน</strong> ช่างสำรองอะไหล่และทำการซ่อมบำรุงหรือจัดส่งได้เต็มที่ แต่ <strong>ต้องให้ User เจ้าของสาขาเป็นผู้กดยืนยันปิดงานและรับมอบอุปกรณ์ด้วยตนเองค่ะ</strong>
                        </span>
                      </div>
                    );
                  } else {
                    return (
                      <div className="mt-2 text-[10px] text-emerald-700 bg-emerald-50/55 p-2 rounded-lg border border-emerald-200 leading-normal flex items-start gap-1 font-medium font-sans">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          เคสนี้เป็นประเภททั่วไป / สัญญาณเน็ต หรือไม่มีรหัสทรัพย์สินคุม <strong>ช่างสามารถปิดงานสำเร็จและบันทึกปิดใบงานนี้ได้ทันทีค่ะ</strong>
                        </span>
                      </div>
                    );
                  }
                })()}
              </div>
            </div>

            {/* Tech explanation notes */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                📝 วิธีการแก้ไขรายละเอียด (Resolution Details)
              </label>
              <textarea
                required={rawStatus === 'Resolved'}
                rows={3}
                placeholder="จำเป็นต้องระบุเมื่อแก้ไขปัญหาเสร็จสิ้น (Resolved) เช่น ล้างรังผึ้งคอยล์เย็น อัดน้ำยาแอร์เพิ่ม 15 PSI, หรือ เปลี่ยนไดโอดตู้สำรองไฟ..."
                value={rawNotes}
                onChange={(e) => setRawNotes(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* 🚚 Physical Logistics Tracking section */}
            <div className="bg-amber-50/45 p-5 rounded-2xl border border-amber-200/60 space-y-4">
              <div className="flex items-center space-x-1.5 pb-2 border-b border-amber-200/40">
                <Truck className="w-5 h-5 text-amber-600 animate-pulse" />
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                    🚚 งานจัดส่งเครื่องและติดตามพิกัดซ่อมบำรุง (Physical Logistics & Workshop Tracking)
                  </h4>
                  <p className="text-[10px] text-slate-500 font-medium leading-normal">
                    สำหรับเคสที่ส่งเครื่องเข้ามาดูแลที่ศูนย์ซ่อมหลักในกรุงเทพฯ ตรวจเช็กพิกัดปัจจุบันและผู้ครอบครองดูแล
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1.5">
                    📍 สถานะพิกัดอุปกรณ์ในปัจจุบัน (Current Location)
                  </label>
                  <select
                    value={locationStatus}
                    onChange={(e) => setLocationStatus(e.target.value as any)}
                    className="w-full bg-white border border-slate-200/80 rounded-lg p-2 text-xs focus:ring-1 focus:ring-amber-500 font-medium text-slate-800"
                  >
                    <option value="At Branch">🏢 อยู่ที่สาขาต้นทาง (At Branch)</option>
                    <option value="Shipping to BKK">🚚 ส่งมาศูนย์ซ่อมกรุงเทพ (Shipping to BKK)</option>
                    <option value="In BKK Center">🛠️ กำลังซ่อมที่ศูนย์กรุงเทพ (In BKK Center)</option>
                    <option value="Shipping Back">📦 ซ่อมเสร็จ - กำลังส่งคืน (Shipping Back)</option>
                    <option value="Returned">✅ ส่งคืนและได้รับเรียบร้อย (Returned)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1.5">
                    👤 ผู้รับผิดชอบ/ผู้ถือครองเครื่อง (Repair Keeper)
                  </label>
                  <input
                    type="text"
                    value={keeper}
                    onChange={(e) => setKeeper(e.target.value)}
                    placeholder="เช่น ช่างทีมกรุงเทพ, ขนส่ง EMS, ปลายทางสาขา"
                    className="w-full bg-white border border-slate-200/80 rounded-lg p-2 text-xs focus:ring-1 focus:ring-amber-500 font-medium text-slate-800 font-sans"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1.5">
                    📦 เลขพัสดุขามา (Outbound Tracking No.)
                  </label>
                  <input
                    type="text"
                    value={trackingNo}
                    onChange={(e) => setTrackingNo(e.target.value)}
                    placeholder="เช่น Flash: TH2849319"
                    className="w-full bg-white border border-slate-200/80 rounded-lg p-2 text-xs focus:ring-1 focus:ring-amber-500 font-mono font-bold text-indigo-700"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1.5">
                    📦 เลขพัสดุขากลับ (Return Tracking No.)
                  </label>
                  <input
                    type="text"
                    value={returnTrackingNo}
                    onChange={(e) => setReturnTrackingNo(e.target.value)}
                    placeholder="เช่น Kerry: SHP78219"
                    className="w-full bg-white border border-slate-200/80 rounded-lg p-2 text-xs focus:ring-1 focus:ring-amber-500 font-mono font-bold text-emerald-800"
                  />
                </div>
              </div>

              {/* Input for timeline log note */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1.5">
                  📝 บันทึกความก้าวหน้าการเดินทาง/การดำเนินการเพิ่มเติม (Add Timeline Log Update)
                </label>
                <textarea
                  rows={2}
                  value={newLogisticsNote}
                  onChange={(e) => setNewLogisticsNote(e.target.value)}
                  placeholder="เช่น 'บรรจุกล่องกันกระแทกอย่างหนา ส่งมอบเคอรี่รอบเช้าแล้ว', 'แกะกล่องเช็คไฟเข้าพัดลม พบสายเมนไหม้กำลังประสานอะไหล่'"
                  className="w-full bg-white border border-slate-200/80 rounded-lg p-2 text-xs focus:ring-1 focus:ring-amber-500 placeholder-slate-400 text-slate-800"
                />
                <p className="text-[9px] text-amber-700 font-medium mt-1">
                  💡 หากใส่บันทึกนี้ ระบบจะแนบไปที่ประวัติการจัดส่งเครื่อง (Logistics Timeline) ของพนักงานสาขาเพื่อเช็กสถานะการเดินทางได้ทันที
                </p>
              </div>

              {/* Display historical logistics updates */}
              {activeEditTicket.logisticsHistory && activeEditTicket.logisticsHistory.length > 0 && (
                <div className="bg-white/85 p-3 rounded-xl border border-slate-150/80">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2 flex items-center gap-1">
                    <History className="w-3.5 h-3.5 text-slate-400" />
                    ประวัติพิกัดการขนส่งและวิเคราะห์แล้ว ({activeEditTicket.logisticsHistory.length} อัปเดตล่าสุด)
                  </span>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {[...activeEditTicket.logisticsHistory].reverse().map((hist, index) => (
                      <div key={hist.id || index} className="text-[11px] border-l-2 border-amber-500 pl-2.5 py-1 text-slate-700">
                        <div className="flex justify-between font-bold text-slate-800">
                          <span>📍 {hist.statusText}</span>
                          <span className="text-[9px] text-slate-400 font-mono font-normal">
                            {new Date(hist.timestamp).toLocaleString('th-TH', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-slate-500 mt-0.5 leading-relaxed font-normal">{hist.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic Spare Parts inventory recorder */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex items-center gap-1">
                🔧 ตารางบันทึกประวัติการใช้อะไหล่ซ่อม (Spare Parts Inventory Logs)
              </span>

              {/* Input builder */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end bg-white p-3 rounded-xl border border-slate-150">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">ชื่ออะไหล่ชิ้นส่วน</label>
                  <input
                    type="text"
                    placeholder="เช่น ลูกปืนตลับ, น้ำยาแอร์ R32"
                    value={partName}
                    onChange={(e) => setPartName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-1.5 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">จำนวน (ชิ้น)</label>
                  <input
                    type="number"
                    min={1}
                    value={partQty}
                    onChange={(e) => setPartQty(parseInt(e.target.value, 10) || 1)}
                    className="w-full border border-slate-200 rounded-lg p-1.5 text-xs focus:outline-none text-center"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">ราคาหน่วย (บาท)</label>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      min={0}
                      value={partPrice}
                      onChange={(e) => setPartPrice(parseInt(e.target.value, 10) || 0)}
                      className="w-full border border-slate-200 rounded-lg p-1.5 text-xs focus:outline-none text-center"
                    />
                    <button
                      type="button"
                      onClick={handleAddSparePart}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-1.5 cursor-pointer flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Table rendering list of parts with total sum */}
              {sparePartsList.length > 0 ? (
                <div className="space-y-2">
                  <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1 text-xs">
                    {sparePartsList.map((part) => (
                      <div key={part.id} className="flex justify-between items-center bg-white px-3 py-2 rounded-lg border border-slate-200">
                        <div className="font-medium text-slate-800">
                          ⚙️ {part.name}
                        </div>
                        <div className="flex items-center space-x-4 font-mono text-xs">
                          <span>{part.quantity} ชิ้น × {part.unitPrice} บาท</span>
                          <span className="font-bold text-slate-900">{part.quantity * part.unitPrice} บ.</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSparePart(part.id)}
                            className="text-red-500 hover:text-red-700 cursor-pointer"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pricing sum summary */}
                  <div className="flex justify-between items-center text-xs font-bold text-slate-900 pt-2 border-t border-slate-200 font-mono mt-1 px-1">
                    <span>งบประมาณค่าชิ้นส่วนรวม:</span>
                    <span className="text-sm text-indigo-700">
                      {sparePartsList.reduce((acc, part) => acc + (part.quantity * part.unitPrice), 0).toLocaleString('th-TH')} บาท
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-5 bg-white rounded-xl border border-slate-150 text-[11px] text-slate-400 font-medium">
                  ยังไม่มีการเพิ่มรายการอะไหล่ประวัติสำหรับเคสแจ้งซ่อมนี้
                </div>
              )}
            </div>

            {/* Form actions */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap justify-between items-center gap-3">
              <button
                type="button"
                onClick={handleOpenPrintModal}
                className="bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <Printer className="w-4 h-4 text-sky-600" />
                <span>พิมพ์เอกสารใบสั่งงาน FM-IT-05</span>
              </button>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedTicketId('')}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
                >
                  ละทิ้ง
                </button>
                <button
                  type="submit"
                  className="bg-slate-900 hover:bg-indigo-600 text-white px-5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 cursor-pointer shadow-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>บันทึกความคืบหน้า</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="text-center py-24 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <AlertOctagon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h4 className="text-slate-800 font-bold mb-1">ยังไม่ได้เลือกใบซ่อม</h4>
            <p className="text-slate-400 text-xs mt-1">
              เลือกใบความต้องการด้านซ้ายมือขวานี้ เพื่อปรับปรุงสถานะงาน ซ่อมแซมระบบ และจ่ายประวัติวัสดุชำรุดชิ้นส่วน
            </p>
          </div>
        )}
      </div>
    </div>
  ) : (
        /* ================= 💻 NEW TECHNICIAN PERSONAL SPARE ASSET VIEW ================= */
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs p-6 space-y-6" id="technician_owned_assets_view">
          {/* Identity Welcome Banner */}
          <div className="bg-indigo-50/50 p-5 rounded-2xl border border-indigo-200/60 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-left">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Database className="w-5 h-5 text-indigo-500" />
                <span>ระบบบริหารคลังเครื่องสำรองและทรัพย์สินส่วนตัวของทีมงาน IT</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                เพิ่มเครื่องคอมพิวเตอร์พกพา เครื่องพิมพ์ หรืออุปกรณ์เครือข่าย เพื่อสนับสนุนเวลาสลับเครื่องให้สาขายืมใช้งานชั่วคราว
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-605 shrink-0">ระบุชื่อเจ้าหน้าที่ IT ปัจจุบัน:</span>
              <input
                type="text"
                value={technicianName}
                onChange={(e) => setTechnicianName(e.target.value)}
                className="bg-white border border-slate-250 rounded-xl px-3 py-1.5 text-xs font-bold text-indigo-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-44 shadow-2xs"
                placeholder="ชื่อเจ้าหน้าที่ IT"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
            {/* Left: Device register form */}
            <div className="lg:col-span-4 bg-slate-50 p-5 rounded-2xl border border-slate-200/80 space-y-4">
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-indigo-600 font-extrabold" />
                  เพิ่มเครื่องสำรองส่วนตัวเข้าระบบคลัง
                </h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-normal">
                  กรอกรายละเอียดทรัพย์สินเพื่อจัดเก็บลงบัญชีผู้ใช้งานเจ้าหน้าที่ IT ของท่าน (<span className="font-bold text-slate-800">{technicianName}</span>)
                </p>
              </div>

              <form onSubmit={handleAddTechAsset} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1">รหัสทรัพย์สิน / Device Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น TECH-SPARE-005"
                    value={newTechAssetCode}
                    onChange={(e) => setNewTechAssetCode(e.target.value)}
                    className="w-full bg-white border border-slate-250 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1">ชื่อเครื่อง/รุ่นแบรนด์ *</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น Dell Latitude 5420 Core i5"
                    value={newTechAssetName}
                    onChange={(e) => setNewTechAssetName(e.target.value)}
                    className="w-full bg-white border border-slate-250 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1">หมวดหมู่หลัก</label>
                    <select
                      value={newTechAssetCategory}
                      onChange={(e) => setNewTechAssetCategory(e.target.value)}
                      className="w-full bg-white border border-slate-250 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-800"
                    >
                      <option value="อุปกรณ์ IT">💻 อุปกรณ์ IT</option>
                      <option value="เครื่องพิมพ์">🖨️ เครื่องพิมพ์ / Printer</option>
                      <option value="เครื่องสำรองไฟ (UPS)">🔋 เครื่องสำรองไฟ (UPS)</option>
                      <option value="อุปกรณ์เครือข่าย">🌐 อุปกรณ์เครือข่าย</option>
                      <option value="เครื่องมือทางช่าง">🔧 เครื่องมือทางช่าง</option>
                      <option value="อื่นๆ">📦 อื่นๆ / General</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1">ซีเรียล (S/N)</label>
                    <input
                      type="text"
                      placeholder="S/N 78XPY..."
                      value={newTechAssetSerial}
                      onChange={(e) => setNewTechAssetSerial(e.target.value)}
                      className="w-full bg-white border border-slate-250 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 font-semibold font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1">สถานะเริ่มต้น</label>
                  <select
                    value={newTechAssetStatus}
                    onChange={(e) => setNewTechAssetStatus(e.target.value as any)}
                    className="w-full bg-white border border-slate-250 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-800"
                  >
                    <option value="Available">🔵 ว่างพร้อมใช้งาน (Available)</option>
                    <option value="In Use">🟢 อยู่ระหว่างยืมใช้งาน (In Use)</option>
                    <option value="Maintenance">🟡 ปรับปรุง/ตรวจพิกัด (Maintenance)</option>
                    <option value="Broken">🔴 ชำรุด/รอส่งขายจำหน่าย (Broken)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1">สาขาที่ยืมใช้งานชั่วคราว (ถ้ามี)</label>
                  <select
                    value={newTechLoanedBranchId}
                    onChange={(e) => setNewTechLoanedBranchId(e.target.value)}
                    className="w-full bg-white border border-slate-250 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-800"
                  >
                    <option value="">-- ไม่ได้ถูกยืม / ฝากชั่วคราวในคลัง --</option>
                    {branches.map(branch => (
                      <option key={branch.id} value={branch.id}>
                        [{branch.code}] {branch.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-slate-400 mt-1">หากเลือกสาขา ระบบจะจัดตั้งประเภทสถานะ "อยู่ระหว่างยืม" ด่วนชั่วคราวให้โดยอัตโนมัติ</p>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1">บันทึกช่วยจำ/พิกัดที่เก็บ</label>
                  <textarea
                    rows={2}
                    placeholder="เช่น วางไว้ท้ายรถกระบะ, ส่งมอบสลับใช้ที่สาขาขอนแก่น..."
                    value={newTechAssetNotes}
                    onChange={(e) => setNewTechAssetNotes(e.target.value)}
                    className="w-full bg-white border border-slate-250 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 font-medium"
                  ></textarea>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1">📸 รูปภาพประกอบอุุปกรณ์ / เครื่องสำรอง</label>
                  <div className="space-y-2 bg-slate-100/60 p-2.5 rounded-lg border border-slate-200">
                    {newTechAssetImageUrl ? (
                      <div className="relative group w-14 h-14 rounded-lg overflow-hidden border border-slate-200 bg-white">
                        <img src={newTechAssetImageUrl} alt="Preview new tech asset" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <button
                          type="button"
                          onClick={() => setNewTechAssetImageUrl('')}
                          className="absolute inset-0 bg-red-600/80 opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-150 border-0 text-white font-extrabold text-[9px] cursor-pointer"
                        >
                          ลบรูป
                        </button>
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded-lg border-2 border-dashed border-slate-200 flex flex-col items-center justify-center bg-white text-slate-400">
                        <span className="text-[14px]">📷</span>
                        <span className="text-[7.5px] font-bold mt-0.5 text-slate-450">ไม่มีรูป</span>
                      </div>
                    )}

                    <div>
                      <span className="block text-[8.5px] text-slate-500 font-bold mb-1">อัปโหลดไฟล์จริงจากอุปกรณ์:</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setNewTechAssetImageUrl(reader.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-[9.5px] file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 file:cursor-pointer"
                      />
                    </div>

                    <div className="pt-1">
                      <span className="block text-[8.5px] text-slate-500 font-bold mb-1">หรือป้อน URL รูปภาพโดยตรง:</span>
                      <input
                        type="text"
                        placeholder="https://images.unsplash.com/..."
                        value={newTechAssetImageUrl}
                        onChange={(e) => setNewTechAssetImageUrl(e.target.value)}
                        className="w-full bg-white border border-slate-250 rounded p-1.5 text-[10px] font-mono leading-tight placeholder-slate-400 focus:outline-[#5046e5]"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md active:scale-[0.98]"
                >
                  <Save className="w-4 h-4" />
                  <span>บันทึกเครื่องสำรองส่วนตัว</span>
                </button>
              </form>
            </div>

            {/* Right: Device query list */}
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/50">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">
                    📦 บัญชีเครื่องสำรองส่วนตัวของเจ้าหน้าที่ IT "{technicianName}" ทั้งหมด ({filteredTechAssets.length} อุปกรณ์)
                  </span>
                  <span className="text-[11px] text-slate-400">
                    แสดงเฉพาะอุปกรณ์ของบุคคลที่ผูกสิทธิกับท่าน เจ้าหน้าที่ IT คนอื่นจะไม่สามารถแก้ไขหรือมองเห็นสิ่งนี้ได้
                  </span>
                </div>

                {/* Local search filter */}
                <div className="relative w-full sm:w-60">
                  <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    placeholder="ค้นหากรองด้วยรหัสหรือรุ่นแบรนด์..."
                    value={techAssetSearchQuery}
                    onChange={(e) => setTechAssetSearchQuery(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {filteredTechAssets.length === 0 ? (
                <div className="text-center py-16 bg-slate-55 rounded-2xl border border-dashed border-slate-200">
                  <Laptop className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <h5 className="text-slate-700 font-extrabold text-sm font-sans">ไม่พบเครื่องสำรองของท่านในระบบคลัง</h5>
                  <p className="text-slate-400 text-xs mt-1 max-w-sm mx-auto leading-normal">
                    เจ้าหน้าที่ IT <span className="font-bold text-indigo-700">"{technicianName}"</span> ยังไม่มีการลงทะเบียนอุปกรณ์สำรองที่ผูกเงื่อนไขเลย สามารถเพิ่มเครื่องได้ที่กล่องกรอกข้อมูลด้านซ้ายได้ตลอด 24 ชั่วโมงค่ะ!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredTechAssets.map((asset) => (
                    <div key={asset.id} className="bg-white border border-slate-200 hover:border-indigo-400 p-4 rounded-xl shadow-2xs space-y-4 transition-all relative text-left">
                      <div className="flex justify-between items-start gap-3">
                        <div className="flex gap-3 flex-1">
                          {asset.imageUrl && (
                            <div 
                              className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 shrink-0 cursor-pointer relative group"
                              onClick={() => setImageUploadTechAsset(asset)}
                            >
                              <img src={asset.imageUrl} alt={asset.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[8px] text-white font-bold transition">
                                แก้ไขรูป
                              </div>
                            </div>
                          )}
                          <div className="flex-1">
                            <span className="font-mono text-[10px] font-black bg-slate-150 text-slate-850 px-2 py-0.5 rounded">
                              {asset.code}
                            </span>
                            <h4 className="font-extrabold text-slate-900 text-xs mt-1.5 leading-relaxed">
                              {asset.name}
                            </h4>
                            <div className="flex flex-wrap gap-1.5 mt-1.5 items-center">
                              <span className="text-[9.5px] bg-indigo-50 font-bold text-indigo-700 px-2 py-0.5 rounded-sm">
                                📦 {asset.category}
                              </span>
                              {asset.serialNumber && (
                                <span className="text-[9.5px] font-mono text-slate-500 bg-slate-50 px-2 py-0.5 rounded-sm border border-slate-200/50">
                                  S/N: {asset.serialNumber}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteTechAsset(asset.id)}
                            className="text-red-500 hover:text-red-700 transition p-1 hover:bg-red-50 rounded-lg cursor-pointer"
                            title="ลบรายการทรัพย์สินนี้"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {!asset.imageUrl && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => setImageUploadTechAsset(asset)}
                            className="inline-flex items-center gap-1.5 text-[10px] leading-none font-bold text-indigo-600 hover:text-indigo-805 bg-indigo-50 hover:bg-indigo-100/80 px-2.5 py-1.5 rounded-lg border-0 cursor-pointer transition select-none shadow-3xs"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>แนบรูปภาพอุปกรณ์</span>
                          </button>
                        </div>
                      )}

                      {asset.notes && (
                        <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
                          💬 บันทึก: {asset.notes}
                        </p>
                      )}

                      {/* Dropdown to assign or update borrowing branch */}
                      <div className="bg-indigo-50/50 p-2.5 rounded-xl border border-indigo-100/60 flex items-center justify-between gap-2.5 mt-2">
                        <span className="text-[10px] font-bold text-indigo-900 shrink-0 flex items-center gap-1">
                          📍 <span>สาขาที่ยืมใช้อุปกรณ์:</span>
                        </span>
                        <select
                          value={asset.loanedBranchId || ''}
                          onChange={(e) => handleChangeTechAssetBranch(asset.id, e.target.value)}
                          className="bg-white border border-slate-250 rounded-lg px-2 py-1 text-[10.5px] font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 max-w-[170px] truncate cursor-pointer shadow-3xs"
                        >
                          <option value="">-- ส่วนกลาง (ไม่ถูกยืม) --</option>
                          {branches.map(b => (
                            <option key={b.id} value={b.id}>
                              [{b.code}] {b.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center justify-between pt-3 border-t border-slate-100 gap-2">
                        <span className="text-[9px] text-slate-400 font-mono">
                          📅 เพิ่มเมื่อ: {new Date(asset.createdAt).toLocaleDateString('th-TH')}
                        </span>
                        
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-slate-500">สถานะ:</span>
                          <select
                            value={asset.status}
                            onChange={(e) => handleChangeTechAssetStatus(asset.id, e.target.value as any)}
                            className={`border rounded-lg px-2 py-1 text-[10.5px] font-extrabold focus:outline-none cursor-pointer ${
                              asset.status === 'Available' ? 'bg-emerald-50 text-emerald-700 border-emerald-300' :
                              asset.status === 'In Use' ? 'bg-blue-50 text-blue-700 border-blue-300' :
                              asset.status === 'Maintenance' ? 'bg-amber-50 text-amber-700 border-amber-300' :
                              'bg-rose-50 text-rose-700 border-rose-300'
                            }`}
                          >
                            <option value="Available">🔵 ว่างพร้อมใช้</option>
                            <option value="In Use">🟢 อยู่ระหว่างยืม</option>
                            <option value="Maintenance">🟡 ซ่อมบำรุง</option>
                            <option value="Broken">🔴 ชำรุด</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= PRINT MODAL & OFFICIAL FM-IT-05 FORM ================= */}
      {isPrintModalOpen && activeEditTicket && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 print:p-0 print:absolute print:inset-0 print:bg-white">
          <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col md:flex-row border border-slate-200 print:shadow-none print:border-none print:max-h-none print:overflow-visible print:max-w-none">
            {/* Left Column: Interactive Form Fields & Tweaker */}
            <div className="w-full md:w-1/3 bg-slate-50 p-5 border-r border-slate-200 overflow-y-auto flex flex-col justify-between print:hidden">
              <div className="space-y-4">
                <div className="flex items-center space-x-2 pb-3 border-b border-slate-200">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-950 font-sans">ป้อนข้อมูล/ปรับแก้ก่อนพิมพ์</h3>
                    <p className="text-[10px] text-slate-500">พิมพ์ตรงสู่แบบฟอร์ม FM-IT-05 ยูนิไลฟ์</p>
                  </div>
                </div>

                {typeof window !== 'undefined' && window.self !== window.top && (
                  <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs leading-relaxed text-amber-900 animate-fade-in">
                    <div className="flex items-center gap-1.5 font-bold text-amber-800 mb-1">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>คำเตือน: ระบบพรีวิว Sandbox (iFrame)</span>
                    </div>
                    <p className="text-[11px] text-slate-700">
                      เนื่องจากความปลอดภัยของเบราว์เซอร์ ปุ่มสั่งพิมพ์จะโดนบล็อกการทำงานจากใน iFrame Preview นี้ 
                      <strong> โปรดกดเปิดหน้าต่างแอปในแท็บใหม่เพื่อสั่งพิมพ์/บันทึก PDF ได้อย่างไร้ขีดจำกัดทันทีค่ะ</strong>
                    </p>
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-2 px-3 rounded-lg text-xs text-center shadow-xs transition hover:shadow-md cursor-pointer"
                    >
                      ↗️ เปิดแอปในแท็บใหม่เพื่อพิมพ์งาน
                    </a>
                  </div>
                )}

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">วันที่ต้องการอ้างอิง</label>
                    <input
                      type="text"
                      value={printDate}
                      onChange={(e) => setPrintDate(e.target.value)}
                      className="w-full border border-slate-250 bg-white rounded-lg p-2 font-medium focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">รหัสทรัพย์สิน / S/N อุปกรณ์</label>
                    <input
                      type="text"
                      value={printSnCode}
                      onChange={(e) => setPrintSnCode(e.target.value)}
                      className="w-full border border-slate-250 bg-white rounded-lg p-2 font-medium focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">ส่วนงาน / แผนกผู้แจ้ง</label>
                    <input
                      type="text"
                      value={printDept}
                      onChange={(e) => setPrintDept(e.target.value)}
                      className="w-full border border-slate-250 bg-white rounded-lg p-2 font-medium focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">รายละเอียดปัญหาชำรุดเสียหาย</label>
                    <textarea
                      rows={2}
                      value={printIssueDetail}
                      onChange={(e) => setPrintIssueDetail(e.target.value)}
                      className="w-full border border-slate-250 bg-white rounded-lg p-2 font-medium focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-150 space-y-2.5">
                    <span className="text-[10px] font-extrabold text-indigo-950 block uppercase tracking-wide">🔍 ข้อมูลเฉพาะทางฝ่าย IT</span>
                    
                    <div>
                      <label className="block text-[9px] uppercase font-bold text-slate-500 mb-0.5">ปัญหาที่ค้นพบ (Troubleshoot)</label>
                      <input
                        type="text"
                        value={printProblemFound}
                        onChange={(e) => setPrintProblemFound(e.target.value)}
                        className="w-full border border-slate-200 bg-white rounded p-1.5 text-xs text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] uppercase font-bold text-slate-500 mb-0.5">ลักษณะแก้ไข</label>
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
                        <label className="block text-[9px] uppercase font-bold text-slate-500 mb-0.5">เหตุผลเพราะซ่อมบำรุงไม่ได้</label>
                        <input
                          type="text"
                          value={printCannotRepairReason}
                          onChange={(e) => setPrintCannotRepairReason(e.target.value)}
                          placeholder="ชิปเซ็ตหรือเมนบอร์ดเสียหายเกินเยียวยา"
                          className="w-full border border-slate-200 bg-white rounded p-1.5 text-xs text-red-700"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-[9px] uppercase font-bold text-slate-500 mb-0.5">บันทึก IT เพิ่มเติม</label>
                      <input
                        type="text"
                        value={printAdditionalNotes}
                        onChange={(e) => setPrintAdditionalNotes(e.target.value)}
                        className="w-full border border-slate-200 bg-white rounded p-1.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-150 space-y-2">
                    <span className="text-[10px] font-extrabold text-emerald-950 block uppercase tracking-wide">✍️ ผู้เกี่ยวข้อง / บันทึกลายเซ็นต์</span>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div>
                        <label className="block text-slate-550">ผู้แจ้งซ่อม (User)</label>
                        <input
                          type="text"
                          value={printReporterSign}
                          onChange={(e) => setPrintReporterSign(e.target.value)}
                          className="w-full border border-slate-200 bg-white rounded p-1"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-550">ผจก.สาขา/ฝ่ายแจ้งซ่อม</label>
                        <input
                          type="text"
                          value={printReporterMgrSign}
                          onChange={(e) => setPrintReporterMgrSign(e.target.value)}
                          placeholder="ผจก.ประจำเขต"
                          className="w-full border border-slate-200 bg-white rounded p-1"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-550">ช่างเทคนิคยื่นปฏิบัติงาน</label>
                        <input
                          type="text"
                          value={printRecipientSign}
                          onChange={(e) => setPrintRecipientSign(e.target.value)}
                          className="w-full border border-slate-200 bg-white rounded p-1"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-550">ผู้อนุมัติ/ผจก.ฝ่ายไอที</label>
                        <input
                          type="text"
                          value={printItMgrSign}
                          onChange={(e) => setPrintItMgrSign(e.target.value)}
                          className="w-full border border-slate-200 bg-white rounded p-1 font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="bg-amber-50/50 p-3 rounded-xl border border-amber-150 space-y-2">
                    <span className="text-[10px] font-extrabold text-amber-950 block uppercase tracking-wide">⭐ ประเมินความพึงพอใจฝ่ายสาขา</span>
                    <div className="flex gap-2 text-[10.5px]">
                      {(['excellent', 'satisfied', 'improve'] as const).map((v) => (
                        <label key={v} className="flex items-center gap-0.5 cursor-pointer">
                          <input
                            type="radio"
                            name="pre_eval_active"
                            checked={printEvaluation === v}
                            onChange={() => setPrintEvaluation(v)}
                          />
                          <span>{v === 'excellent' ? 'ดีมาก' : v === 'satisfied' ? 'พอใจ' : 'ปรับปรุง'}</span>
                        </label>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="ความเห็นข้อเสนอแนะเพิ่มเติม..."
                      value={printFeedback}
                      onChange={(e) => setPrintFeedback(e.target.value)}
                      className="w-full border border-slate-200 bg-white p-1 text-[10.5px] rounded"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-col gap-3 mt-4">
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={isDownloadingPdf}
                    onClick={handleDownloadPdf}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-500 text-white py-3 px-5 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer shadow-md select-none"
                  >
                    {isDownloadingPdf ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>กำลังแปลงระบบเอกสารและดาวน์โหลด PDF...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-5 h-5 font-black" />
                        <span className="font-sans">ดาวน์โหลดไฟล์ PDF ลงเครื่องทันที</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() => setIsPrintModalOpen(false)}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    ปิดหน้าต่าง
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintDirect}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-slate-500" />
                    <span>ตัวเลือกสั่งพิมพ์</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Beautiful High Fidelity Live Page Preview */}
            <div className="w-full md:w-2/3 p-6 overflow-y-auto bg-slate-100 flex justify-center print:p-0 print:bg-white print:w-full">
              <div id="unilife-print-area-container" className="bg-white p-7 shadow-lg border border-slate-300 max-w-[210mm] w-full min-h-[297mm] text-slate-900 text-xs flex flex-col justify-between font-sans relative print:shadow-none print:border-none print:p-0">
                
                {/* Embedded print CSS logic (isolates printable viewport) */}
                <style dangerouslySetInnerHTML={{ __html: `
                  @media print {
                    body * {
                      visibility: hidden !important;
                    }
                    #unilife-print-area-container, #unilife-print-area-container * {
                      visibility: visible !important;
                    }
                    #unilife-print-area-container {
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
                  
                  {/* Top Header Bordered Table Grid */}
                  <div className="border-2 border-slate-950 grid grid-cols-12 rounded-xs">
                    {/* Left Brand Cell */}
                    <div className="col-span-4 border-r-2 border-slate-950 p-1.5 bg-white flex items-center justify-center">
                      <img 
                        src={companyLogo} 
                        alt="UNILIFE Logo" 
                        className="h-[72px] w-auto max-w-full object-contain" 
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    {/* Middle Document Title Cell */}
                    <div className="col-span-5 border-r-2 border-slate-950 p-2 text-center flex flex-col justify-center items-center">
                      <h2 className="text-[11px] font-bold text-slate-800 leading-tight">บริษัท ยูนิไลฟ์ อินเตอร์เนชั่นแนล จำกัด</h2>
                      <h1 className="text-[10px] font-extrabold text-slate-950 leading-snug mt-1 border-t border-dashed border-slate-300 pt-1">
                        ใบแจ้งดำเนินการเกี่ยวกับอุปกรณ์เทคโนโลยีสารสนเทศ
                      </h1>
                    </div>

                    {/* Right Document Variables Table Cell */}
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

                  {/* Section 1 Metadata Info Table Grid */}
                  <div className="border-2 border-slate-950 text-[10px] rounded-xs divide-y-2 divide-slate-950">
                    <div className="grid grid-cols-12 divide-x-2 divide-slate-950">
                      <div className="col-span-4 p-2 flex items-center">
                        <span className="font-extrabold text-[#113C7A] mr-2">วันที่ (Date):</span>
                        <span className="font-bold text-slate-900 p-0.5 border-b border-dashed border-slate-300">{printDate}</span>
                      </div>
                      <div className="col-span-8 p-2 flex items-center bg-slate-50/50">
                        <span className="font-extrabold text-[#113C7A] mr-2">รหัสงานแจ้งซ่อม (Ticket No):</span>
                        <span className="font-black font-mono text-indigo-950 text-xs bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-sm shadow-3xs">{activeEditTicket?.ticketNo}</span>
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

                  {/* Section 2 Symptom */}
                  <div className="border-2 border-slate-950 p-3 text-[10px] rounded-xs">
                    <span className="font-extrabold text-[#113C7A] block mb-1">อาการเสีย / รายละเอียดความต้องการชำรุดเสียหาย (Symptom Detail):</span>
                    <p className="min-h-[44px] leading-relaxed text-slate-900 font-medium pl-3 border-l-3 border-[#113C7A] bg-slate-50/50 p-2 rounded-xs">
                      {printIssueDetail || '- ไม่มีอาการผิดปกติระบุไว้ -'}
                    </p>
                  </div>

                  {/* Section 3 Signatures Step 1 */}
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

                  {/* Section 4 BLUE IT ONLY HEADER Separator */}
                  <div className="bg-[#113C7A] text-white font-black text-[10px] py-1.5 px-3 rounded-xs uppercase tracking-wider flex items-center justify-center gap-1.5 border-2 border-[#113C7A]">
                    <span className="w-1.5 h-1.5 bg-lime-400 rounded-full animate-ping"></span>
                    <span>เฉพาะเทคโนโลยีสารสนเทศ (IT Only Treatment Progress / Spares sum)</span>
                  </div>

                  {/* Section 5 Troubleshooting \& Analysis Info block */}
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

                  {/* Section 6 Tech Action Signatures */}
                  <div className="border-2 border-slate-950 grid grid-cols-2 divide-x-2 divide-slate-950 text-[10px] h-[78px] rounded-xs">
                    <div className="p-2 text-center flex flex-col justify-between">
                      <span className="text-[8px] text-[#113C7A] font-extrabold uppercase tracking-wider block leading-none">ลงชื่อช่างเทคนิคผู้ปฏิบัติหน้าที่ซ่อมอุปกรณ์ (Repair Technician)</span>
                      <div className="border-b border-dashed border-slate-400 w-1/2 mx-auto text-[11px] italic font-bold text-[#113C7A] font-mono whitespace-nowrap overflow-hidden">
                        {printTechSign || ''}
                      </div>
                      <span className="text-[8px] font-bold text-slate-850">ลงชื่อ ................................................................ ผู้ดำเนินการ</span>
                      <span className="text-[8px] text-slate-600 font-semibold leading-none">( {printTechSign || '..........................................................'} )</span>
                    </div>

                    <div className="p-2 text-center flex flex-col justify-between">
                      <span className="text-[8px] text-[#113C7A] font-extrabold tracking-wider block leading-none">ลงชื่อหัวหน้าแผนก IT เพื่อลงมติรับคืนเครื่องและอนุมัติปิดงาน</span>
                      <div className="border-b border-dashed border-slate-400 w-1/2 mx-auto text-[11px] font-bold text-[#113C7A] font-sans whitespace-nowrap overflow-hidden">
                        {printItMgrSign || ''}
                      </div>
                      <span className="text-[8px] font-bold text-slate-850">ลงชื่อ ................................................................ ผู้จัดการฝ่าย IT</span>
                      <span className="text-[8px] text-slate-600 font-semibold leading-none">( {printItMgrSign || '..........................................................'} )</span>
                    </div>
                  </div>

                  {/* Section 7 BLUE FEEDBACK HEADER Separator */}
                  <div className="bg-[#113C7A] text-white font-black text-[10px] py-1.5 px-3 rounded-xs uppercase tracking-wider flex items-center justify-center gap-1.5 border-2 border-[#113C7A]">
                    <span>ประเมินการตรวจรับบริการหลังการขาย / SERVICE SATISFACTION EVALUATION</span>
                  </div>

                  {/* Section 8 Service Satisfaction Grid Block */}
                  <div className="border-2 border-slate-950 grid grid-cols-12 divide-y md:divide-y-0 divide-slate-950 md:divide-x-2 text-[10px] items-stretch rounded-xs">
                    {/* Tick Checkbox Columns col-8 */}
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

                    {/* Signature block col-5 */}
                    <div className="col-span-5 p-3 text-center flex flex-col justify-between min-h-[92px] bg-slate-50/20">
                      <span className="text-[8px] text-[#113C7A] font-extrabold block leading-none">ลายมือชื่อพนักงาน/ผู้ใช้บริการตรวจรับส่งมอบปลายทาง</span>
                      <div className="border-b border-dashed border-slate-400 w-3/4 mx-auto text-[11px] italic font-bold font-mono text-[#113C7A] whitespace-nowrap overflow-hidden">
                        {printReporterSign || ''}
                      </div>
                      <span className="text-[8px] font-bold text-slate-850">ลงชื่อ ................................................................ ผู้ใช้บริการปลายทาง</span>
                      <span className="text-[8px] text-slate-600 font-semibold leading-none">( {printReporterSign || '..........................................................'} )</span>
                    </div>
                  </div>

                  {/* Footnote */}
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

      {/* MODAL FOR ATTACHING/EDITING TECHNICIAN ASSET PHOTO */}
      {imageUploadTechAsset && (
        <div className="fixed inset-0 z-55 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200 relative">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-3">
              <div>
                <h4 className="text-xs font-extrabold text-[#1e1b4b] flex items-center gap-1">📸 <span>แนบรูปเครื่องสำรอง / อุปกรณ์ IT</span></h4>
                <p className="text-[10px] text-slate-400 mt-0.5">แนบรูปภาพเพื่อให้เจ้าหน้าที่และทีมงานสามารถระบุได้ถูกต้อง</p>
              </div>
              <button 
                type="button"
                onClick={() => setImageUploadTechAsset(null)} 
                className="text-slate-400 hover:text-red-600 cursor-pointer text-xs font-bold border-0 bg-transparent font-sans"
              >
                ✕
              </button>
            </div>

            {/* Modal Information Alert */}
             <div className="bg-indigo-50 text-indigo-950 p-2.5 rounded-lg border border-indigo-105 text-[11px] mb-3 leading-relaxed">
                <span className="font-extrabold block mb-0.5">📝 อุปกรณ์: {imageUploadTechAsset.name}</span>
                <span className="font-mono text-[9px] bg-white px-1 py-0.5 rounded border border-indigo-200">
                   รหัสพิกัด: {imageUploadTechAsset.code}
                </span>
             </div>

             {/* Image Display & Selection controls */}
             <div className="space-y-3.5">
                {imageUploadTechAsset.imageUrl ? (
                  <div className="text-center">
                    <span className="text-[9px] text-[#1e1b4b] font-bold block mb-1">รูปปัจจุบันที่แนบอยู่:</span>
                    <div className="relative group max-w-xs mx-auto rounded-lg overflow-hidden border border-slate-200 shadow-sm bg-slate-50">
                      <img 
                        src={imageUploadTechAsset.imageUrl} 
                        alt="Current spec asset" 
                        className="w-full max-h-36 object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-150">
                        <button
                          type="button"
                          onClick={() => {
                            const updated = techAssets.map(t => {
                              if (t.id === imageUploadTechAsset.id) {
                                return { ...t, imageUrl: undefined };
                              }
                              return t;
                            });
                            saveAndNotifyTechAssets(updated);
                            setImageUploadTechAsset(null);
                          }}
                          className="px-2 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-[9px] rounded border-0 cursor-pointer shadow-md"
                        >
                          ลบรูปประกอบนี้
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="border border-dashed border-slate-250 rounded-lg p-4 text-center bg-slate-50">
                    <div className="flex flex-col items-center">
                      <span className="text-[14px]">📷</span>
                      <span className="text-slate-500 font-bold text-[10px] mt-1">ยังไม่มีภาพประกอบสำหรับอุปกรณ์นี้</span>
                    </div>
                  </div>
                )}

                {/* Source upload choices */}
                <div className="space-y-3">
                   <div>
                      <span className="block text-[10.5px] font-bold text-slate-550 mb-1">อัปโหลดไฟล์ภาพจริง:</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              const base64data = reader.result as string;
                              const updated = techAssets.map(t => {
                                if (t.id === imageUploadTechAsset.id) {
                                  return { ...t, imageUrl: base64data };
                                }
                                return t;
                              });
                              saveAndNotifyTechAssets(updated);
                              setImageUploadTechAsset(null);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-[9.5px] file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 file:cursor-pointer"
                      />
                   </div>

                   <div className="border-t border-slate-100 pt-2.5">
                      <span className="block text-[10.5px] font-bold text-slate-550 mb-1">หรือป้อนรูปภาพแบบตรง URL:</span>
                      <div className="flex gap-1.5">
                         <input
                           id="modal_tech_asset_url"
                           type="text"
                           placeholder="https://images.unsplash.com/..."
                           defaultValue={imageUploadTechAsset.imageUrl || ''}
                           className="flex-1 bg-white border border-slate-250 rounded px-2 py-1 text-[10px] focus:outline-[#5046e5] text-slate-800 font-medium font-mono placeholder-slate-400"
                         />
                         <button
                           type="button"
                           onClick={() => {
                             const elem = document.getElementById('modal_tech_asset_url') as HTMLInputElement;
                             const val = elem ? elem.value.trim() : '';
                             if (val) {
                               const updated = techAssets.map(t => {
                                 if (t.id === imageUploadTechAsset.id) {
                                   return { ...t, imageUrl: val };
                                 }
                                 return t;
                               });
                               saveAndNotifyTechAssets(updated);
                               setImageUploadTechAsset(null);
                             }
                           }}
                           className="px-2.5 py-1 bg-indigo-650 hover:bg-indigo-750 text-white font-bold text-[10px] rounded border-0 cursor-pointer transition shrink-0"
                         >
                            ดึงข้อมูล
                         </button>
                      </div>
                   </div>

                   {/* Preset list */}
                   <div className="border-t border-slate-100 pt-2.5">
                     <span className="block text-[9.5px] uppercase font-bold text-slate-450 mb-1.5">เลือกรูปภาพเสมือนอะไหล่และอุปกรณ์:</span>
                     <div className="grid grid-cols-5 gap-1.5">
                        {[
                          { id: 't_ac', name: 'แอร์', url: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&q=80&w=150' },
                          { id: 't_srv', name: 'เซิร์ฟเวอร์', url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&q=80&w=150' },
                          { id: 't_prt', name: 'เครื่องพิมพ์', url: 'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&q=80&w=150' },
                          { id: 't_pwr', name: 'ตู้ไฟ', url: 'https://images.unsplash.com/photo-1544724569-5f546fd6f2b5?auto=format&fit=crop&q=80&w=150' },
                          { id: 't_kb', name: 'คอมพิวเตอร์', url: 'https://images.unsplash.com/photo-1510519138101-570d1dca3d66?auto=format&fit=crop&q=80&w=150' }
                        ].map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              const updated = techAssets.map(t => {
                                if (t.id === imageUploadTechAsset.id) {
                                  return { ...t, imageUrl: p.url };
                                }
                                return t;
                              });
                              saveAndNotifyTechAssets(updated);
                              setImageUploadTechAsset(null);
                            }}
                            className="group relative h-8 rounded border border-slate-200 overflow-hidden cursor-pointer hover:border-indigo-500 transition flex items-center justify-center bg-slate-100"
                          >
                            <img src={p.url} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition" referrerPolicy="no-referrer" />
                          </button>
                        ))}
                     </div>
                   </div>
                </div>
             </div>

             {/* Modal Footer actions */}
             <div className="mt-4 border-t border-slate-100 pt-3 text-right">
                <button
                  type="button"
                  onClick={() => setImageUploadTechAsset(null)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10.5px] rounded transition border-0 cursor-pointer"
                >
                   ปิดบันทึก
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
