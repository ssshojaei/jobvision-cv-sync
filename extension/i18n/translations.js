/**
 * JobVision Sync Pro - i18n Translations Dictionary (Revision v4)
 * 5 Explicit Onboarding Steps:
 * Step 1: Log in & Connect JobVision
 * Step 2: Connect Gemini API
 * Step 3: Upload Resume
 * Step 4: Final Review & Confirmation
 * Step 5: Finish & Star on GitHub
 */

const translations = {
  fa: {
    app: {
      title: "همگام‌ساز جاب‌ویژن",
      statusIdle: "آماده",
      statusSynced: "همگام شد ✓",
      statusSyncing: "در حال همگام‌سازی…",
      statusNeedsReview: "{count} مورد نیاز به بازبینی ⚠",
      statusDisconnected: "عدم اتصال",
      statusChecking: "در حال بررسی…",
      syncedAgo: "{time} پیش همگام شد",
      syncedJustNow: "هم‌اکنون همگام شد",
      githubStar: "⭐ ثبت استار در گیت‌هاب",
      openProfile: "مشاهده پروفایل جاب‌ویژن ↗"
    },
    nav: {
      ledger: "دفتر فیلدها",
      diff: "مقایسه فیلدها",
      wizard: "راه‌اندازی مجدد",
      account: "حساب و اتصال",
      ai: "موتور هوش مصنوعی",
      about: "درباره"
    },
    wizard: {
      step1: "۱. ورود و اتصال",
      step2: "۲. هوش مصنوعی",
      step3: "۳. آپلود رزومه",
      step4: "۴. بازبینی نهایی",
      step5: "۵. پایان",

      // Step 1: JobVision Account
      step1Title: "ورود و اتصال به جاب‌ویژن",
      step1Desc: "برای انتقال داده‌ها، حساب کاربری جاب‌ویژن شما شناسایی می‌شود.",
      step1Ask: "با این حساب ادامه می‌دهید؟",
      step1Confirm: "تایید و ادامه ←",
      step1Switch: "حساب دیگر / ورود مجدد",
      step1NotLogged: "نشست فعالی یافت نشد. لطفاً ابتدا در سایت جاب‌ویژن وارد شوید.",
      step1OpenLogin: "ورود به جاب‌ویژن ↗",
      step1Recheck: "بررسی مجدد تب جاب‌ویژن",

      // Step 2: Gemini API Key
      step2Title: "اتصال به Gemini API",
      step2Desc: "برای تحلیل دقیق و هوشمند ساختار رزومه، کلید رایگان Google Gemini را وارد کنید.",
      step2KeyLabel: "کلید API (Gemini API Key)",
      step2KeyPlaceholder: "AIzaSy...",
      step2GetKey: "دریافت کلید از Google AI Studio ↗",
      step2Trust: "کلید شما صرفاً در مرورگر شما (chrome.storage.local) ذخیره شده و مستقیماً برای فراخوانی Gemini استفاده می‌شود.",
      step2TestAndNext: "تست و ادامه ←",
      step2KeyInvalid: "کلید نامعتبر است یا ارتباط برقرار نشد.",
      step2KeyValid: "کلید معتبر است ✓",

      // Step 3: Upload Resume
      step3Title: "آپلود فایل رزومه",
      step3Desc: "فایل PDF رزومه خود را اضافه کنید تا فیلدهای آن استخراج شوند.",
      step3Drop: "فایل PDF رزومه را اینجا رها کنید یا کلیک نمایید",
      step3Browse: "انتخاب فایل PDF",
      step3NonPdfError: "این فایل خوانده نشد — رزومه را به‌صورت PDF متنی از Word یا رزومه‌ساز خودتان خروجی بگیرید.",
      step3Reading: "در حال خواندن و تحلیل رزومه…",
      loadingReadPdf: "در حال خواندن و استخراج ساختار فایل PDF…",
      loadingAi: "در حال تحلیل و درک هوشمند رزومه با هوش مصنوعی…",
      loadingFields: "در حال تفکیک و دسته‌بندی فیلدها و مهارت‌ها…",
      loadingStageBadge: "گام {current} از {total}",
      recheckingAuth: "در حال بررسی نشست…",
      validatingKey: "در حال اعتبارسنجی…",
      syncingWithJv: "در حال همگام‌سازی…",
      testingAi: "در حال تست…",

      // Step 4: Final Review & Confirmation
      step4Title: "تایید نهایی و بازبینی اطلاعات استخراج‌شده",
      step4Desc: "اطلاعات زیر استخراج شده است. هر فیلد قابل ویرایش است. با زدن تایید و همگام‌سازی، تغییرات در جاب‌ویژن ثبت می‌شوند.",
      step4ConfirmSync: "تایید و همگام‌سازی",
      step4Back: "بازگشت به آپلود",

      // Step 5: Finish
      step5Title: "پایان همگام‌سازی",
      step5Summary: "{skills} مهارت و {exps} سابقه شغلی با موفقیت همگام‌سازی شد.",
      step5StarAsk: "اگر این ابزار کار شما را تسهیل کرده، با ثبت یک ستاره در گیت‌هاب از پروژه حمایت کنید:",
      step5StartApp: "شروع استفاده از افزونه ←",
      step5StarBtn: "⭐ ثبت استار در گیت‌هاب"
    },
    ledger: {
      tagName: "نام",
      tagTitle: "عنوان",
      tagAbout: "درباره",
      tagSkills: "مهارت‌ها",
      tagExp: "سابقه",
      tagEdu: "تحصیلات",
      syncNow: "شروع همگام‌سازی",
      reviewAll: "بازبینی همه فیلدها",
      collapseAll: "بستن همه فیلدها",
      changePdf: "تغییر رزومه",
      addSkillPlaceholder: "مهارت فنی را وارد کنید…",
      addBtn: "افزودن",
      pdfBadge: "PDF",
      readyToSync: "آماده برای همگام‌سازی",
      skillsSummary: "{count} مهارت — {preview} و بیشتر ▾",
      expSummary: "{count} سابقه — {preview} ▾",
      eduSummary: "{count} مقطع — {preview} ▾",
      present: "اکنون"
    },
    diff: {
      title: "مقایسه فیلدها",
      subtitle: "نمایش تطبیق فیلدهای استخراج‌شده از رزومه با مقادیر فعلی جاب‌ویژن",
      colField: "فیلد",
      colPdf: "استخراج از رزومه PDF",
      colJv: "وضعیت فعلی جاب‌ویژن",
      colStatus: "وضعیت"
    },
    account: {
      title: "حساب و اتصال",
      subtitle: "تنظیمات نشست و توکن دسترسی وب‌سرویس جاب‌ویژن",
      tokenLabel: "توکن دسترسی (Bearer Token)",
      autoDetectBtn: "تشخیص خودکار از تب جاب‌ویژن",
      saveBtn: "ذخیره اتصال"
    },
    ai: {
      title: "موتور هوش مصنوعی",
      subtitle: "پیکربندی Google Gemini Flash برای درک ساختار رزومه",
      keyLabel: "کلید دسترسی Gemini API",
      modelLabel: "مدل هوش مصنوعی",
      testBtn: "تست اتصال هوش مصنوعی"
    },
    about: {
      title: "درباره پروژه",
      subtitle: "JobVision CV Sync Pro — ابزار رومیزی متن‌باز",
      desc: "ابزاری سبک، سریع و ایمن برای استخراج رزومه‌های فارسی و انگلیسی و همگام‌سازی فیلد به فیلد با پروفایل جاب‌ویژن."
    }
  },

  en: {
    app: {
      title: "JobVision Sync",
      statusIdle: "Idle",
      statusSynced: "Synced ✓",
      statusSyncing: "Syncing…",
      statusNeedsReview: "{count} need review ⚠",
      statusDisconnected: "Not connected",
      statusChecking: "Checking…",
      syncedAgo: "Synced {time} ago",
      syncedJustNow: "Synced just now",
      githubStar: "⭐ Star on GitHub",
      openProfile: "Open JobVision profile ↗"
    },
    nav: {
      ledger: "Field Ledger",
      diff: "Field Mapping & Diff",
      wizard: "Setup Wizard",
      account: "Account & Connection",
      ai: "AI Engine",
      about: "About"
    },
    wizard: {
      step1: "1. Connect",
      step2: "2. AI Engine",
      step3: "3. Upload",
      step4: "4. Review",
      step5: "5. Finish",

      step1Title: "Log in & Connect to JobVision",
      step1Desc: "Confirm the active candidate account before continuing.",
      step1Ask: "Continue with this account?",
      step1Confirm: "Confirm & Continue ➔",
      step1Switch: "Use a different account",
      step1NotLogged: "No active session detected. Please log in on jobvision.ir.",
      step1OpenLogin: "Open JobVision Login ↗",
      step1Recheck: "Re-check tab",

      step2Title: "Connect Gemini API",
      step2Desc: "Enter your free Google Gemini API key for structured resume comprehension.",
      step2KeyLabel: "Gemini API Key",
      step2KeyPlaceholder: "AIzaSy...",
      step2GetKey: "Get key from Google AI Studio ↗",
      step2Trust: "Your key is stored locally on your device (chrome.storage.local) and used only for direct Gemini calls.",
      step2TestAndNext: "Validate & Continue ➔",
      step2KeyInvalid: "Invalid API key or network error.",
      step2KeyValid: "API Key Valid ✓",

      step3Title: "Upload Resume PDF",
      step3Desc: "Add your resume PDF to extract structured fields.",
      step3Drop: "Drop your PDF resume here or click to browse",
      step3Browse: "Select PDF",
      step3NonPdfError: "Couldn't read this PDF — try exporting a text-based PDF from Word or your resume builder.",
      step3Reading: "Reading and analyzing resume…",
      loadingReadPdf: "Extracting and parsing PDF pages…",
      loadingAi: "Analyzing resume structure with Gemini AI…",
      loadingFields: "Structuring candidate fields and skills…",
      loadingStageBadge: "Step {current} of {total}",
      recheckingAuth: "Checking session…",
      validatingKey: "Validating key…",
      syncingWithJv: "Syncing with JobVision…",
      testingAi: "Testing AI…",

      step4Title: "Final Review & Confirmation",
      step4Desc: "Review every extracted item before applying. All items can be edited inline.",
      step4ConfirmSync: "Confirm & Sync",
      step4Back: "Back to upload",

      step5Title: "Synchronization Complete",
      step5Summary: "{skills} skills and {exps} roles synchronized successfully.",
      step5StarAsk: "If this tool helped you, please consider giving it a star on GitHub:",
      step5StartApp: "Start using extension ➔",
      step5StarBtn: "⭐ Star on GitHub"
    },
    ledger: {
      tagName: "NAME",
      tagTitle: "TITLE",
      tagAbout: "ABOUT",
      tagSkills: "SKILLS",
      tagExp: "EXP",
      tagEdu: "EDU",
      syncNow: "Sync now",
      reviewAll: "Review all fields",
      collapseAll: "Collapse all fields",
      changePdf: "Change PDF",
      addSkillPlaceholder: "Add technical skill…",
      addBtn: "Add",
      pdfBadge: "PDF",
      readyToSync: "Ready to sync",
      skillsSummary: "{count} skills — {preview} and more ▾",
      expSummary: "{count} roles — {preview} ▾",
      eduSummary: "{count} degrees — {preview} ▾",
      present: "Present"
    },
    diff: {
      title: "Field Mapping & Diff",
      subtitle: "Side-by-side comparison between extracted resume values and live profile",
      colField: "FIELD",
      colPdf: "FROM RESUME PDF",
      colJv: "CURRENT ON JOBVISION",
      colStatus: "STATUS"
    },
    account: {
      title: "Account & Connection",
      subtitle: "Authentication credentials for JobVision REST API",
      tokenLabel: "Bearer Token",
      autoDetectBtn: "Auto-detect from tab",
      saveBtn: "Save connection"
    },
    ai: {
      title: "Gemini AI Engine",
      subtitle: "Configure Google Gemini Flash for deep resume structure comprehension",
      keyLabel: "Gemini API Key",
      modelLabel: "Model",
      testBtn: "Test AI connection"
    },
    about: {
      title: "About",
      subtitle: "JobVision CV Sync Pro — Open Source Desk Tool",
      desc: "A small, reliable instrument designed to parse resumes and synchronize verified career fields directly with JobVision profiles."
    }
  }
};

window.jvTranslations = translations;
