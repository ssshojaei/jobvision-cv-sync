/**
 * JobVision CV Sync Pro — Ledger Controller
 * Manages Field Ledger UI, expandable lists, inline skill edits, and row syncing
 */

import { STORAGE_KEYS } from '../constants/action-types.js';
import { storageService } from '../services/storage.service.js';
import { syncService } from '../services/sync.service.js';
import { jobVisionApiService } from '../services/jobvision-api.service.js';
import { toPersianDigits, formatChronologicalDateRange, delay } from '../utils/formatters.util.js';
import { setHeaderStatus } from '../utils/ui.util.js';

export class LedgerController {
  constructor(appContext) {
    this.ctx = appContext;
    this.setupEventListeners();
  }

  setupEventListeners() {
    const expandBtn = document.getElementById('btn-toggle-expand-all');
    if (expandBtn) {
      expandBtn.addEventListener('click', () => this.toggleExpandAll());
    }

    const syncBtn = document.getElementById('btn-sync-now');
    if (syncBtn) {
      syncBtn.addEventListener('click', () => this.executeLedgerSync());
    }

    // Expandable rows click
    document.querySelectorAll('.expandable-row .row-main').forEach(main => {
      main.addEventListener('click', () => {
        const row = main.closest('.expandable-row');
        if (row) row.classList.toggle('expanded');
      });
    });

    // Inline add skill
    const addSkillBtn = document.getElementById('btn-add-skill');
    const addSkillInput = document.getElementById('new-skill-input');
    if (addSkillBtn && addSkillInput) {
      const handleAdd = async () => {
        const val = addSkillInput.value.trim();
        if (val && !this.ctx.state.parsedPdfCv.skills.includes(val)) {
          this.ctx.state.parsedPdfCv.skills.push(val);
          addSkillInput.value = '';
          this.renderSkillsTags();
          await storageService.set({ [STORAGE_KEYS.LAST_PARSED_CV]: this.ctx.state.parsedPdfCv });
          const count = this.ctx.state.parsedPdfCv.skills.length;
          const countSummary = document.getElementById('val-skills-summary');
          if (countSummary) countSummary.textContent = `${toPersianDigits(count)} مهارت ▾`;
        }
      };

      addSkillBtn.addEventListener('click', handleAdd);
      addSkillInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleAdd();
      });
    }

    // Change PDF button in ledger
    const changePdfBtn = document.getElementById('btn-change-pdf');
    const pdfInput = document.getElementById('app-pdf-input');
    if (changePdfBtn && pdfInput) {
      changePdfBtn.addEventListener('click', () => {
        pdfInput.click();
      });
    }
  }

  /**
   * Renders the complete Field Ledger view
   */
  renderLedger() {
    const cv = this.ctx.state.parsedPdfCv;

    const valName = document.getElementById('val-name');
    const valTitle = document.getElementById('val-title');
    const valAbout = document.getElementById('val-about');

    if (valName) valName.textContent = cv.fullName || '—';
    if (valTitle) valTitle.textContent = cv.jobTitle || '—';
    if (valAbout) valAbout.textContent = cv.aboutMe || '—';

    // Skills Summary
    const skillsCount = cv.skills?.length || 0;
    const skillsPreview = (cv.skills || []).slice(0, 3).join('، ');
    const valSkillsSummary = document.getElementById('val-skills-summary');
    if (valSkillsSummary) {
      valSkillsSummary.textContent = skillsCount > 0 
        ? `${toPersianDigits(skillsCount)} مهارت — ${skillsPreview} و بیشتر ▾` 
        : '۰ مهارت ▾';
    }
    this.renderSkillsTags();

    // Experience Summary
    const expCount = cv.experiences?.length || 0;
    const latestExp = cv.experiences?.[0];
    const valExpSummary = document.getElementById('val-exp-summary');
    if (valExpSummary) {
      valExpSummary.textContent = expCount > 0 
        ? `${toPersianDigits(expCount)} سابقه — ${latestExp ? `${latestExp.roleTitle} @ ${latestExp.company}` : ''} ▾` 
        : '۰ سابقه ▾';
    }
    this.renderExperienceSubRows();

    // Education Summary
    const eduCount = cv.educations?.length || 0;
    const latestEdu = cv.educations?.[0];
    const valEduSummary = document.getElementById('val-edu-summary');
    if (valEduSummary) {
      valEduSummary.textContent = eduCount > 0 
        ? `${toPersianDigits(eduCount)} مقطع — ${latestEdu ? `${latestEdu.degree} ${latestEdu.field}` : ''} ▾` 
        : '۰ مقطع ▾';
    }
    this.renderEducationSubRows();
  }

  renderSkillsTags() {
    const wrap = document.getElementById('skills-tag-wrap');
    if (!wrap) return;
    wrap.innerHTML = '';

    (this.ctx.state.parsedPdfCv.skills || []).forEach((skill, idx) => {
      const tag = document.createElement('span');
      tag.className = 'skill-tag';
      tag.innerHTML = `${skill} <span class="skill-remove-btn" data-idx="${idx}">✕</span>`;
      tag.querySelector('.skill-remove-btn').addEventListener('click', async (e) => {
        e.stopPropagation();
        this.ctx.state.parsedPdfCv.skills.splice(idx, 1);
        this.renderSkillsTags();
        await storageService.set({ [STORAGE_KEYS.LAST_PARSED_CV]: this.ctx.state.parsedPdfCv });
        const count = this.ctx.state.parsedPdfCv.skills.length;
        const countSummary = document.getElementById('val-skills-summary');
        if (countSummary) countSummary.textContent = `${toPersianDigits(count)} مهارت ▾`;
      });
      wrap.appendChild(tag);
    });
  }

  renderExperienceSubRows() {
    const panel = document.getElementById('exp-expanded-panel');
    if (!panel) return;
    panel.innerHTML = '';

    (this.ctx.state.parsedPdfCv.experiences || []).forEach((exp) => {
      const card = document.createElement('div');
      card.className = 'item-sub-card';
      const dateRange = formatChronologicalDateRange(exp.startYear, exp.finishYear, exp.isCurrent);
      card.innerHTML = `
        <div class="item-sub-header">
          <strong class="item-sub-title font-latin" dir="auto">${exp.roleTitle} @ ${exp.company}</strong>
          <span class="item-sub-meta font-mono">${dateRange}</span>
        </div>
        <div class="item-sub-desc" dir="auto">${exp.desc || '—'}</div>
      `;
      panel.appendChild(card);
    });
  }

  renderEducationSubRows() {
    const panel = document.getElementById('edu-expanded-panel');
    if (!panel) return;
    panel.innerHTML = '';

    (this.ctx.state.parsedPdfCv.educations || []).forEach((edu) => {
      const card = document.createElement('div');
      card.className = 'item-sub-card';
      const dateRange = formatChronologicalDateRange(edu.startYear, edu.finishYear, false);
      card.innerHTML = `
        <div class="item-sub-header">
          <strong class="item-sub-title" dir="auto">${edu.degree} ${edu.field}</strong>
          <span class="item-sub-meta font-mono">${dateRange}</span>
        </div>
        <div class="item-sub-desc" dir="auto">${edu.institution}</div>
      `;
      panel.appendChild(card);
    });
  }

  toggleExpandAll() {
    this.ctx.state.allExpanded = !this.ctx.state.allExpanded;
    const btn = document.getElementById('btn-toggle-expand-all');
    if (btn) {
      btn.textContent = this.ctx.state.allExpanded 
        ? (window.i18n ? window.i18n.t('ledger.collapseAll') : 'بستن همه فیلدها') 
        : (window.i18n ? window.i18n.t('ledger.reviewAll') : 'بازبینی همه فیلدها');
    }

    document.querySelectorAll('.expandable-row').forEach(row => {
      row.classList.toggle('expanded', this.ctx.state.allExpanded);
    });
  }

  /**
   * Executes granular row synchronization with Match-Ink animations
   */
  async executeLedgerSync() {
    if (!this.ctx.state.token) {
      setHeaderStatus('disconnected');
      alert('اتصال به جاب‌ویژن برقرار نیست. لطفاً در jobvision.ir وارد شوید.');
      return;
    }

    this.ctx.state.isSyncing = true;
    setHeaderStatus('syncing');

    const syncBtn = document.getElementById('btn-sync-now');
    const spinner = document.getElementById('sync-spinner');
    const label = document.getElementById('sync-label');

    if (syncBtn && spinner && label) {
      syncBtn.disabled = true;
      syncBtn.classList.add('is-loading');
      spinner.classList.remove('hidden');
      label.textContent = window.i18n ? window.i18n.t('app.statusSyncing') : 'در حال همگام‌سازی…';
    }

    const rows = [
      { el: document.getElementById('row-name'), statusEl: document.getElementById('status-name'), fn: () => true },
      { el: document.getElementById('row-title'), statusEl: document.getElementById('status-title'), fn: () => true },
      { el: document.getElementById('row-about'), statusEl: document.getElementById('status-about'), fn: () => syncService.syncAbout(this.ctx.state.parsedPdfCv.aboutMe, this.ctx.state.jobVisionCv) },
      { el: document.getElementById('row-skills'), statusEl: document.getElementById('status-skills'), fn: () => syncService.syncSkills(this.ctx.state.parsedPdfCv.skills, this.ctx.state.jobVisionCv) },
      { el: document.getElementById('row-exp'), statusEl: document.getElementById('status-exp'), fn: () => syncService.syncExperiences(this.ctx.state.parsedPdfCv.experiences, this.ctx.state.jobVisionCv) },
      { el: document.getElementById('row-edu'), statusEl: document.getElementById('status-edu'), fn: () => syncService.syncEducations(this.ctx.state.parsedPdfCv.educations, this.ctx.state.jobVisionCv) }
    ];

    let hasErrors = false;

    for (const row of rows) {
      if (!row.el) continue;
      row.el.classList.remove('verified', 'verified-ink');
      row.el.classList.add('syncing');
      if (row.statusEl) {
        row.statusEl.className = 'row-status';
        row.statusEl.innerHTML = '<span class="btn-spinner btn-spinner-cobalt btn-spinner-sm"></span>';
      }

      try {
        await row.fn();
        await delay(400);

        row.el.classList.remove('syncing');
        row.el.classList.add('verified-ink');
        if (row.statusEl) {
          row.statusEl.className = 'row-status verified-stamp';
          row.statusEl.textContent = '✓';
        }

        setTimeout(() => {
          row.el.classList.remove('verified-ink');
          row.el.classList.add('verified');
        }, 1600);
      } catch (e) {
        console.warn('Sync error on row:', e);
        row.el.classList.remove('syncing');
        if (row.statusEl) {
          row.statusEl.className = 'row-status';
          row.statusEl.textContent = '⚠';
        }
        hasErrors = true;
      }

      await delay(120);
    }

    await jobVisionApiService.reloadCandidateTabs();
    this.ctx.state.jobVisionCv = await jobVisionApiService.getMyCv();

    const syncTimestamp = Date.now();
    await storageService.set({ [STORAGE_KEYS.LAST_SYNC_TIME]: syncTimestamp });
    const docTimeEl = document.getElementById('ledger-doc-time');
    if (docTimeEl) docTimeEl.textContent = window.i18n ? window.i18n.t('app.syncedJustNow') : 'همین الان همگام‌سازی شد';

    this.ctx.state.isSyncing = false;
    if (syncBtn && spinner && label) {
      syncBtn.disabled = false;
      syncBtn.classList.remove('is-loading');
      spinner.classList.add('hidden');
      label.textContent = window.i18n ? window.i18n.t('ledger.syncNow') : 'شروع همگام‌سازی';
    }

    if (!hasErrors) {
      setHeaderStatus('success', window.i18n ? window.i18n.t('app.syncedJustNow') : 'همگام‌سازی شد');
    } else {
      setHeaderStatus('error', 'نیاز به بررسی مجدد');
    }
  }
}
