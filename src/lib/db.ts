/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Branch, BranchManager, Asset, MaintenanceTicket, NotificationLog, NotificationConfig, AssetTransfer, AssetWriteOff } from '../types';
import { INITIAL_BRANCHES, INITIAL_ASSETS, INITIAL_TICKETS } from '../data';

// LocalStorage Keys
const KEY_BRANCHES = 'mnt_db_branches';
const KEY_ASSETS = 'mnt_db_assets';
const KEY_TICKETS = 'mnt_db_tickets';
const KEY_NOTIFICATIONS = 'mnt_db_notifications';
const KEY_CONFIG = 'mnt_db_config';
const KEY_TRANSFERS = 'mnt_db_transfers';
const KEY_WRITEOFFS = 'mnt_db_writeoffs';
const KEY_MANAGERS = 'mnt_db_managers';

// Force client-side reset database migration to Kalasin, Kanchanaburi, Kamphaeng Phet, Chanthaburi, Chum Phae, Uthai Thani, Chainat, Phichit, Phitsanulok, Udon Thani, Ang Thong, Suphan Buri, Nakhon Ratchasima, Phetchaburi, Ubon Ratchathani, Sisaket and Bo Thong branches and assets as requested
if (typeof window !== 'undefined' && !localStorage.getItem('mnt_db_userpass_v26')) {
  localStorage.setItem(KEY_BRANCHES, JSON.stringify(INITIAL_BRANCHES));
  localStorage.setItem(KEY_ASSETS, JSON.stringify(INITIAL_ASSETS));
  
  // Safely carry over existing tickets if they exist in local storage to prevent data loss
  const existingTickets = localStorage.getItem(KEY_TICKETS);
  if (!existingTickets) {
    localStorage.setItem(KEY_TICKETS, JSON.stringify(INITIAL_TICKETS));
  }
  localStorage.setItem('mnt_db_userpass_v26', 'true');
}

// Inline fallback migration if branches exist but lack credentials
if (typeof window !== 'undefined') {
  const existingBranchesRaw = localStorage.getItem(KEY_BRANCHES);
  if (existingBranchesRaw) {
    try {
      const parsedBranches: Branch[] = JSON.parse(existingBranchesRaw);
      let wasModified = false;
      const updatedBranches = parsedBranches.map(b => {
        const needsUser = !b.username;
        const needsPass = !b.password;
        if (needsUser || needsPass) {
          wasModified = true;
          return {
            ...b,
            username: b.username || b.code.toLowerCase(),
            password: b.password || '123456'
          };
        }
        return b;
      });
      if (wasModified) {
        localStorage.setItem(KEY_BRANCHES, JSON.stringify(updatedBranches));
      }
    } catch (err) {
      console.warn('Failed to migrate branches local storage', err);
    }
  }
}

export function getBranches(): Branch[] {
  const data = localStorage.getItem(KEY_BRANCHES);
  if (!data) {
    localStorage.setItem(KEY_BRANCHES, JSON.stringify(INITIAL_BRANCHES));
    return INITIAL_BRANCHES;
  }
  return JSON.parse(data);
}

export function saveBranches(branches: Branch[]) {
  localStorage.setItem(KEY_BRANCHES, JSON.stringify(branches));
}

export function getAssets(): Asset[] {
  const data = localStorage.getItem(KEY_ASSETS);
  if (!data) {
    localStorage.setItem(KEY_ASSETS, JSON.stringify(INITIAL_ASSETS));
    return INITIAL_ASSETS;
  }
  return JSON.parse(data);
}

export function saveAssets(assets: Asset[]) {
  localStorage.setItem(KEY_ASSETS, JSON.stringify(assets));
}

export function getTickets(): MaintenanceTicket[] {
  const data = localStorage.getItem(KEY_TICKETS);
  if (!data) {
    localStorage.setItem(KEY_TICKETS, JSON.stringify(INITIAL_TICKETS));
    return INITIAL_TICKETS;
  }
  return JSON.parse(data);
}

export function saveTickets(tickets: MaintenanceTicket[]) {
  localStorage.setItem(KEY_TICKETS, JSON.stringify(tickets));
}

export function getNotifications(): NotificationLog[] {
  const data = localStorage.getItem(KEY_NOTIFICATIONS);
  if (!data) {
    return [];
  }
  return JSON.parse(data);
}

export function saveNotifications(logs: NotificationLog[]) {
  localStorage.setItem(KEY_NOTIFICATIONS, JSON.stringify(logs));
}

