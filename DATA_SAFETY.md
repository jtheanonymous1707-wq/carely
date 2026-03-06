# Google Play Data Safety Disclosure - Carelysis

This document summarizes the data collection and security practices for the Carelysis app to assist with the Google Play Data Safety section.

## Data Collection and Sharing

Select **"Yes"** for "Does your app collect or share any of the required user data types?"

### 📋 Required Disclosures

| Data Category | Data Type | Purpose | Collected? | Shared? |
| :--- | :--- | :--- | :--- | :--- |
| **Location** | Approximate & Precise Location | App functionality | Yes | No |
| **Personal Info** | Name, Email address, User IDs | Account mgmt, App functionality | Yes | Yes (Family) |
| **Health & Fitness** | Health info, Fitness info | App functionality | Yes | Yes (Family) |
| **Photos & Videos** | Photos | App functionality | Yes | Yes (Family) |
| **Audio Files** | Voice recordings | App functionality | Yes | No |
| **App Activity** | App interactions | App functionality | Yes | No |
| **Device or IDs** | Device/Push tokens | App functionality | Yes | No |

## Step-by-Step Guidance (Usage and Handling)

For each data type listed above, you will be asked specific questions. Use these answers:

### 👤 Personal Info (Name, Email, User IDs)
- **Is this data collected, shared, or both?**
    - Both **Collected** and **Shared** (shared with other members in the user's Family Circle).
- **Is this data processed ephemerally?**
    - **No** (stored in Supabase).
- **Is this data required?**
    - **Yes** (required for account creation).
- **Why is this data collected/shared?**
    - **App functionality**
    - **Account management**

### 📍 Location (Approximate & Precise)
- **Is this data collected, shared, or both?**
    - **Collected** only.
- **Is this data processed ephemerally?**
    - **No**.
- **Is this data required?**
    - **No**, it is optional/customizable.
- **Why is this data collected?**
    - **App functionality** (helps identifying local foods).

### 🖼️ Photos and Videos
- **Is this data collected, shared, or both?**
    - Both **Collected** and **Shared** (food logs are visible to family members).
- **Is this data processed ephemerally?**
    - **No** (stored in Supabase Storage).
- **Is this data required?**
    - **No**, users can log food manually without photos.
- **Why is this data collected?**
    - **App functionality** (AI image analysis).

### 🏥 Health and Fitness
- **Is this data collected, shared, or both?**
    - Both **Collected** and **Shared** (dietary progress is shared with the family).
- **Is this data processed ephemerally?**
    - **No**.
- **Is this data required?**
    - **Yes** (core feature of the app).
- **Why is this data collected?**
    - **App functionality**.

### 📱 Device or Other IDs
- **Is this data collected, shared, or both?**
    - **Collected** only.
- **Is this data processed ephemerally?**
    - **No**.
- **Is this data required?**
    - **No**, push notifications can be disabled.
- **Why is this data collected?**
    - **App functionality** (sending cheers and reminders).

## Health Features Declaration

In Step 1 of the **Health features** section, you should select the following:

### 🥗 Health and fitness (Select all that apply)
- **Activity and fitness**: Yes (app tracks consistency, streaks, and targets).
- **Nutrition and weight management**: Yes (primary feature: AI food scanning and macro tracking).

### 🏥 Medical (Select all that apply)
- **Medical reference and education**: Yes (the **Knowledge Feed** provides curated health articles and references).

---
*Note: Carelysis is a wellness and nutrition utility, not a medical device or disease management tool.*

## Security Practices

*   **Encryption**: All data is encrypted in transit using HTTPS/SSL.
*   **Data Deletion**: Users can request data deletion by using the **"Delete Account"** feature in the app's Settings menu or by visiting [carelysis.tech/account-delete](https://carelysis.tech/account-delete).
*   **Third-Party Processing**:
    *   **Supabase**: Provides secure database and storage services.
    *   **Google Gemini (AI)**: Processes images and text for nutritional analysis and health scoring.

---
*Last Updated: 2026-02-18*
