<p align="center">
  <img src=".github/assets/hero-banner.jpg" alt="همگامساز جابویژن — Chrome extension that syncs your resume PDF to your JobVision profile" width="100%">
</p>

<div align="center">

# 🚀 JobVision CV Sync Pro

**همگام‌ساز هوشمند و مستقیم رزومه با پرتال جاب‌ویژن**  
*Seamlessly parse PDF resumes & sync directly with your JobVision profile using Google Gemini AI.*

[![Chrome Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-blue?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![Gemini AI](https://img.shields.io/badge/AI-Google%20Gemini%20Flash-4285F4?logo=google&logoColor=white)](https://aistudio.google.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/ssshojaei/jobvision-cv-sync?style=social)](https://github.com/ssshojaei/jobvision-cv-sync)

<p align="center">
  <a href="#-فارسی">راهنمای فارسی</a> •
  <a href="#-english">English Guide</a> •
  <a href="#-نصب-و-راه‌اندازی-installation">نصب و راه‌اندازی</a> •
  <a href="#-قابلیت‌های-کلیدی-key-features">قابلیت‌ها</a>
</p>

---

</div>

<a name="-فارسی"></a>
## 🇮🇷 راهنمای فارسی

**JobVision CV Sync Pro** یک اکستنشن مدرن برای مرورگر گوگل کروم (بر پایه Manifest V3) است که به کارجویان و برنامه‌نویسان کمک می‌کند رزومه انگلیسی یا فارسی خود (فایل PDF) را به‌صورت خودکار استخراج کرده و تمامی بخش‌ها شامل **درباره من (About Me)**، **سوابق شغلی (Work Experiences)**، **سوابق تحصیلی (Education)** و **مهارت‌های فنی (Skills)** را بدون نیاز به پر کردن دستی، مستقیماً و با یک کلیک در پنل رزومه‌ساز [JobVision (جاب‌ویژن)](https://jobvision.ir/my-cv) ذخیره و همگام‌سازی نمایند.

### ✨ ویژگی‌های کلیدی
- 📄 **تحلیل دوگانه رزومه (مبتنی بر Rule-based + هوش مصنوعی Gemini)**: استخراج دقیق مشخصات حتی از قالب‌های پیچیده چندستونه رزومه.
- ⚡ **همگام‌سازی مستقیم از طریق API رسمی جاب‌ویژن**: اتصال به سرور `candidateapi.jobvision.ir` بدون وابستگی به تغییرات ظاهری سایت.
- 🔍 **تشخیص خودکار توکن احراز هویت**: اتصال بی‌درنگ به حساب جاب‌ویژن از طریق تب فعال مرورگر بدون نیاز به کپی دستی توکن.
- 🔄 **موتور مقایسه هوشمند (Live Diff Viewer)**: نمایش تفاوت‌های هر بخش بین رزومه PDF و پروفایل جاب‌ویژن پیش از اعمال تغییرات.
- 🎯 **همگام‌سازی گرانولار یا یکپارچه**: امکان همگام‌سازی تک‌تک بخش‌ها یا همگام‌سازی کلی با دکمه **Sync All**.
- 🤖 **دستیار هوشمند نگارش**: امکان بازنویسی حرفه‌ای بخش «درباره من» و پیشنهاد مهارت‌های فنی متناسب با موقعیت شغلی با Gemini AI.
- 🛡️ **حفظ کامل حریم خصوصی**: کلیدهای API و توکن‌ها صرفاً در `chrome.storage.local` ذخیره شده و هیچ داده‌ای به سرورهای واسط ارسال نمی‌شود.

---

<a name="-english"></a>
## 🇬🇧 English Overview

**JobVision CV Sync Pro** is a modern Chrome Extension (built with Manifest V3) designed for job seekers in Iran to effortlessly extract information from PDF resumes (Persian & English) and synchronize it directly with the official [JobVision](https://jobvision.ir) candidate portal via REST APIs.

### 🌟 Key Highlights
- **Smart Dual-Engine Parsing**: Powered by PDF.js for local parsing and Google Gemini AI for advanced structural comprehension.
- **Direct Candidate API Integration**: Syncs Work Experiences, Education, About Me, and Technical Skills directly to `candidateapi.jobvision.ir`.
- **Zero-Config Token Detection**: Automatically detects user session and JWT bearer tokens from open JobVision tabs.
- **Granular Live Diffing**: Review field changes side-by-side before updating the live profile.
- **Automated Tab Refresh**: Automatically refreshes the JobVision profile tab upon successful synchronization.
- **Privacy First**: Completely client-side execution; credentials remain securely in your local browser storage.

---

<a name="-نصب-و-راه‌اندازی-installation"></a>
## 🚀 نصب و راه‌اندازی (Installation)

### پیش‌نیازها
- مرورگر Google Chrome یا مرورگرهای مبتنی بر Chromium (مانند Edge, Brave, Arc, Opera).

### مراحل نصب:
1. ابتدا ریپازیتوری را دانلود یا کلون کنید:
   ```bash
   git clone https://github.com/ssshojaei/jobvision-cv-sync.git
   ```
2. مرورگر کروم را باز کنید و به آدرس زیر بروید:
   ```text
   chrome://extensions/
   ```
3. در گوشه بالا سمت راست، گزینه **Developer mode** (حالت توسعه‌دهنده) را روشن کنید.
4. روی دکمه **Load unpacked** کلیک کنید.
5. پوشه `extension` موجود در پروژه را انتخاب نمایید:
   ```text
   jobvision-cv-sync/extension
   ```
6. آیکون **JobVision CV Sync Pro** بلافاصله در نوار ابزار کروم ظاهر می‌شود! 🎯

---

## 🛠 نحوه استفاده (Usage Guide)

1. **ورود به حساب کاربری**: در یک تب مرورگر وارد سایت [jobvision.ir/my-cv](https://jobvision.ir/my-cv) شده و لاگین کنید.
2. **اتصال هوش مصنوعی (اختیاری ولی پیشنهادی)**:
   - کلید API رایگان خود را از [Google AI Studio](https://aistudio.google.com/app/apikey) دریافت کنید.
   - در تب **⚙️ تنظیمات** افزونه، کلید را وارد کرده و مدل پیش‌فرض را روی **Gemini 2.5 Flash** قرار دهید و ذخیره کنید.
3. **بارگذاری رزومه**: فایل PDF رزومه خود را در تب **📄 بارگذاری رزومه** بکشید و رها کنید.
4. **بررسی اطلاعات استخراج شده**: پیش‌نمایش اطلاعات، سوابق و مهارت‌ها را مشاهده کرده و در صورت نیاز ویرایش کنید.
5. **تطبیق و همگام‌سازی**: در تب **🔄 تطبیق و همگام‌سازی**، تفاوت‌ها را بررسی نموده و روی دکمه **⚡ همگام‌سازی یکپارچه تمام بخش‌ها (Sync All)** کلیک کنید.
6. تغییرات بلافاصله روی صفحه رزومه جاب‌ویژن اعمال و صفحه به‌طور خودکار رفرش می‌شود!

---

## 🏛 معماری فنی (Architecture)

```
extension/
├── manifest.json            # پیکربندی اکستنشن (Manifest V3)
├── popup/
│   ├── popup.html           # ساختار رابط کاربری مینیمال و استاندارد
│   ├── popup.css            # طراحی تم لایت مدرن و واکنش‌گرا
│   └── popup.js             # کنترلر اصلی، موتور استخراج، اتصال به Gemini و API‌های جاب‌ویژن
├── scripts/
│   ├── background.js        # Service Worker پس‌زمینه
│   └── content.js           # Content Script جهت اسکن احراز هویت OIDC و رفرش تب
├── lib/
│   ├── pdf.min.js           # موتور پردازش کلاینت-ساید PDF (Mozilla PDF.js)
│   └── pdf.worker.min.js    # وب‌ورکر مجزای PDF.js
└── icons/                   # آیکون‌های افزونه (16x16, 48x48, 128x128)
```

---

## 🔒 امنیت و حریم خصوصی (Security & Privacy)

- **بدون سرور میانی (No Middleman Server)**: تمامی درخواست‌ها مستقیم از مرورگر کاربر به دامنه‌های رسمی `jobvision.ir` و `generativelanguage.googleapis.com` ارسال می‌شوند.
- **رمزنگاری محلی**: توکن‌های دسترسی جاب‌ویژن و کلیدهای هوش مصنوعی فقط در محیط ایزوله `chrome.storage.local` ذخیره می‌شوند.
- **کد متن‌باز**: تمام کدهای پروژه به صورت ۱۰۰٪ متن‌باز و قابل بازرسی توسط عموم توسعه‌دهندگان است.

---

## 🤝 مشارکت (Contributing)

از هرگونه مشارکت، گزارش باگ یا اضافه کردن ویژگی‌های جدید صمیمانه استقبال می‌کنیم!
1. ریپازیتوری را Fork کنید.
2. یک Branch جدید برای ویژگی خود بسازید (`git checkout -b feature/awesome-feature`).
3. تغییرات خود را Commit کنید (`git commit -m 'feat: Add awesome feature'`).
4. به Branch خود Push کنید (`git push origin feature/awesome-feature`).
5. یک Pull Request باز کنید.

---

## ⭐ حمایت از پروژه (Support)

اگر این اکستنشن در زمان شما صرفه‌جویی کرده و ساخت و به‌روزرسانی رزومه را برایتان آسان‌تر کرده است، لطفاً با **ثبت یک استار (⭐ Star)** در بالای صفحه گیتهاب از ما حمایت کنید!

---

## 📄 لایسنس (License)

این پروژه تحت لایسنس **[MIT](LICENSE)** منتشر شده است.
