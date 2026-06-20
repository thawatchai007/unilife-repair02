/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Branch } from '../types';
import { 
  AlertTriangle, 
  Info, 
  Mail, 
  Lock, 
  Wrench, 
  Shield, 
  Activity, 
  CheckCircle2, 
  Server, 
  Users,
  Settings,
  HelpCircle
} from 'lucide-react';
// @ts-ignore
import companyLogo from '../logo01.jpg';

interface LoginScreenProps {
  branches: Branch[];
  onLoginSuccess: (session: { email: string; branchId: string; username: string }, isAdmin: boolean) => void;
}

export default function LoginScreen({ branches, onLoginSuccess }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [modalType, setModalType] = useState<'forgot' | 'signup' | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!email.trim() || !password) {
      setLoginError('กรุณากรอก Email และ Password ให้ครบถ้วน');
      return;
    }

    const inputLower = email.trim().toLowerCase();
    const parsedUsername = inputLower.includes('@') ? inputLower.split('@')[0] : inputLower;

    // 1. Admin Login check
    if (parsedUsername === 'admin01' || parsedUsername === 'admin') {
      const isCorrectPassword = (parsedUsername === 'admin01' && password === '123456') || (parsedUsername === 'admin' && (password === 'admin' || password === '123456'));
      
      if (isCorrectPassword) {
        const session = {
          email: 'admin01@unilife.com',
          branchId: 'b1', // default to main
          username: 'admin01'
        };
        localStorage.setItem('user_portal_session', JSON.stringify(session));
        localStorage.setItem('system_user_role', 'admin');
        onLoginSuccess(session, true);
        return;
      } else {
        setLoginError('รหัสผ่านของบัญชีผู้ดูแลระบบ (Admin) ไม่ถูกต้อง');
        return;
      }
    }

    // 1.5. Manager Login check (Load dynamic managers from mnt_db_managers)
    const rawManagers = localStorage.getItem('mnt_db_managers');
    let dbManagers: any[] = [];
    if (rawManagers) {
      try {
        dbManagers = JSON.parse(rawManagers);
      } catch (e) {
        console.error(e);
      }
    } else {
      // Seed default manager account to preserve initial state
      dbManagers = [{
        id: 'm1',
        username: 'bm01',
        password: '123456',
        name: 'ผู้จัดการสาขากรุงเทพ (BM01)',
        branchIds: branches.map(b => b.id)
      }];
    }

    const matchedManager = dbManagers.find(m => m.username.toLowerCase() === parsedUsername);
    if (matchedManager) {
      if (matchedManager.password === password) {
        const session = {
          email: `${matchedManager.username}@unilife.com`,
          branchId: matchedManager.branchIds?.[0] || 'b1',
          username: matchedManager.username,
          name: matchedManager.name
        };
        localStorage.setItem('user_portal_session', JSON.stringify(session));
        localStorage.setItem('system_user_role', 'manager');
        onLoginSuccess(session, false);
        return;
      } else {
        setLoginError(`รหัสผ่านความปลอดภัยของบัญชีผู้จัดการสาขา (${matchedManager.username.toUpperCase()}) ไม่ถูกต้อง`);
        return;
      }
    }

    // 2. Branch matching
    const targetBranch = branches.find(b => {
      const u = (b.username || b.code).toLowerCase();
      return u === parsedUsername;
    });

    if (!targetBranch) {
      setLoginError('ไม่พบบัญชีผู้ใช้งานระบบ ข้อมูลสาขาอาจยังไม่ร่วมรายการโปรดตรวจสอบการระบุกรอก');
      return;
    }

    const correctPassword = targetBranch.password || '123456';
    if (correctPassword !== password) {
      setLoginError('รหัสผ่านสำหรับเข้าใช้งานระบบรายสาขาไม่ถูกต้อง');
      return;
    }

    // Successful login
    const session = {
      email: `${targetBranch.code.toLowerCase()}@unilife.com`,
      branchId: targetBranch.id,
      username: targetBranch.username || targetBranch.code.toLowerCase()
    };
    localStorage.setItem('user_portal_session', JSON.stringify(session));
    localStorage.setItem('system_user_role', 'user');
    onLoginSuccess(session, false);
  };

  // Helper function to auto-fill mock credentials for streamlined UX
  const triggerAutofill = (u: string, p: string) => {
    setEmail(u);
    setPassword(p);
  };

  return (
    <div id="unified_login_container" className="min-h-screen bg-[#f3f7fa] flex items-center justify-center p-4 selection:bg-[#10a37f] selection:text-white antialiased font-sans relative overflow-hidden">
      
      {/* Dynamic Background Art Blobs */}
      <div className="absolute top-0 -left-4 w-96 h-96 bg-[#10a37f]/5 rounded-full filter blur-3xl opacity-70 animate-pulse pointer-events-none" />
      <div className="absolute -bottom-10 -right-4 w-96 h-96 bg-indigo-550 bg-indigo-500/5 rounded-full filter blur-3xl opacity-70 animate-pulse pointer-events-none" />

      {/* Main Dual-Pane container card */}
      <div className="w-full max-w-[1000px] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-[600px] border border-white/80 relative z-10 my-4">
        
        {/* LEFT PANE: Maintenance Aesthetics Hero Info */}
        <div className="w-full md:w-1/2 bg-slate-900 p-8 md:p-12 text-white flex flex-col justify-between relative overflow-hidden">
          {/* Decorative geometric overlays */}
          <div className="absolute inset-0 bg-radial-gradient from-teal-500/10 via-transparent to-transparent opacity-60 pointer-events-none" />
          <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-[#10a37f]/15 rounded-full blur-3xl" />
          
          {/* Top header state info info */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-[#10a37f] p-1.5 rounded-lg shadow-md animate-bounce">
                <Wrench className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs font-bold font-mono tracking-widest text-slate-300 uppercase">
                Maintenance Portal
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-1 rounded-full border border-slate-700/50">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-[10px] font-bold font-mono text-emerald-400">GLOBAL ONLINE</span>
            </div>
          </div>

          {/* Central System Intro */}
          <div className="relative z-10 my-10 md:my-0 space-y-6">
            <div className="space-y-3">
              <span className="inline-block px-2.5 py-1 bg-[#10a37f]/20 text-[#10a37f] text-[10px] font-bold rounded uppercase tracking-wider">
                Unilife Multi-Branch Support
              </span>
              <h1 className="text-2xl md:text-3xl font-black font-sans leading-tight">
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#10a37f] to-emerald-400">
                  ระบบแจ้งซ่อมยูนิไลฟ์
                </span>
              </h1>
              <p className="text-slate-400 text-xs md:text-sm leading-relaxed font-medium">
                พอร์ทัลกลางจัดการแจ้งซ่อมบำรุงทรัพย์สินย่อย, เครื่องคอมพิวเตอร์, อุปกรณ์ไอที และระบบเครือข่ายสื่อสาร ประจำสำนักงานสาขา เพื่อความรวดเร็วและเป็นระบบ
              </p>
            </div>

            {/* Simulated Live System Metrics Details Dashboard */}
            <div className="grid grid-cols-2 gap-3.5 pt-4">
              <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800/80 hover:bg-slate-800/60 transition group cursor-default">
                <Server className="w-4 h-4 text-[#10a37f] mb-1.5" />
                <div className="text-[10px] text-slate-400 font-bold uppercase font-mono tracking-wide group-hover:text-white transition">Branches</div>
                <div className="text-md font-extrabold text-[#10a37f] mt-0.5">18 สาขาทั่วประเทศ</div>
              </div>
              
              <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800/80 hover:bg-slate-800/60 transition group cursor-default">
                <Activity className="w-4 h-4 text-emerald-400 mb-1.5" />
                <div className="text-[10px] text-slate-400 font-bold uppercase font-mono tracking-wide group-hover:text-white transition">Routing</div>
                <div className="text-md font-extrabold text-emerald-400 mt-0.5">จับคู่ช่างทันที</div>
              </div>
            </div>
          </div>

          {/* Core Footer Info */}
          <div className="relative z-10 pt-4 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>ระบบรักษาความปลอดภัย SSL</span>
            </span>
            <span className="font-mono text-[9px] uppercase font-bold text-slate-500 text-right">
              v2.5.0-Prod
            </span>
          </div>

        </div>

        {/* RIGHT PANE: Modern Interactive Sign In Form */}
        <div className="w-full md:w-1/2 p-8 md:p-12 bg-white flex flex-col justify-between">
          
          {/* Header Branding Panel */}
          <div className="flex flex-col items-center md:items-start space-y-2 select-none">
            <div className="flex items-center gap-3">
              <div className="bg-white p-1 rounded-xl w-12 h-12 flex items-center justify-center overflow-hidden border border-slate-150 shadow-md">
                <img src={companyLogo} alt="UNILIFE" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-[#10a37f] tracking-tight leading-tight font-sans">
                  ระบบแจ้งซ่อมยูนิไลฟ์
                </h2>
                <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest font-mono">
                  Unilife International
                </p>
              </div>
            </div>
          </div>

          {/* Core Form Area */}
          <div className="my-8 space-y-5">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-800 font-sans">เข้าสู่ระบบ (Sign In)</h3>
              <p className="text-xs text-slate-400 font-medium">โปรดกรอกข้อมูลยืนยันตัวตนเพื่อดำเนินงานหรือแจ้งคำขอ</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Form Warning Notification Banner */}
              {loginError && (
                <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-xl text-xs font-semibold text-rose-800 flex items-start gap-2.5 animate-shake">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{loginError}</span>
                </div>
              )}

              {/* Email Input Field */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono block">
                  อีเมลผู้ใช้ หรือ รหัสย่อ (Email or Username)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail className="h-4.5 w-4.5 text-slate-400" />
                  </div>
                  <input
                    id="login_email_input"
                    type="text"
                    required
                    placeholder="เช่น br18 หรือ admin01"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm font-medium focus:outline-none focus:bg-white focus:border-[#10a37f] focus:ring-2 focus:ring-[#10a37f]/10 text-slate-800 placeholder-slate-400 transition-all duration-150"
                  />
                </div>
              </div>

              {/* Password Input Field */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono block">
                    รหัสผ่าน (Password)
                  </label>
                  <button
                    id="login_forgot_link"
                    type="button"
                    onClick={() => setModalType('forgot')}
                    className="text-[#10a37f] hover:text-[#0e8f6f] text-[11px] font-bold hover:underline bg-transparent border-0 cursor-pointer p-0 select-none"
                  >
                    ลืมรหัสผ่าน?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="h-4.5 w-4.5 text-slate-400" />
                  </div>
                  <input
                    id="login_password_input"
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm font-medium focus:outline-none focus:bg-white focus:border-[#10a37f] focus:ring-2 focus:ring-[#10a37f]/10 text-slate-800 placeholder-slate-400 transition-all duration-150"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                id="login_submit_btn"
                type="submit"
                className="w-full bg-[#10a37f] hover:bg-[#0e8f6f] text-white font-bold text-sm py-3.5 rounded-xl transition-all duration-150 shadow-md hover:shadow-[#10a37f]/15 hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center cursor-pointer border-0 select-none gap-2"
              >
                <span>SIGN IN TO PORTAL</span>
              </button>
            </form>
          </div>

          <div className="pt-6 border-t border-slate-100 flex flex-col space-y-3">
            <div className="flex justify-between text-[11px] text-slate-450 text-slate-400/90 font-medium select-none">
              <span>พบข้อขัดข้องในการล็อคอิน?</span>
              <button
                id="login_signup_link"
                type="button"
                onClick={() => setModalType('signup')}
                className="text-[#10a37f] hover:text-[#0e8f6f] font-bold hover:underline bg-transparent border-0 cursor-pointer p-0"
              >
                รายละเอียดเงื่อนไขการใช้
              </button>
            </div>
            
            <p className="text-[10px] text-slate-400 text-center font-medium font-sans">
              © 2026 ยูนิไลฟ์ อินเตอร์เนชั่นแนล. สงวนลิขสิทธิ์
            </p>
          </div>

        </div>

      </div>

      {/* Info Modals representation for clean sandbox simulation and helper tips */}
      {modalType && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-scaleUp border border-slate-100 select-none">
            <div className="flex items-center gap-2 text-[#10a37f] mb-3.5">
              <Info className="w-5 h-5 shrink-0" />
              <h3 className="font-bold text-md text-slate-800">
                {modalType === 'forgot' ? 'ความช่วยเหลือเรื่องรหัสผ่าน' : 'การเข้างานระบบ'}
              </h3>
            </div>

            <div className="text-sm text-slate-650 space-y-2.5 leading-relaxed font-sans mb-5 font-medium">
              {modalType === 'forgot' ? (
                <>
                  <p>ระบบแจ้งซ่อมเครือข่าย Unilife International ใช้รหัสผ่านรายสาขาที่กำหนดโดยฝ่ายไอทีส่วนกลาง</p>
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-xs text-slate-600 space-y-1.5 font-medium">
                    <p className="font-bold text-[#10a37f]">💡 รายละเอียดล็อกอิน:</p>
                    <p>• <b>พนักงานสาขา:</b> ใช้รหัสสาขาตัวย่อ เช่น <code>br18</code> หรือ <code>br18@unilife.com</code> (รหัสผ่านเริ่มต้นคือ <code>123456</code>)</p>
                    <p>• <b>ผู้จัดการสาขา:</b> บัญชี <code>BM01</code> (รหัสผ่านคือ <code>123456</code>)</p>
                    <p>• <b>บัญชีแอดมิน:</b> ใช้ <code>admin01</code> หรือ <code>admin01@unilife.com</code> (รหัสผ่านคือ <code>123456</code>)</p>
                  </div>
                  <p className="text-xs text-slate-400">หากคุณเปลี่ยนรหัสผ่านส่วนบุคคลของสาขาแล้วลืม กรุณาติดต่อ ฝ่ายธุรการ/แอดมินระบบหลัก เพื่อส่งเรื่องกู้คืนผ่าน Dashboard</p>
                </>
              ) : (
                <>
                  <p>พอร์ทัลจัดการแจ้งซ่อมบำรุงทรัพย์สินนี้สงวนสิทธิ์เฉพาะพนักงานสาขาและฝ่ายไอทีของ Unilife เท่านั้น</p>
                  <p>รายชื่อและบัญชีสาขาได้รับการประมวลผลและนำเข้าไปเรียบร้อยแล้วทั้ง 18 สาขา</p>
                  <div className="bg-teal-50/55 p-3.5 rounded-xl border border-teal-100 text-xs text-teal-900 space-y-1">
                    <p className="font-bold">📝 เปิดทดลองใช้ 18 บัญชีสาขาแล้ว:</p>
                    <p>• <b>ผู้จัดการ (Manager Mode):</b> บัญชี <code>BM01</code> / รหัสผ่าน <code>123456</code></p>
                    <p>• <b>ผู้ดูแล/ช่าง (Admin Mode):</b> บัญชี <code>admin01</code> / รหัสผ่าน <code>123456</code></p>
                    <p>• <b>สาขาบ่อทองล่าสุด (BR18):</b> บัญชี <code>br18</code> / รหัสผ่าน <code>123456</code></p>
                    <p>• <b>สาขากาฬสินธุ์ (BR03):</b> บัญชี <code>br03</code> / รหัสผ่าน <code>123456</code></p>
                  </div>
                </>
              )}
            </div>

            <button
              id="modal_close_btn"
              type="button"
              onClick={() => setModalType(null)}
              className="w-full bg-[#10a37f] hover:bg-[#0e8f6f] text-white font-bold py-2 rounded-lg text-sm select-none border-0 cursor-pointer transition-colors"
            >
              เข้าใจแล้ว
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
