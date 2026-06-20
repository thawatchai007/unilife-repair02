/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { NotificationLog, NotificationConfig } from '../types';
import { Bell, ShieldAlert, LineChart, Mail, Save, FileClock, Trash2, CheckCircle2, RotateCcw } from 'lucide-react';

interface NotificationConsoleProps {
  logs: NotificationLog[];
  config: NotificationConfig;
  onSaveConfig: (config: NotificationConfig) => void;
  onClearLogs: () => void;
}

export default function NotificationConsole({ logs, config, onSaveConfig, onClearLogs }: NotificationConsoleProps) {
  const [emailEnabled, setEmailEnabled] = useState(config.emailEnabled);
  const [emailRecipient, setEmailRecipient] = useState(config.emailRecipient);
  const [lineNotifyEnabled, setLineNotifyEnabled] = useState(config.lineNotifyEnabled);
  const [lineNotifyToken, setLineNotifyToken] = useState(config.lineNotifyToken);
  const [lineTargetId, setLineTargetId] = useState(config.lineTargetId || '');
  const [isTesting, setIsTesting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig({
      emailEnabled,
      emailRecipient: emailRecipient.trim(),
      lineNotifyEnabled,
      lineNotifyToken: lineNotifyToken.trim(),
      lineTargetId: lineTargetId.trim(),
    });
    alert('บันทึกการเชื่อมตั้งค่าระบบแจ้งเตือนอัตโนมัติสำเร็จ!');
  };

  const handleTestLINE = async () => {
    if (!lineNotifyToken.trim()) {
      alert('กรุณากรอก LINE OA Channel Access Token ก่อนทำการทดสอบระบบค่ะ');
      return;
    }

    setIsTesting(true);
    try {
      const testMsg = `📱 [ทดสอบระบบแจ้งเตือน LINE]\n📅 วันที่ทดสอบ: ${new Date().toLocaleDateString('th-TH')} ${new Date().toLocaleTimeString('th-TH')}\n⚠️ รายละเอียด: การเชื่อมต่อของคุณเสร็จสมบูรณ์เรียบร้อยแล้วค่ะ! ระบบพร้อมแจ้งบำรุงรักษา สาขา และการจัดส่ง 24 ชั่วโมง`;
      
      const res = await fetch('/api/notify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          type: 'LINE',
          message: testMsg,
          lineEnabled: true,
          lineToken: lineNotifyToken.trim(),
          lineTargetId: lineTargetId.trim(),
          emailEnabled: false,
          ticketNo: 'TEST-0001'
        })
      });

      const data = await res.json();
      if (res.ok && data.success && (!data.results?.line || data.results?.line?.success !== false)) {
        alert('🟢 ส่งข้อความทดสอบ LINE Alert สำเร็จแล้ว! กรุณาเช็คไลน์กลุ่มหรือแชทบอทของท่านค่ะ');
      } else {
        const errorDetail = data.results?.line?.error || data.error || 'ไม่มีรายละเอียดข้อผิดพลาด';
        alert(`🔴 ส่งข้อความทดสอบไม่สำเร็จ:\n${errorDetail}\n\n*คำแนะนำ: ตรวจสอบ Channel Access Token หรือตั้งค่ากลุ่ม LINE บ้าบอทพุชให้เรียบร้อยค่ะ*`);
      }
    } catch (err: any) {
      console.error(err);
      alert(`🔴 ไม่สามารถติดต่อ API หลังบ้าน: ${err.message}`);
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="notif_console_grid">
      {/* Settings Form column */}
      <div className="lg:col-span-1 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs h-fit space-y-6">
        <div>
          <h3 className="text-md font-bold text-slate-900 flex items-center space-x-1.5_">
            <Bell className="w-5 h-5 text-emerald-600 mr-1.5 shrink-0" />
            <span>เชื่อมต่อ LINE OA / E-mail API</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            ระบุบัญชีอีเมลและคีย์กลุ่มไลน์สำหรับการยิงแจ้งสถานะเมื่อเรื่องถึงคิวดำเนินงาน
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email notifications config */}
          <div className="bg-slate-50/50 p-4 border border-slate-200 rounded-xl space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center">
                <Mail className="w-4 h-4 text-blue-500 mr-1.5" />
                <span>การเชื่อมแจงผ่าน E-mail API</span>
              </span>
              <input
                type="checkbox"
                checked={emailEnabled}
                onChange={(e) => setEmailEnabled(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
              />
            </div>

            {emailEnabled && (
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  อีเมลผู้ดูแลกลางระบบ (Recipient)
                </label>
                <input
                  type="email"
                  required
                  placeholder="creator.unilife@gmail.com"
                  value={emailRecipient}
                  onChange={(e) => setEmailRecipient(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            )}
          </div>

          {/* LINE Messaging API / LINE Notify transition config */}
          <div className="bg-slate-50/50 p-4 border border-slate-200 rounded-xl space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center">
                <span className="text-emerald-500 mr-1.5 font-bold">🟢</span>
                <span>เชื่อมต่อ LINE Messaging API</span>
              </span>
              <input
                type="checkbox"
                checked={lineNotifyEnabled}
                onChange={(e) => setLineNotifyEnabled(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
              />
            </div>

            {/* Warning Banner regarding LINE Notify Discontinuation as of 31 March 2025 */}
            <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-3 text-[11px] leading-relaxed text-slate-700">
              <div className="flex items-center gap-1.5 font-extrabold text-amber-800 mb-1">
                <span className="text-lg">📢</span>
                <span>ประกาศ: LINE Notify ยุติบริการแล้ว</span>
              </div>
              <p className="mb-2">
                บริการ LINE Notify ได้ยุติการให้บริการอย่างเป็นทางการแล้วเมื่อ <strong>31 มีนาคม 2025</strong> เป็นต้นไป คุณจึงไม่สามารถสร้าง Token ใหม่ได้อีกค่ะ
              </p>
              <div className="font-bold text-slate-800 text-[10px] uppercase mb-0.5">💡 วิธีแก้ไขและเชื่อมต่อทดแทน:</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 text-[11px]">
                <li>ใช้ <strong>LINE Messaging API</strong> (สมัคร LINE Developers แทน)</li>
                <li>สร้าง <strong>Line Bot (LINE OA)</strong> และเชิญบอทเข้ากลุ่มแชทที่ต้องการ</li>
                <li>นำ <strong>Channel Access Token</strong> มาใส่ในช่องด้านล่างนี้ ระบบจะทำบอทส่งแจ้งเตือนแทนได้เสถียร 100% ค่ะ</li>
              </ul>
            </div>

            {lineNotifyEnabled && (
              <div className="space-y-3 pt-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    LINE OA Channel Access Token (ใช้แทน Line Notify เดิม)
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="ป้อน Channel Access Token ของ LINE OA (Messaging API)..."
                    value={lineNotifyToken}
                    onChange={(e) => setLineNotifyToken(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                  />
                  <span className="text-[9px] text-slate-400 mt-1 block">
                    * ระบบหลังบ้านส่ง Push message ผ่านบอท LINE อัตโนมัติอย่างถูกต้อง
                  </span>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    LINE Target ID / Group ID (ระบุหรือไม่ระเหก็ได้)
                  </label>
                  <input
                    type="text"
                    placeholder="ป้อน User ID หรือ Group ID (เช่น Uxxxxxx หรือ Gxxxxxx)..."
                    value={lineTargetId}
                    onChange={(e) => setLineTargetId(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                  />
                  <span className="text-[9px] text-slate-400 mt-1 block">
                    * หากว่างไว้ ระบบจะจัดส่งข้อความรูปแบบ "Broadcast" ไปยังทุกคนที่กดติดตาม LINE OA ทันที
                  </span>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleTestLINE}
                    disabled={isTesting}
                    className="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-250 font-bold text-xs py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <span>{isTesting ? '⌛ กำลังส่งข้อความ...' : '📲 ทดสอบยิงข้อความเข้า LINE (Test API)'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-slate-900 text-white font-bold text-xs py-2 px-4 rounded-xl hover:bg-slate-800 transition flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>เซฟการตั้งค่าเชื่อมสัญญาณ</span>
          </button>
        </form>
      </div>

      {/* Simulator logs column */}
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between min-h-[450px]">
        <div>
          <div className="flex justify-between items-center pb-4 border-b border-slate-800">
            <div className="flex items-center space-x-2">
              <FileClock className="w-4.5 h-4.5 text-amber-500" />
              <span className="text-xs font-bold text-white font-mono uppercase tracking-wider">
                ประวัติจำลองการยิงสัญญาณออกภายนอก (Notification Push Queue)
              </span>
            </div>
            {logs.length > 0 && (
              <button
                onClick={onClearLogs}
                className="text-slate-400 hover:text-red-400 text-xs font-bold font-mono transition flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Logs</span>
              </button>
            )}
          </div>

          <div className="mt-4 space-y-3.5 max-h-[350px] overflow-y-auto pr-1">
            {logs.length === 0 ? (
              <div className="text-center py-20 text-slate-500 font-mono text-xs">
                📡 ไม่มีประวัติสัญญาณถูกส่งออก <br />
                <span className="text-[10px] text-slate-600 block mt-1">*(การประมูลส่งจะเกิดขึ้นเมื่อผู้ใช้ตกลงส่งใบฟอร์มบำรุงรักษาหรือช่างเทคนิคยิงเปลี่ยนสถานะงาน)*</span>
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="border border-slate-800 bg-slate-950 p-4 rounded-xl flex flex-col space-y-2">
                  <div className="flex justify-between items-center text-[10px] font-mono border-b border-slate-900 pb-1.5">
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-0.5 rounded font-bold ${
                        log.type === 'LINE' ? 'bg-emerald-950 text-emerald-400' : 'bg-blue-950 text-blue-400'
                      }`}>
                        {log.type === 'LINE' ? '🟢 LINE NOTIFY' : '✉️ EMAIL'}
                      </span>
                      <span className="text-slate-500">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Sent
                    </span>
                  </div>

                  <p className="text-[11px] font-mono whitespace-pre-wrap leading-relaxed text-slate-300">
                    {log.message}
                  </p>

                  <div className="text-[10px] font-mono text-slate-500 flex justify-between pt-1">
                    <span>แอนดรอยด์/เว็บปลายทาง: {log.recipient}</span>
                    <span>TID: {log.ticketNo}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Console status margin footer */}
        <div className="border-t border-slate-800 pt-4 mt-6 text-slate-400 text-[10px] font-mono flex flex-wrap justify-between items-center gap-1.5">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> SENDER AGENT: API PORT 443 ACTIVE
          </span>
          <span>
            * ข้อมูลจำลองพอลูกข่ายเชื่อมต่อกลุ่มและ Email จะเชื่อมโดยอัตโนมัติ
          </span>
        </div>
      </div>
    </div>
  );
}
