(function () {
  'use strict';

  function digits(value) {
    return String(value || '').replace(/\D/g, '').slice(0, 12);
  }

  function amountValue(input) {
    return Number(digits(input?.value));
  }

  function formatAmount(input) {
    const raw = digits(input.value);
    input.value = raw ? Number(raw).toLocaleString('uz-UZ') : '';
    return Number(raw || 0);
  }

  function currentPanel() {
    return document.querySelector('.pm-opt.active')?.dataset.panel || 'online';
  }

  function syncPanels() {
    const panel = currentPanel();
    document.querySelectorAll('[data-pay-panel]').forEach((block) => {
      block.hidden = block.dataset.payPanel !== panel;
    });
  }

  window.pickMethod = function (element) {
    document.querySelectorAll('.pm-opt').forEach((option) => {
      const active = option === element;
      option.classList.toggle('active', active);
      option.setAttribute('aria-checked', String(active));
    });
    syncPanels();
  };

  const PAYMENT_LINKS = {
    Payme: 'https://payme.uz/fallback/merchant/?id=65c31dce163b6c10823cb555',
    Click: 'https://indoor.click.uz/pay?id=031813&t=0',
    Paynet: 'https://app.paynet.uz/?m=49066'
  };

  function openInNewWindow(url) {
    // Always a separate tab/window — never navigate away from payment.html
    const win = window.open(url, '_blank');
    if (win) {
      try { win.opener = null; } catch (_) { /* ignore */ }
      return true;
    }
    // Popup blocked: still open via target=_blank without leaving this page
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return false;
  }

  window.openPaymentApp = function (event, provider) {
    const url = PAYMENT_LINKS[provider] || event.currentTarget?.getAttribute('href');
    if (!url) return true;

    event.preventDefault();
    event.stopPropagation();
    openInNewWindow(url);
    return false;
  };

  window.checkAmount = function (input) {
    const amount = formatAmount(input);
    const button = document.getElementById('pay-btn');
    if (!button) return;
    button.disabled = amount <= 0;
    button.classList.toggle('ready', amount > 0);
  };

  // Bank o‘tkazmasi sayt orqali qabul qilinmaydi. Ilgari bu funksiya hech
  // qanday pul o‘tkazmasdan "Demo to‘lov muvaffaqiyatli qayd etildi" deb
  // yozib, summani brauzer xotirasiga saqlardi — ota-ona buni haqiqiy
  // to‘lov deb o‘ylashi mumkin edi. Endi faqat to‘g‘ri yo‘l ko‘rsatiladi.
  window.submitPayment = function () {
    const status = document.getElementById('payment-status');
    if (status) {
      status.textContent = 'Bank o‘tkazmasi sayt orqali qabul qilinmaydi. Click, Payme yoki Paynet orqali to‘lang.';
    }
  };

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>'"]/g, (char) => ({ '&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;' })[char]);
  }

  // Butun sahifada yagona valyuta yozuvi: "so‘m".
  function formatMoney(value) {
    return `${Math.round(Number(value || 0)).toLocaleString('uz-UZ')} so‘m`;
  }

  const formatSom = formatMoney;

  const MONTHS_UZ = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

  // "2026-08-06 22:27:57" yoki ISO → "6 avgust 2026, 22:27"
  function formatDate(value) {
    if (!value) return '';
    const raw = String(value).trim();
    const date = new Date(raw.includes('T') ? raw : raw.replace(' ', 'T'));
    if (Number.isNaN(date.getTime())) return raw;
    const time = raw.length > 10 ? `, ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}` : '';
    return `${date.getDate()} ${MONTHS_UZ[date.getMonth()]} ${date.getFullYear()}${time}`;
  }

  const INVOICE_STATUS_UZ = {
    PENDING: 'Kutilmoqda',
    UNPAID: 'To‘lanmagan',
    NOT_PAID: 'To‘lanmagan',
    PAID: 'To‘langan',
    PARTIAL: 'Qisman to‘langan',
    PARTIALLY_PAID: 'Qisman to‘langan',
    CANCELED: 'Bekor qilingan',
    CANCELLED: 'Bekor qilingan',
    OVERDUE: 'Muddati o‘tgan'
  };

  function statusKey(status) {
    return String(status || '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  }

  function invoiceStatusLabel(status) {
    return INVOICE_STATUS_UZ[statusKey(status)] || status || 'Noma’lum';
  }

  function invoiceStatusClass(status) {
    const key = statusKey(status);
    if (key === 'PAID') return 'is-paid';
    if (key === 'PARTIAL' || key === 'PARTIALLY_PAID') return 'is-partial';
    if (key === 'OVERDUE' || key === 'CANCELED' || key === 'CANCELLED') return 'is-overdue';
    return 'is-pending';
  }

  function updateBalance(paidTotal) {
    const tag = document.getElementById('pay-balance');
    if (tag) tag.innerHTML = `<i></i>Jami to‘langan: ${escapeHtml(formatSom(paidTotal))}`;
  }

  function renderDebtSummary(rows) {
    const totalDebt = rows.reduce((sum, item) => sum + Number(item.debtAmount || 0), 0);
    const totalPaid = rows.reduce((sum, item) => sum + Number(item.paidInvoiceAmount || 0), 0);
    const months = rows.length;
    return `<div class="pay-debt-summary${totalDebt > 0 ? ' has-debt' : ''}">
      <div class="pay-debt-summary-main">
        <span>Umumiy qarzdorlik</span>
        <strong>${formatMoney(totalDebt)}</strong>
      </div>
      <div class="pay-debt-summary-meta">
        <span>${months} oy • To‘langan: ${formatMoney(totalPaid)}</span>
      </div>
    </div>`;
  }

  function renderInvoiceCard(item) {
    const status = item.invoiceStatus || '';
    const invoiceNumber = item.invoiceNumber || '—';
    const period = item.timeTableName || 'Jadval';
    const group = item.groupName || '';
    const position = item.timeTablePosition || '';
    const debt = Number(item.debtAmount || 0);
    const hint = debt > 0 ? 'To‘lanishi kutilmoqda' : 'To‘liq to‘langan';
    return `<article class="pay-invoice-card ${invoiceStatusClass(status)}">
      <div class="pay-invoice-head">
        <div class="pay-invoice-title">
          <button type="button" class="pay-invoice-copy" data-copy="${escapeHtml(invoiceNumber)}" title="Nusxa olish" aria-label="${escapeHtml(invoiceNumber)} raqamini nusxa olish">
            <b>${escapeHtml(invoiceNumber)}</b>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14"><rect x="9" y="9" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" fill="none" stroke="currentColor" stroke-width="2"/></svg>
          </button>
          <span class="pay-invoice-period">${escapeHtml(period)}${group ? ` • ${escapeHtml(group)}` : ''}${position ? ` • ${escapeHtml(position)}` : ''}</span>
          <span class="pay-invoice-hint">${hint}</span>
        </div>
        <span class="pay-invoice-badge">${escapeHtml(invoiceStatusLabel(status))}</span>
      </div>
      <div class="pay-invoice-rows">
        <div class="pay-invoice-row"><span>To‘lash kerak</span><strong class="${debt > 0 ? 'is-debt' : 'is-clear'}">${formatMoney(item.debtAmount)}</strong></div>
        <div class="pay-invoice-row"><span>To‘langan summa</span><strong>${formatMoney(item.paidInvoiceAmount)}</strong></div>
      </div>
      <div class="pay-invoice-copy-hint" hidden>Nusxa olindi</div>
    </article>`;
  }

  async function copyInvoiceNumber(button) {
    const value = button?.dataset?.copy || button?.textContent?.trim();
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
    } catch (error) {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    const card = button.closest('.pay-invoice-card');
    const hint = card?.querySelector('.pay-invoice-copy-hint');
    if (!hint) return;
    hint.hidden = false;
    window.clearTimeout(hint._timer);
    hint._timer = window.setTimeout(() => { hint.hidden = true; }, 1400);
  }

  async function loadInvoices() {
    const list = document.getElementById('invoices-list');
    if (!list || !window.PDPApi) return;
    try {
      const payload = await window.PDPApi.student.invoices();
      const rows = payload?.data || [];
      const totalPaid = rows.reduce((sum, item) => sum + Number(item.paidInvoiceAmount || 0), 0);
      updateBalance(totalPaid);

      if (!rows.length) {
        list.innerHTML = '<p class="pay-empty">Hisob-faktura mavjud emas.</p>';
        return;
      }

      list.innerHTML = renderDebtSummary(rows) + rows.map(renderInvoiceCard).join('');
    } catch (error) {
      list.innerHTML = `<p class="pay-empty">${escapeHtml(error.message || 'Hisob-fakturalarni yuklab bo‘lmadi.')}</p>`;
    }
  }

  const HISTORY_VISIBLE = 3;

  function renderHistoryRow(item) {
    return `<div class="pay-invoice${item.canceled ? ' is-overdue' : ''}">
      <div><b>${escapeHtml(item.aim || item.timeTableName || 'To‘lov')}</b><span>${escapeHtml(formatDate(item.date || item.createdDate))}${item.paymentType ? ' • ' + escapeHtml(item.paymentType) : ''}</span></div>
      <strong>${formatMoney(item.amount)}</strong>
    </div>`;
  }

  function applyHistoryCollapse(expanded) {
    const section = document.querySelector('[data-history-collapsible]');
    const list = document.getElementById('payment-history-list');
    const toggle = document.getElementById('payment-history-toggle');
    const meta = document.getElementById('payment-history-meta');
    if (!section || !list) return;

    const rows = Array.from(list.querySelectorAll('.pay-invoice'));
    const extra = Math.max(0, rows.length - HISTORY_VISIBLE);
    section.classList.toggle('is-expanded', Boolean(expanded));
    section.classList.toggle('is-collapsible', extra > 0);
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(Boolean(expanded) && extra > 0));
      toggle.disabled = extra <= 0;
    }
    if (meta) {
      if (extra > 0) {
        meta.hidden = false;
        meta.textContent = expanded ? 'Yopish' : `+${extra} ta ko‘proq`;
      } else {
        meta.hidden = true;
        meta.textContent = '';
      }
    }
    rows.forEach((row, index) => {
      row.hidden = !expanded && index >= HISTORY_VISIBLE;
      row.classList.toggle('is-history-extra', index >= HISTORY_VISIBLE);
    });
  }

  async function loadPaymentHistories() {
    const list = document.getElementById('payment-history-list');
    if (!list || !window.PDPApi) return;
    try {
      const payload = await window.PDPApi.student.paymentHistories();
      const rows = payload?.data || [];
      list.innerHTML = rows.map(renderHistoryRow).join('') || '<p class="pay-empty">To‘lov tarixi mavjud emas.</p>';
      applyHistoryCollapse(false);
      if (payload?.sync_warning) document.getElementById('payment-status').textContent = payload.sync_warning;
    } catch (error) {
      list.innerHTML = `<p class="pay-empty">${escapeHtml(error.message || 'To‘lov tarixini yuklab bo‘lmadi.')}</p>`;
      applyHistoryCollapse(false);
    }
  }

  document.addEventListener('click', (event) => {
    const copyBtn = event.target.closest('.pay-invoice-copy');
    if (copyBtn) {
      event.preventDefault();
      copyInvoiceNumber(copyBtn);
      return;
    }
    const historyToggle = event.target.closest('#payment-history-toggle');
    if (historyToggle && !historyToggle.disabled) {
      const section = historyToggle.closest('[data-history-collapsible]');
      applyHistoryCollapse(!section?.classList.contains('is-expanded'));
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    syncPanels();
    loadInvoices();
    loadPaymentHistories();
  });
})();
