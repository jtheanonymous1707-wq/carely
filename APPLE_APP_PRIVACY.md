# Apple App Store Submission & Privacy Report - Carelysis

This document provides the exact answers required for the **App Privacy** section and supplemental questionnaires in **App Store Connect**.

> [!WARNING]
> **Critical UGC Moderation Requirement**: The app currently allow free-form text in "Cheers" and "Knowledge Notes" but lacks standard "Report" or "Block" features. Apple may reject the app under Guideline 1.2 unless these are added or the text is restricted to presets.

## 📋 App Privacy: Global Settings
For **ALL** 14 data types below, the default settings in App Store Connect should be:
- **Are the [Data Type] collected from this app linked to the user’s identity?**
    - ✅ **Yes**
- **Do you or your third-party partners use [Data Type] for tracking purposes?**
    - ❌ **No**

---

## 🔍 Data Type Setup Details

### 👤 Contact Info
| Data Type | Usage / Purpose |
| :--- | :--- |
| **Name** | ✅ App Functionality |
| **Email Address** | ✅ App Functionality |

### 🏥 Health & Fitness
| Data Type | Usage / Purpose |
| :--- | :--- |
| **Health** | ✅ App Functionality |
| **Fitness** | ✅ App Functionality |

### 📍 Location
| Data Type | Usage / Purpose |
| :--- | :--- |
| **Precise Location** | ✅ App Functionality (Local food identification) |
| **Coarse Location** | ✅ App Functionality |

### 🖼️ User Content
| Data Type | Usage / Purpose |
| :--- | :--- |
| **Photos or Videos** | ✅ App Functionality (Food images, Profile pictures) |
| **Customer Support** | ✅ App Functionality |
| **Other User Content**| ✅ App Functionality (Cheers, Knowledge notes) |

### 🆔 Identifiers
| Data Type | Usage / Purpose |
| :--- | :--- |
| **User ID** | ✅ App Functionality |
| **Device ID** | ✅ App Functionality (Push Notification Tokens) |

### 📊 Usage Data
| Data Type | Usage / Purpose |
| :--- | :--- |
| **Product Interaction**| ✅ App Functionality, ✅ Analytics (Internal) |

### 🛠️ Diagnostics
| Data Type | Usage / Purpose |
| :--- | :--- |
| **Crash Data** | ✅ Other Purposes (App Stability) |
| **Performance Data** | ✅ Other Purposes (App Performance) |

---

## 🚫 Data NOT Collected
Select **No** for these categories if asked:
- **Phone Number**, **Physical Address**, **Other Contact Info**.
- **Financial Info** (Payment, Credit, etc.).
- **Sensitive Info** (Racial, Religious, Biometric, etc.).
- **Contacts** (Phone address book).
- **Browsing History**, **Search History**.
- **Audio Data** (Microphone is unused).
- **Purchases**.
- **Surroundings**.
- **Body**.

---

## 🔞 Supplemental Questionnaire Answers

### Age Rating (Medical & Wellness)
When completing the Age Rating questionnaire, use these specific answers based on the definitions in App Store Connect:

| Category | Answer | Context |
| :--- | :--- | :--- |
| **Medical or Treatment Information** | **None** | App does not provide medical diagnoses or treatment management. |
| **Health or Wellness Topics** | **Yes** | App provides nutrition scoring and lifestyle recommendations. |
| **Unrestricted Web Access** | **No** | Links open in system browser, not in-app. |
| **User-Generated Content** | **Yes** | Shared notes and cheer messages allow free-form text. |
| **Gambling / Violence / Sex** | **None** | No restricted content present. |

> [!TIP]
> Selecting **None** for "Medical or Treatment Information" is consistent with your goal of maintaining a **Wellness** (non-medical) status. The "Health or Wellness Topics" selection accurately captures your AI nutrition guidance.

### Age Categories and Override
| Field | Recommended Answer | Rationale |
| :--- | :--- | :--- |
| **Age Category** | **Not Applicable** | Do **not** select "Made for Kids" unless you want to comply with Apple's strict "Kids Category" rules (no external links, no UGC without gatekeeping). |
| **Override** | **Not Applicable** | Unless you have a specific legal requirement to force a 17+ rating, leave this as Not Applicable. |

> [!CAUTION]
> **Why not "Made for Kids"?**: While the app has a "Child" role, selecting the official "Made for Kids" category triggers extremely strict review guidelines. Your current "Knowledge Feed" (external links) and free-form "Cheers" (UGC) would likely cause a rejection in that category. It is safer to remain a general "Family" app.

### IDFA / Tracking Transparency
- **Does this app use the Advertising Identifier (IDFA)?** -> **No**.
- **Note**: You do not need to implement the `AppTrackingTransparency` prompt as no data is used for tracking across third-party apps/websites.

---

## 🔐 Encryption Compliance

Carelysis specifies its use of encryption in the `Info.plist` file via the `ITSAppUsesNonExemptEncryption` key.

| Key | Value | Rationale |
| :--- | :--- | :--- |
| **ITSAppUsesNonExemptEncryption** | **No** (False) | The app only uses standard encryption (HTTPS/TLS) for communication with Firebase and Supabase, and does not use proprietary or non-standard encryption algorithms. |

> [!NOTE]
> This setting is configured in `app.json` under `ios.config.usesNonExemptEncryption: false` and is automatically propagated to the native `Info.plist` during the prebuild process.

---
*Last Updated: 2026-02-26 by Antigravity*
