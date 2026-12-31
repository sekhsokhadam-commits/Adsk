(() => {
  const STORAGE_KEY = 'adsk_campaigns_v1';

  const form = document.getElementById('campaign-form');
  const utmPreview = document.getElementById('utm-preview');
  const projectionRow = document.getElementById('projection-row');
  const copyBtn = document.getElementById('copy-utm-btn');
  const exportBtn = document.getElementById('export-btn');
  const clearBtn = document.getElementById('clear-btn');
  const tbody = document.getElementById('campaigns-tbody');
  const toastEl = document.getElementById('toast');

  let campaigns = loadCampaigns();
  let toastTimer = null;

  function loadCampaigns() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch (_err) {
      return [];
    }
  }

  function saveCampaigns() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(campaigns));
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2500);
  }

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function csvCell(value) {
    let text = String(value ?? '');
    if (text && ['=', '+', '-', '@', '\t', '\r'].includes(text[0])) {
      text = `'${text}`;
    }
    return `"${text.replace(/"/g, '""')}"`;
  }

  function readDraft() {
    const name = document.getElementById('camp-name').value.trim();
    const platform = document.getElementById('camp-platform').value;
    const baseUrl = document.getElementById('camp-base-url').value.trim();
    const offer = document.getElementById('camp-offer').value.trim() || 'oferta1';
    const budget = Math.max(0, parseFloat(document.getElementById('camp-budget').value) || 0);
    const cpc = Math.max(0.01, parseFloat(document.getElementById('camp-cpc').value) || 0.01);
    const conv = Math.max(0.1, Math.min(100, parseFloat(document.getElementById('camp-conv').value) || 0.1));

    let utmUrl = baseUrl;
    try {
      const u = new URL(baseUrl);
      u.searchParams.set('utm_source', platform);
      u.searchParams.set('utm_medium', 'cpc');
      u.searchParams.set('utm_campaign', slugify(name) || 'campana');
      u.searchParams.set('utm_content', slugify(offer) || 'oferta1');
      u.searchParams.set('fuente', `${platform}:${slugify(name) || 'campana'}`);
      utmUrl = u.toString();
    } catch (_err) {
      utmUrl = 'Introduce una URL válida (http:// o https://)';
    }

    const estClicks = Math.floor(budget / cpc);
    const estLeads = Math.round(estClicks * (conv / 100));
    const estCpl = estLeads > 0 ? budget / estLeads : 0;

    return { name, platform, baseUrl, offer, budget, cpc, conv, utmUrl, estClicks, estLeads, estCpl };
  }

  function updatePreview() {
    const d = readDraft();
    utmPreview.textContent = d.utmUrl;
    projectionRow.innerHTML = `
      <span>Clics estimados: <strong>${d.estClicks}</strong></span>
      <span>Leads estimados: <strong>${d.estLeads}</strong></span>
      <span>CPL proyectado: <strong>${d.estLeads > 0 ? d.estCpl.toFixed(2) : '—'}</strong></span>
    `;
  }

  function renderTable() {
    if (campaigns.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty">Todavía no has guardado ninguna campaña.</td></tr>';
      return;
    }

    tbody.innerHTML = campaigns
      .map(
        (c, idx) => `
        <tr>
          <td class="primary">${escapeHtml(c.name)}</td>
          <td>${escapeHtml(c.platform)}</td>
          <td>${Number(c.budget).toFixed(2)}</td>
          <td>${c.estLeads}</td>
          <td>${c.estLeads > 0 ? Number(c.estCpl).toFixed(2) : '—'}</td>
          <td><code class="utm-code">${escapeHtml(c.utmUrl)}</code></td>
          <td>
            <button type="button" class="btn btn-secondary btn-sm" data-copy-idx="${idx}">Copiar</button>
            <button type="button" class="btn btn-ghost btn-sm" data-del-idx="${idx}">Eliminar</button>
          </td>
        </tr>
      `
      )
      .join('');
  }

  form.addEventListener('input', updatePreview);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const draft = readDraft();
    if (!draft.name) return;
    campaigns.unshift({ ...draft, createdAt: new Date().toISOString() });
    saveCampaigns();
    renderTable();
    showToast(`Campaña "${draft.name}" guardada.`);
  });

  copyBtn.addEventListener('click', async () => {
    const text = utmPreview.textContent;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Enlace UTM copiado.');
    } catch (_err) {
      showToast('Copia manualmente el enlace mostrado.');
    }
  });

  tbody.addEventListener('click', async (event) => {
    const copyEl = event.target.closest('[data-copy-idx]');
    if (copyEl) {
      const item = campaigns[Number(copyEl.dataset.copyIdx)];
      if (item) {
        await navigator.clipboard.writeText(item.utmUrl).catch(() => {});
        showToast('Enlace UTM copiado.');
      }
      return;
    }
    const delEl = event.target.closest('[data-del-idx]');
    if (delEl) {
      campaigns.splice(Number(delEl.dataset.delIdx), 1);
      saveCampaigns();
      renderTable();
      showToast('Campaña eliminada.');
    }
  });

  exportBtn.addEventListener('click', () => {
    if (campaigns.length === 0) {
      showToast('No hay campañas para exportar.');
      return;
    }
    const headers = ['nombre', 'plataforma', 'presupuesto', 'cpc', 'conversion_pct', 'leads_est', 'cpl_est', 'utm_url'];
    const lines = [headers.join(',')];
    for (const c of campaigns) {
      lines.push(
        [c.name, c.platform, c.budget, c.cpc, c.conv, c.estLeads, c.estCpl.toFixed(2), c.utmUrl]
          .map(csvCell)
          .join(',')
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'adsk_campanas.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('CSV exportado.');
  });

  clearBtn.addEventListener('click', () => {
    campaigns = [];
    saveCampaigns();
    renderTable();
    showToast('Campañas eliminadas.');
  });

  updatePreview();
  renderTable();
})();
