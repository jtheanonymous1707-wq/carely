---
description: How to build and submit a new version of the Android app to the Play Store
---

Follow these steps to deploy a new version of Carelysis to the Google Play Store.

### 1. Update Version (Optional)
If you are releasing a major or minor update, update the `version` string in `app.json` and `versionCode` in the android section if necessary (though EAS handles auto-increment):
```json
{
  "expo": {
    "version": "1.0.1",
    "android": {
      "versionCode": 2
    }
  }
}
```

### 2. Run Build and Submit
Execute the following command in your terminal. This will trigger a production build (.aab) on Expo's servers and automatically upload it to the Google Play Store once finished.

```bash
npx eas-cli build --platform android --profile production --auto-submit
}
```

### 3. Verify in Google Play Console
1. Log in to the [Google Play Console](https://play.google.com/console/).
2. Select **Carelysis**.
3. Go to **Production** or **Internal testing** (depending on your initial setup) to see the processing status of your new release.
