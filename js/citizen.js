/* =========================================================
   AquaResolve – Citizen Interface Screens
   ========================================================= */
window.AquaResolve = window.AquaResolve || {};

(function (App) {
  function statusBadgeClass(status) {
    return 'badge-' + String(status || 'submitted').toLowerCase().replace(/\s+/g, '-');
  }

  function renderHome(container, user) {
    const db = App.store.getDB();
    const myComplaints = db.complaints.filter((c) => c.citizenId === user.id);
    const activeCount = myComplaints.filter((c) => c.status !== 'Resolved').length;
    const resolvedCount = myComplaints.filter((c) => c.status === 'Resolved').length;
    const unpaidBills = db.bills.filter((b) => b.citizenId === user.id && b.status === 'Unpaid');
    const latestNotif = db.notifications.find((n) => n.target === 'all' || n.target === 'citizen');

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div>
            <div class="kpi-label">My Complaints</div>
            <div class="kpi-value">${myComplaints.length}</div>
          </div>
          <div class="kpi-icon">📋</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Active / Pending</div>
            <div class="kpi-value">${activeCount}</div>
          </div>
          <div class="kpi-icon">⏳</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Resolved</div>
            <div class="kpi-value">${resolvedCount}</div>
          </div>
          <div class="kpi-icon">✅</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Unpaid Water Bills</div>
            <div class="kpi-value">${unpaidBills.length}</div>
          </div>
          <div class="kpi-icon">💳</div>
        </div>
      </div>

      <div class="card mb-2">
        <div class="card-header">
          <h3 class="card-title">Quick Citizen Services</h3>
          <span class="muted-text">Report water/sewerage issues in under 60 seconds</span>
        </div>
        <div class="quick-actions-grid">
          <button type="button" class="action-tile" data-nav="citizen-new">
            <span class="tile-icon">🚰</span>
            <strong>Submit Complaint</strong>
            <small>Photo, video, voice note & GPS</small>
          </button>
          <button type="button" class="action-tile" data-nav="citizen-list">
            <span class="tile-icon">📍</span>
            <strong>Track Status</strong>
            <small>Live timeline & reopen/rate</small>
          </button>
          <button type="button" class="action-tile" data-nav="citizen-bills">
            <span class="tile-icon">🧾</span>
            <strong>Water Bills</strong>
            <small>View & pay monthly bills</small>
          </button>
          <button type="button" class="action-tile" data-nav="citizen-connection">
            <span class="tile-icon">🔌</span>
            <strong>New Connection</strong>
            <small>Apply & track approval</small>
          </button>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Recent Complaints</h3>
            <button type="button" class="btn btn-sm btn-soft" data-nav="citizen-list">View All</button>
          </div>
          <div class="list-stack">
            ${myComplaints.slice(0, 3).map((c) => `
              <div class="item-card">
                <div>
                  <div class="item-card-meta">
                    <strong>${c.id}</strong>
                    <span class="badge ${statusBadgeClass(c.status)}">${c.status}</span>
                    <span class="badge badge-${c.priority.toLowerCase()}">${c.priority}</span>
                  </div>
                  <div><strong>${c.category}</strong> • ${c.zone}</div>
                  <small class="muted-text">${c.address}</small>
                </div>
                <button type="button" class="btn btn-sm btn-outline" data-view-complaint="${c.id}">Details</button>
              </div>
            `).join('') || '<p class="muted-text">No complaints submitted yet.</p>'}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Latest Announcement</h3>
            <button type="button" class="btn btn-sm btn-soft" data-nav="notifications">All Alerts</button>
          </div>
          ${latestNotif ? `
            <div class="item-card">
              <div>
                <strong>📢 ${latestNotif.title}</strong>
                <p class="mt-1 mb-1">${latestNotif.body}</p>
                <small class="muted-text">${new Date(latestNotif.time).toLocaleString()}</small>
              </div>
            </div>
          ` : '<p class="muted-text">No announcements right now.</p>'}
        </div>
      </div>
    `;

    bindCommonCitizenEvents(container);
  }

  function renderNewComplaint(container, user) {
    const db = App.store.getDB();
    const activeCats = db.categories.filter((c) => c.active);
    let selectedCoords = { lat: 34.7717, lng: 72.3602, x: 52, y: 58 };
    let uploadedMedia = [];
    let voiceAttachment = null;
    let mediaRecorder = null;
    let recordedChunks = [];
    let recTimer = null;
    let recSeconds = 0;

    container.innerHTML = `
      <div class="grid-2">
        <form id="citizen-complaint-form" class="card form-stack" novalidate>
          <div class="card-header">
            <h3 class="card-title">Submit New Water / Sewerage Complaint</h3>
            <span class="badge badge-assigned">Target &lt; 60s</span>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="cmp-category">Category *</label>
              <select id="cmp-category" required>
                ${activeCats.map((c) => `<option value="${c.name}">${c.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="cmp-priority">Priority *</label>
              <select id="cmp-priority" required>
                <option value="Low">Low</option>
                <option value="Medium" selected>Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical (Emergency)</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="cmp-zone">Zone *</label>
              <select id="cmp-zone" required>
                ${App.store.ZONES.map((z) => `<option value="${z.name}" ${z.name === user.zone ? 'selected' : ''}>${z.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="cmp-gps-display">GPS Coordinates</label>
              <div style="display:flex; gap:0.4rem;">
                <input type="text" id="cmp-gps-display" value="${selectedCoords.lat}, ${selectedCoords.lng}" readonly />
                <button type="button" class="btn btn-soft btn-sm" id="btn-detect-gps">📍 GPS</button>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label for="cmp-address">Street Address / Landmark *</label>
            <input type="text" id="cmp-address" value="${user.address || ''}" placeholder="e.g. Near Main Chowk, Street 3" required />
            <span class="field-error" id="err-cmp-address"></span>
          </div>

          <div class="form-group">
            <label for="cmp-desc">Problem Description *</label>
            <textarea id="cmp-desc" placeholder="Describe water leakage, sewerage blockage, or outage..." required minlength="8"></textarea>
            <span class="field-error" id="err-cmp-desc"></span>
          </div>

          <div class="form-group">
            <label for="cmp-media">Capture / Select Photos & Videos</label>
            <input type="file" id="cmp-media" accept="image/*,video/*" multiple />
            <div id="cmp-media-preview" class="media-preview-grid"></div>
          </div>

          <div class="form-group">
            <label>Record & Attach Voice Note (Urdu / Pashto / English)</label>
            <div class="voice-box">
              <button type="button" class="btn btn-sm btn-soft" id="btn-rec-start">🎙️ Record Voice Note</button>
              <button type="button" class="btn btn-sm btn-danger hidden" id="btn-rec-stop">⏹ Stop (<span id="rec-sec">0</span>s)</button>
              <span id="voice-status" class="muted-text">No voice note attached</span>
            </div>
            <div id="voice-player-wrap" class="mt-1"></div>
          </div>

          <button type="submit" class="btn btn-primary btn-lg">Submit Complaint & Generate ID</button>
        </form>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Pin Complaint Location on Swat Map</h3>
            <span class="muted-text">Tap anywhere on map to update GPS</span>
          </div>
          <div class="map-wrapper">
            <canvas id="citizen-picker-map" width="540" height="360"></canvas>
            <div class="map-legend">
              <span>🔵 Selected Pin</span>
              <span>🟢 Zone Center</span>
              <span>💧 Swat River</span>
            </div>
          </div>
          <p class="muted-text mt-2">
            Tip: If internet disconnects while submitting, AquaResolve saves your complaint locally and syncs automatically once you are back online.
          </p>
        </div>
      </div>
    `;

    const mapCanvas = document.getElementById('citizen-picker-map');
    function refreshMap() {
      App.charts.renderSwatMap(mapCanvas, {
        picker: true,
        selectedCoords,
        onPick: (coords) => {
          selectedCoords = coords;
          document.getElementById('cmp-gps-display').value = `${coords.lat}, ${coords.lng}`;
          refreshMap();
          App.ui.toast(`Location pinned at ${coords.lat}, ${coords.lng}`, 'info');
        }
      });
    }
    refreshMap();

    document.getElementById('btn-detect-gps').addEventListener('click', () => {
      if (navigator.geolocation) {
        App.ui.showLoader('Detecting GPS location...');
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            App.ui.hideLoader();
            selectedCoords = {
              lat: +pos.coords.latitude.toFixed(4),
              lng: +pos.coords.longitude.toFixed(4),
              x: 52,
              y: 58
            };
            document.getElementById('cmp-gps-display').value = `${selectedCoords.lat}, ${selectedCoords.lng}`;
            refreshMap();
            App.ui.toast('GPS location captured!', 'success');
          },
          () => {
            App.ui.hideLoader();
            const zoneObj = App.store.ZONES.find((z) => z.name === document.getElementById('cmp-zone').value) || App.store.ZONES[0];
            selectedCoords = { lat: zoneObj.lat, lng: zoneObj.lng, x: zoneObj.x, y: zoneObj.y };
            document.getElementById('cmp-gps-display').value = `${selectedCoords.lat}, ${selectedCoords.lng}`;
            refreshMap();
            App.ui.toast('Using zone GPS coordinates (browser location permission denied).', 'warning');
          },
          { timeout: 3500 }
        );
      }
    });

    // Photo/Video preview
    document.getElementById('cmp-media').addEventListener('change', (e) => {
      const preview = document.getElementById('cmp-media-preview');
      preview.innerHTML = '';
      uploadedMedia = [];
      Array.from(e.target.files || []).forEach((file) => {
        const url = URL.createObjectURL(file);
        uploadedMedia.push({ name: file.name, type: file.type, url });
        if (file.type.startsWith('video/')) {
          preview.innerHTML += `<video class="media-thumb" src="${url}" controls></video>`;
        } else {
          preview.innerHTML += `<img class="media-thumb" src="${url}" alt="${file.name}" />`;
        }
      });
    });

    // Voice Recorder with safe fallback
    const startBtn = document.getElementById('btn-rec-start');
    const stopBtn = document.getElementById('btn-rec-stop');
    const secSpan = document.getElementById('rec-sec');
    const voiceStatus = document.getElementById('voice-status');
    const voiceWrap = document.getElementById('voice-player-wrap');

    function finishSimulatedVoice() {
      clearInterval(recTimer);
      stopBtn.classList.add('hidden');
      startBtn.classList.remove('hidden');
      voiceAttachment = { label: `Voice note (0:${String(Math.max(2, recSeconds)).padStart(2, '0')})`, simulated: true };
      voiceStatus.textContent = `✅ Attached: ${voiceAttachment.label}`;
      voiceWrap.innerHTML = `<span class="badge badge-resolved">🎙️ ${voiceAttachment.label} ready to upload</span>`;
    }

    startBtn.addEventListener('click', async () => {
      recSeconds = 0;
      secSpan.textContent = '0';
      startBtn.classList.add('hidden');
      stopBtn.classList.remove('hidden');
      voiceStatus.innerHTML = '<span class="rec-dot" style="display:inline-block;"></span> Recording...';

      recTimer = setInterval(() => {
        recSeconds++;
        secSpan.textContent = String(recSeconds);
      }, 1000);

      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          recordedChunks = [];
          mediaRecorder = new MediaRecorder(stream);
          mediaRecorder.ondataavailable = (ev) => { if (ev.data.size > 0) recordedChunks.push(ev.data); };
          mediaRecorder.onstop = () => {
            stream.getTracks().forEach((t) => t.stop());
            const blob = new Blob(recordedChunks, { type: 'audio/webm' });
            const audioUrl = URL.createObjectURL(blob);
            voiceAttachment = { label: `Voice note (0:${String(Math.max(1, recSeconds)).padStart(2, '0')})`, url: audioUrl };
            voiceStatus.textContent = `✅ Recorded ${voiceAttachment.label}`;
            voiceWrap.innerHTML = `<audio controls src="${audioUrl}" style="width:100%; height:36px;"></audio>`;
          };
          mediaRecorder.start();
        } catch {
          // Mic unavailable — keep running simulated recorder
          mediaRecorder = null;
        }
      }
    });

    stopBtn.addEventListener('click', () => {
      clearInterval(recTimer);
      stopBtn.classList.add('hidden');
      startBtn.classList.remove('hidden');
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
      } else {
        finishSimulatedVoice();
      }
    });

    // Form submit
    document.getElementById('citizen-complaint-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const address = document.getElementById('cmp-address').value.trim();
      const desc = document.getElementById('cmp-desc').value.trim();
      document.getElementById('err-cmp-address').textContent = address.length < 4 ? 'Please enter a valid address.' : '';
      document.getElementById('err-cmp-desc').textContent = desc.length < 8 ? 'Please enter at least 8 characters.' : '';
      if (address.length < 4 || desc.length < 8) return;

      const category = document.getElementById('cmp-category').value;
      const priority = document.getElementById('cmp-priority').value;
      const zone = document.getElementById('cmp-zone').value;
      const newId = App.store.generateComplaintId();
      const catObj = db.categories.find((c) => c.name === category);
      const slaHrs = catObj ? catObj.slaHours : 24;

      const newComplaint = {
        id: newId,
        citizenId: user.id,
        citizenName: user.name,
        category,
        priority,
        status: 'Submitted',
        zone,
        address,
        coords: selectedCoords,
        description: desc,
        assignedTo: null,
        assignedName: null,
        createdAt: new Date().toISOString(),
        deadlineAt: new Date(Date.now() + slaHrs * 3600 * 1000).toISOString(),
        escalated: false,
        checkedIn: false,
        media: uploadedMedia.map((m) => m.name),
        voiceNote: voiceAttachment,
        beforePhotos: [],
        afterPhotos: [],
        repairNotes: '',
        rating: null,
        feedback: '',
        timeline: [{ time: new Date().toISOString(), text: `Complaint submitted by ${user.name}` }]
      };

      App.ui.withLoading('Submitting complaint...', () => {
        const res = App.store.queueAction(`New complaint ${newId}`, () => {
          db.complaints.unshift(newComplaint);
          App.store.addAudit(user.name, `Submitted complaint ${newId} (${category})`);
        });
        App.ui.refreshNetworkBar();

        App.ui.openModal(
          'Complaint Registered Successfully',
          `
            <div style="text-align:center; padding:0.75rem 0;">
              <div style="font-size:2.6rem;">✅</div>
              <p class="muted-text">Your unique Complaint Tracking ID is:</p>
              <h2 style="margin:0.4rem 0; color:var(--primary); font-size:1.7rem;">${newId}</h2>
              <p>${category} • ${zone} • <strong>${priority} Priority</strong></p>
              ${!res.synced ? '<p class="badge badge-pending">Saved locally — will auto-sync when online</p>' : ''}
            </div>
          `,
          `<button type="button" class="btn btn-primary" id="modal-track-now">Track This Complaint</button>`
        );

        document.getElementById('modal-track-now').addEventListener('click', () => {
          App.ui.closeModal();
          App.navigate('citizen-list');
        });
      });
    });
  }

  function renderComplaintList(container, user) {
    const db = App.store.getDB();
    const myList = db.complaints.filter((c) => c.citizenId === user.id);

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">My Complaint History & Tracking</h3>
          <button type="button" class="btn btn-sm btn-primary" data-nav="citizen-new">+ New Complaint</button>
        </div>

        <div class="filter-bar">
          <input type="search" id="cit-search" placeholder="Search by ID, category or address..." />
          <select id="cit-status-filter">
            <option value="">All Statuses</option>
            <option value="Submitted">Submitted</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Reopened">Reopened</option>
          </select>
        </div>

        <div id="cit-complaints-wrap" class="list-stack"></div>
      </div>
    `;

    function drawList() {
      const q = document.getElementById('cit-search').value.toLowerCase();
      const st = document.getElementById('cit-status-filter').value;
      const filtered = myList.filter((c) => {
        const matchQ = !q || c.id.toLowerCase().includes(q) || c.category.toLowerCase().includes(q) || c.address.toLowerCase().includes(q);
        const matchS = !st || c.status === st;
        return matchQ && matchS;
      });

      const wrap = document.getElementById('cit-complaints-wrap');
      wrap.innerHTML = filtered.map((c) => `
        <div class="item-card">
          <div style="flex:1 1 280px;">
            <div class="item-card-meta">
              <strong>${c.id}</strong>
              <span class="badge ${statusBadgeClass(c.status)}">${c.status}</span>
              <span class="badge badge-${c.priority.toLowerCase()}">${c.priority}</span>
              ${c.rating ? `<span class="badge badge-resolved">★ ${c.rating}/5</span>` : ''}
            </div>
            <div><strong>${c.category}</strong> — ${c.zone}</div>
            <p class="muted-text mt-1">${c.description}</p>
            <small class="muted-text">Submitted: ${new Date(c.createdAt).toLocaleString()}</small>
          </div>
          <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-outline" data-view-complaint="${c.id}">View & Track</button>
            ${c.status === 'Resolved' && !c.rating ? `<button type="button" class="btn btn-sm btn-soft" data-rate-complaint="${c.id}">★ Rate Repair</button>` : ''}
            ${c.status === 'Resolved' ? `<button type="button" class="btn btn-sm btn-danger" data-reopen-complaint="${c.id}">Reopen</button>` : ''}
          </div>
        </div>
      `).join('') || '<p class="muted-text">No complaints match your filter.</p>';

      bindCommonCitizenEvents(wrap);
    }

    document.getElementById('cit-search').addEventListener('input', drawList);
    document.getElementById('cit-status-filter').addEventListener('change', drawList);
    drawList();
    bindCommonCitizenEvents(container);
  }

  function openComplaintDetailModal(complaintId, user) {
    const db = App.store.getDB();
    const c = db.complaints.find((item) => item.id === complaintId);
    if (!c) return;

    App.ui.openModal(
      `${c.id} – ${c.category}`,
      `
        <div class="item-card-meta mb-2">
          <span class="badge ${statusBadgeClass(c.status)}">${c.status}</span>
          <span class="badge badge-${c.priority.toLowerCase()}">${c.priority}</span>
          <span class="badge badge-low">${c.zone}</span>
        </div>
        <p><strong>Address:</strong> ${c.address}</p>
        <p><strong>Description:</strong> ${c.description}</p>
        <p><strong>Assigned Technician:</strong> ${c.assignedName || 'Pending assignment'}</p>
        ${c.repairNotes ? `<p><strong>Repair Notes:</strong> ${c.repairNotes}</p>` : ''}
        ${c.voiceNote ? `<p><strong>Voice Attachment:</strong> 🎙️ ${c.voiceNote.label}</p>` : ''}
        ${c.media?.length ? `<p><strong>Attached Media:</strong> ${c.media.join(', ')}</p>` : ''}

        <h4 class="mt-2 mb-1">Status Timeline & Updates</h4>
        <div class="timeline">
          ${c.timeline.map((step) => `
            <div class="timeline-step">
              <strong>${step.text}</strong>
              <small>${new Date(step.time).toLocaleString()}</small>
            </div>
          `).join('')}
        </div>
      `,
      `
        ${c.status === 'Resolved' ? `<button type="button" class="btn btn-soft" id="mdl-rate-btn">★ Rate Repair</button>` : ''}
        ${c.status === 'Resolved' ? `<button type="button" class="btn btn-danger" id="mdl-reopen-btn">Reopen Issue</button>` : ''}
        <button type="button" class="btn btn-outline" id="mdl-close-ok">Close</button>
      `
    );

    document.getElementById('mdl-close-ok').addEventListener('click', App.ui.closeModal);
    const rateBtn = document.getElementById('mdl-rate-btn');
    if (rateBtn) rateBtn.addEventListener('click', () => openRateModal(c.id, user));
    const reopenBtn = document.getElementById('mdl-reopen-btn');
    if (reopenBtn) reopenBtn.addEventListener('click', () => openReopenModal(c.id, user));
  }

  function openRateModal(complaintId, user) {
    const db = App.store.getDB();
    const c = db.complaints.find((item) => item.id === complaintId);
    if (!c) return;
    let chosen = c.rating || 5;

    App.ui.openModal(
      `Rate Completed Repair (${c.id})`,
      `
        <p>How satisfied are you with the repair quality for <strong>${c.category}</strong>?</p>
        <div class="star-row" id="star-picker">
          ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn ${n <= chosen ? 'active' : ''}" data-star="${n}">★</button>`).join('')}
        </div>
        <div class="form-group mt-2">
          <label for="rate-feedback">Feedback Comment</label>
          <textarea id="rate-feedback" placeholder="Share your experience...">${c.feedback || ''}</textarea>
        </div>
      `,
      `<button type="button" class="btn btn-primary" id="btn-save-rating">Submit Rating</button>`
    );

    document.querySelectorAll('#star-picker .star-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        chosen = Number(btn.dataset.star);
        document.querySelectorAll('#star-picker .star-btn').forEach((b) => {
          b.classList.toggle('active', Number(b.dataset.star) <= chosen);
        });
      });
    });

    document.getElementById('btn-save-rating').addEventListener('click', () => {
      const fb = document.getElementById('rate-feedback').value.trim();
      App.store.queueAction(`Rated ${c.id} (${chosen}/5)`, () => {
        c.rating = chosen;
        c.feedback = fb;
        c.timeline.push({ time: new Date().toISOString(), text: `Citizen rated repair ${chosen}/5 stars` });
        App.store.addAudit(user.name, `Rated complaint ${c.id} (${chosen}/5)`);
      });
      App.ui.closeModal();
      App.ui.toast('Thank you for your feedback!', 'success');
      App.renderActiveScreen();
    });
  }

  function openReopenModal(complaintId, user) {
    const db = App.store.getDB();
    const c = db.complaints.find((item) => item.id === complaintId);
    if (!c) return;

    App.ui.openModal(
      `Reopen Complaint (${c.id})`,
      `
        <div class="form-group">
          <label for="reopen-reason">Why are you reopening this complaint? *</label>
          <textarea id="reopen-reason" placeholder="Explain what is still unresolved..." required></textarea>
        </div>
      `,
      `<button type="button" class="btn btn-danger" id="btn-confirm-reopen">Confirm Reopen</button>`
    );

    document.getElementById('btn-confirm-reopen').addEventListener('click', () => {
      const reason = document.getElementById('reopen-reason').value.trim();
      if (reason.length < 5) {
        App.ui.toast('Please provide a reason (at least 5 characters).', 'error');
        return;
      }
      App.store.queueAction(`Reopened ${c.id}`, () => {
        c.status = 'Reopened';
        c.escalated = true;
        c.timeline.push({ time: new Date().toISOString(), text: `Reopened by citizen: ${reason}` });
        App.store.addNotification('field', `Complaint Reopened: ${c.id}`, `${c.category} in ${c.zone} was reopened: ${reason}`);
        App.store.addAudit(user.name, `Reopened complaint ${c.id}`);
      });
      App.ui.closeModal();
      App.ui.toast('Complaint reopened and escalated to operations.', 'warning');
      App.renderActiveScreen();
    });
  }

  function renderWaterBills(container, user) {
    const db = App.store.getDB();
    const bills = db.bills.filter((b) => b.citizenId === user.id);

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">My Water Supply Bills</h3>
          <span class="muted-text">WSSC Swat Monthly Billing</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Bill ID</th>
                <th>Month</th>
                <th>Zone</th>
                <th>Amount (PKR)</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${bills.map((b) => `
                <tr>
                  <td><strong>${b.id}</strong></td>
                  <td>${b.month}</td>
                  <td>${b.zone}</td>
                  <td>Rs. ${b.amount.toLocaleString()}</td>
                  <td>${b.dueDate}</td>
                  <td><span class="badge badge-${b.status.toLowerCase()}">${b.status}</span></td>
                  <td>
                    ${b.status === 'Unpaid'
                      ? `<button type="button" class="btn btn-sm btn-primary" data-pay-bill="${b.id}">Pay Now</button>`
                      : `<button type="button" class="btn btn-sm btn-outline" data-receipt-bill="${b.id}">Receipt</button>`}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-pay-bill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bill = db.bills.find((b) => b.id === btn.dataset.payBill);
        if (!bill) return;
        App.ui.withLoading('Processing bill payment...', () => {
          App.store.queueAction(`Paid bill ${bill.id}`, () => {
            bill.status = 'Paid';
            App.store.addAudit(user.name, `Paid water bill ${bill.id} (Rs. ${bill.amount})`);
          });
          App.ui.toast(`Bill ${bill.id} marked Paid!`, 'success');
          renderWaterBills(container, user);
        });
      });
    });

    container.querySelectorAll('[data-receipt-bill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bill = db.bills.find((b) => b.id === btn.dataset.receiptBill);
        if (!bill) return;
        App.ui.openModal(
          `Payment Receipt – ${bill.id}`,
          `
            <p><strong>Consumer:</strong> ${bill.citizenName}</p>
            <p><strong>Billing Month:</strong> ${bill.month}</p>
            <p><strong>Zone:</strong> ${bill.zone}</p>
            <p><strong>Amount Paid:</strong> Rs. ${bill.amount.toLocaleString()}</p>
            <p><strong>Status:</strong> <span class="badge badge-paid">PAID</span></p>
          `,
          `<button type="button" class="btn btn-primary" onclick="window.print()">Print Receipt</button>`
        );
      });
    });
  }

  function renderNewConnection(container, user) {
    const db = App.store.getDB();
    const myReqs = db.connections.filter((c) => c.citizenId === user.id);

    container.innerHTML = `
      <div class="grid-2">
        <form id="new-conn-form" class="card form-stack" novalidate>
          <div class="card-header">
            <h3 class="card-title">Request New Water Connection</h3>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="con-type">Property Type</label>
              <select id="con-type">
                <option value="Residential">Residential</option>
                <option value="Commercial">Commercial</option>
                <option value="Institutional">Institutional / Mosque / School</option>
              </select>
            </div>
            <div class="form-group">
              <label for="con-zone">Zone</label>
              <select id="con-zone">
                ${App.store.ZONES.map((z) => `<option value="${z.name}" ${z.name === user.zone ? 'selected' : ''}>${z.name}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label for="con-cnic">Applicant CNIC *</label>
            <input type="text" id="con-cnic" value="${user.cnic || '15602-1234567-1'}" required />
          </div>
          <div class="form-group">
            <label for="con-address">Property Address *</label>
            <input type="text" id="con-address" placeholder="House / Plot #, Street, Mohalla" required />
          </div>
          <div class="form-group">
            <label for="con-doc">Attach Ownership / Utility Proof (Optional)</label>
            <input type="file" id="con-doc" accept="image/*,.pdf" />
          </div>
          <button type="submit" class="btn btn-primary">Submit Connection Request</button>
        </form>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">My Connection Applications</h3>
          </div>
          <div class="list-stack">
            ${myReqs.map((r) => `
              <div class="item-card">
                <div>
                  <div class="item-card-meta">
                    <strong>${r.id}</strong>
                    <span class="badge ${statusBadgeClass(r.status)}">${r.status}</span>
                  </div>
                  <div><strong>${r.propertyType}</strong> • ${r.zone}</div>
                  <small class="muted-text">${r.address}</small>
                </div>
              </div>
            `).join('') || '<p class="muted-text">No connection applications yet.</p>'}
          </div>
        </div>
      </div>
    `;

    document.getElementById('new-conn-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const addr = document.getElementById('con-address').value.trim();
      const cnic = document.getElementById('con-cnic').value.trim();
      if (addr.length < 5 || cnic.length < 10) {
        App.ui.toast('Please fill valid CNIC and Property Address.', 'error');
        return;
      }
      const id = 'CON-' + (400 + db.connections.length + 1);
      App.store.queueAction(`New water connection request ${id}`, () => {
        db.connections.unshift({
          id,
          citizenId: user.id,
          applicantName: user.name,
          propertyType: document.getElementById('con-type').value,
          zone: document.getElementById('con-zone').value,
          address: addr,
          cnic,
          status: 'Pending',
          createdAt: new Date().toISOString()
        });
        App.store.addAudit(user.name, `Requested new water connection ${id}`);
      });
      App.ui.toast(`Connection request ${id} submitted!`, 'success');
      renderNewConnection(container, user);
    });
  }

  function bindCommonCitizenEvents(scope) {
    const user = App.getCurrentUser();
    scope.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', () => App.navigate(el.dataset.nav));
    });
    scope.querySelectorAll('[data-view-complaint]').forEach((el) => {
      el.addEventListener('click', () => openComplaintDetailModal(el.dataset.viewComplaint, user));
    });
    scope.querySelectorAll('[data-rate-complaint]').forEach((el) => {
      el.addEventListener('click', () => openRateModal(el.dataset.rateComplaint, user));
    });
    scope.querySelectorAll('[data-reopen-complaint]').forEach((el) => {
      el.addEventListener('click', () => openReopenModal(el.dataset.reopenComplaint, user));
    });
  }

  App.citizen = {
    renderHome,
    renderNewComplaint,
    renderComplaintList,
    renderWaterBills,
    renderNewConnection
  };
})(window.AquaResolve);
