/**
 * JobVision CV Sync Pro — Diff Controller
 * Compares parsed PDF resume with live JobVision candidate profile
 */

import { toPersianDigits } from '../utils/formatters.util.js';

export class DiffController {
  constructor(appContext) {
    this.ctx = appContext;
  }

  /**
   * Renders the side-by-side comparison table
   */
  renderDiffTable() {
    const body = document.getElementById('diff-table-body');
    if (!body) return;

    const cv = this.ctx.state.parsedPdfCv || {};
    const jv = this.ctx.state.jobVisionCv || {};

    const fields = [
      {
        tag: window.i18n ? window.i18n.t('ledger.tagName') : 'نام',
        pdf: cv.fullName,
        jv: `${jv.firstNameFa || jv.firstNameEn || ''} ${jv.lastNameFa || jv.lastNameEn || ''}`.trim()
      },
      {
        tag: window.i18n ? window.i18n.t('ledger.tagTitle') : 'عنوان',
        pdf: cv.jobTitle,
        jv: jv.workExperienceTitle?.titleFa || jv.workExperienceTitle?.titleEn || ''
      },
      {
        tag: window.i18n ? window.i18n.t('ledger.tagAbout') : 'درباره',
        pdf: cv.aboutMe,
        jv: jv.aboutMeFa || jv.aboutMeEn || ''
      },
      {
        tag: window.i18n ? window.i18n.t('ledger.tagSkills') : 'مهارت‌ها',
        pdf: (cv.skills || []).join('، '),
        jv: (jv.software?.listOfSoftwareSkills || []).map(s => s.titleEn || s.titleFa).filter(Boolean).join('، ')
      },
      {
        tag: window.i18n ? window.i18n.t('ledger.tagExp') : 'سابقه',
        pdf: `${toPersianDigits(cv.experiences?.length || 0)} سابقه`,
        jv: `${toPersianDigits(jv.workExprience?.listOfWorkExpriences?.length || 0)} سابقه`
      },
      {
        tag: window.i18n ? window.i18n.t('ledger.tagEdu') : 'تحصیلات',
        pdf: `${toPersianDigits(cv.educations?.length || 0)} مقطع`,
        jv: `${toPersianDigits(jv.education?.listOfEducations?.length || 0)} مقطع`
      }
    ];

    body.innerHTML = '';
    fields.forEach(f => {
      const row = document.createElement('div');
      row.className = 'diff-row';
      row.innerHTML = `
        <div class="col-tag"><span class="tag-badge">${f.tag}</span></div>
        <div class="col-pdf font-latin"><span dir="auto">${f.pdf || '—'}</span></div>
        <div class="col-arrow">←</div>
        <div class="col-profile font-latin"><span dir="auto">${f.jv || '—'}</span></div>
        <div class="col-action"><span class="pill-verified">✓</span></div>
      `;
      body.appendChild(row);
    });
  }
}
