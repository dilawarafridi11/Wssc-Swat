/* =========================================================
   AquaResolve – Management & Admin Dashboard Screens
   ========================================================= */
window.AquaResolve = window.AquaResolve || {};

(function (App) {
  function statusBadgeClass(status) {
    return 'badge-' + String(status || 'submitted').toLowerCase().replace(/\s+/g, '-');
  }

  function countBy(items, keyFn) {
    const map = {};
    items.forEach((item) => {
      const k = keyFn(item) || 'Other';
      map[k] = (map[k] || 0) + 1;
    });
    return map;
  }

  function renderOverview(container, user) {
    const db = App.store.getDB();
    const all = db.complaints;
    const total = all.length;
    const completed = all.filter((c) => c.status === 'Resolved').length;
    const pending = total - completed;
    const overdue = all.filter((c) => c.status !== 'Resolved' && (c.escalated || new Date(c.deadlineAt).getTime() < Date.now())).length;

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div>
            <div class="kpi-label" data-i18n="totalComplaints">Total Complaints</div>
            <div class="kpi-value">${total}</div>
          </div>
          <div class="kpi-icon">📊</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label" data-i18n="pendingComplaints">Pending Complaints</div>
            <div class="kpi-value">${pending}</div>
          </div>
          <div class="kpi-icon">⏳</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label" data-i18n="completedComplaints">Completed Complaints</div>
            <div class="kpi-value">${completed}</div>
          </div>
          <div class="kpi-icon">✅</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label" data-i18n="escalatedOverdue">Overdue / SLA Alert</div>
            <div class="kpi-value" style="color:var(--danger);">${overdue}</div>
          </div>
          <div class="kpi-icon">🚨</div>
        </div>
      </div>

      <div class="grid-2 mb-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Complaints by Category</h3>
          </div>
          <div class="canvas-box">
            <canvas id="ov-cat-chart" width="520" height="250"></canvas>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Complaints by Status</h3>
          </div>
          <div class="canvas-box">
            <canvas id="ov-status-chart" width="520" height="250"></canvas>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Complaints by Zone & Priority</h3>
          </div>
          <div class="canvas-box">
            <canvas id="ov-zone-chart" width="520" height="250"></canvas>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Live Swat Operations Map</h3>
            <button type="button" class="btn btn-sm btn-soft" data-nav="admin-complaints">Manage All</button>
          </div>
          <div class="map-wrapper">
            <canvas id="ov-swat-map" width="520" height="250"></canvas>
            <div class="map-legend">
              <span>🔴 Critical</span>
              <span>🟠 Active</span>
              <span>🟢 Resolved</span>
            </div>
          </div>
        </div>
      </div>
    `;

    const byCat = countBy(all, (c) => c.category);
    const byStatus = countBy(all, (c) => c.status);
    const byZone = countBy(all, (c) => c.zone);

    App.charts.drawBarChart(document.getElementById('ov-cat-chart'), Object.keys(byCat), Object.values(byCat));
    App.charts.drawDoughnutChart(document.getElementById('ov-status-chart'), Object.keys(byStatus), Object.values(byStatus));
    App.charts.drawBarChart(document.getElementById('ov-zone-chart'), Object.keys(byZone), Object.values(byZone));
    App.charts.renderSwatMap(document.getElementById('ov-swat-map'), {
      pins: all,
      onPinClick: (c) => openAssignModal(c.id, user)
    });

    container.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => App.navigate(b.dataset.nav)));
  }

  function renderAllComplaints(container, user) {
    const db = App.store.getDB();

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Complaint Management & Assignment</h3>
          <span class="muted-text">Filter by category, priority, status, or zone</span>
        </div>

        <div class="filter-bar">
          <input type="search" id="adm-q" placeholder="Search ID, citizen, address..." />
          <select id="adm-cat">
            <option value="">All Categories</option>
            ${db.categories.map((c) => `<option value="${c.name}">${c.name}</option>`).join('')}
          </select>
          <select id="adm-prio">
            <option value="">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>
          <select id="adm-stat">
            <option value="">All Statuses</option>
            <option value="Submitted">Submitted</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Reopened">Reopened</option>
          </select>
          <select id="adm-zone">
            <option value="">All Zones</option>
            ${App.store.ZONES.map((z) => `<option value="${z.name}">${z.name}</option>`).join('')}
          </select>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Citizen</th>
                <th>Category</th>
                <th>Zone</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Assigned To</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="adm-cmp-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    function drawTable() {
      const q = document.getElementById('adm-q').value.toLowerCase();
      const cat = document.getElementById('adm-cat').value;
      const prio = document.getElementById('adm-prio').value;
      const stat = document.getElementById('adm-stat').value;
      const zone = document.getElementById('adm-zone').value;

      const list = db.complaints.filter((c) => {
        if (q && !(`${c.id} ${c.citizenName} ${c.address}`.toLowerCase().includes(q))) return false;
        if (cat && c.category !== cat) return false;
        if (prio && c.priority !== prio) return false;
        if (stat && c.status !== stat) return false;
        if (zone && c.zone !== zone) return false;
        return true;
      });

      const tbody = document.getElementById('adm-cmp-tbody');
      tbody.innerHTML = list.map((c) => `
        <tr>
          <td><strong>${c.id}</strong></td>
          <td>${c.citizenName}</td>
          <td>${c.category}</td>
          <td>${c.zone}</td>
          <td><span class="badge badge-${c.priority.toLowerCase()}">${c.priority}</span></td>
          <td><span class="badge ${statusBadgeClass(c.status)}">${c.status}</span></td>
          <td>${c.assignedName || '<span class="muted-text">Unassigned</span>'}</td>
          <td>
            <button type="button" class="btn btn-sm btn-primary" data-manage-cmp="${c.id}">Assign / Inspect</button>
          </td>
        </tr>
      `).join('') || '<tr><td colspan="8" class="muted-text">No matching complaints.</td></tr>';

      tbody.querySelectorAll('[data-manage-cmp]').forEach((b) => {
        b.addEventListener('click', () => openAssignModal(b.dataset.manageCmp, user));
      });
    }

    ['adm-q', 'adm-cat', 'adm-prio', 'adm-stat', 'adm-zone'].forEach((id) => {
      document.getElementById(id).addEventListener('input', drawTable);
      document.getElementById(id).addEventListener('change', drawTable);
    });
    drawTable();
  }

  function openAssignModal(complaintId, user) {
    const db = App.store.getDB();
    const c = db.complaints.find((item) => item.id === complaintId);
    if (!c) return;
    const fieldStaff = db.users.filter((u) => App.store.ROLE_GROUPS.field.includes(u.role) && u.active);

    App.ui.openModal(
      `Manage Complaint – ${c.id}`,
      `
        <p><strong>Citizen:</strong> ${c.citizenName} • <strong>Zone:</strong> ${c.zone}</p>
        <p><strong>Address:</strong> ${c.address}</p>
        <p><strong>Issue:</strong> ${c.category} — ${c.description}</p>
        <hr style="border:none; border-top:1px solid var(--border); margin:0.8rem 0;" />

        <div class="form-stack">
          <div class="form-row">
            <div class="form-group">
              <label for="assign-emp-sel">Assign Field Employee</label>
              <select id="assign-emp-sel">
                <option value="">-- Unassigned --</option>
                ${fieldStaff.map((emp) => `<option value="${emp.id}" ${c.assignedTo === emp.id ? 'selected' : ''}>${emp.name} (${emp.zone})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="assign-status-sel">Status</label>
              <select id="assign-status-sel">
                <option value="Submitted" ${c.status === 'Submitted' ? 'selected' : ''}>Submitted</option>
                <option value="Assigned" ${c.status === 'Assigned' ? 'selected' : ''}>Assigned</option>
                <option value="In Progress" ${c.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                <option value="Resolved" ${c.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
                <option value="Reopened" ${c.status === 'Reopened' ? 'selected' : ''}>Reopened</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="assign-deadline">SLA Deadline</label>
            <input type="datetime-local" id="assign-deadline" value="${new Date(c.deadlineAt).toISOString().slice(0, 16)}" />
          </div>
        </div>
      `,
      `<button type="button" class="btn btn-primary" id="btn-save-assign">Save Assignment</button>`
    );

    document.getElementById('btn-save-assign').addEventListener('click', () => {
      const empId = document.getElementById('assign-emp-sel').value;
      const emp = fieldStaff.find((u) => u.id === empId);
      const nextStatus = document.getElementById('assign-status-sel').value;
      const dl = document.getElementById('assign-deadline').value;

      App.store.queueAction(`Assigned ${c.id}`, () => {
        c.assignedTo = emp ? emp.id : null;
        c.assignedName = emp ? emp.name : null;
        c.status = emp && nextStatus === 'Submitted' ? 'Assigned' : nextStatus;
        if (dl) c.deadlineAt = new Date(dl).toISOString();
        c.timeline.push({
          time: new Date().toISOString(),
          text: `${user.name} updated assignment${emp ? ' → ' + emp.name : ''} (${c.status})`
        });
        if (emp) {
          App.store.addNotification('field', `Job Assigned: ${c.id}`, `${c.category} at ${c.address} (${c.priority} Priority)`);
        }
        App.store.addAudit(user.name, `Updated/assigned complaint ${c.id}`);
      });

      App.ui.closeModal();
      App.ui.toast(`Complaint ${c.id} updated!`, 'success');
      App.renderActiveScreen();
    });
  }

  function renderEscalations(container, user) {
    const db = App.store.getDB();
    const active = db.complaints.filter((c) => c.status !== 'Resolved');

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Deadline Monitoring & Escalations</h3>
          <span class="muted-text">Real-time SLA compliance tracker</span>
        </div>
        <div class="list-stack">
          ${active.map((c) => {
            const isOverdue = new Date(c.deadlineAt).getTime() < Date.now();
            return `
              <div class="item-card">
                <div>
                  <div class="item-card-meta">
                    <strong>${c.id}</strong>
                    <span class="badge ${isOverdue ? 'badge-overdue' : 'badge-assigned'}">${isOverdue ? 'OVERDUE SLA' : 'Within SLA'}</span>
                    ${c.escalated ? '<span class="badge badge-critical">Escalated</span>' : ''}
                  </div>
                  <div><strong>${c.category}</strong> • ${c.zone} • Assigned: ${c.assignedName || 'None'}</div>
                  <small class="muted-text">Deadline: ${new Date(c.deadlineAt).toLocaleString()}</small>
                </div>
                <div style="display:flex; gap:0.45rem;">
                  <button type="button" class="btn btn-sm btn-outline" data-assign-esc="${c.id}">Assign / Reassign</button>
                  ${!c.escalated ? `<button type="button" class="btn btn-sm btn-danger" data-escalate="${c.id}">Escalate</button>` : ''}
                </div>
              </div>
            `;
          }).join('') || '<p class="muted-text">All complaints resolved within SLA!</p>'}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-assign-esc]').forEach((b) => b.addEventListener('click', () => openAssignModal(b.dataset.assignEsc, user)));
    container.querySelectorAll('[data-escalate]').forEach((b) => {
      b.addEventListener('click', () => {
        const cmp = db.complaints.find((c) => c.id === b.dataset.escalate);
        if (!cmp) return;
        App.store.queueAction(`Escalated ${cmp.id}`, () => {
          cmp.escalated = true;
          cmp.priority = 'Critical';
          cmp.timeline.push({ time: new Date().toISOString(), text: `Escalated to Critical by ${user.name}` });
          App.store.addNotification('field', `ESCALATION: ${cmp.id}`, `Marked Critical by ${user.name}. Immediate action required.`);
          App.store.addAudit(user.name, `Escalated complaint ${cmp.id}`);
        });
        App.ui.toast(`Complaint ${cmp.id} escalated!`, 'warning');
        renderEscalations(container, user);
      });
    });
  }

  function renderFieldStaff(container) {
    const db = App.store.getDB();
    const staff = db.users.filter((u) => App.store.ROLE_GROUPS.field.includes(u.role));

    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Employee Attendance (Selfie & GPS)</h3>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Date</th>
                  <th>Check-in</th>
                  <th>Verification</th>
                </tr>
              </thead>
              <tbody>
                ${db.attendance.map((a) => `
                  <tr>
                    <td><strong>${a.userName}</strong><br><small class="muted-text">${a.zone}</small></td>
                    <td>${a.date}</td>
                    <td>${a.checkInTime}</td>
                    <td><span class="badge badge-present">${a.status} (${a.faceScore})</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Employee Performance Metrics</h3>
          </div>
          <div class="list-stack">
            ${staff.map((emp) => {
              const assigned = db.complaints.filter((c) => c.assignedTo === emp.id);
              const resolved = assigned.filter((c) => c.status === 'Resolved');
              const ratings = resolved.filter((c) => c.rating).map((c) => c.rating);
              const avgRating = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : 'N/A';
              const pct = assigned.length ? Math.round((resolved.length / assigned.length) * 100) : 0;

              return `
                <div class="item-card" style="display:block;">
                  <div style="display:flex; justify-content:space-between; margin-bottom:0.4rem;">
                    <strong>${emp.name} <small class="muted-text">(${emp.department})</small></strong>
                    <span>★ ${avgRating} • ${resolved.length}/${assigned.length} jobs</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${pct}%;"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderApprovals(container, user) {
    const db = App.store.getDB();

    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Leave Requests</h3>
          </div>
          <div class="list-stack">
            ${db.leaves.map((l) => `
              <div class="item-card">
                <div>
                  <div class="item-card-meta">
                    <strong>${l.userName}</strong>
                    <span class="badge ${statusBadgeClass(l.status)}">${l.status}</span>
                  </div>
                  <div>${l.type}: ${l.fromDate} → ${l.toDate}</div>
                  <small class="muted-text">${l.reason}</small>
                </div>
                ${l.status === 'Pending' ? `
                  <div style="display:flex; gap:0.4rem;">
                    <button type="button" class="btn btn-sm btn-success" data-lv-act="Approved" data-lv-id="${l.id}">Approve</button>
                    <button type="button" class="btn btn-sm btn-danger" data-lv-act="Rejected" data-lv-id="${l.id}">Reject</button>
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Overtime Requests</h3>
          </div>
          <div class="list-stack">
            ${db.overtime.map((o) => `
              <div class="item-card">
                <div>
                  <div class="item-card-meta">
                    <strong>${o.userName}</strong>
                    <span class="badge ${statusBadgeClass(o.status)}">${o.status}</span>
                  </div>
                  <div>${o.hours} hrs on ${o.date} (${o.jobId})</div>
                  <small class="muted-text">${o.reason}</small>
                </div>
                ${o.status === 'Pending' ? `
                  <div style="display:flex; gap:0.4rem;">
                    <button type="button" class="btn btn-sm btn-success" data-ot-act="Approved" data-ot-id="${o.id}">Approve</button>
                    <button type="button" class="btn btn-sm btn-danger" data-ot-act="Rejected" data-ot-id="${o.id}">Reject</button>
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-lv-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const lv = db.leaves.find((x) => x.id === b.dataset.lvId);
        if (!lv) return;
        App.store.queueAction(`Leave ${lv.id} ${b.dataset.lvAct}`, () => {
          lv.status = b.dataset.lvAct;
          App.store.addAudit(user.name, `${b.dataset.lvAct} leave request ${lv.id} (${lv.userName})`);
        });
        App.ui.toast(`Leave ${lv.id} ${b.dataset.lvAct}.`, 'success');
        renderApprovals(container, user);
      });
    });

    container.querySelectorAll('[data-ot-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const ot = db.overtime.find((x) => x.id === b.dataset.otId);
        if (!ot) return;
        App.store.queueAction(`Overtime ${ot.id} ${b.dataset.otAct}`, () => {
          ot.status = b.dataset.otAct;
          App.store.addAudit(user.name, `${b.dataset.otAct} overtime request ${ot.id} (${ot.userName})`);
        });
        App.ui.toast(`Overtime ${ot.id} ${b.dataset.otAct}.`, 'success');
        renderApprovals(container, user);
      });
    });
  }

  function renderConnectionsMgmt(container, user) {
    const db = App.store.getDB();

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">New Water Connection Requests</h3>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Applicant</th>
                <th>Property</th>
                <th>Zone & Address</th>
                <th>Status</th>
                <th>Decision</th>
              </tr>
            </thead>
            <tbody>
              ${db.connections.map((r) => `
                <tr>
                  <td><strong>${r.id}</strong></td>
                  <td>${r.applicantName}<br><small class="muted-text">${r.cnic}</small></td>
                  <td>${r.propertyType}</td>
                  <td>${r.zone}<br><small class="muted-text">${r.address}</small></td>
                  <td><span class="badge ${statusBadgeClass(r.status)}">${r.status}</span></td>
                  <td>
                    <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
                      <button type="button" class="btn btn-sm btn-soft" data-con-status="Inspection Scheduled" data-con-id="${r.id}">Inspect</button>
                      <button type="button" class="btn btn-sm btn-success" data-con-status="Approved" data-con-id="${r.id}">Approve</button>
                      <button type="button" class="btn btn-sm btn-danger" data-con-status="Rejected" data-con-id="${r.id}">Reject</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-con-status]').forEach((b) => {
      b.addEventListener('click', () => {
        const req = db.connections.find((x) => x.id === b.dataset.conId);
        if (!req) return;
        App.store.queueAction(`Connection ${req.id} -> ${b.dataset.conStatus}`, () => {
          req.status = b.dataset.conStatus;
          App.store.addNotification('citizen', `Water Connection ${req.id} Updated`, `Your application status is now: ${req.status}`);
          App.store.addAudit(user.name, `Updated water connection ${req.id} to ${req.status}`);
        });
        App.ui.toast(`Connection ${req.id} updated to ${b.dataset.conStatus}`, 'success');
        renderConnectionsMgmt(container, user);
      });
    });
  }

  function renderBillingMgmt(container, user) {
    const db = App.store.getDB();

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Billing Records Management</h3>
          <button type="button" class="btn btn-sm btn-primary" id="btn-add-bill">+ Generate Bill</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Bill ID</th>
                <th>Consumer</th>
                <th>Zone</th>
                <th>Month</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${db.bills.map((b) => `
                <tr>
                  <td><strong>${b.id}</strong></td>
                  <td>${b.citizenName}</td>
                  <td>${b.zone}</td>
                  <td>${b.month}</td>
                  <td>Rs. ${b.amount.toLocaleString()}</td>
                  <td><span class="badge badge-${b.status.toLowerCase()}">${b.status}</span></td>
                  <td>
                    <button type="button" class="btn btn-sm btn-outline" data-toggle-bill="${b.id}">
                      ${b.status === 'Paid' ? 'Mark Unpaid' : 'Mark Paid'}
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-toggle-bill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bill = db.bills.find((b) => b.id === btn.dataset.toggleBill);
        if (!bill) return;
        bill.status = bill.status === 'Paid' ? 'Unpaid' : 'Paid';
        App.store.addAudit(user.name, `Marked bill ${bill.id} as ${bill.status}`);
        App.ui.toast(`Bill ${bill.id} is now ${bill.status}`, 'success');
        renderBillingMgmt(container, user);
      });
    });

    document.getElementById('btn-add-bill').addEventListener('click', () => {
      App.ui.openModal(
        'Generate Monthly Water Bill',
        `
          <form id="gen-bill-form" class="form-stack">
            <div class="form-group">
              <label for="gb-name">Consumer Name</label>
              <input type="text" id="gb-name" value="Ayesha Khan" required />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="gb-zone">Zone</label>
                <select id="gb-zone">${App.store.ZONES.map((z) => `<option value="${z.name}">${z.name}</option>`).join('')}</select>
              </div>
              <div class="form-group">
                <label for="gb-amt">Amount (PKR)</label>
                <input type="number" id="gb-amt" value="950" required />
              </div>
            </div>
            <div class="form-group">
              <label for="gb-month">Billing Month</label>
              <input type="text" id="gb-month" value="December 2026" required />
            </div>
          </form>
        `,
        `<button type="button" class="btn btn-primary" id="btn-save-bill">Create Bill</button>`
      );

      document.getElementById('btn-save-bill').addEventListener('click', () => {
        const id = 'BILL-2026-' + String(db.bills.length + 10);
        db.bills.unshift({
          id,
          citizenId: 'u-cit-1',
          citizenName: document.getElementById('gb-name').value.trim(),
          zone: document.getElementById('gb-zone').value,
          month: document.getElementById('gb-month').value.trim(),
          amount: Number(document.getElementById('gb-amt').value),
          dueDate: '2027-01-10',
          status: 'Unpaid'
        });
        App.store.addAudit(user.name, `Generated water bill ${id}`);
        App.ui.closeModal();
        App.ui.toast(`Bill ${id} generated!`, 'success');
        renderBillingMgmt(container, user);
      });
    });
  }

  function renderAnnouncements(container, user) {
    const db = App.store.getDB();

    container.innerHTML = `
      <div class="grid-2">
        <form id="announce-form" class="card form-stack">
          <div class="card-header">
            <h3 class="card-title">Send Announcement / Push Notification</h3>
          </div>
          <div class="form-group">
            <label for="ann-target">Target Audience</label>
            <select id="ann-target">
              <option value="all">All Users (Citizens + Field Staff)</option>
              <option value="citizen">Citizens Only</option>
              <option value="field">Field Operations Staff Only</option>
            </select>
          </div>
          <div class="form-group">
            <label for="ann-title">Title *</label>
            <input type="text" id="ann-title" placeholder="e.g. Emergency Pipeline Maintenance Notice" required />
          </div>
          <div class="form-group">
            <label for="ann-body">Message *</label>
            <textarea id="ann-body" placeholder="Write the announcement details..." required></textarea>
          </div>
          <button type="submit" class="btn btn-primary">📢 Broadcast Notification</button>
        </form>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Sent Notifications History</h3>
          </div>
          <div class="list-stack">
            ${db.notifications.map((n) => `
              <div class="item-card">
                <div>
                  <div class="item-card-meta">
                    <strong>${n.title}</strong>
                    <span class="badge badge-low">Target: ${n.target}</span>
                  </div>
                  <p class="mt-1 mb-1">${n.body}</p>
                  <small class="muted-text">${new Date(n.time).toLocaleString()}</small>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('announce-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const target = document.getElementById('ann-target').value;
      const title = document.getElementById('ann-title').value.trim();
      const body = document.getElementById('ann-body').value.trim();
      if (!title || !body) return;

      App.store.addNotification(target, title, body);
      App.store.addAudit(user.name, `Broadcasted notification "${title}" to ${target}`);
      App.ui.toast('Announcement sent to ' + target, 'success');
      renderAnnouncements(container, user);
    });
  }

  function renderAnalytics(container, user) {
    const db = App.store.getDB();
    const all = db.complaints;

    container.innerHTML = `
      <div class="card mb-2">
        <div class="card-header">
          <h3 class="card-title">Reports & Export Center</h3>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="btn-export-csv">📥 Download CSV Report</button>
            <button type="button" class="btn btn-soft" id="btn-export-pdf">🖨️ Generate PDF Report</button>
          </div>
        </div>
        <p class="muted-text">Export operational complaints, SLA compliance, and zone performance data as CSV or formatted PDF.</p>
      </div>

      <div class="grid-2 mb-2">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Complaints by Priority</h3></div>
          <div class="canvas-box"><canvas id="an-prio-chart" width="520" height="240"></canvas></div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Monthly Complaint Resolution Trend</h3></div>
          <div class="canvas-box"><canvas id="an-trend-chart" width="520" height="240"></canvas></div>
        </div>
      </div>
    `;

    const byPrio = countBy(all, (c) => c.priority);
    App.charts.drawDoughnutChart(document.getElementById('an-prio-chart'), Object.keys(byPrio), Object.values(byPrio));
    App.charts.drawLineChart(
      document.getElementById('an-trend-chart'),
      ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      [18, 24, 21, 29, 34, all.length + 25]
    );

    // Real CSV Export
    document.getElementById('btn-export-csv').addEventListener('click', () => {
      const headers = ['ID', 'Citizen', 'Category', 'Priority', 'Status', 'Zone', 'Address', 'Assigned To', 'Created At'];
      const rows = all.map((c) => [
        c.id, c.citizenName, c.category, c.priority, c.status, c.zone,
        `"${(c.address || '').replace(/"/g, '""')}"`,
        c.assignedName || 'Unassigned',
        c.createdAt
      ].join(','));
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aquaresolve-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      App.store.addAudit(user.name, 'Exported CSV operations report');
      App.ui.toast('CSV report downloaded!', 'success');
    });

    // Clean Print-to-PDF Report
    document.getElementById('btn-export-pdf').addEventListener('click', () => {
      const printEl = document.getElementById('print-report-area');
      printEl.innerHTML = `
        <h1>AquaResolve – WSSC Swat Operations Report</h1>
        <p>Generated by: ${user.name} (${user.role}) | Date: ${new Date().toLocaleString()}</p>
        <hr />
        <p><strong>Total Complaints:</strong> ${all.length} | <strong>Resolved:</strong> ${all.filter((c) => c.status === 'Resolved').length}</p>
        <table border="1" cellspacing="0" cellpadding="6" width="100%">
          <thead>
            <tr><th>ID</th><th>Category</th><th>Zone</th><th>Priority</th><th>Status</th><th>Assigned To</th></tr>
          </thead>
          <tbody>
            ${all.map((c) => `<tr><td>${c.id}</td><td>${c.category}</td><td>${c.zone}</td><td>${c.priority}</td><td>${c.status}</td><td>${c.assignedName || 'Unassigned'}</td></tr>`).join('')}
          </tbody>
        </table>
      `;
      App.store.addAudit(user.name, 'Generated PDF printable report');
      window.print();
    });
  }

  function renderUsersRoles(container, user) {
    const db = App.store.getDB();

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Manage Users, Roles & Departments</h3>
          <button type="button" class="btn btn-sm btn-primary" id="btn-add-user">+ Add User</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email / ID</th>
                <th>Role</th>
                <th>Department</th>
                <th>Zone</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${db.users.map((u) => `
                <tr>
                  <td><strong>${u.name}</strong></td>
                  <td>${u.email}${u.empId ? `<br><small class="muted-text">${u.empId}</small>` : ''}</td>
                  <td><span class="badge badge-assigned">${u.role}</span></td>
                  <td>${u.department || '-'}</td>
                  <td>${u.zone || 'All'}</td>
                  <td><span class="badge ${u.active ? 'badge-present' : 'badge-rejected'}">${u.active ? 'Active' : 'Disabled'}</span></td>
                  <td>
                    <button type="button" class="btn btn-sm btn-outline" data-toggle-user="${u.id}">${u.active ? 'Disable' : 'Enable'}</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-toggle-user]').forEach((b) => {
      b.addEventListener('click', () => {
        const target = db.users.find((u) => u.id === b.dataset.toggleUser);
        if (!target || target.id === user.id) {
          App.ui.toast('Cannot disable your own active session.', 'warning');
          return;
        }
        target.active = !target.active;
        App.store.saveDB();
        App.store.addAudit(user.name, `${target.active ? 'Enabled' : 'Disabled'} user ${target.name}`);
        renderUsersRoles(container, user);
      });
    });

    document.getElementById('btn-add-user').addEventListener('click', () => {
      App.ui.openModal(
        'Create New Staff / System User',
        `
          <form id="add-user-form" class="form-stack">
            <div class="form-group"><label>Full Name</label><input type="text" id="nu-name" required /></div>
            <div class="form-row">
              <div class="form-group"><label>Email</label><input type="email" id="nu-email" required /></div>
              <div class="form-group"><label>Department</label><input type="text" id="nu-dept" value="Water Supply Maintenance" required /></div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Role</label>
                <select id="nu-role">
                  <option value="field_employee">Field Employee</option>
                  <option value="field_supervisor">Field Supervisor</option>
                  <option value="zonal_operator">Zonal Operator</option>
                  <option value="manager">Manager</option>
                  <option value="gm">GM</option>
                  <option value="ceo">CEO</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div class="form-group">
                <label>Zone</label>
                <select id="nu-zone">${App.store.ZONES.map((z) => `<option value="${z.name}">${z.name}</option>`).join('')}<option value="All Zones">All Zones</option></select>
              </div>
            </div>
          </form>
        `,
        `<button type="button" class="btn btn-primary" id="btn-save-nu">Save User</button>`
      );

      document.getElementById('btn-save-nu').addEventListener('click', () => {
        const name = document.getElementById('nu-name').value.trim();
        const email = document.getElementById('nu-email').value.trim();
        if (!name || !email) return;
        db.users.push({
          id: 'u-' + Date.now().toString().slice(-4),
          name,
          email,
          empId: 'EMP-' + Math.floor(200 + Math.random() * 700),
          role: document.getElementById('nu-role').value,
          department: document.getElementById('nu-dept').value.trim(),
          zone: document.getElementById('nu-zone').value,
          password: '1234',
          active: true
        });
        App.store.saveDB();
        App.store.addAudit(user.name, `Added user ${name}`);
        App.ui.closeModal();
        App.ui.toast('User added!', 'success');
        renderUsersRoles(container, user);
      });
    });
  }

  function renderCategories(container, user) {
    const db = App.store.getDB();

    container.innerHTML = `
      <div class="grid-2">
        <form id="cat-add-form" class="card form-stack">
          <div class="card-header"><h3 class="card-title">Add Complaint Category</h3></div>
          <div class="form-group"><label for="cat-name">Category Name</label><input type="text" id="cat-name" placeholder="e.g. Illegal Water Connection" required /></div>
          <div class="form-group"><label for="cat-sla">SLA Deadline (Hours)</label><input type="number" id="cat-sla" value="24" min="1" required /></div>
          <button type="submit" class="btn btn-primary">Add Category</button>
        </form>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Existing Categories</h3></div>
          <div class="list-stack">
            ${db.categories.map((c) => `
              <div class="item-card">
                <div>
                  <strong>${c.name}</strong>
                  <div class="muted-text">SLA: ${c.slaHours} hours</div>
                </div>
                <button type="button" class="btn btn-sm ${c.active ? 'btn-soft' : 'btn-outline'}" data-toggle-cat="${c.id}">
                  ${c.active ? 'Active' : 'Disabled'}
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('cat-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('cat-name').value.trim();
      const sla = Number(document.getElementById('cat-sla').value);
      if (!name) return;
      db.categories.push({ id: 'cat-' + Date.now().toString().slice(-4), name, slaHours: sla, active: true });
      App.store.saveDB();
      App.store.addAudit(user.name, `Added complaint category "${name}"`);
      App.ui.toast('Category added!', 'success');
      renderCategories(container, user);
    });

    container.querySelectorAll('[data-toggle-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        const cat = db.categories.find((c) => c.id === b.dataset.toggleCat);
        if (!cat) return;
        cat.active = !cat.active;
        App.store.saveDB();
        renderCategories(container, user);
      });
    });
  }

  function renderAuditLogs(container) {
    const db = App.store.getDB();

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">System Audit Logs</h3>
          <input type="search" id="audit-search" placeholder="Filter actor or action..." style="max-width:260px;" />
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Time</th><th>Actor</th><th>Action</th></tr>
            </thead>
            <tbody id="audit-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    function draw() {
      const q = document.getElementById('audit-search').value.toLowerCase();
      const list = db.auditLogs.filter((a) => !q || (`${a.actor} ${a.action}`.toLowerCase().includes(q)));
      document.getElementById('audit-tbody').innerHTML = list.map((a) => `
        <tr>
          <td><small>${new Date(a.time).toLocaleString()}</small></td>
          <td><strong>${a.actor}</strong></td>
          <td>${a.action}</td>
        </tr>
      `).join('');
    }
    document.getElementById('audit-search').addEventListener('input', draw);
    draw();
  }

  App.admin = {
    renderOverview,
    renderAllComplaints,
    renderEscalations,
    renderFieldStaff,
    renderApprovals,
    renderConnectionsMgmt,
    renderBillingMgmt,
    renderAnnouncements,
    renderAnalytics,
    renderUsersRoles,
    renderCategories,
    renderAuditLogs
  };
})(window.AquaResolve);
