/* =========================================================
   AquaResolve – App Router, Auth, Role Guards & UI Utilities
   ========================================================= */
window.AquaResolve = window.AquaResolve || {};

(function (App) {
  let currentUser = null;
  let activeRoute = null;

  // UI Helpers
  function toast(message, type = 'info') {
    const wrap = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }

  function showLoader(text = 'Processing...') {
    document.getElementById('loader-text').textContent = text;
    document.getElementById('global-loader').classList.remove('hidden');
  }

  function hideLoader() {
    document.getElementById('global-loader').classList.add('hidden');
  }

  function withLoading(text, fn) {
    showLoader(text);
    setTimeout(() => {
      try { fn(); } finally { hideLoader(); }
    }, 280);
  }

  function openModal(title, bodyHtml, footerHtml = '') {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-footer').innerHTML = footerHtml;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  // Theme
  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('aquaresolve_theme', t);
    const label = t === 'dark' ? '☀️ Light' : '🌙 Dark';
    const shortLabel = t === 'dark' ? '☀️' : '🌙';
    const sb = document.getElementById('splash-theme-btn');
    const ab = document.getElementById('auth-theme-btn');
    const tb = document.getElementById('topbar-theme-btn');
    if (sb) sb.textContent = label;
    if (ab) ab.textContent = shortLabel;
    if (tb) tb.textContent = shortLabel;
    if (currentUser && activeRoute) renderActiveScreen();
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  }

  // Network & Offline Sync Bar
  function refreshNetworkBar() {
    const db = App.store.getDB();
    const pill = document.getElementById('network-toggle-btn');
    const label = document.getElementById('network-status-label');
    const badge = document.getElementById('sync-queue-badge');
    const banner = document.getElementById('offline-banner');

    pill.classList.toggle('offline', db.isOffline);
    pill.classList.toggle('online', !db.isOffline);
    label.textContent = db.isOffline ? App.i18n.t('offline') : App.i18n.t('online');
    banner.classList.toggle('hidden', !db.isOffline);

    if (db.syncQueue.length > 0) {
      badge.textContent = String(db.syncQueue.length);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }

    // Update unread notifications badge
    const unread = db.notifications.filter((n) => !n.read).length;
    const notifBadge = document.getElementById('notif-unread-badge');
    if (unread > 0) {
      notifBadge.textContent = String(unread);
      notifBadge.classList.remove('hidden');
    } else {
      notifBadge.classList.add('hidden');
    }
  }

  function toggleOfflineMode(forceOnline) {
    const db = App.store.getDB();
    db.isOffline = forceOnline === true ? false : !db.isOffline;
    if (!db.isOffline) {
      const syncedCount = App.store.syncPendingQueue();
      if (syncedCount > 0) {
        toast(`Back online! Auto-synced ${syncedCount} queued offline action(s).`, 'success');
      } else {
        toast('Connection restored (Online).', 'success');
      }
    } else {
      toast('Switched to Offline Mode — changes will save locally.', 'warning');
    }
    App.store.saveDB();
    refreshNetworkBar();
  }

  App.ui = { toast, showLoader, hideLoader, withLoading, openModal, closeModal, refreshNetworkBar };

  // Role-based Menu Definitions
  function getMenuForUser(user) {
    const portal = App.store.getPortalForRole(user.role);
    const t = App.i18n.t;

    if (portal === 'citizen') {
      return [
        { id: 'citizen-home', icon: '🏠', label: t('navHome'), title: 'Citizen Home', mobile: true },
        { id: 'citizen-new', icon: '🚰', label: t('navNewComplaint'), title: 'Submit Complaint', mobile: true },
        { id: 'citizen-list', icon: '📋', label: t('navMyComplaints'), title: 'My Complaints', mobile: true },
        { id: 'citizen-bills', icon: '💳', label: t('navWaterBills'), title: 'Water Bills', mobile: true },
        { id: 'citizen-connection', icon: '🔌', label: t('navNewConnection'), title: 'New Water Connection' },
        { id: 'notifications', icon: '🔔', label: t('navNotifications'), title: 'Notifications & Announcements' }
      ];
    }

    if (portal === 'field') {
      return [
        { id: 'field-dash', icon: '🏠', label: t('navFieldDash'), title: 'Employee Dashboard', mobile: true },
        { id: 'field-jobs', icon: '🧰', label: t('navAssignedJobs'), title: 'Assigned Jobs & Map', mobile: true },
        { id: 'field-attendance', icon: '🤳', label: t('navAttendance'), title: 'Selfie Attendance', mobile: true },
        { id: 'field-leave-ot', icon: '📅', label: t('navLeaveOvertime'), title: 'Leave & Overtime', mobile: true },
        { id: 'notifications', icon: '🔔', label: t('navNotifications'), title: 'Job Alerts & Notices' }
      ];
    }

    // Management & Admin (role-filtered inside management)
    const isTopAdmin = ['admin', 'super_admin', 'gm', 'ceo', 'manager'].includes(user.role);
    const isSysAdmin = ['admin', 'super_admin'].includes(user.role);

    const items = [
      { id: 'admin-overview', icon: '📊', label: t('navAdminOverview'), title: 'Management Overview' },
      { id: 'admin-complaints', icon: '📋', label: t('navAllComplaints'), title: 'Complaints & Assignment' },
      { id: 'admin-escalations', icon: '🚨', label: t('navEscalations'), title: 'Deadlines & Escalations' },
      { id: 'admin-staff', icon: '👷', label: t('navFieldStaff'), title: 'Employee Attendance & Performance' },
      { id: 'admin-approvals', icon: '✅', label: t('navApprovals'), title: 'Leave & Overtime Approvals' },
      { id: 'admin-connections', icon: '🔌', label: t('navConnectionsMgmt'), title: 'New Connection Requests' },
      { id: 'admin-billing', icon: '💳', label: t('navBillingMgmt'), title: 'Billing Records' },
      { id: 'admin-announcements', icon: '📢', label: t('navAnnouncements'), title: 'Send Announcements' },
      { id: 'admin-analytics', icon: '📈', label: t('navAnalytics'), title: 'Charts, CSV & PDF Reports' }
    ];

    if (isTopAdmin) {
      items.push({ id: 'admin-categories', icon: '🏷️', label: t('navCategories'), title: 'Complaint Categories' });
      items.push({ id: 'admin-audit', icon: '🛡️', label: t('navAuditLogs'), title: 'Audit Logs' });
    }
    if (isSysAdmin) {
      items.push({ id: 'admin-users', icon: '👥', label: t('navUsersRoles'), title: 'Users, Roles & Departments' });
    }
    items.push({ id: 'notifications', icon: '🔔', label: t('navNotifications'), title: 'System Notifications' });

    return items;
  }

  function renderNavigation() {
    if (!currentUser) return;
    const menu = getMenuForUser(currentUser);
    const navEl = document.getElementById('sidebar-nav');
    const bottomEl = document.getElementById('mobile-bottom-nav');

    navEl.innerHTML = menu.map((item) => `
      <button type="button" class="nav-item ${item.id === activeRoute ? 'active' : ''}" data-route="${item.id}">
        <span class="nav-item-left"><span>${item.icon}</span><span>${item.label}</span></span>
      </button>
    `).join('');

    navEl.querySelectorAll('[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigate(btn.dataset.route);
        document.getElementById('sidebar').classList.remove('open');
      });
    });

    const mobileItems = menu.filter((m) => m.mobile);
    if (mobileItems.length) {
      bottomEl.classList.remove('hidden');
      bottomEl.innerHTML = mobileItems.map((item) => `
        <button type="button" class="bottom-nav-btn ${item.id === activeRoute ? 'active' : ''}" data-route="${item.id}">
          <span>${item.icon}</span>
          <span>${item.label}</span>
        </button>
      `).join('');
      bottomEl.querySelectorAll('[data-route]').forEach((b) => b.addEventListener('click', () => navigate(b.dataset.route)));
    } else {
      bottomEl.classList.add('hidden');
    }
  }

  function renderNotificationsScreen(container, user) {
    const db = App.store.getDB();
    const portal = App.store.getPortalForRole(user.role);
    const relevant = db.notifications.filter((n) => n.target === 'all' || n.target === portal || portal === 'management');

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Notifications & Announcements</h3>
          <button type="button" class="btn btn-sm btn-soft" id="btn-mark-all-read">Mark All Read</button>
        </div>
        <div class="list-stack">
          ${relevant.map((n) => `
            <div class="item-card" style="${!n.read ? 'border-inline-start:4px solid var(--primary);' : ''}">
              <div>
                <div class="item-card-meta">
                  <strong>${n.title}</strong>
                  ${!n.read ? '<span class="badge badge-assigned">New</span>' : ''}
                </div>
                <p class="mt-1 mb-1">${n.body}</p>
                <small class="muted-text">${new Date(n.time).toLocaleString()}</small>
              </div>
            </div>
          `).join('') || '<p class="muted-text">No notifications.</p>'}
        </div>
      </div>
    `;

    document.getElementById('btn-mark-all-read').addEventListener('click', () => {
      db.notifications.forEach((n) => { n.read = true; });
      App.store.saveDB();
      refreshNetworkBar();
      renderNotificationsScreen(container, user);
    });
  }

  function navigate(routeId) {
    if (!currentUser) return;
    const menu = getMenuForUser(currentUser);
    const allowed = menu.find((m) => m.id === routeId);
    if (!allowed) {
      toast('Access denied for your role.', 'error');
      activeRoute = menu[0].id;
    } else {
      activeRoute = routeId;
    }
    renderNavigation();
    renderActiveScreen();
  }

  function renderActiveScreen() {
    if (!currentUser) return;
    const menu = getMenuForUser(currentUser);
    const meta = menu.find((m) => m.id === activeRoute) || menu[0];
    activeRoute = meta.id;

    document.getElementById('page-title').textContent = meta.title;
    document.getElementById('page-subtitle').textContent = `Logged in as ${currentUser.name} (${currentUser.role.replace('_', ' ')})`;

    const container = document.getElementById('screen-content');
    const handlers = {
      'citizen-home': () => App.citizen.renderHome(container, currentUser),
      'citizen-new': () => App.citizen.renderNewComplaint(container, currentUser),
      'citizen-list': () => App.citizen.renderComplaintList(container, currentUser),
      'citizen-bills': () => App.citizen.renderWaterBills(container, currentUser),
      'citizen-connection': () => App.citizen.renderNewConnection(container, currentUser),
      'field-dash': () => App.field.renderDashboard(container, currentUser),
      'field-jobs': () => App.field.renderAssignedJobs(container, currentUser),
      'field-attendance': () => App.field.renderAttendance(container, currentUser),
      'field-leave-ot': () => App.field.renderLeaveOvertime(container, currentUser),
      'admin-overview': () => App.admin.renderOverview(container, currentUser),
      'admin-complaints': () => App.admin.renderAllComplaints(container, currentUser),
      'admin-escalations': () => App.admin.renderEscalations(container, currentUser),
      'admin-staff': () => App.admin.renderFieldStaff(container, currentUser),
      'admin-approvals': () => App.admin.renderApprovals(container, currentUser),
      'admin-connections': () => App.admin.renderConnectionsMgmt(container, currentUser),
      'admin-billing': () => App.admin.renderBillingMgmt(container, currentUser),
      'admin-announcements': () => App.admin.renderAnnouncements(container, currentUser),
      'admin-analytics': () => App.admin.renderAnalytics(container, currentUser),
      'admin-users': () => App.admin.renderUsersRoles(container, currentUser),
      'admin-categories': () => App.admin.renderCategories(container, currentUser),
      'admin-audit': () => App.admin.renderAuditLogs(container, currentUser),
      'notifications': () => renderNotificationsScreen(container, currentUser)
    };

    if (handlers[activeRoute]) handlers[activeRoute]();
    App.i18n.applyLanguage(App.i18n.getLang());
  }

  function enterApp(user) {
    currentUser = user;
    App.store.setAuthToken(user);
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('view-splash').classList.add('hidden');
    document.getElementById('view-auth').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');

    const initials = user.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
    document.getElementById('user-avatar').textContent = initials;
    document.getElementById('user-display-name').textContent = user.name;
    document.getElementById('user-display-role').textContent = user.role.replace('_', ' ').toUpperCase();
    document.getElementById('sidebar-role-badge').textContent = App.store.getPortalForRole(user.role).toUpperCase();

    const menu = getMenuForUser(user);
    activeRoute = menu[0].id;
    refreshNetworkBar();
    renderNavigation();
    renderActiveScreen();
  }

  function showAuth(tab = 'login') {
    document.getElementById('view-splash').classList.add('hidden');
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('view-auth').classList.remove('hidden');

    document.querySelectorAll('[data-auth-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.authTab === tab);
    });
    document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
    document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
  }

  function logout() {
    currentUser = null;
    activeRoute = null;
    App.store.clearAuthToken();
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('view-auth').classList.remove('hidden');
    toast('Signed out securely.', 'info');
  }

  App.navigate = navigate;
  App.renderNavigation = renderNavigation;
  App.renderActiveScreen = renderActiveScreen;
  App.getCurrentUser = () => currentUser;

  // Boot & Event Wiring
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(localStorage.getItem('aquaresolve_theme') || 'light');
    App.i18n.applyLanguage(localStorage.getItem('aquaresolve_lang') || 'en');

    // Splash buttons
    document.getElementById('btn-get-started').addEventListener('click', () => showAuth('login'));
    document.getElementById('btn-go-register').addEventListener('click', () => showAuth('register'));
    document.getElementById('btn-back-splash').addEventListener('click', () => {
      document.getElementById('view-auth').classList.add('hidden');
      document.getElementById('view-splash').classList.remove('hidden');
    });

    // Auth Tabs
    document.querySelectorAll('[data-auth-tab]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => showAuth(tabBtn.dataset.authTab));
    });

    // Login Form
    document.getElementById('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const portal = document.getElementById('login-portal').value;
      const ident = document.getElementById('login-email').value.trim().toLowerCase();
      const pass = document.getElementById('login-password').value;

      document.getElementById('err-login-email').textContent = !ident ? 'Email or Employee ID is required.' : '';
      document.getElementById('err-login-password').textContent = pass.length < 4 ? 'Password must be at least 4 characters.' : '';
      if (!ident || pass.length < 4) return;

      const db = App.store.getDB();
      const found = db.users.find((u) =>
        u.active &&
        (u.email.toLowerCase() === ident || (u.empId && u.empId.toLowerCase() === ident)) &&
        u.password === pass
      );

      if (!found) {
        toast('Invalid credentials or disabled account.', 'error');
        return;
      }
      if (App.store.getPortalForRole(found.role) !== portal) {
        toast(`This user belongs to the ${App.store.getPortalForRole(found.role)} portal.`, 'warning');
        return;
      }
      withLoading('Authenticating...', () => {
        App.store.addAudit(found.name, `Logged into ${portal} interface`);
        enterApp(found);
      });
    });

    // Demo Quick Login Buttons
    document.querySelectorAll('[data-demo-user]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const db = App.store.getDB();
        const user = db.users.find((u) => u.id === btn.dataset.demoUser);
        if (!user) return;
        withLoading(`Signing in as ${user.name}...`, () => {
          App.store.addAudit(user.name, `Demo login (${user.role})`);
          enterApp(user);
        });
      });
    });

    // Citizen Register Form
    document.getElementById('register-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('reg-name').value.trim();
      const phone = document.getElementById('reg-phone').value.trim();
      const cnic = document.getElementById('reg-cnic').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const zone = document.getElementById('reg-zone').value;
      const address = document.getElementById('reg-address').value.trim();
      const password = document.getElementById('reg-password').value;

      document.getElementById('err-reg-name').textContent = name.length < 3 ? 'Enter full name.' : '';
      document.getElementById('err-reg-phone').textContent = phone.length < 8 ? 'Enter valid phone.' : '';
      document.getElementById('err-reg-cnic').textContent = cnic.length < 10 ? 'Enter valid CNIC.' : '';
      document.getElementById('err-reg-email').textContent = !email.includes('@') ? 'Enter valid email.' : '';
      document.getElementById('err-reg-address').textContent = address.length < 4 ? 'Enter street address.' : '';
      document.getElementById('err-reg-password').textContent = password.length < 6 ? 'Min 6 characters.' : '';

      if (name.length < 3 || phone.length < 8 || cnic.length < 10 || !email.includes('@') || address.length < 4 || password.length < 6) return;

      const db = App.store.getDB();
      if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        toast('An account with this email already exists.', 'error');
        return;
      }

      const newUser = {
        id: 'u-cit-' + Date.now().toString().slice(-4),
        name, phone, cnic, email, zone, address,
        role: 'citizen',
        department: 'Public',
        password,
        active: true
      };
      db.users.push(newUser);
      App.store.saveDB();
      App.store.addAudit(name, 'Registered new Citizen account');
      withLoading('Creating citizen account...', () => {
        toast('Registration successful! Welcome to AquaResolve.', 'success');
        enterApp(newUser);
      });
    });

    // Global controls
    ['splash-lang-btn', 'auth-lang-btn', 'topbar-lang-btn'].forEach((id) => {
      document.getElementById(id).addEventListener('click', App.i18n.toggleLanguage);
    });
    ['splash-theme-btn', 'auth-theme-btn', 'topbar-theme-btn'].forEach((id) => {
      document.getElementById(id).addEventListener('click', toggleTheme);
    });

    document.getElementById('network-toggle-btn').addEventListener('click', () => toggleOfflineMode());
    document.getElementById('btn-go-online-sync').addEventListener('click', () => toggleOfflineMode(true));
    document.getElementById('topbar-notif-btn').addEventListener('click', () => navigate('notifications'));
    document.getElementById('btn-logout').addEventListener('click', logout);

    document.getElementById('open-sidebar-btn').addEventListener('click', () => document.getElementById('sidebar').classList.add('open'));
    document.getElementById('close-sidebar-btn').addEventListener('click', () => document.getElementById('sidebar').classList.remove('open'));
    document.getElementById('modal-close-btn').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });

    window.addEventListener('online', () => toggleOfflineMode(true));
    window.addEventListener('offline', () => {
      App.store.getDB().isOffline = true;
      refreshNetworkBar();
    });

    // Restore session if token exists
    const existing = App.store.getAuthUser();
    if (existing) {
      enterApp(existing);
    }
  });
})(window.AquaResolve);
