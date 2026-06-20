/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Database, Copy, Check, Terminal, Code, Info, Download, Server } from 'lucide-react';
import { Branch, Asset, MaintenanceTicket } from '../types';

interface SchemaViewProps {
  branches: Branch[];
  assets: Asset[];
  tickets: MaintenanceTicket[];
}

export default function SchemaView({ branches, assets, tickets }: SchemaViewProps) {
  const [copied, setCopied] = useState(false);
  const [selectedDB, setSelectedDB] = useState<'postgresql' | 'mysql' | 'sqlite'>('postgresql');

  // Relational queries generator
  const getSQLScript = (dbType: 'postgresql' | 'mysql' | 'sqlite') => {
    switch (dbType) {
      case 'postgresql':
        return `-- PostgreSQL Relational Database Schema Creation
-- Multi-Branch Maintenance Request System (18 Branches)
-- Generated on May 22, 2026

-- 1. Create Branches Table
CREATE TABLE branches (
    id VARCHAR(50) PRIMARY KEY,
    code VARCHAR(10) UNIQUE NOT NULL, -- e.g. "BR01" to "BR18"
    name VARCHAR(150) NOT NULL,
    location VARCHAR(255)
);

-- Index for speedy code lookups
CREATE INDEX idx_branches_code ON branches(code);

-- 2. Create Assets Table (Cascaded from Branch)
CREATE TABLE assets (
    id VARCHAR(50) PRIMARY KEY,
    code VARCHAR(30) UNIQUE NOT NULL, -- e.g. "AST-BR01-001"
    name VARCHAR(255) NOT NULL,
    branch_id VARCHAR(50) NOT NULL,
    category VARCHAR(50) NOT NULL,    -- IT, Electrical, Facility
    status VARCHAR(30) DEFAULT 'Active',
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE RESTRICT
);

-- Foreign Key Lookup Speed Indices
CREATE INDEX idx_assets_branch_id ON assets(branch_id);
CREATE INDEX idx_assets_code ON assets(code);

-- 3. Create Maintenance Tickets Table
CREATE TABLE maintenance_tickets (
    id VARCHAR(50) PRIMARY KEY,
    ticket_no VARCHAR(30) UNIQUE NOT NULL, -- e.g. "MNT-2026-0001"
    branch_id VARCHAR(50) NOT NULL,
    asset_id VARCHAR(50) NOT NULL,
    reporter_name VARCHAR(150) NOT NULL,
    issue_detail TEXT NOT NULL,
    urgency VARCHAR(20) DEFAULT 'Medium',  -- Low, Medium, High, Critical
    image_url TEXT,
    status VARCHAR(30) DEFAULT 'Pending',  -- Pending, In Progress, Resolved
    assigned_to VARCHAR(150),
    technician_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE RESTRICT,
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE RESTRICT
);

-- Search and Reporting Optimization Indexes
CREATE INDEX idx_tickets_branch_id ON maintenance_tickets(branch_id);
CREATE INDEX idx_tickets_asset_id ON maintenance_tickets(asset_id);
CREATE INDEX idx_tickets_status ON maintenance_tickets(status);
CREATE INDEX idx_tickets_ticket_no ON maintenance_tickets(ticket_no);
`;

      case 'mysql':
        return `-- MySQL Relational Database Schema Creation
-- Multi-Branch Maintenance Request System (18 Branches)

-- 1. Create Branches Table
CREATE TABLE \`branches\` (
    \`id\` VARCHAR(50) NOT NULL,
    \`code\` VARCHAR(10) NOT NULL,
    \`name\` VARCHAR(150) NOT NULL,
    \`location\` VARCHAR(255) NULL,
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`uk_branches_code\` (\`code\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Create Assets Table
CREATE TABLE \`assets\` (
    \`id\` VARCHAR(50) NOT NULL,
    \`code\` VARCHAR(30) NOT NULL,
    \`name\` VARCHAR(255) NOT NULL,
    \`branch_id\` VARCHAR(50) NOT NULL,
    \`category\` VARCHAR(50) NOT NULL,
    \`status\` VARCHAR(30) DEFAULT 'Active',
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`uk_assets_code\` (\`code\`),
    KEY \`fk_assets_branch_idx\` (\`branch_id\`),
    CONSTRAINT \`fk_assets_branch\` FOREIGN KEY (\`branch_id\`) REFERENCES \`branches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Create Maintenance Tickets Table
CREATE TABLE \`maintenance_tickets\` (
    \`id\` VARCHAR(50) NOT NULL,
    \`ticket_no\` VARCHAR(30) NOT NULL,
    \`branch_id\` VARCHAR(50) NOT NULL,
    \`asset_id\` VARCHAR(50) NOT NULL,
    \`reporter_name\` VARCHAR(150) NOT NULL,
    \`issue_detail\` TEXT NOT NULL,
    \`urgency\` VARCHAR(20) DEFAULT 'Medium',
    \`image_url\` TEXT NULL,
    \`status\` VARCHAR(30) DEFAULT 'Pending',
    \`assigned_to\` VARCHAR(150) NULL,
    \`technician_notes\` TEXT NULL,
    \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`uk_tickets_no\` (\`ticket_no\`),
    KEY \`fk_tickets_branch_idx\` (\`branch_id\`),
    KEY \`fk_tickets_asset_idx\` (\`asset_id\`),
    CONSTRAINT \`fk_tickets_branch\` FOREIGN KEY (\`branch_id\`) REFERENCES \`branches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT \`fk_tickets_asset\` FOREIGN KEY (\`asset_id\`) REFERENCES \`assets\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

      case 'sqlite':
        return `-- SQLite Relational Database Script
-- Perfect for immediate embedded deployments

-- 1. Create Branches Table
CREATE TABLE IF NOT EXISTS branches (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    location TEXT
);

-- 2. Create Assets Table
CREATE TABLE IF NOT EXISTS assets (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    branch_id TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT DEFAULT 'Active',
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE RESTRICT
);

-- 3. Create Maintenance Tickets Table
CREATE TABLE IF NOT EXISTS maintenance_tickets (
    id TEXT PRIMARY KEY,
    ticket_no TEXT UNIQUE NOT NULL,
    branch_id TEXT NOT NULL,
    asset_id TEXT NOT NULL,
    reporter_name TEXT NOT NULL,
    issue_detail TEXT NOT NULL,
    urgency TEXT DEFAULT 'Medium',
    image_url TEXT,
    status TEXT DEFAULT 'Pending',
    assigned_to TEXT,
    technician_notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE RESTRICT,
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE RESTRICT
);
`;
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getSQLScript(selectedDB));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Triggers SQLite/JSON mock state backup download file
  const handleExportStateData = () => {
    const backupObj = {
      exportedAt: new Date().toISOString(),
      branches,
      assets,
      tickets,
    };
    const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maintenance_system_${selectedDB}_init_import.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div id="db_schema_viewport" className="space-y-6">
      <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-xs">
        <h3 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
          <Database className="w-5 h-5 text-emerald-600" />
          <span>โครงสร้างความสัมพันธ์ SQL Relational Database Design</span>
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          ระบบออกแบบตารางแบบนอร์มัลร้อยละ 3 (3rd Normal Form) เพื่อให้การอัปเดตและลบสาขา/เครื่องมือเป็นความจริงตามข้อตกลงอย่างสูงสุด
        </p>

        {/* Database Relational map blocks */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
          {/* Branches Entity */}
          <div className="border border-slate-200 rounded-xl p-4.5 bg-slate-50 relative">
            <div className="absolute top-3.5 right-3.5 text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded font-mono">
              PK Table
            </div>
            <h4 className="text-xs font-bold text-slate-850 flex items-center gap-1">
              <span>🏢 Table:</span>
              <strong className="font-mono text-indigo-750">branches</strong>
            </h4>
            <div className="mt-3.5 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between border-b border-slate-200/50 pb-1 text-slate-900 font-bold">
                <span>🔑 id</span>
                <span className="text-slate-400 text-[10px]">VARCHAR [PK]</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 pb-1 text-slate-800">
                <span>⭐ code</span>
                <span className="text-slate-400 text-[10px]">VARCHAR [UK]</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 pb-1 text-slate-700">
                <span>name</span>
                <span className="text-slate-400 text-[10px]">VARCHAR</span>
              </div>
              <div className="text-[10px] text-slate-450 italic mt-2 font-sans font-medium">
                * เก็บรหัสสาขา (BR01-BR18) และจำกัดรายนาม
              </div>
            </div>
          </div>

          {/* Assets Entity */}
          <div className="border border-slate-200 rounded-xl p-4.5 bg-slate-55 relative ring-1 ring-indigo-500/10">
            <div className="absolute top-3.5 right-3.5 text-[10px] bg-indigo-150 text-indigo-850 font-bold px-1.5 py-0.5 rounded font-mono">
              FK Table
            </div>
            <h4 className="text-xs font-bold text-slate-850 flex items-center gap-1">
              <span>⚙️ Table:</span>
              <strong className="font-mono text-indigo-750">assets</strong>
            </h4>
            <div className="mt-3.5 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between border-b border-slate-200/50 pb-1 text-slate-900 font-bold">
                <span>🔑 id</span>
                <span className="text-slate-400 text-[10px]">VARCHAR [PK]</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 pb-1 text-slate-800">
                <span>⭐ code</span>
                <span className="text-slate-400 text-[10px]">VARCHAR [UK]</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 pb-1 text-slate-750 font-bold text-indigo-600">
                <span>🔗 branch_id</span>
                <span className="text-slate-400 text-[10px]">VARCHAR [FK]</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 pb-1 text-slate-700">
                <span>name</span>
                <span className="text-slate-400 text-[10px]">VARCHAR</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 pb-1 text-slate-700">
                <span>category</span>
                <span className="text-slate-400 text-[10px]">VARCHAR</span>
              </div>
              <div className="text-[10px] text-slate-450 italic mt-2 font-sans font-medium">
                * ผูกกับ branch_id โดยป้องกันลบ (RESTRICT)
              </div>
            </div>
          </div>

          {/* Maintenance Tickets Entity */}
          <div className="border border-slate-200 rounded-xl p-4.5 bg-slate-50 relative ring-1 ring-amber-500/10">
            <div className="absolute top-3.5 right-3.5 text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded font-mono">
              FK Table 2
            </div>
            <h4 className="text-xs font-bold text-slate-850 flex items-center gap-1">
              <span>📝 Table:</span>
              <strong className="font-mono text-indigo-750">maintenance_tickets</strong>
            </h4>
            <div className="mt-2.5 space-y-1 text-xs font-mono">
              <div className="flex justify-between border-b border-slate-200/50 text-slate-900 font-bold">
                <span>🔑 id</span>
                <span className="text-slate-400 text-[9px]">[PK]</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 text-slate-800">
                <span>⭐ ticket_no</span>
                <span className="text-slate-400 text-[9px]">[UK]</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 text-indigo-600 font-bold">
                <span>🔗 branch_id</span>
                <span className="text-slate-400 text-[9px]">[FK]</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 text-indigo-600 font-bold">
                <span>🔗 asset_id</span>
                <span className="text-slate-400 text-[9px]">[FK]</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 text-slate-705">
                <span>reporter_name</span>
                <span className="text-slate-400 text-[9px]">VARCHAR</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 text-slate-705">
                <span>urgency</span>
                <span className="text-slate-400 text-[9px]">VARCHAR</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 text-slate-705">
                <span>status</span>
                <span className="text-slate-400 text-[9px]">VARCHAR</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SQL Script interactive viewer */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 overflow-hidden shadow-xl" id="sql_console_parent">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center space-x-2">
            <Terminal className="w-4.5 h-4.5 text-amber-500" />
            <span className="text-xs font-bold text-white font-mono uppercase">SQL Migrate & DDL Engine Controller</span>
          </div>

          <div className="flex items-center gap-4">
            {/* DB Switcher */}
            <div className="flex bg-slate-800 p-1 rounded-lg border border-slate-700 text-[10px]">
              {(['postgresql', 'mysql', 'sqlite'] as const).map(db => (
                <button
                  key={db}
                  onClick={() => setSelectedDB(db)}
                  className={`px-2 py-1 rounded cursor-pointer font-bold capitalize transition ${
                    selectedDB === db ? 'bg-slate-900 text-amber-400 shadow-sm' : 'text-slate-400'
                  }`}
                >
                  {db === 'postgresql' ? 'PostgreSQL' : db === 'mysql' ? 'MySQL' : 'SQLite'}
                </button>
              ))}
            </div>

            {/* Actions triggers */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportStateData}
                title="ดาวน์โหลดโครงสร้างตารางและเบคอัพข้อมูลในคลัง"
                className="bg-slate-800 hover:bg-slate-700 text-white rounded-lg p-1.5 cursor-pointer flex items-center justify-center text-xs"
              >
                <Download className="w-4 h-4 mr-1 text-emerald-400" />
                <span className="text-[10px] font-bold">Export JSON</span>
              </button>

              <button
                onClick={handleCopy}
                className="bg-slate-800 hover:bg-slate-750 text-amber-400 rounded-lg p-1.5 cursor-pointer flex items-center justify-center"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Console Box editor */}
        <div className="p-5 font-mono text-[11px] leading-relaxed overflow-x-auto text-slate-300 max-h-96">
          <pre className="whitespace-pre">{getSQLScript(selectedDB)}</pre>
        </div>
      </div>
    </div>
  );
}
