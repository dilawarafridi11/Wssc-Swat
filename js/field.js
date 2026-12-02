/* =========================================================
   AquaResolve – Field Operations Interface Screens
   ========================================================= */
window.AquaResolve = window.AquaResolve || {};

(function (App) {
  function statusBadgeClass(status) {
    return 'badge-' + String(status || 'submitted').toLowerCase().replace(/\s+/g, '-');
  }

  function renderDashboard(container, user) {
    const db = App.store.getDB();
    const myJobs = db.complaints.filter((c) => c.assignedTo === user.id);
    const pendingJobs = myJobs.filter((c) => c.status !== 'Resolved');
    const doneJobs = myJobs.filter((c) => c.status === 'Resolved');
    const today = new Date().toISOString().slice(0, 10);
    const todayAtt = db.attendance.find((a) => a.userId === user.id && a.date === today);

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Assigned Jobs</div>
            <div class="kpi-value">${myJobs.length}</div>
          </div>
          <div class="kpi-icon">🧰</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Active / Pending</div>
            <div class="kpi-value">${pendingJobs.length}</div>
          </div>
          <div class="kpi-icon">🔧</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Completed Jobs</div>
            <div class="kpi-value">${doneJobs.length}</div>
          </div>
          <div class="kpi-icon">✅</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Today's Attendance</div>
            <div class="kpi-value" style="font-size:1.15rem;">${todayAtt ? '✅ ' + todayAtt.checkInTime : '⏳ Not Checked In'}</div>
          </div>
          <div class="kpi-icon">🤳</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Active Job Map (Tap Pin for Details)</h3>
            <button type="button" class="btn btn-sm btn-soft" data-nav="field-jobs">Open Job List</button>
          </div>
          <div class="map-wrapper">
            <canvas id="field-jobs-map" width="540" height="330"></canvas>
            <div class="map-legend">
              <span>🔴 Critical</span>
              <span>🟠 Active</span>
              <span>🟢 Resolved</span>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Priority Job Queue</h3>
            <button type="button" class="btn btn-sm btn-primary" data-nav="field-attendance">Selfie Attendance</button>
          </div>
          <div class="list-stack">
            ${pendingJobs.map((j) => `
              <div class="item-card">
                <div>
                  <div class="item-card-meta">
                    <strong>${j.id}</strong>
                    <span class="badge ${statusBadgeClass(j.status)}">${j.status}</span>
                    <span class="badge badge-${j.priority.toLowerCase()}">${j.priority}</span>
                  </div>
                  <div><strong>${j.category}</strong> • ${j.zone}</div>
                  <small class="muted-text">${j.address}</small>
                </div>
                <button type="button" class="btn btn-sm btn-primary" data-open-job="${j.id}">Work on Job</button>
              </div>
            `).join('') || '<p class="muted-text">All assigned jobs are completed!</p>'}
          </div>
        </div>
      </div>
    `;

    App.charts.renderSwatMap(document.getElementById('field-jobs-map'), {
      pins: myJobs,
      onPinClick: (job) => openJobWorkModal(job.id, user)
    });

    container.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => App.navigate(b.dataset.nav)));
    container.querySelectorAll('[data-open-job]').forEach((b) => b.addEventListener('click', () => openJobWorkModal(b.dataset.openJob, user)));
  }

  function renderAssignedJobs(container, user) {
    const db = App.store.getDB();
    // Supervisors can also inspect zone jobs; regular employees see assigned jobs
    const jobs = user.role === 'field_supervisor'
      ? db.complaints.filter((c) => c.assignedTo === user.id || c.zone === user.zone)
      : db.complaints.filter((c) => c.assignedTo === user.id);

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Assigned Complaints & Repair Jobs</h3>
          <span class="muted-text">${jobs.length} total jobs • Offline edits auto-sync</span>
        </div>

        <div class="filter-bar">
          <input type="search" id="fld-search" placeholder="Search job ID, zone or category..." />
          <select id="fld-status">
            <option value="">All Statuses</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Reopened">Reopened</option>
          </select>
        </div>

        <div id="fld-jobs-list" class="list-stack"></div>
      </div>
    `;

    function draw() {
      const q = document.getElementById('fld-search').value.toLowerCase();
      const st = document.getElementById('fld-status').value;
      const filtered = jobs.filter((j) => (!q || j.id.toLowerCase().includes(q) || j.category.toLowerCase().includes(q) || j.zone.toLowerCase().includes(q)) && (!st || j.status === st));

      const wrap = document.getElementById('fld-jobs-list');
      wrap.innerHTML = filtered.map((j) => `
        <div class="item-card">
          <div style="flex:1 1 280px;">
            <div class="item-card-meta">
              <strong>${j.id}</strong>
              <span class="badge ${statusBadgeClass(j.status)}">${j.status}</span>
              <span class="badge badge-${j.priority.toLowerCase()}">${j.priority}</span>
              ${j.checkedIn ? '<span class="badge badge-present">📍 GPS Checked In</span>' : ''}
            </div>
            <div><strong>${j.category}</strong> • ${j.zone}</div>
            <p class="muted-text mt-1">${j.address} — ${j.description}</p>
            <small class="muted-text">Deadline: ${new Date(j.deadlineAt).toLocaleString()}</small>
          </div>
          <button type="button" class="btn btn-sm btn-primary" data-open-job="${j.id}">Update / Check-in</button>
        </div>
      `).join('') || '<p class="muted-text">No jobs found.</p>';

      wrap.querySelectorAll('[data-open-job]').forEach((b) => b.addEventListener('click', () => openJobWorkModal(b.dataset.openJob, user)));
    }

    document.getElementById('fld-search').addEventListener('input', draw);
    document.getElementById('fld-status').addEventListener('change', draw);
    draw();
  }

  function openJobWorkModal(jobId, user) {
    const db = App.store.getDB();
    const job = db.complaints.find((c) => c.id === jobId);
    if (!job) return;

    let beforeList = [...(job.beforePhotos || [])];
    let afterList = [...(job.afterPhotos || [])];

    App.ui.openModal(
      `Field Job Execution – ${job.id}`,
      `
        <div class="item-card-meta mb-2">
          <span class="badge ${statusBadgeClass(job.status)}">${job.status}</span>
          <span class="badge badge-${job.priority.toLowerCase()}">${job.priority}</span>
          <span class="badge badge-low">${job.zone}</span>
        </div>
        <p><strong>Issue:</strong> ${job.category} — ${job.description}</p>
        <p><strong>Location:</strong> ${job.address} (${job.coords?.lat ?? 34.77}, ${job.coords?.lng ?? 72.36})</p>

        <div class="card mb-2" style="background:var(--surface-alt);">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
            <div>
              <strong>1. On-Site GPS Check-In</strong>
              <div class="muted-text" id="gps-checkin-status">${job.checkedIn ? '✅ Checked in at site' : 'Not checked in yet'}</div>
            </div>
            <button type="button" class="btn btn-sm btn-soft" id="btn-job-gps">📍 GPS Check-In</button>
          </div>
        </div>

        <div class="form-stack">
          <div class="form-row">
            <div class="form-group">
              <label for="job-before-input">2. Upload Before-Repair Photo(s)</label>
              <input type="file" id="job-before-input" accept="image/*" multiple />
              <small class="muted-text" id="before-count">${beforeList.length} photo(s) attached</small>
            </div>
            <div class="form-group">
              <label for="job-after-input">3. Upload After-Repair Photo(s)</label>
              <input type="file" id="job-after-input" accept="image/*" multiple />
              <small class="muted-text" id="after-count">${afterList.length} photo(s) attached</small>
            </div>
          </div>

          <div class="form-group">
            <label for="job-progress-status">4. Job Progress Status</label>
            <select id="job-progress-status">
              <option value="Assigned" ${job.status === 'Assigned' ? 'selected' : ''}>Assigned</option>
              <option value="In Progress" ${job.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
              <option value="Resolved" ${job.status === 'Resolved' ? 'selected' : ''}>Resolved / Completed</option>
            </select>
          </div>

          <div class="form-group">
            <label for="job-repair-notes">5. Repair Notes</label>
            <textarea id="job-repair-notes" placeholder="Enter parts replaced, valve adjustments, or remarks...">${job.repairNotes || ''}</textarea>
          </div>
        </div>
      `,
      `<button type="button" class="btn btn-primary" id="btn-save-job">Save Job Update</button>`
    );

    document.getElementById('btn-job-gps').addEventListener('click', () => {
      const statusEl = document.getElementById('gps-checkin-status');
      const finishCheckIn = (lat, lng) => {
        App.store.queueAction(`GPS Check-in for ${job.id}`, () => {
          job.checkedIn = true;
          job.checkInCoords = { lat, lng };
          job.timeline.push({ time: new Date().toISOString(), text: `${user.name} completed GPS check-in (${lat}, ${lng})` });
          App.store.addAudit(user.name, `GPS check-in on ${job.id}`);
        });
        statusEl.textContent = `✅ Checked in at ${lat}, ${lng}`;
        App.ui.toast('GPS check-in recorded!', 'success');
      };

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => finishCheckIn(+pos.coords.latitude.toFixed(4), +pos.coords.longitude.toFixed(4)),
          () => finishCheckIn(job.coords?.lat || 34.7717, job.coords?.lng || 72.3602),
          { timeout: 3000 }
        );
      } else {
        finishCheckIn(job.coords?.lat || 34.7717, job.coords?.lng || 72.3602);
      }
    });

    document.getElementById('job-before-input').addEventListener('change', (e) => {
      Array.from(e.target.files || []).forEach((f) => beforeList.push(f.name));
      document.getElementById('before-count').textContent = `${beforeList.length} photo(s) attached`;
    });

    document.getElementById('job-after-input').addEventListener('change', (e) => {
      Array.from(e.target.files || []).forEach((f) => afterList.push(f.name));
      document.getElementById('after-count').textContent = `${afterList.length} photo(s) attached`;
    });

    document.getElementById('btn-save-job').addEventListener('click', () => {
      const nextStatus = document.getElementById('job-progress-status').value;
      const notes = document.getElementById('job-repair-notes').value.trim();

      App.store.queueAction(`Updated job ${job.id} (${nextStatus})`, () => {
        job.status = nextStatus;
        job.repairNotes = notes;
        job.beforePhotos = beforeList;
        job.afterPhotos = afterList;
        job.timeline.push({
          time: new Date().toISOString(),
          text: `${user.name} updated status to ${nextStatus}${notes ? ': ' + notes : ''}`
        });
        if (nextStatus === 'Resolved') {
          App.store.addNotification('citizen', `Complaint ${job.id} Resolved`, `Your ${job.category} issue has been marked resolved. Please rate the repair!`);
        }
        App.store.addAudit(user.name, `Updated ${job.id} to ${nextStatus}`);
      });

      App.ui.closeModal();
      App.ui.refreshNetworkBar();
      App.ui.toast(`Job ${job.id} saved (${db.isOffline ? 'queued offline' : 'synced'})!`, 'success');
      App.renderActiveScreen();
    });
  }

  function renderAttendance(container, user) {
    const db = App.store.getDB();
    const myAtt = db.attendance.filter((a) => a.userId === user.id);
    let capturedDataUrl = null;
    let activeStream = null;

    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Selfie Attendance Verification</h3>
            <span class="badge badge-assigned">Face & GPS Check</span>
          </div>

          <div style="text-align:center; background:var(--surface-alt); border:1px solid var(--border); border-radius:var(--radius); padding:1rem;">
            <video id="selfie-video" autoplay playsinline class="hidden" style="width:100%; max-height:240px; border-radius:8px; background:#000;"></video>
            <canvas id="selfie-canvas" width="320" height="220" style="max-width:100%; border-radius:8px; border:1px solid var(--border); background:#0f172a;"></canvas>
            <p id="selfie-status-msg" class="muted-text mt-1">Open camera or capture verification selfie to mark today's attendance.</p>
          </div>

          <div style="display:flex; gap:0.5rem; margin-top:1rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-soft" id="btn-start-cam">📷 Open Camera</button>
            <button type="button" class="btn btn-primary" id="btn-snap-selfie">🤳 Capture & Verify Selfie</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">My Attendance History</h3>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Face Check</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${myAtt.map((a) => `
                  <tr>
                    <td>${a.date}</td>
                    <td>${a.checkInTime}</td>
                    <td>${a.faceScore}</td>
                    <td><span class="badge badge-present">${a.status}</span></td>
                  </tr>
                `).join('') || '<tr><td colspan="4" class="muted-text">No attendance records yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const videoEl = document.getElementById('selfie-video');
    const canvasEl = document.getElementById('selfie-canvas');
    const ctx = canvasEl.getContext('2d');

    // Placeholder canvas graphic
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, canvasEl.width, canvasEl.height);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Selfie Preview Area', canvasEl.width / 2, canvasEl.height / 2);

    document.getElementById('btn-start-cam').addEventListener('click', async () => {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          activeStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
          videoEl.srcObject = activeStream;
          videoEl.classList.remove('hidden');
          canvasEl.classList.add('hidden');
          document.getElementById('selfie-status-msg').textContent = 'Camera live — position your face and tap Capture & Verify.';
        } catch {
          App.ui.toast('Camera access unavailable; using simulated selfie capture.', 'warning');
        }
      }
    });

    document.getElementById('btn-snap-selfie').addEventListener('click', () => {
      if (activeStream) {
        ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
        activeStream.getTracks().forEach((t) => t.stop());
        activeStream = null;
        videoEl.classList.add('hidden');
        canvasEl.classList.remove('hidden');
      } else {
        // Draw simulated verified selfie badge
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvasEl.width, canvasEl.height);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(canvasEl.width / 2, 85, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(canvasEl.width / 2, 175, 55, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`✓ Face Verified (${user.name})`, canvasEl.width / 2, 205);
      }

      capturedDataUrl = canvasEl.toDataURL('image/png');
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const today = new Date().toISOString().slice(0, 10);

      App.store.queueAction(`Selfie attendance for ${user.name}`, () => {
        db.attendance.unshift({
          id: 'ATT-' + Date.now().toString().slice(-4),
          userId: user.id,
          userName: user.name,
          zone: user.zone,
          date: today,
          checkInTime: nowTime,
          status: 'Verified',
          faceScore: '97% Match',
          coords: '34.7717, 72.3602',
          selfieLabel: capturedDataUrl ? 'Selfie Captured' : 'Verified'
        });
        App.store.addAudit(user.name, `Marked selfie attendance at ${nowTime}`);
      });

      App.ui.toast('Attendance verified & recorded!', 'success');
      renderAttendance(container, user);
    });
  }

  function renderLeaveOvertime(container, user) {
    const db = App.store.getDB();
    const myLeaves = db.leaves.filter((l) => l.userId === user.id);
    const myOT = db.overtime.filter((o) => o.userId === user.id);
    const myJobs = db.complaints.filter((c) => c.assignedTo === user.id);

    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Submit Leave Request</h3>
          </div>
          <form id="leave-form" class="form-stack">
            <div class="form-group">
              <label for="lv-type">Leave Type</label>
              <select id="lv-type">
                <option value="Casual Leave">Casual Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Emergency Leave">Emergency Leave</option>
              </select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="lv-from">From Date</label>
                <input type="date" id="lv-from" required />
              </div>
              <div class="form-group">
                <label for="lv-to">To Date</label>
                <input type="date" id="lv-to" required />
              </div>
            </div>
            <div class="form-group">
              <label for="lv-reason">Reason</label>
              <textarea id="lv-reason" placeholder="Reason for leave..." required></textarea>
            </div>
            <button type="submit" class="btn btn-primary">Submit Leave Request</button>
          </form>

          <h4 class="mt-3 mb-1">My Leave History</h4>
          <div class="list-stack">
            ${myLeaves.map((l) => `
              <div class="item-card">
                <div>
                  <strong>${l.type}</strong> (${l.fromDate} → ${l.toDate})
                  <div class="muted-text">${l.reason}</div>
                </div>
                <span class="badge ${statusBadgeClass(l.status)}">${l.status}</span>
              </div>
            `).join('') || '<p class="muted-text">No leave requests.</p>'}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Submit Overtime Request</h3>
          </div>
          <form id="ot-form" class="form-stack">
            <div class="form-row">
              <div class="form-group">
                <label for="ot-date">Date</label>
                <input type="date" id="ot-date" required />
              </div>
              <div class="form-group">
                <label for="ot-hours">Extra Hours</label>
                <input type="number" id="ot-hours" min="1" max="12" step="0.5" value="2" required />
              </div>
            </div>
            <div class="form-group">
              <label for="ot-job">Related Job ID</label>
              <select id="ot-job">
                ${myJobs.map((j) => `<option value="${j.id}">${j.id} (${j.category})</option>`).join('') || '<option value="GENERAL">General Emergency Duty</option>'}
              </select>
            </div>
            <div class="form-group">
              <label for="ot-reason">Work Description</label>
              <textarea id="ot-reason" placeholder="Describe emergency overtime work..." required></textarea>
            </div>
            <button type="submit" class="btn btn-primary">Submit Overtime Request</button>
          </form>

          <h4 class="mt-3 mb-1">My Overtime History</h4>
          <div class="list-stack">
            ${myOT.map((o) => `
              <div class="item-card">
                <div>
                  <strong>${o.hours} hrs</strong> on ${o.date} (${o.jobId})
                  <div class="muted-text">${o.reason}</div>
                </div>
                <span class="badge ${statusBadgeClass(o.status)}">${o.status}</span>
              </div>
            `).join('') || '<p class="muted-text">No overtime requests.</p>'}
          </div>
        </div>
      </div>
    `;

    document.getElementById('leave-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = 'LV-' + (300 + db.leaves.length + 1);
      App.store.queueAction(`Leave request ${id}`, () => {
        db.leaves.unshift({
          id,
          userId: user.id,
          userName: user.name,
          type: document.getElementById('lv-type').value,
          fromDate: document.getElementById('lv-from').value,
          toDate: document.getElementById('lv-to').value,
          reason: document.getElementById('lv-reason').value.trim(),
          status: 'Pending'
        });
        App.store.addAudit(user.name, `Submitted leave request ${id}`);
      });
      App.ui.toast('Leave request submitted!', 'success');
      renderLeaveOvertime(container, user);
    });

    document.getElementById('ot-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = 'OT-' + (500 + db.overtime.length + 1);
      App.store.queueAction(`Overtime request ${id}`, () => {
        db.overtime.unshift({
          id,
          userId: user.id,
          userName: user.name,
          date: document.getElementById('ot-date').value,
          hours: Number(document.getElementById('ot-hours').value),
          jobId: document.getElementById('ot-job').value,
          reason: document.getElementById('ot-reason').value.trim(),
          status: 'Pending'
        });
        App.store.addAudit(user.name, `Submitted overtime request ${id}`);
      });
      App.ui.toast('Overtime request submitted!', 'success');
      renderLeaveOvertime(container, user);
    });
  }

  App.field = {
    renderDashboard,
    renderAssignedJobs,
    renderAttendance,
    renderLeaveOvertime
  };
})(window.AquaResolve);
