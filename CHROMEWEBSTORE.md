# Chrome Web Store Listing — JobVision CV Sync Pro

*Last Updated: 2026-08-28*  
*Extension Version: 1.0.0*  
*Manifest Version: 3*  

---

## 1. Store Listing Metadata

| Field | Value | Limit / Rule |
|---|---|---|
| **Extension Name** | JobVision CV Sync Pro | Max 45 chars |
| **Summary / Short Description** | Seamlessly parse your PDF resume and sync fields directly with JobVision (جاب ویژن). | Max 132 chars |
| **Category** | Productivity / Workflow | Chrome Web Store taxonomy |
| **Primary Language** | English, Persian (fa) | Multilingual support |
| **Support URL** | https://github.com/ssshojaei/jobvision-cv-sync/issues | Public issue tracker |

### Detailed Description (Markdown format for Developer Dashboard)

```markdown
🚀 **JobVision CV Sync Pro** — Automated Resume Parsing & Direct Profile Sync for JobVision (جاب‌ویژن)

Save hours of tedious data entry when applying for jobs on JobVision. JobVision CV Sync Pro extracts information from your PDF resume (in Persian or English) and synchronizes your Profile Overview, Work Experiences, Education History, and Technical Skills directly with your live JobVision account via official REST APIs.

---

### ✨ Key Features:
- 📄 **Smart Dual Parsing Engine**: High-fidelity local PDF text extraction (PDF.js) combined with Google Gemini AI structured comprehension, plus a resilient offline heuristic parser.
- ⚡ **Direct REST API Integration**: Directly updates sections on `candidateapi.jobvision.ir` with zero reliance on volatile DOM changes.
- 🔍 **Zero-Config Token Detection**: Automatically detects user session tokens from your open JobVision candidate tab.
- 🔄 **Live Diff & Preview**: Inspect side-by-side comparisons of each field between your PDF resume and your live JobVision profile before applying changes.
- 🎯 **Granular or One-Click Sync**: Sync individual fields (e.g. only new skills or missing experiences) or execute a full profile update in one click.
- 🛡️ **100% Privacy & Security**: Credentials and API keys are stored exclusively in your local browser storage (`chrome.storage.local`). No intermediate servers or telemetry trackers.

---

### 💡 How It Works:
1. Open [jobvision.ir](https://jobvision.ir) and ensure you are logged into your candidate account.
2. Click the JobVision CV Sync Pro extension icon.
3. (Optional) Provide your free Google AI Studio Gemini API key for deep contextual extraction, or continue using the built-in offline parser.
4. Upload or drag-and-drop your PDF resume.
5. Review extracted fields, adjust any items in the interactive form, and click **Sync Now**!
```

---

## 2. Permissions Justification

Every permission and host permission declared in `manifest.json` is strictly necessary for the core functionality:

| Permission / Host | Technical Purpose & Justification |
|---|---|
| `storage` | Required to securely persist user configuration (e.g. Gemini API key preference, last parsed resume state, UI onboarding progress) locally in `chrome.storage.local`. |
| `activeTab` | Required to communicate with the candidate portal tab on `jobvision.ir` when the extension popup is triggered. |
| `tabs` | Required to query open JobVision browser tabs to auto-detect the user's candidate session token and refresh the tab upon sync completion. |
| `scripting` | Required to inject temporary toast feedback notifications into the active JobVision webpage to notify the user of successful sync operations. |
| `cookies` | Required to detect authentication session tokens from candidate portal cookies when local storage keys are rotated. |
| `https://jobvision.ir/*` | Host permission required to communicate with the user's active candidate portal page. |
| `https://*.jobvision.ir/*` | Host permission required to reach candidate subdomains (e.g. `candidateapi.jobvision.ir`, `account.jobvision.ir`) to read and update profile sections via REST APIs. |
| `https://candidateapi.jobvision.ir/*` | Host permission required to call candidate REST endpoints (`/api/v1/MyCv/*`). |
| `https://account.jobvision.ir/*` | Host permission required to verify user authentication state across JobVision SSO services. |
| `https://generativelanguage.googleapis.com/*` | Host permission required to connect to Google Gemini AI API endpoints for automated resume structuring. |

---

## 3. Privacy & Data Use Disclosures

- **Data Processing:**
  - **Resume PDF Files:** Processed client-side inside the user's browser using PDF.js. No resume document is uploaded to third-party proprietary servers.
  - **AI Processing:** When the user configures a Gemini API key, resume text is transmitted directly from the user's browser to Google's official Gemini endpoint (`generativelanguage.googleapis.com`) using the user's personal API key.
  - **JobVision APIs:** Profile updates are transmitted directly from the user's browser to JobVision's official candidate endpoints (`candidateapi.jobvision.ir`).
- **No Third-Party Analytics / Tracking:** The extension contains zero tracking pixels, analytics scripts, or external telemetry libraries.
- **Data Retention:** All cached resume states and API keys reside in the user's browser `chrome.storage.local` and are removed upon extension uninstall.

---

## 4. Packaging & Release Checklist

To prepare a production release package for the Chrome Web Store:
1. Run syntax verification: `node --check extension/**/*.js`
2. Ensure no unnecessary debug artifacts or `.git` files are included.
3. Create ZIP archive of the `extension/` directory root.
