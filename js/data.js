/* =========================================================
   AquaResolve – Data Store, Seed Data & Offline Sync Queue
   ========================================================= */
window.AquaResolve = window.AquaResolve || {};

(function (App) {
  const STORAGE_KEY = 'aquaresolve_db_v1';
  const TOKEN_KEY = 'aquaresolve_auth_token';

  const ZONES = [
    { name: 'Mingora', lat: 34.7717, lng: 72.3602, x: 52, y: 58 },
    { name: 'Saidu Sharif', lat: 34.7495, lng: 72.3575, x: 55, y: 74 },
    { name: 'Kanju', lat: 34.7912, lng: 72.3164, x: 34, y: 46 },
    { name: 'Kabal', lat: 34.7945, lng: 72.2836, x: 20, y: 42 },
    { name: 'Matta', lat: 34.9331, lng: 72.4167, x: 70, y: 20 },
    { name: 'Khwazakhela', lat: 34.9389, lng: 72.4675, x: 85, y: 25 }
  ];

  const ROLE_GROUPS = {
    citizen: ['citizen'],
    field: ['field_employee', 'field_supervisor'],
    management: ['zonal_operator', 'manager', 'gm', 'ceo', 'admin', 'super_admin']
  };

  function getPortalForRole(role) {
    if (ROLE_GROUPS.citizen.includes(role)) return 'citizen';
    if (ROLE_GROUPS.field.includes(role)) return 'field';
    return 'management';
  }

  function createSeedDB() {
    const now = Date.now();
    const hr = 3600 * 1000;
    const day = 24 * hr;

    return {
      isOffline: false,
      syncQueue: [],
      users: [
        {
          id: 'u-cit-1',
          name: 'Ayesha Khan',
          email: 'ayesha@swat.pk',
          phone: '0301-8899112',
          cnic: '15602-4411223-2',
          zone: 'Mingora',
          address: 'Green Chowk, Mohalla Shahdara, Mingora',
          role: 'citizen',
          department: 'Public',
          password: '1234',
          active: true
        },
        {
          id: 'u-fld-1',
          name: 'Bilal Ahmad',
          empId: 'EMP-101',
          email: 'bilal@wssc.pk',
          phone: '0345-9123456',
          zone: 'Mingora',
          role: 'field_employee',
          department: 'Water Supply Maintenance',
          password: '1234',
          active: true
        },
        {
          id: 'u-fld-2',
          name: 'Tariq Mahmood',
          empId: 'EMP-102',
          email: 'tariq@wssc.pk',
          phone: '0333-9234567',
          zone: 'Saidu Sharif',
          role: 'field_supervisor',
          department: 'Sewerage Operations',
          password: '1234',
          active: true
        },
        {
          id: 'u-adm-zonal',
          name: 'Kamran Zeb',
          empId: 'MGT-201',
          email: 'zonal@wssc.pk',
          zone: 'Mingora',
          role: 'zonal_operator',
          department: 'Zone A Operations',
          password: '1234',
          active: true
        },
        {
          id: 'u-adm-mgr',
          name: 'Haris Jamil',
          empId: 'MGT-202',
          email: 'manager@wssc.pk',
          zone: 'All Zones',
          role: 'manager',
          department: 'Operations Management',
          password: '1234',
          active: true
        },
        {
          id: 'u-adm-super',
          name: 'Hamza Jamil',
          empId: 'ADM-001',
          email: 'admin@wssc.pk',
          zone: 'All Zones',
          role: 'super_admin',
          department: 'IT & System Administration',
          password: '1234',
          active: true
        }
      ],
      categories: [
        { id: 'cat-1', name: 'Water Leakage', slaHours: 24, active: true },
        { id: 'cat-2', name: 'No Water Supply', slaHours: 12, active: true },
        { id: 'cat-3', name: 'Sewerage Overflow', slaHours: 8, active: true },
        { id: 'cat-4', name: 'Contaminated Water', slaHours: 6, active: true },
        { id: 'cat-5', name: 'Low Water Pressure', slaHours: 36, active: true },
        { id: 'cat-6', name: 'Damaged Pipeline', slaHours: 24, active: true }
      ],
      complaints: [
        {
          id: 'AQ-2026-1001',
          citizenId: 'u-cit-1',
          citizenName: 'Ayesha Khan',
          category: 'Water Leakage',
          priority: 'High',
          status: 'In Progress',
          zone: 'Mingora',
          address: 'Nishat Chowk, Near Main Bazar, Mingora',
          coords: { lat: 34.7721, lng: 72.3611, x: 52, y: 58 },
          description: 'Main 4-inch supply line joint leaking heavily on street corner since morning.',
          assignedTo: 'u-fld-1',
          assignedName: 'Bilal Ahmad',
          createdAt: new Date(now - 10 * hr).toISOString(),
          deadlineAt: new Date(now + 14 * hr).toISOString(),
          escalated: false,
          checkedIn: true,
          checkInCoords: { lat: 34.7720, lng: 72.3610 },
          media: [],
          voiceNote: { label: 'Voice note (0:14)', simulated: true },
          beforePhotos: ['Sample Pipe Leak Photo'],
          afterPhotos: [],
          repairNotes: 'Valve isolated; replacing corroded collar coupling.',
          rating: null,
          feedback: '',
          timeline: [
            { time: new Date(now - 10 * hr).toISOString(), text: 'Complaint submitted by Ayesha Khan' },
            { time: new Date(now - 8 * hr).toISOString(), text: 'Assigned to Bilal Ahmad (Water Supply Maintenance)' },
            { time: new Date(now - 3 * hr).toISOString(), text: 'Field technician checked in via GPS & started repair' }
          ]
        },
        {
          id: 'AQ-2026-1002',
          citizenId: 'u-cit-1',
          citizenName: 'Ayesha Khan',
          category: 'Sewerage Overflow',
          priority: 'Critical',
          status: 'Submitted',
          zone: 'Saidu Sharif',
          address: 'Hospital Road, Saidu Sharif',
          coords: { lat: 34.7495, lng: 72.3575, x: 55, y: 74 },
          description: 'Manhole blocked causing wastewater overflow near school gate.',
          assignedTo: null,
          assignedName: null,
          createdAt: new Date(now - 14 * hr).toISOString(),
          deadlineAt: new Date(now - 6 * hr).toISOString(), // overdue
          escalated: true,
          checkedIn: false,
          media: [],
          voiceNote: null,
          beforePhotos: [],
          afterPhotos: [],
          repairNotes: '',
          rating: null,
          feedback: '',
          timeline: [
            { time: new Date(now - 14 * hr).toISOString(), text: 'Complaint submitted by Ayesha Khan' },
            { time: new Date(now - 6 * hr).toISOString(), text: 'SLA breached — Auto-flagged for escalation' }
          ]
        },
        {
          id: 'AQ-2026-1003',
          citizenId: 'u-cit-1',
          citizenName: 'Ayesha Khan',
          category: 'No Water Supply',
          priority: 'Medium',
          status: 'Resolved',
          zone: 'Kanju',
          address: 'Sector B, Kanju Township',
          coords: { lat: 34.7912, lng: 72.3164, x: 34, y: 46 },
          description: 'No water in Sector B line for 2 days.',
          assignedTo: 'u-fld-1',
          assignedName: 'Bilal Ahmad',
          createdAt: new Date(now - 3 * day).toISOString(),
          deadlineAt: new Date(now - 2 * day).toISOString(),
          escalated: false,
          checkedIn: true,
          media: [],
          voiceNote: null,
          beforePhotos: ['Dry Main Valve'],
          afterPhotos: ['Restored Flow Pressure Gauge'],
          repairNotes: 'Airlock cleared from distribution line and gate valve serviced.',
          rating: 5,
          feedback: 'Very quick response by the team!',
          timeline: [
            { time: new Date(now - 3 * day).toISOString(), text: 'Complaint submitted' },
            { time: new Date(now - 2.8 * day).toISOString(), text: 'Assigned to Bilal Ahmad' },
            { time: new Date(now - 2.2 * day).toISOString(), text: 'Marked Resolved after pressure test' }
          ]
        },
        {
          id: 'AQ-2026-1004',
          citizenId: 'u-cit-1',
          citizenName: 'Zafar Ali',
          category: 'Contaminated Water',
          priority: 'Critical',
          status: 'Assigned',
          zone: 'Kabal',
          address: 'Main Bazaar Kabal, Street 4',
          coords: { lat: 34.7945, lng: 72.2836, x: 20, y: 42 },
          description: 'Turbid/muddy tap water reported by multiple houses.',
          assignedTo: 'u-fld-2',
          assignedName: 'Tariq Mahmood',
          createdAt: new Date(now - 5 * hr).toISOString(),
          deadlineAt: new Date(now + 1 * hr).toISOString(),
          escalated: false,
          checkedIn: false,
          media: [],
          voiceNote: null,
          beforePhotos: [],
          afterPhotos: [],
          repairNotes: '',
          rating: null,
          feedback: '',
          timeline: [
            { time: new Date(now - 5 * hr).toISOString(), text: 'Complaint submitted' },
            { time: new Date(now - 4 * hr).toISOString(), text: 'Assigned to Tariq Mahmood' }
          ]
        },
        {
          id: 'AQ-2026-1005',
          citizenId: 'u-cit-1',
          citizenName: 'Nadia Gul',
          category: 'Damaged Pipeline',
          priority: 'Low',
          status: 'Resolved',
          zone: 'Matta',
          address: 'College Road, Matta',
          coords: { lat: 34.9331, lng: 72.4167, x: 70, y: 20 },
          description: 'Minor seepage near service tee connection.',
          assignedTo: 'u-fld-2',
          assignedName: 'Tariq Mahmood',
          createdAt: new Date(now - 5 * day).toISOString(),
          deadlineAt: new Date(now - 4 * day).toISOString(),
          escalated: false,
          checkedIn: true,
          media: [],
          voiceNote: null,
          beforePhotos: [],
          afterPhotos: [],
          repairNotes: 'Replaced service tee clamp.',
          rating: 4,
          feedback: 'Fixed properly.',
          timeline: [
            { time: new Date(now - 5 * day).toISOString(), text: 'Complaint submitted' },
            { time: new Date(now - 4.3 * day).toISOString(), text: 'Resolved by Tariq Mahmood' }
          ]
        }
      ],
      bills: [
        { id: 'BILL-2026-08', citizenId: 'u-cit-1', citizenName: 'Ayesha Khan', zone: 'Mingora', month: 'November 2026', amount: 850, dueDate: '2026-12-10', status: 'Unpaid' },
        { id: 'BILL-2026-07', citizenId: 'u-cit-1', citizenName: 'Ayesha Khan', zone: 'Mingora', month: 'October 2026', amount: 850, dueDate: '2026-11-10', status: 'Paid' },
        { id: 'BILL-2026-06', citizenId: 'u-cit-1', citizenName: 'Zafar Ali', zone: 'Kabal', month: 'November 2026', amount: 1200, dueDate: '2026-12-12', status: 'Unpaid' }
      ],
      connections: [
        { id: 'CON-401', citizenId: 'u-cit-1', applicantName: 'Ayesha Khan', propertyType: 'Residential', zone: 'Mingora', address: 'Plot 14, Rahimabad, Mingora', cnic: '15602-4411223-2', status: 'Inspection Scheduled', createdAt: new Date(now - 2 * day).toISOString() },
        { id: 'CON-402', citizenId: 'u-cit-1', applicantName: 'Sajid Khan', propertyType: 'Commercial', zone: 'Kanju', address: 'Plaza 7, Kanju Road', cnic: '15602-9988776-1', status: 'Pending', createdAt: new Date(now - 1 * day).toISOString() }
      ],
      attendance: [
        { id: 'ATT-1', userId: 'u-fld-1', userName: 'Bilal Ahmad', zone: 'Mingora', date: new Date().toISOString().slice(0, 10), checkInTime: '08:35 AM', status: 'Verified', faceScore: '98% Match', coords: '34.7717, 72.3602', selfieLabel: 'Selfie Verified' },
        { id: 'ATT-2', userId: 'u-fld-2', userName: 'Tariq Mahmood', zone: 'Saidu Sharif', date: new Date().toISOString().slice(0, 10), checkInTime: '08:48 AM', status: 'Verified', faceScore: '96% Match', coords: '34.7495, 72.3575', selfieLabel: 'Selfie Verified' }
      ],
      leaves: [
        { id: 'LV-301', userId: 'u-fld-1', userName: 'Bilal Ahmad', type: 'Sick Leave', fromDate: '2026-12-08', toDate: '2026-12-09', reason: 'Medical checkup in Mingora', status: 'Pending' },
        { id: 'LV-302', userId: 'u-fld-2', userName: 'Tariq Mahmood', type: 'Casual Leave', fromDate: '2026-11-22', toDate: '2026-11-22', reason: 'Family urgent work', status: 'Approved' }
      ],
      overtime: [
        { id: 'OT-501', userId: 'u-fld-1', userName: 'Bilal Ahmad', date: '2026-12-01', hours: 3, jobId: 'AQ-2026-1001', reason: 'Emergency night valve shutdown & leak containment', status: 'Pending' },
        { id: 'OT-502', userId: 'u-fld-2', userName: 'Tariq Mahmood', date: '2026-11-28', hours: 2.5, jobId: 'AQ-2026-1005', reason: 'Pipeline restoration after dusk', status: 'Approved' }
      ],
      notifications: [
        { id: 'N-1', target: 'all', title: 'Scheduled Maintenance – Mingora Zone', body: 'Water supply in Nishat Chowk sector will pause from 2:00 PM to 4:00 PM for main valve replacement.', time: new Date(now - 3 * hr).toISOString(), read: false },
        { id: 'N-2', target: 'field', title: 'New SLA Alert on AQ-2026-1002', body: 'Critical sewerage overflow in Saidu Sharif requires urgent team dispatch.', time: new Date(now - 5 * hr).toISOString(), read: false },
        { id: 'N-3', target: 'citizen', title: 'Water Bill Reminder (Nov 2026)', body: 'Please pay your November water bill before December 10 to avoid late surcharge.', time: new Date(now - 1 * day).toISOString(), read: true }
      ],
      auditLogs: [
        { id: 'AUD-1', time: new Date(now - 8 * hr).toISOString(), actor: 'Kamran Zeb (Zonal Operator)', action: 'Assigned complaint AQ-2026-1001 to Bilal Ahmad' },
        { id: 'AUD-2', time: new Date(now - 6 * hr).toISOString(), actor: 'System SLA Monitor', action: 'Auto-escalated AQ-2026-1002 due to 8h deadline breach' },
        { id: 'AUD-3', time: new Date(now - 3 * hr).toISOString(), actor: 'Bilal Ahmad (Field Tech)', action: 'GPS check-in completed at 34.7720, 72.3610' }
      ]
    };
  }

  let db = loadDB();

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (err) {
      console.warn('Failed to parse local DB, resetting seed.', err);
    }
    const seed = createSeedDB();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }

  function saveDB() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      console.warn('LocalStorage quota warning:', err);
    }
  }

  function getDB() {
    return db;
  }

  function resetDemoDB() {
    db = createSeedDB();
    saveDB();
  }

  function addAudit(actor, action) {
    db.auditLogs.unshift({
      id: 'AUD-' + Date.now().toString().slice(-5),
      time: new Date().toISOString(),
      actor,
      action
    });
    saveDB();
  }

  function addNotification(target, title, body) {
    db.notifications.unshift({
      id: 'N-' + Date.now().toString().slice(-5),
      target,
      title,
      body,
      time: new Date().toISOString(),
      read: false
    });
    saveDB();
  }

  function generateComplaintId() {
    const num = 1000 + db.complaints.length + Math.floor(Math.random() * 90);
    return `AQ-2026-${num}`;
  }

  // Offline Queue + Automatic Sync
  function queueAction(description, applyFn) {
    // Always apply locally so UI reflects user work immediately (Hive/offline-first pattern)
    applyFn();
    if (db.isOffline) {
      db.syncQueue.push({
        id: 'SYNC-' + Date.now().toString().slice(-5),
        description,
        queuedAt: new Date().toISOString()
      });
      saveDB();
      return { synced: false };
    }
    saveDB();
    return { synced: true };
  }

  function syncPendingQueue() {
    if (db.isOffline || db.syncQueue.length === 0) return 0;
    const count = db.syncQueue.length;
    db.syncQueue.forEach((item) => {
      addAudit('Offline Sync Engine', `Synced queued operation: ${item.description}`);
    });
    db.syncQueue = [];
    saveDB();
    return count;
  }

  // Secure-style Token Storage
  function setAuthToken(user) {
    const tokenPayload = {
      uid: user.id,
      role: user.role,
      exp: Date.now() + 24 * 3600 * 1000,
      sig: btoa(`${user.id}:${user.role}:wssc-swat`).slice(0, 24)
    };
    sessionStorage.setItem(TOKEN_KEY, JSON.stringify(tokenPayload));
    localStorage.setItem(TOKEN_KEY, JSON.stringify(tokenPayload));
  }

  function getAuthUser() {
    const raw = sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return db.users.find((u) => u.id === parsed.uid && u.active) || null;
    } catch {
      return null;
    }
  }

  function clearAuthToken() {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }

  App.store = {
    ZONES,
    ROLE_GROUPS,
    getPortalForRole,
    getDB,
    saveDB,
    resetDemoDB,
    addAudit,
    addNotification,
    generateComplaintId,
    queueAction,
    syncPendingQueue,
    setAuthToken,
    getAuthUser,
    clearAuthToken
  };
})(window.AquaResolve);
