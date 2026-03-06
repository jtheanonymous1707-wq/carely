---
description: How to build and submit a new version of the iOS app to the App Store
---

Follow these steps to deploy a new version of Carelysis to App Store Connect.

### 1. Update Version (Optional)
If you are releasing a major or minor update, update the `version` string in `app.json`:
```json
{
  "expo": {
    "version": "1.0.1"
  }
}
```
*Note: The build number (CFBundleVersion) is automatically incremented by EAS during the build process.*

### 2. Run Build and Submit
// turbo
Execute the following command in your terminal. This will trigger a production build on Expo's servers and automatically upload it to App Store Connect once finished.

```bash
npx eas-cli build --platform ios --profile production --auto-submit
```

### 3. Verify in App Store Connect
1. Log in to [App Store Connect](https://appstoreconnect.apple.com/).
2. Select **Carelysis**.
3. Go to **TestFlight** to see the processing status of your new build.
4. Once processing is complete, you can select the build for your App Store release.
