/**
 * JobVision Sync Pro - i18n Translations Dictionary (Revision v3)
 * Persian by default with standard desk tool microcopy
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
      step1: "۱. اتصال",
      step2: "۲. افزودن رزومه",
      step3: "۳. بازبینی",
      step4: "۴. تایید نهایی",
      step5: "۵. پایان",
      step1Title: "اتصال به حساب جاب‌ویژن",
      step1Desc: "نشست فعال شما در سایت جاب‌ویژن به صورت خودکار از طریق تب مرورگر شناسایی می‌شود.",
      step1Btn: "بررسی مجدد تب جاب‌ویژن",
      step1Next: "ادامه به مرحله رزومه ➔",
      step2Title: "افزودن فایل رزومه",
      step2Desc: "فایل PDF رزومه خود (فارسی یا انگلیسی) را اضافه کنید تا فیلدهای آن توسط هوش مصنوعی استخراج شوند.",
      step2Drop: "فایل PDF رزومه را اینجا رها کنید یا کلیک نمایید",
      step2Browse: "انتخاب فایل PDF",
      step2Next: "بازبینی فیلدهای استخراج‌شده ➔",
      step3Title: "بازبینی و ویرایش فیلدها",
      step3Desc: "تمامی سوابق و فیلدها را پیش از اعمال بررسی کنید. در صورت نیاز می‌توانید آنها را ویرایش کنید.",
      step3Next: "ادامه به تایید نهایی ➔",
      step4Title: "تایید نهایی و همگام‌سازی",
      step4Desc: "خلاصه فیلدهای تاییدشده در زیر نمایش داده شده است. با زدن دکمه زیر، اطلاعات در جاب‌ویژن ذخیره می‌شود.",
      step4Apply: "اعمال فیلدها در جاب‌ویژن",
      step5Title: "همگام‌سازی با موفقیت انجام شد",
      step5Desc: "تمامی فیلدهای تاییدشده در پروفایل جاب‌ویژن شما ثبت گردید.",
      step5ToLedger: "ورود به دفتر فیلدها ➔"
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
      step2: "2. Add Resume",
      step3: "3. Review",
      step4: "4. Confirm",
      step5: "5. Done",
      step1Title: "Connect to JobVision",
      step1Desc: "Your active session is detected automatically from your open JobVision tabs.",
      step1Btn: "Re-check tab",
      step1Next: "Continue to resume ➔",
      step2Title: "Add Resume Document",
      step2Desc: "Upload your resume PDF to extract fields with local parsing and AI.",
      step2Drop: "Drop your PDF resume here or click to browse",
      step2Browse: "Select PDF",
      step2Next: "Review extracted fields ➔",
      step3Title: "Review & Verify Fields",
      step3Desc: "Inspect every single item before it touches your profile. Edit inline if needed.",
      step3Next: "Proceed to Confirmation ➔",
      step4Title: "Confirm Synchronization",
      step4Desc: "Review the summary below. Clicking apply will update your live profile.",
      step4Apply: "Apply fields to JobVision",
      step5Title: "Synchronization Complete",
      step5Desc: "All verified fields have been recorded to your JobVision profile.",
      step5ToLedger: "Go to Field Ledger ➔"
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
