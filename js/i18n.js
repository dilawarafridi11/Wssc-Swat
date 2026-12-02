/* =========================================================
   AquaResolve – Bilingual Localization (English & Urdu + RTL)
   ========================================================= */
window.AquaResolve = window.AquaResolve || {};

(function (App) {
  const dict = {
    en: {
      appTitle: 'AquaResolve',
      appTagline: 'WSSC Swat Smart Water Supply & Sewerage Operations',
      citizenPortal: 'Citizen Portal',
      citizenDesc: 'Report issues in under 60s, track & pay bills',
      fieldPortal: 'Field Operations',
      fieldDesc: 'GPS check-in, selfie attendance & offline sync',
      adminPortal: 'Management & Admin',
      adminDesc: 'SLA tracking, analytics, approvals & reports',
      getStarted: 'Get Started / Sign In',
      createCitizenAccount: 'Create Citizen Account',
      login: 'Login',
      register: 'Citizen Register',
      selectInterface: 'Select Interface / Portal',
      emailOrPhone: 'Email or Employee ID',
      password: 'Password',
      signIn: 'Sign In',
      quickDemoLogin: 'Quick Demo Login (Any Role):',
      fullName: 'Full Name',
      phone: 'Phone Number',
      cnic: 'CNIC',
      email: 'Email',
      zone: 'Zone',
      address: 'Address',
      createAccount: 'Create Account',
      logout: 'Logout',
      offlineMode: 'Offline Mode Active:',
      offlineDesc: 'Your submissions and updates are saved locally and will auto-sync when internet returns.',
      reconnectSync: 'Reconnect & Sync',
      online: 'Online',
      offline: 'Offline',
      // Nav labels
      navHome: 'Home',
      navNewComplaint: 'Report Issue',
      navMyComplaints: 'My Complaints',
      navWaterBills: 'Water Bills',
      navNewConnection: 'New Connection',
      navNotifications: 'Notifications',
      navFieldDash: 'Field Dashboard',
      navAssignedJobs: 'Assigned Jobs',
      navAttendance: 'Attendance & Selfie',
      navLeaveOvertime: 'Leave & Overtime',
      navAdminOverview: 'Overview',
      navAllComplaints: 'All Complaints',
      navEscalations: 'Deadlines & SLA',
      navFieldStaff: 'Staff & Attendance',
      navApprovals: 'Leave & Overtime',
      navConnectionsMgmt: 'New Connections',
      navBillingMgmt: 'Billing Records',
      navAnnouncements: 'Announcements',
      navAnalytics: 'Charts & Reports',
      navUsersRoles: 'Users & Roles',
      navCategories: 'Categories',
      navAuditLogs: 'Audit Logs',
      // Common statuses & actions
      submit: 'Submit',
      cancel: 'Cancel',
      save: 'Save',
      approve: 'Approve',
      reject: 'Reject',
      assign: 'Assign',
      viewDetails: 'View Details',
      statusSubmitted: 'Submitted',
      statusAssigned: 'Assigned',
      statusInProgress: 'In Progress',
      statusResolved: 'Resolved',
      statusReopened: 'Reopened',
      totalComplaints: 'Total Complaints',
      pendingComplaints: 'Pending Complaints',
      completedComplaints: 'Completed Complaints',
      escalatedOverdue: 'Overdue / SLA Alert'
    },
    ur: {
      appTitle: 'ایکوا ریزالو (AquaResolve)',
      appTagline: 'ڈبلیو ایس ایس سی سوات اسمارٹ واٹر سپلائی اور سیوریج سسٹم',
      citizenPortal: 'شہری پورٹل',
      citizenDesc: 'ایک منٹ سے کم وقت میں شکایت درج کریں، اسٹیٹس دیکھیں اور بل ادا کریں',
      fieldPortal: 'فیلڈ آپریشنز',
      fieldDesc: 'جی پی ایس چیک ان، سیلفی حاضری اور آف لائن سنک',
      adminPortal: 'مینجمنٹ اور ایڈمن ڈیش بورڈ',
      adminDesc: 'ایس ایل اے مانیٹرنگ، رپورٹس، منظوری اور تجزیات',
      getStarted: 'شروع کریں / لاگ ان',
      createCitizenAccount: 'نیا شہری اکاؤنٹ بنائیں',
      login: 'لاگ ان',
      register: 'شہری رجسٹریشن',
      selectInterface: 'انٹرفیس منتخب کریں',
      emailOrPhone: 'ای میل یا ایمپلائی آئی ڈی',
      password: 'پاس ورڈ',
      signIn: 'سائن ان کریں',
      quickDemoLogin: 'فوری ڈیمو لاگ ان (کوئی بھی کردار):',
      fullName: 'مکمل نام',
      phone: 'فون نمبر',
      cnic: 'شناختی کارڈ نمبر',
      email: 'ای میل',
      zone: 'زون',
      address: 'پتہ',
      createAccount: 'اکاؤنٹ بنائیں',
      logout: 'لاگ آؤٹ',
      offlineMode: 'آف لائن موڈ فعال ہے:',
      offlineDesc: 'آپ کا ڈیٹا مقامی طور پر محفوظ ہو رہا ہے اور انٹرنیٹ آنے پر خودکار سنک ہو جائے گا۔',
      reconnectSync: 'آن لائن ہوں اور سنک کریں',
      online: 'آن لائن',
      offline: 'آف لائن',
      // Nav labels
      navHome: 'ہوم',
      navNewComplaint: 'نئی شکایت',
      navMyComplaints: 'میری شکایات',
      navWaterBills: 'پانی کے بل',
      navNewConnection: 'نیا کنکشن',
      navNotifications: 'اطلاعات',
      navFieldDash: 'فیلڈ ڈیش بورڈ',
      navAssignedJobs: 'تفویض کردہ کام',
      navAttendance: 'حاضری اور سیلفی',
      navLeaveOvertime: 'چھٹی اور اوور ٹائم',
      navAdminOverview: 'ڈیش بورڈ جائزہ',
      navAllComplaints: 'تمام شکایات',
      navEscalations: 'ڈیڈلائن اور ایس ایل اے',
      navFieldStaff: 'عملہ اور حاضری',
      navApprovals: 'چھٹی / اوور ٹائم منظوری',
      navConnectionsMgmt: 'نئے کنکشنز',
      navBillingMgmt: 'بلنگ ریکارڈز',
      navAnnouncements: 'اعلانات بھیجیں',
      navAnalytics: 'چارٹس اور رپورٹس',
      navUsersRoles: 'صارفین اور کردار',
      navCategories: 'شکایات کی اقسام',
      navAuditLogs: 'آڈٹ لاگز',
      submit: 'جمع کروائیں',
      cancel: 'منسوخ کریں',
      save: 'محفوظ کریں',
      approve: 'منظور کریں',
      reject: 'مسترد کریں',
      assign: 'تفویض کریں',
      viewDetails: 'تفصیلات دیکھیں',
      statusSubmitted: 'جمع شدہ',
      statusAssigned: 'تفویض شدہ',
      statusInProgress: 'جاری ہے',
      statusResolved: 'حل شدہ',
      statusReopened: 'دوبارہ کھولی گئی',
      totalComplaints: 'کل شکایات',
      pendingComplaints: 'زیر التواء شکایات',
      completedComplaints: 'مکمل شکایات',
      escalatedOverdue: 'تاخیر شدہ / ایس ایل اے الرٹ'
    }
  };

  let currentLang = localStorage.getItem('aquaresolve_lang') || 'en';

  function t(key) {
    return (dict[currentLang] && dict[currentLang][key]) || dict.en[key] || key;
  }

  function applyLanguage(lang) {
    currentLang = lang === 'ur' ? 'ur' : 'en';
    localStorage.setItem('aquaresolve_lang', currentLang);
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'ur' ? 'rtl' : 'ltr';

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (k) el.textContent = t(k);
    });

    const toggleLabel = currentLang === 'en' ? 'اردو' : 'EN';
    ['splash-lang-btn', 'auth-lang-btn', 'topbar-lang-btn'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.textContent = id === 'splash-lang-btn' ? (currentLang === 'en' ? 'اردو / EN' : 'EN / اردو') : toggleLabel;
    });
  }

  function toggleLanguage() {
    applyLanguage(currentLang === 'en' ? 'ur' : 'en');
    if (typeof App.renderActiveScreen === 'function') {
      App.renderNavigation();
      App.renderActiveScreen();
    }
  }

  function getLang() {
    return currentLang;
  }

  App.i18n = { t, applyLanguage, toggleLanguage, getLang };
})(window.AquaResolve);
