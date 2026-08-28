/**
 * JobVision CV Sync Pro — Synchronization Orchestrator Service
 * Orchestrates granular and full CV section synchronization
 */

import { jobVisionApiService } from './jobvision-api.service.js';

export class SyncService {
  /**
   * Syncs the About Me summary
   * @param {string} aboutMe 
   * @param {object} liveCv 
   * @returns {Promise<boolean>}
   */
  async syncAbout(aboutMe, liveCv) {
    if (!aboutMe || !aboutMe.trim()) return true;
    const text = aboutMe.trim();
    const isPersian = /[\u0600-\u06FF]/.test(text);

    await jobVisionApiService.updateAboutMe(
      isPersian ? text : (liveCv?.aboutMeFa || text),
      !isPersian ? text : (liveCv?.aboutMeEn || text)
    );
    return true;
  }

  /**
   * Syncs new technical skills to JobVision
   * @param {string[]} skills 
   * @param {object} liveCv 
   * @returns {Promise<boolean>}
   */
  async syncSkills(skills, liveCv) {
    if (!skills || !skills.length) return true;
    const existing = (liveCv?.software?.listOfSoftwareSkills || []).map(s => (s.titleEn || s.titleFa || '').toLowerCase());

    for (const skill of skills) {
      if (existing.includes(skill.toLowerCase())) continue;
      try {
        await jobVisionApiService.addSkill(skill, 125);
      } catch (e) {
        console.warn(`[SyncService] Failed adding skill ${skill}:`, e);
      }
    }
    return true;
  }

  /**
   * Syncs work experiences to JobVision
   * @param {Array<object>} experiences 
   * @param {object} liveCv 
   * @returns {Promise<boolean>}
   */
  async syncExperiences(experiences, liveCv) {
    if (!experiences || !experiences.length) return true;
    const existing = liveCv?.workExprience?.listOfWorkExpriences || [];

    for (const exp of experiences) {
      const exists = existing.some(ex =>
        (ex.companyFa && ex.companyFa.toLowerCase().includes((exp.company || '').toLowerCase())) ||
        (ex.roleTitleFa && ex.roleTitleFa.toLowerCase().includes((exp.roleTitle || '').toLowerCase()))
      );
      if (exists) continue;

      let sYear = parseInt(exp.startYear) || 1400;
      let sYearFa = sYear > 1900 ? sYear - 621 : sYear;
      let sYearEn = sYear < 1900 ? sYear + 621 : sYear;

      await jobVisionApiService.saveWorkExperience({
        id: 0,
        companyFa: exp.company || 'شرکت',
        companyEn: exp.company || 'Company',
        roleTitleFa: exp.roleTitle || 'عنوان شغلی',
        roleTitleEn: exp.roleTitle || 'Role Title',
        startYear: sYearFa,
        startMonth: 1,
        finishYear: exp.isCurrent ? null : sYearFa + 2,
        finishMonth: exp.isCurrent ? null : 1,
        startYearEn: sYearEn,
        startMonthEn: 1,
        finishYearEn: exp.isCurrent ? null : sYearEn + 2,
        finishMonthEn: exp.isCurrent ? null : 1,
        seniorityId: 172,
        industryId: 50,
        jobCategoryId: 30,
        isMyCurrentJob: !!exp.isCurrent,
        achievementsDescFa: exp.desc || null,
        achievementsDescEn: exp.desc || null,
        cityId: 320,
        countryId: 1
      });
    }
    return true;
  }

  /**
   * Syncs education credentials to JobVision
   * @param {Array<object>} educations 
   * @param {object} liveCv 
   * @returns {Promise<boolean>}
   */
  async syncEducations(educations, liveCv) {
    if (!educations || !educations.length) return true;
    const existing = liveCv?.education?.listOfEducations || [];

    for (const edu of educations) {
      const exists = existing.some(ex =>
        ex.titleFa && ex.titleFa.toLowerCase().includes((edu.institution || '').toLowerCase())
      );
      if (exists) continue;

      let sYear = parseInt(edu.startYear) || 1396;
      let sYearFa = sYear > 1900 ? sYear - 621 : sYear;

      await jobVisionApiService.saveEducation({
        id: 0,
        academicFieldId: 1394,
        degreeLevel: 2,
        startYear: sYearFa,
        finishYear: sYearFa + 4,
        isRemaining: false,
        universityFa: edu.institution || 'دانشگاه',
        universityEn: edu.institution || 'University'
      });
    }
    return true;
  }

  /**
   * Executes full sequential profile synchronization
   * @param {object} parsedCv 
   * @param {object} liveCv 
   * @param {function(stepName: string, progressPercent: number)} [onProgress] 
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async syncAll(parsedCv, liveCv, onProgress) {
    try {
      if (onProgress) onProgress('about', 25);
      await this.syncAbout(parsedCv.aboutMe, liveCv);

      if (onProgress) onProgress('skills', 50);
      await this.syncSkills(parsedCv.skills, liveCv);

      if (onProgress) onProgress('experiences', 75);
      await this.syncExperiences(parsedCv.experiences, liveCv);

      if (onProgress) onProgress('educations', 90);
      await this.syncEducations(parsedCv.educations, liveCv);

      // Refresh live tab & broadcast toast
      await jobVisionApiService.reloadCandidateTabs();
      const successMsg = window.i18n ? window.i18n.t('toast.syncSuccess') : 'رزومه با موفقیت در جاب‌ویژن همگام‌سازی شد.';
      await jobVisionApiService.sendToastToActiveTabs(successMsg, 'success');

      if (onProgress) onProgress('complete', 100);
      return { success: true };
    } catch (err) {
      console.error('[SyncService] Sync failed:', err);
      return { success: false, error: err.message };
    }
  }
}

export const syncService = new SyncService();
