# start the expo dev server with a fresh cache (see README)
start:
    npx expo start -c

# Play Store Android App Bundle (requires .secrets/keystore.properties).
# Prebuild --clean so a stale android/ tree cannot keep com.anonymous.warthogwallet.
android-bundle:
    npm run android:bundle

# Website sideload APK. Same application id and signing key as the Play bundle.
android-apk:
    npm run android:apk