export function getNotificationConfig(): NotificationConfig {
  const data = localStorage.getItem(KEY_CONFIG);
  if (!data) {
    const defaultConfig: NotificationConfig = {
      emailEnabled: true,
      emailRecipient: 'creator.unilife@gmail.com',
      lineNotifyEnabled: true,
      lineNotifyToken: 'LINE_NOTIFY_DEMO_TOKEN_18_BRANCHES',
      lineTargetId: '',
    };
    localStorage.setItem(KEY_CONFIG, JSON.stringify(defaultConfig));
    return defaultConfig;
  }
  const config = JSON.parse(data);
  if (!config.hasOwnProperty('lineTargetId')) {
    config.lineTargetId = '';
  }
  return config;
}

export function saveNotificationConfig(config: NotificationConfig) {
  localStorage.setItem(KEY_CONFIG, JSON.stringify(config));
}

// Generate new ticket identifier MNT-YYYY-XXXX
export function generateTicketNo(tickets: MaintenanceTicket[]): string {
  const year = new Date().getFullYear();
  const branchPrefix = 'MNT';
  const prefix = `${branchPrefix}-${year}-`;
  
  const yearTickets = tickets.filter(t => t.ticketNo.startsWith(prefix));
  if (yearTickets.length === 0) {
    return `${prefix}0001`;
  }
  
  // Extract number
  const numbers = yearTickets.map(t => {
    const parts = t.ticketNo.split('-');
    const last = parts[parts.length - 1];
    return parseInt(last, 10) || 0;
  });
  
  const maxNumber = Math.max(...numbers);
  const nextNumber = maxNumber + 1;
  const paddedNumber = String(nextNumber).padStart(4, '0');
  
  return `${prefix}${paddedNumber}`;
}

export function getTransfers(): AssetTransfer[] {
  const data = localStorage.getItem(KEY_TRANSFERS);
  if (!data) {
    return [];
  }
  return JSON.parse(data);
}

export function saveTransfers(transfers: AssetTransfer[]) {
  localStorage.setItem(KEY_TRANSFERS, JSON.stringify(transfers));
}

export function generateTransferNo(transfers: AssetTransfer[]): string {
  const year = new Date().getFullYear();
  const prefix = `TRF-${year}-`;
  
  const yearTransfers = transfers.filter(t => t.transferNo.startsWith(prefix));
  if (yearTransfers.length === 0) {
    return `${prefix}0001`;
  }
  
  const numbers = yearTransfers.map(t => {
    const parts = t.transferNo.split('-');
    const last = parts[parts.length - 1];
    return parseInt(last, 10) || 0;
  });
  
  const maxNumber = Math.max(...numbers);
  const nextNumber = maxNumber + 1;
  const paddedNumber = String(nextNumber).padStart(4, '0');
  
  return `${prefix}${paddedNumber}`;
}

export function getWriteOffs(): AssetWriteOff[] {
  const data = localStorage.getItem(KEY_WRITEOFFS);
  if (!data) {
    return [];
  }
  return JSON.parse(data);
}

export function saveWriteOffs(writeOffs: AssetWriteOff[]) {
  localStorage.setItem(KEY_WRITEOFFS, JSON.stringify(writeOffs));
}

export function generateWriteOffNo(writeOffs: AssetWriteOff[]): string {
  const year = new Date().getFullYear();
  const prefix = `WOF-${year}-`;
  
  const yearWriteOffs = writeOffs.filter(w => w.writeOffNo.startsWith(prefix));
  if (yearWriteOffs.length === 0) {
    return `${prefix}0001`;
  }
  
  const numbers = yearWriteOffs.map(w => {
    const parts = w.writeOffNo.split('-');
    const last = parts[parts.length - 1];
    return parseInt(last, 10) || 0;
  });
  
  const maxNumber = Math.max(...numbers);
  const nextNumber = maxNumber + 1;
  const paddedNumber = String(nextNumber).padStart(4, '0');
  
  return `${prefix}${paddedNumber}`;
}

export function getManagers(): BranchManager[] {
  const data = localStorage.getItem(KEY_MANAGERS);
  if (!data) {
    const branches = getBranches();
    const defaultManager: BranchManager = {
      id: 'm1',
      username: 'bm01',
      password: '123456',
      name: 'ผู้จัดการสาขากรุงเทพ (BM01)',
      branchIds: branches.map(b => b.id)
    };
    const initialManagers = [defaultManager];
    localStorage.setItem(KEY_MANAGERS, JSON.stringify(initialManagers));
    return initialManagers;
  }
  return JSON.parse(data);
}

export function saveManagers(managers: BranchManager[]) {
  localStorage.setItem(KEY_MANAGERS, JSON.stringify(managers));
}

