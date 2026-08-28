# Chrome Web Store Listing — JobVision CV Sync Pro

*Last Updated: 2026-08-28*
*Extension Version: 1.0.0*

---

## 1. Store Listing Metadata

| Field | Value | Limit |
|---|---|---|
| **Extension Name** | JobVision CV Sync Pro | 45 chars |
| **Short Description** | Seamlessly parse your PDF resume and sync fields directly with JobVision (جاب ویژن). | 132 chars |
| **Category** | Productivity | — |
| **Language** | English, Persian | — |

---

## 2. Permissions Justification

| Permission / Host | Justification |
|---|---|
| `storage` | Stores user preference settings and cached auth session data locally. |
| `activeTab` / `tabs` | Required to detect open JobVision tabs and communicate sync status. |
| `scripting` | Injects page notification toasts into JobVision to confirm sync operations. |
| `https://jobvision.ir/*` | Required to communicate with the active JobVision candidate portal tab. |
| `https://*.jobvision.ir/*` | Required to call JobVision Candidate REST APIs (`candidateapi.jobvision.ir`) to update resume sections. |

---

## 3. Privacy & Data Use Disclosures

- **Data Collection:**
  - **Resume Data:** Processed 100% locally in the browser using PDF.js. No user data is sent to third-party servers.
  - **JobVision APIs:** Data is transmitted exclusively between the user's browser and JobVision's official candidate API endpoints (`candidateapi.jobvision.ir`).
