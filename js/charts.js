/* =========================================================
   AquaResolve – Pure Canvas Charts & Interactive Swat Map
   ========================================================= */
window.AquaResolve = window.AquaResolve || {};

(function (App) {
  function getColors() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      text: dark ? '#e2e8f0' : '#0f172a',
      muted: dark ? '#94a3b8' : '#64748b',
      grid: dark ? '#1f2937' : '#e2e8f0',
      bg: dark ? '#0f172a' : '#f8fafc',
      palette: ['#0284c7', '#0d9488', '#f59e0b', '#ef4444', '#8b5cf6', '#10b981']
    };
  }

  function drawBarChart(canvas, labels, values, title) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const c = getColors();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const padL = 42, padR = 16, padT = 28, padB = 46;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;
    const maxVal = Math.max(1, ...values);

    // Title
    if (title) {
      ctx.fillStyle = c.text;
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(title, padL, 17);
    }

    // Grid lines (use distinct integer steps when maxVal is small)
    const steps = Math.min(4, maxVal);
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1;
    ctx.fillStyle = c.muted;
    ctx.font = '11px sans-serif';
    for (let i = 0; i <= steps; i++) {
      const y = padT + (chartH / steps) * i;
      const val = Math.round(maxVal - (maxVal / steps) * i);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.fillText(String(val), 8, y + 4);
    }

    // Bars
    const slotW = chartW / Math.max(1, labels.length);
    const barW = Math.min(44, slotW * 0.56);
    labels.forEach((lbl, idx) => {
      const barH = (values[idx] / maxVal) * chartH;
      const x = padL + idx * slotW + (slotW - barW) / 2;
      const y = padT + chartH - barH;
      ctx.fillStyle = c.palette[idx % c.palette.length];
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, barW, barH, [6, 6, 0, 0]) : ctx.rect(x, y, barW, barH);
      ctx.fill();

      // Value above bar
      ctx.fillStyle = c.text;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(values[idx]), x + barW / 2, Math.max(padT + 10, y - 5));

      // Label below
      ctx.fillStyle = c.muted;
      ctx.font = '11px sans-serif';
      const shortLbl = lbl.length > 12 ? lbl.slice(0, 11) + '…' : lbl;
      ctx.fillText(shortLbl, x + barW / 2, h - 18);
    });
    ctx.textAlign = 'start';
  }

  function drawDoughnutChart(canvas, labels, values) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const c = getColors();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const total = values.reduce((a, b) => a + b, 0) || 1;
    const cx = Math.min(115, w * 0.32);
    const cy = h / 2;
    const r = Math.min(cx - 14, cy - 16);
    let angle = -Math.PI / 2;

    values.forEach((val, idx) => {
      const slice = (val / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, angle, angle + slice);
      ctx.closePath();
      ctx.fillStyle = c.palette[idx % c.palette.length];
      ctx.fill();
      angle += slice;
    });

    // Inner cutout
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = document.documentElement.getAttribute('data-theme') === 'dark' ? '#111827' : '#ffffff';
    ctx.fill();

    // Total inside doughnut
    ctx.fillStyle = c.text;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(values.reduce((a, b) => a + b, 0)), cx, cy + 6);
    ctx.textAlign = 'start';

    // Legend
    const lx = cx + r + 24;
    labels.forEach((lbl, idx) => {
      const ly = 34 + idx * 24;
      if (ly > h - 10) return;
      ctx.fillStyle = c.palette[idx % c.palette.length];
      ctx.fillRect(lx, ly - 10, 12, 12);
      ctx.fillStyle = c.text;
      ctx.font = '12px sans-serif';
      ctx.fillText(`${lbl} (${values[idx]})`, lx + 18, ly);
    });
  }

  function drawLineChart(canvas, labels, values) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const c = getColors();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const padL = 36, padR = 20, padT = 20, padB = 34;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;
    const maxVal = Math.max(1, ...values);

    ctx.strokeStyle = c.grid;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (chartH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
    }

    const pts = values.map((v, i) => ({
      x: padL + (chartW / Math.max(1, labels.length - 1)) * i,
      y: padT + chartH - (v / maxVal) * chartH
    }));

    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    pts.forEach((p, i) => {
      ctx.fillStyle = '#0d9488';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = c.muted;
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], p.x, h - 12);
    });
    ctx.textAlign = 'start';
  }

  // Interactive Swat Valley Map Canvas (supports clickable pins & picker mode)
  function renderSwatMap(canvas, options) {
    if (!canvas) return;
    const { pins = [], picker = false, selectedCoords = null, onPick = null, onPinClick = null } = options || {};
    const ctx = canvas.getContext('2d');
    const c = getColors();
    const w = canvas.width;
    const h = canvas.height;

    function draw() {
      ctx.clearRect(0, 0, w, h);
      // Terrain background
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle map grid
      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1;
      for (let gx = 40; gx < w; gx += 40) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 40; gy < h; gy += 40) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      // Swat River curve
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.35)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(w * 0.92, 0);
      ctx.bezierCurveTo(w * 0.65, h * 0.35, w * 0.45, h * 0.62, w * 0.12, h);
      ctx.stroke();

      // Zone markers
      App.store.ZONES.forEach((z) => {
        const zx = (z.x / 100) * w;
        const zy = (z.y / 100) * h;
        ctx.fillStyle = 'rgba(13, 148, 136, 0.16)';
        ctx.beginPath();
        ctx.arc(zx, zy, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c.muted;
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(z.name, zx + 10, zy + 4);
      });

      // Pins (complaints / jobs)
      pins.forEach((p) => {
        const px = ((p.coords?.x ?? 50) / 100) * w;
        const py = ((p.coords?.y ?? 50) / 100) * h;
        const pinColor = p.status === 'Resolved' ? '#16a34a' : (p.priority === 'Critical' ? '#dc2626' : '#f59e0b');
        ctx.fillStyle = pinColor;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = c.text;
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText(p.id.replace('AQ-2026-', '#'), px + 10, py - 4);
      });

      // Picker selected pin
      if (picker && selectedCoords) {
        const sx = (selectedCoords.x / 100) * w;
        const sy = (selectedCoords.y / 100) * h;
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(sx, sy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }

    draw();

    canvas.onclick = function (evt) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = w / rect.width;
      const scaleY = h / rect.height;
      const clickX = (evt.clientX - rect.left) * scaleX;
      const clickY = (evt.clientY - rect.top) * scaleY;

      if (picker && onPick) {
        const xPct = Math.max(5, Math.min(95, Math.round((clickX / w) * 100)));
        const yPct = Math.max(5, Math.min(95, Math.round((clickY / h) * 100)));
        const lat = +(34.70 + (1 - yPct / 100) * 0.25).toFixed(4);
        const lng = +(72.24 + (xPct / 100) * 0.25).toFixed(4);
        onPick({ lat, lng, x: xPct, y: yPct });
        return;
      }

      if (onPinClick) {
        const hit = pins.find((p) => {
          const px = ((p.coords?.x ?? 50) / 100) * w;
          const py = ((p.coords?.y ?? 50) / 100) * h;
          return Math.hypot(clickX - px, clickY - py) <= 14;
        });
        if (hit) onPinClick(hit);
      }
    };
  }

  App.charts = { drawBarChart, drawDoughnutChart, drawLineChart, renderSwatMap };
})(window.AquaResolve);
