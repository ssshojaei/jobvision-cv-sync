/**
 * JobVision CV Sync Pro — Gemini AI & Heuristic Resume Extraction Engine
 */

import { API_CONFIG } from '../constants/action-types.js';

export class GeminiService {
  constructor() {
    this.apiKey = '';
    this.model = API_CONFIG.DEFAULT_GEMINI_MODEL;
    this.apiVersion = API_CONFIG.DEFAULT_API_VERSION;
    this.authMode = 'param';
  }

  setApiKey(key) {
    this.apiKey = (key || '').trim();
  }

  setModel(model) {
    this.model = model || API_CONFIG.DEFAULT_GEMINI_MODEL;
  }

  setApiVersion(version) {
    this.apiVersion = version || API_CONFIG.DEFAULT_API_VERSION;
  }

  setAuthMode(mode) {
    this.authMode = mode || 'param';
  }

  getRequestConfig(version, model, key, authMode = 'param') {
    const cleanKey = (key || '').trim();
    if (authMode === 'bearer' || cleanKey.startsWith('ya29.')) {
      return {
        url: `${API_CONFIG.GEMINI_BASE_URL}/${version}/models/${model}:generateContent`,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${cleanKey}`
        }
      };
    }
    return {
      url: `${API_CONFIG.GEMINI_BASE_URL}/${version}/models/${model}:generateContent?key=${encodeURIComponent(cleanKey)}`,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cleanKey
      }
    };
  }

  /**
   * Validates Gemini API Key via model discovery and fallback probing
   * @param {string} key 
   * @returns {Promise<{isValid: boolean, model?: string, version?: string, authMode?: string, error?: string}>}
   */
  async validateApiKey(key) {
    const cleanKey = (key || '').trim();
    if (!cleanKey) return { isValid: false, error: 'کلید وارد نشده است.' };

    let lastError = '';

    // 1. Dynamic Model Discovery via GET /v1beta/models
    const discoveryAttempts = [
      { url: `${API_CONFIG.GEMINI_BASE_URL}/v1beta/models?key=${encodeURIComponent(cleanKey)}`, headers: { 'x-goog-api-key': cleanKey }, mode: 'param' },
      { url: `${API_CONFIG.GEMINI_BASE_URL}/v1beta/models`, headers: { 'Authorization': `Bearer ${cleanKey}` }, mode: 'bearer' }
    ];

    for (const disc of discoveryAttempts) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const res = await fetch(disc.url, {
          method: 'GET',
          signal: controller.signal,
          headers: disc.headers
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json().catch(() => null);
          const modelsList = data?.models || [];
          const contentModels = modelsList.filter(m => (m.supportedGenerationMethods || []).includes('generateContent'));
          
          let chosenModel = 'gemini-1.5-flash';
          const modelNames = contentModels.map(m => (m.name || '').replace('models/', ''));
          
          if (modelNames.includes('gemini-2.0-flash')) chosenModel = 'gemini-2.0-flash';
          else if (modelNames.includes('gemini-1.5-flash')) chosenModel = 'gemini-1.5-flash';
          else if (modelNames.includes('gemini-1.5-pro')) chosenModel = 'gemini-1.5-pro';
          else if (modelNames.length > 0) chosenModel = modelNames[0];

          this.model = chosenModel;
          this.apiVersion = 'v1beta';
          this.authMode = disc.mode;
          this.apiKey = cleanKey;

          return { isValid: true, model: chosenModel, version: 'v1beta', authMode: disc.mode };
        } else {
          const errorData = await res.json().catch(() => null);
          const errMsg = errorData?.error?.message || '';
          if (res.status === 403 || errMsg.toLowerCase().includes('location') || errMsg.toLowerCase().includes('country')) {
            return { isValid: false, error: 'تحریم آی‌پی توسط گوگل (User Location Not Supported): لطفاً فیلترشکن / VPN خود را فعال کنید یا با دکمه زیر بدون هوش مصنوعی ادامه دهید.' };
          } else if (res.status === 400 && (errMsg.includes('API key not valid') || errMsg.includes('API_KEY_INVALID'))) {
            lastError = 'کلید API نامعتبر است. توجه: کلید Google AI Studio را بررسی نمایید.';
          } else if (errMsg) {
            lastError = `خطای گوگل (${res.status}): ${errMsg}`;
          }
        }
      } catch (e) {
        lastError = 'عدم دسترسی به سرورهای گوگل (قطع ارتباط یا مسدودی شبکه). لطفاً وضعیت VPN را بررسی کنید.';
      }
    }

    // 2. Direct Fallback Generation Probing
    const testEndpoints = [
      { version: 'v1beta', model: 'gemini-1.5-flash', mode: 'param' },
      { version: 'v1beta', model: 'gemini-2.0-flash', mode: 'param' },
      { version: 'v1', model: 'gemini-1.5-flash', mode: 'param' },
      { version: 'v1beta', model: 'gemini-1.5-pro', mode: 'param' },
      { version: 'v1beta', model: 'gemini-1.5-flash', mode: 'bearer' }
    ];

    for (const ep of testEndpoints) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const reqConfig = this.getRequestConfig(ep.version, ep.model, cleanKey, ep.mode);
        const res = await fetch(reqConfig.url, {
          method: 'POST',
          signal: controller.signal,
          headers: reqConfig.headers,
          body: JSON.stringify({ contents: [{ parts: [{ text: 'Hello' }] }] })
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          this.model = ep.model;
          this.apiVersion = ep.version;
          this.authMode = ep.mode;
          this.apiKey = cleanKey;

          return { isValid: true, model: ep.model, version: ep.version, authMode: ep.mode };
        } else {
          const errorData = await res.json().catch(() => null);
          const errMsg = errorData?.error?.message || '';
          if (res.status === 403 || errMsg.toLowerCase().includes('location') || errMsg.toLowerCase().includes('country')) {
            return { isValid: false, error: 'تحریم آی‌پی توسط گوگل (User Location Not Supported): لطفاً فیلترشکن / VPN خود را فعال کنید یا با دکمه زیر بدون هوش مصنوعی ادامه دهید.' };
          } else if (res.status === 400 && (errMsg.includes('API key not valid') || errMsg.includes('API_KEY_INVALID'))) {
            lastError = 'کلید API نامعتبر است. توجه: کلید معتبر Google AI Studio را وارد کنید.';
            break;
          } else if (res.status !== 404 && errMsg) {
            lastError = `خطای گوگل (${res.status}): ${errMsg}`;
          }
        }
      } catch (e) {
        lastError = 'خطای اتصال به سرورهای هوش مصنوعی گوگل.';
      }
    }

    return { isValid: false, error: lastError || 'کلید نامعتبر است یا ارتباط با گوگل برقرار نشد.' };
  }

  /**
   * Processes full resume text using Gemini AI with fallback to heuristic parser
   * @param {string} fullText 
   * @returns {Promise<object>}
   */
  async extractResumeData(fullText) {
    if (this.apiKey) {
      const prompt = `You are a high-precision CV/Resume extraction system.
Analyze the provided resume text and output valid JSON ONLY, strictly following these extraction rules:

EXTRACTION RULES:
1. "fullName": Candidate full legal/professional name ONLY (e.g. "Saleh Shojaei" or "صالح شجاعی"). Do NOT append job titles, headlines, or contact info.
2. "jobTitle": Candidate primary job title (e.g. "Full-Stack Developer", "Mobile & Web Product Engineer").

3. "aboutMe": 2-4 sentence professional summary / profile overview.

4. "experiences" (WORK EXPERIENCE / EMPLOYMENT HISTORY ONLY):
   - ONLY include actual jobs / roles at companies, startups, or formal products where the candidate worked.
   - DO NOT extract items from "DOMAIN KNOWLEDGE", "TECHNICAL SKILLS", "AREAS OF EXPERTISE", "KEY PROJECTS", or "TEACHING/COURSES" as work experiences!
   - "company": The actual company or product name ONLY (e.g. "RoostKit", "Menteeno", "Snapp").
     * CRITICAL: NEVER use a bullet sentence (e.g. "Set up a WooCommerce storefront...", "Established unit and end-to-end test coverage...") as a company name!
     * Strip ecosystem notes in parentheses (e.g. if the CV says "RoostKit (Independent Product @ Ecosystem)", the company is "RoostKit").
   - "roleTitle": Clean job title ONLY (e.g. "Founder & Full-Stack Developer", "Mobile & Web Product Engineer"). Strip location tags (e.g. "Mazandaran, On-site", "Tehran", "Remote") and employment types.
   - "startYear" / "finishYear": 4-digit year numbers. If current role, set "isCurrent": true and "finishYear": null.
   - "desc": All bullet points and responsibilities for that role cleanly formatted with bullet points.

5. "educations" (ACADEMIC DEGREES ONLY):
   - "degree": Degree level ONLY: "Bachelor" / "کارشناسی", "Master" / "کارشناسی ارشد", "Ph.D" / "دکتری", "Associate" / "کاردانی", or "Diploma" / "دیپلم".
     * CRITICAL: NEVER put course descriptions, job sentences, or text like "hands-on at Menteeno and as a course designer at Quera" into degree or field!
   - "field": Field of study / major (e.g. "مهندسی کامپیوتر" / "Computer Engineering", "نرم‌افزار" / "Software Engineering").
   - "institution": University or College name (e.g. "دانشگاه مازندران", "University of Mazandaran", "دانشگاه تهران", "Sharif University of Technology").
   - "startYear" / "finishYear": 4-digit year numbers.

6. "skills": Array of distinct technical skills, frameworks, and programming languages (e.g. ["React", "TypeScript", "Node.js", "Docker", "Redux", "Zustand", "Expo", "React Native", "Jest", "Vitest", "Playwright", "WHMCS", "WooCommerce", "WordPress"]).

Output valid JSON only with NO markdown fences, matching this structure:
{
  "fullName": "Full Name",
  "jobTitle": "Job Title",
  "aboutMe": "Professional summary paragraph...",
  "experiences": [
    {
      "roleTitle": "Founder & Full-Stack Developer",
      "company": "RoostKit",
      "startYear": 2025,
      "finishYear": null,
      "isCurrent": true,
      "desc": "• Founded RoostKit..."
    }
  ],
  "educations": [
    {
      "degree": "کارشناسی",
      "field": "مهندسی کامپیوتر",
      "institution": "دانشگاه مازندران",
      "startYear": 2017,
      "finishYear": 2021
    }
  ],
  "skills": ["React", "TypeScript", "Node.js"]
}

Resume Text:
${fullText}`;

      const endpointsToTry = [
        { version: this.apiVersion || 'v1beta', model: this.model || 'gemini-1.5-flash', mode: this.authMode || 'param' },
        { version: 'v1beta', model: 'gemini-2.0-flash', mode: this.authMode || 'param' },
        { version: 'v1beta', model: 'gemini-1.5-flash', mode: this.authMode || 'param' },
        { version: 'v1', model: 'gemini-1.5-flash', mode: this.authMode || 'param' },
        { version: 'v1beta', model: 'gemini-1.5-pro', mode: this.authMode || 'param' },
        { version: 'v1', model: 'gemini-1.5-pro', mode: this.authMode || 'param' },
        { version: 'v1beta', model: 'gemini-1.5-flash', mode: 'bearer' }
      ];

      for (const ep of endpointsToTry) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 15000);
          const reqConfig = this.getRequestConfig(ep.version, ep.model, this.apiKey, ep.mode);
          const res = await fetch(reqConfig.url, {
            method: 'POST',
            signal: controller.signal,
            headers: reqConfig.headers,
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' }
            })
          });
          clearTimeout(timeoutId);

          if (res.ok) {
            const json = await res.json();
            const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              const cleanText = text.replace(/```json\s*|```/g, '').trim();
              const data = JSON.parse(cleanText);
              if (data && (data.fullName || data.jobTitle || (data.experiences && data.experiences.length))) {
                return this.sanitizeExtractedData(data);
              }
            }
          }
        } catch (e) {
          console.warn(`[GeminiService] attempt with ${ep.version}/${ep.model} failed:`, e);
        }
      }
    }

    // Heuristic fallback
    return this.parseHeuristic(fullText);
  }

  /**
   * Sanitizes extracted AI JSON data
   */
  sanitizeExtractedData(data) {
    const validExperiences = Array.isArray(data.experiences) ? data.experiences
      .filter(e => e && (e.roleTitle || e.company))
      .map(e => {
        let roleTitle = (e.roleTitle || 'Software Engineer').trim();
        roleTitle = roleTitle.replace(/(?:[·•|–—-]\s*)?(?:Mazandaran|Tehran|Isfahan|Shiraz|Tabriz|Paris|London|Iran|Remote|On-site|On site|Hybrid|تهران|مازندران|ایران|حضوری|دورکاری)(?:,\s*[\w\s-]+)?$/i, '').trim();

        let company = (e.company || 'Tech Company').trim();
        company = company.replace(/\s*\([^)]*@?[^)]*\)/g, '').trim();
        if (company.length > 50 || /^(?:set\s*up|established|built|developed|created|implemented|led|automated|پیاده‌سازی|طراحی)/i.test(company)) {
          company = 'Tech Company';
        }

        return {
          company: company.substring(0, 60),
          roleTitle: roleTitle.substring(0, 60),
          startYear: parseInt(e.startYear) || 2022,
          finishYear: e.isCurrent ? null : (parseInt(e.finishYear) || null),
          isCurrent: !!e.isCurrent,
          desc: (e.desc || '').trim().substring(0, 700)
        };
      }) : [];

    const validEducations = Array.isArray(data.educations) ? data.educations
      .filter(edu => edu && (edu.degree || edu.field || edu.institution))
      .map(edu => {
        let degree = (edu.degree || 'کارشناسی').trim();
        if (degree.length > 35 || /hands-on|course|mentor|designer|experience|worked/i.test(degree)) {
          degree = 'کارشناسی';
        }

        let field = (edu.field || 'مهندسی کامپیوتر').trim();
        if (field.length > 50 || /hands-on|course|mentor|designer/i.test(field)) {
          field = 'مهندسی کامپیوتر';
        }

        let institution = (edu.institution || '').trim();
        if (institution.length > 60 || /hands-on|course|mentor/i.test(institution)) {
          institution = 'دانشگاه';
        }

        const sYr = parseInt(edu.startYear) || 2017;
        const fYr = parseInt(edu.finishYear) || (sYr + 4);

        return {
          degree: degree.substring(0, 40),
          field: field.substring(0, 60),
          institution: institution || 'دانشگاه',
          startYear: sYr,
          finishYear: fYr
        };
      }) : [];

    const validSkills = Array.isArray(data.skills) ? data.skills
      .map(s => String(s).trim())
      .filter(s => s.length > 0 && s.length < 35 && !/^(?:experience|skills|knowledge|developer)$/i.test(s)) : [];

    return {
      fullName: (data.fullName || '').trim().substring(0, 40),
      jobTitle: (data.jobTitle || '').trim().substring(0, 50),
      aboutMe: (data.aboutMe || '').trim().substring(0, 500),
      experiences: validExperiences,
      educations: validEducations,
      skills: validSkills
    };
  }

  /**
   * Robust Rule-Based & Regex Heuristic Parser
   * @param {string} text 
   * @returns {object}
   */
  parseHeuristic(text) {
    const normalized = (text || '').replace(/\r\n/g, '\n');
    const allLines = normalized.split('\n').map(l => l.trim()).filter(Boolean);

    const sections = {
      header: [],
      summary: [],
      domain_knowledge: [],
      skills: [],
      experience: [],
      projects: [],
      education: [],
      certificates: [],
      languages: []
    };

    const SECTION_HEADERS = [
      { type: 'summary', regex: /^(?:SUMMARY|PROFESSIONAL\s+SUMMARY|ABOUT\s+ME|PROFILE|BIOGRAPHY|خلاصه|درباره\s*من|پروفایل)\b/i },
      { type: 'domain_knowledge', regex: /^(?:DOMAIN\s+KNOWLEDGE|AREAS\s+OF\s+EXPERTISE|TECHNICAL\s+DOMAIN\s+KNOWLEDGE|CORE\s+COMPETENCIES|دانش\s+تخصصی|زمینه‌های\s+تخصصی)\b/i },
      { type: 'skills', regex: /^(?:TECHNICAL\s+SKILLS|SKILLS|TECHNOLOGIES|TOOLS\s*(?:&|\+)?\s*TECHNOLOGIES|مهارت‌های\s+فنی|مهارت‌ها|تخصص‌ها)\b/i },
      { type: 'experience', regex: /^(?:WORK\s+EXPERIENCE|PROFESSIONAL\s+EXPERIENCE|EXPERIENCE|EMPLOYMENT\s+HISTORY|CAREER\s+HISTORY|سوابق\s+شغلی|سوابق\s+کاری|تجربیات\s+شغلی|تجربیات\s+کاری)\b/i },
      { type: 'projects', regex: /^(?:PROJECTS|KEY\s+PROJECTS|PERSONAL\s+PROJECTS|FEATURED\s+PROJECTS|SIDE\s+PROJECTS|پروژه‌ها|پروژه‌های\s+برجسته|پروژه‌های\s+کاری)\b/i },
      { type: 'education', regex: /^(?:EDUCATION|ACADEMIC\s+BACKGROUND|ACADEMIC\s+HISTORY|QUALIFICATIONS|تحصیلات|سوابق\s+تحصیلی|سوابق\s+آموزشی)\b/i },
      { type: 'certificates', regex: /^(?:TEACHING(?:\s*(?:&|\+)\s*MENTORING)?|MENTORING|CERTIFICATES|CERTIFICATIONS|COURSES|HONORS|PUBLICATIONS|AWARDS|تدریس|دوره‌ها|گواهینامه‌ها|افتخارات)\b/i },
      { type: 'languages', regex: /^(?:LANGUAGES|زبان‌ها|مهارت‌های\s+زبانی)\b/i }
    ];

    let currentSection = 'header';

    for (const line of allLines) {
      const matchedHeader = SECTION_HEADERS.find(h => h.regex.test(line));
      if (matchedHeader) {
        currentSection = matchedHeader.type;
        continue;
      }
      sections[currentSection].push(line);
    }

    let fullName = '';
    let jobTitle = '';

    const headerText = sections.header.slice(0, 6).join(' ');
    const emailMatch = normalized.match(/([a-zA-Z0-9._%+-]+)@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);

    const titleKeywords = /(?:Full\s*-\s*Stack\s*(?:Developer|Engineer)?|Front\s*-\s*End\s*(?:Developer|Engineer)?|Back\s*-\s*End\s*(?:Developer|Engineer)?|Software\s*(?:Engineer|Developer)|Mobile\s*(?:&|\+)?\s*Web\s*(?:Product\s*)?(?:Engineer|Developer)|Mobile\s*(?:Developer|Engineer)|DevOps\s*Engineer|Product\s*Manager|UI\/UX\s*Designer|مهندس نرم‌افزار|برنامه‌نویس(?:\s*ارشد)?|توسعه‌دهنده(?:\s*ارشد)?(?:\s*فرانت‌اند|\s*بک‌اند|\s*وب)?)/i;
    const titleMatch = headerText.match(titleKeywords);

    if (titleMatch) {
      jobTitle = titleMatch[0].trim();
      const beforePart = headerText.substring(0, titleMatch.index).replace(/[-—–|•]/g, '').trim();
      if (beforePart.length >= 3 && beforePart.length <= 40 && !/^\d+$/.test(beforePart)) {
        fullName = beforePart;
      }
    }

    if (!fullName && sections.header.length > 0) {
      const candidate = sections.header[0].replace(/[-—–|•].*$/, '').trim();
      if (candidate.length >= 3 && candidate.length <= 35 && !/(?:resume|cv|summary|experience|سوابق|رزومه|contact)/i.test(candidate)) {
        fullName = candidate;
      }
    }

    if (!fullName && emailMatch) {
      const userPart = emailMatch[1].replace(/[0-9._]/g, ' ').trim();
      if (userPart.length >= 3) {
        fullName = userPart.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      }
    }

    if (!fullName) fullName = 'کاربر جاب‌ویژن';
    if (!jobTitle) jobTitle = (sections.header[1] && sections.header[1].length < 50) ? sections.header[1] : 'Software Engineer';

    let aboutMe = '';
    if (sections.summary.length > 0) {
      aboutMe = sections.summary.join(' ').substring(0, 450);
    } else {
      for (const l of sections.header.slice(2)) {
        if (l.length > 50 && !l.includes('@') && !/\d{4}/.test(l)) {
          aboutMe = l.substring(0, 450);
          break;
        }
      }
    }

    const expSectionText = sections.experience.join('\n');
    const dateRegex = /(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*)?(\d{4}|[۰-۹]{4})\s*(?:[–—\-]|to|تا|–)\s*(Present|Current|Now|اکنون|حال حاضر|(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*)?(\d{4}|[۰-۹]{4}))/gi;

    const dates = [];
    let d;
    while ((d = dateRegex.exec(expSectionText)) !== null) {
      const rawStart = d[1].replace(/[۰-۹]/g, c => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(c)]);
      const rawEnd = d[3] ? d[3].replace(/[۰-۹]/g, c => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(c)]) : null;
      const isCur = /present|current|now|اکنون|حال حاضر/i.test(d[2]);
      const startYr = parseInt(rawStart);
      const finishYr = isCur ? null : (rawEnd ? parseInt(rawEnd) : startYr + 1);

      dates.push({
        start: d.index,
        end: d.index + d[0].length,
        startYear: isNaN(startYr) ? 2022 : startYr,
        finishYear: isNaN(finishYr) ? null : finishYr,
        isCurrent: isCur
      });
    }

    const experiences = [];
    let currentCompany = '';

    for (let i = 0; i < dates.length; i++) {
      const cur = dates[i];
      const prev = i > 0 ? dates[i - 1] : null;
      const next = i + 1 < dates.length ? dates[i + 1] : null;

      let chunkBefore = !prev ? expSectionText.substring(0, cur.start) : expSectionText.substring(prev.end, cur.start);
      const linesBefore = chunkBefore.split('\n').map(l => l.trim()).filter(Boolean);
      let rawHeader = linesBefore.length > 0 ? linesBefore[linesBefore.length - 1] : '';

      for (let k = linesBefore.length - 1; k >= 0; k--) {
        const candidateLine = linesBefore[k];
        const isActionBullet = /^[•·*—–\-\s]*(?:set\s*up|established|built|developed|created|implemented|led|automated|founded|provided|maintained|migrated|refactored|پیاده‌سازی|طراحی|ایجاد|توسعه)/i.test(candidateLine);
        if (!isActionBullet && candidateLine.length < 80) {
          rawHeader = candidateLine;
          break;
        }
      }

      let chunkAfter = !next ? expSectionText.substring(cur.end) : expSectionText.substring(cur.end, next.start);
      let linesAfter = chunkAfter.split('\n').map(l => l.trim()).filter(Boolean);

      if (next && linesAfter.length > 0) {
        let nextHeaderIdx = -1;
        for (let j = linesAfter.length - 1; j >= 0; j--) {
          const candidateNextHeader = linesAfter[j];
          const isBullet = /^[•·*—–\-\s]*(?:set\s*up|established|built|developed|created|implemented|led|automated|founded|provided|maintained|migrated|refactored|team|responsibilities|achievements|پیاده‌سازی|طراحی|ایجاد|توسعه)/i.test(candidateNextHeader);
          if (!isBullet && candidateNextHeader.length < 80) {
            nextHeaderIdx = j;
            break;
          }
        }
        if (nextHeaderIdx !== -1) {
          linesAfter = linesAfter.slice(0, nextHeaderIdx);
        }
      }

      const descBullets = linesAfter.filter(l => !dateRegex.test(l));
      const cleanDesc = descBullets.map(b => b.startsWith('•') ? b : `• ${b}`).join('\n');

      let cleanHeader = rawHeader
        .replace(/^[•·*—–\-\s]+/, '')
        .replace(/(?:[·•|–—-]\s*)?(?:Mazandaran|Tehran|Isfahan|Shiraz|Tabriz|Paris|London|Iran|Remote|On-site|On site|Hybrid|تهران|مازندران|ایران|حضوری|دورکاری)(?:,\s*[\w\s-]+)?$/i, '')
        .replace(/\s+/g, ' ')
        .trim();

      let company = '';
      let roleTitle = '';

      cleanHeader = cleanHeader.replace(/\s*\([^)]*@?[^)]*\)/g, ' ').trim();

      if (cleanHeader.includes(' @ ')) {
        const parts = cleanHeader.split(/\s*@\s*/);
        roleTitle = parts[0].trim();
        company = parts[1].trim();
      } else if (cleanHeader.includes(' — ') || cleanHeader.includes(' – ')) {
        const parts = cleanHeader.split(/\s*[—–]\s*/);
        company = parts[0].trim();
        roleTitle = parts.slice(1).join(' - ').trim();
      } else if (cleanHeader.includes(' - ') && !/full\s*-\s*stack|front\s*-\s*end|back\s*-\s*end/i.test(cleanHeader)) {
        const parts = cleanHeader.split(/\s+-\s+/);
        company = parts[0].trim();
        roleTitle = parts.slice(1).join(' - ').trim();
      } else {
        roleTitle = cleanHeader;
        const foundComp = cleanDesc.match(/(?:founded|co-founded|joined|at)\s+([A-Z][A-Za-z0-9_-]+)/i);
        if (foundComp) {
          company = foundComp[1];
        }
      }

      roleTitle = roleTitle.replace(/(?:[·•|–—-]\s*)?(?:Mazandaran|Tehran|Iran|Remote|On-site|On site|Hybrid|مازندران|تهران|ایران)(?:,\s*[\w\s-]+)?$/i, '').trim();
      company = company.replace(/(?:[·•|–—-]\s*)?(?:Mazandaran|Tehran|Iran|Remote|On-site|On site|Hybrid|مازندران|تهران|ایران)(?:,\s*[\w\s-]+)?$/i, '').trim();

      if (/^(?:set\s*up|established|built|developed|created|implemented|led|automated)/i.test(company) || company.length > 45) {
        company = currentCompany || 'Tech Company';
      }

      if (company && company.length >= 2 && company !== 'Tech Company') {
        currentCompany = company;
      }

      if (roleTitle.length > 1) {
        experiences.push({
          company: company || currentCompany || 'Tech Company',
          roleTitle: roleTitle || 'Software Engineer',
          startYear: cur.startYear,
          finishYear: cur.finishYear,
          isCurrent: cur.isCurrent,
          desc: cleanDesc.substring(0, 700)
        });
      }
    }

    if (experiences.length === 0) {
      experiences.push({
        company: 'Tech Company',
        roleTitle: (jobTitle && jobTitle.length < 50) ? jobTitle : 'Software Engineer',
        startYear: 2022,
        finishYear: 2024,
        isCurrent: true,
        desc: '• توسعه و پیاده‌سازی سامانه‌های نرم‌افزاری مقیاس‌پذیر.'
      });
    }

    const techKeywords = [
      'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue', 'Angular', 'Node.js', 'NestJS', 'Express',
      'PHP', 'Laravel', 'Python', 'Django', 'Docker', 'Git', 'SQL', 'PostgreSQL', 'MySQL', 'MongoDB',
      'Redis', 'HTML', 'CSS', 'Tailwind', 'REST', 'GraphQL', 'CI/CD', 'AWS', 'Linux', 'React Native',
      'Expo', 'Redux', 'Zustand', 'WHMCS', 'WooCommerce', 'WordPress', 'Jest', 'Vitest', 'Playwright'
    ];
    const foundSkills = techKeywords.filter(k => new RegExp(`\\b${k.replace('.', '\\.')}\\b`, 'i').test(normalized));

    const educations = [];
    const eduSectionText = sections.education.join('\n');

    let eduDegree = 'کارشناسی';
    let eduField = 'مهندسی کامپیوتر';
    let eduInstitution = '';
    let eduStartYr = 2017;
    let eduFinYr = 2021;

    if (sections.education.length > 0) {
      if (/master|m\.sc|ms|ارشد|فوق\s*لیسانس/i.test(eduSectionText)) {
        eduDegree = 'کارشناسی ارشد';
      } else if (/phd|ph\.d|doctorate|دکتری|دکترا/i.test(eduSectionText)) {
        eduDegree = 'دکتری';
      } else if (/associate|کاردانی|فوق\s*دیپلم/i.test(eduSectionText)) {
        eduDegree = 'کاردانی';
      } else if (/bachelor|b\.sc|bs|b\.eng|کارشناسی|لیسانس/i.test(eduSectionText)) {
        eduDegree = 'کارشناسی';
      }

      if (/software\s*engineering|مهندسی\s*نرم‌افزار/i.test(eduSectionText)) {
        eduField = 'مهندسی نرم‌افزار';
      } else if (/computer\s*engineering|مهندسی\s*کامپیوتر|کامپیوتر/i.test(eduSectionText)) {
        eduField = 'مهندسی کامپیوتر';
      } else if (/computer\s*science|علوم\s*کامپیوتر/i.test(eduSectionText)) {
        eduField = 'علوم کامپیوتر';
      } else if (/information\s*technology|\bIT\b|فناوری\s*اطلاعات/i.test(eduSectionText)) {
        eduField = 'فناوری اطلاعات';
      }

      const univLines = sections.education.filter(l => /university|college|دانشگاه|موسسه|institute/i.test(l));
      if (univLines.length > 0) {
        eduInstitution = univLines[0].replace(/^[•·*—–\-\s]+/, '').replace(/(\d{4}|[۰-۹]{4}).*$/, '').trim();
      } else {
        const docUniv = normalized.match(/(?:دانشگاه\s+[\u0600-\u06FF\s]+|University\s+of\s+[A-Za-z]+|[A-Za-z]+\s+University)/i);
        if (docUniv) {
          eduInstitution = docUniv[0].trim();
        }
      }

      const eduYrMatch = eduSectionText.match(/(\d{4}|[۰-۹]{4})\s*(?:[–—\-]|to|تا)\s*(\d{4}|[۰-۹]{4})/);
      if (eduYrMatch) {
        eduStartYr = parseInt(eduYrMatch[1].replace(/[۰-۹]/g, c => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(c)]));
        eduFinYr = parseInt(eduYrMatch[2].replace(/[۰-۹]/g, c => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(c)]));
      }
    }

    educations.push({
      degree: eduDegree,
      field: eduField,
      institution: eduInstitution || 'دانشگاه',
      startYear: eduStartYr || 2017,
      finishYear: eduFinYr || 2021
    });

    return {
      fullName: fullName.substring(0, 40),
      jobTitle: jobTitle.substring(0, 50),
      aboutMe: aboutMe || 'توسعه‌دهنده نرم‌افزار با سابقه پیاده‌سازی پروژه‌های مقیاس‌پذیر و مدرن.',
      experiences,
      educations,
      skills: foundSkills.length ? foundSkills : ['React', 'TypeScript', 'JavaScript', 'Node.js', 'Git']
    };
  }
}

export const geminiService = new GeminiService();
