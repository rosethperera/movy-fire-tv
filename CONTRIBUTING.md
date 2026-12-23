# Contributing

Bug reports and focused pull requests are welcome.

Before opening a pull request:

1. Keep top-level WebView navigation HTTPS-only and restricted to the configured service domain.
2. Do not add credentials, signing files, APKs, copyrighted media, or captured viewing history.
3. Run `.\build.ps1` on Windows, or `gradle lintDebug testDebugUnitTest assembleDebug` with JDK 17 and Android SDK 35.
4. Test D-pad focus, Select, Back, Play/Pause, seek, and Menu on an actual Fire TV when possible.

For bugs, include the Fire TV model, Fire OS version, app version, affected page, and exact reproduction steps. Do not include account cookies or private viewing data.
