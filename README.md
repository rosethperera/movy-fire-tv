# Movy for Fire TV

Movy is a remote-first Fire TV, Android TV, and Google TV client for `https://www.movy.sx/`. It turns the website into a ten-foot TV experience with D-pad navigation, visible focus, fullscreen video controls, popup suppression, and a small built-in host blocker.

> [!IMPORTANT]
> This is an independent, unofficial client. It does not host or provide media, and it is not affiliated with Amazon or the operators of `movy.sx`. Only access content you are legally permitted to watch.

## Install on Fire TV

1. Install **Downloader** from the Amazon Appstore.
2. In Fire TV settings, allow Downloader to install unknown apps.
3. In Downloader, enter `rosethperera.github.io/movy-fire-tv`.
4. Choose **Download Movy for Fire TV**, then choose **Install**.

Direct APK: `https://github.com/rosethperera/movy-fire-tv/releases/latest/download/MovyFireTV.apk`

The release APK supports Fire OS 5 and newer plus Android TV/Google TV devices on Android 5.1 or newer (`API 22+`). Its layout adapts to 720p, 1080p, and 4K displays with TV-safe screen margins. Updates install over the existing app and keep local website preferences.

Samsung Tizen, LG webOS, Roku, and Apple TV use different app formats and cannot install an Android APK.

## Remote controls

| Button | Action |
| --- | --- |
| D-pad | Move through links, cards, and player controls |
| Select | Open or activate the focused item |
| Back | Close fullscreen, go to the previous page, or exit |
| Play/Pause | Toggle video playback |
| Fast-forward | Jump forward 30 seconds |
| Rewind | Jump back 10 seconds |
| Menu/Info | Show or hide the remote-control guide |

## Features

- Fire TV and Android TV launcher integration
- Adaptive 720p, 1080p, and 4K layout with overscan-safe focus scrolling
- Direction-aware D-pad focus with a high-contrast focus ring
- Remote-friendly quality and captions controls
- Fullscreen HTML5 video and media-key support
- Focus memory, comfortable safe-zone scrolling, and first-run remote guidance
- Buffering and playback-failure feedback instead of silent stalls
- HTTPS-only top-level navigation restricted to `movy.sx`
- Popup blocking, third-party host blocking, and Android Safe Browsing
- Native loading, offline/error, and retry experience
- Automatic recovery when a low-memory TV restarts the web renderer
- No app analytics or custom tracking

## Build locally

The project requires JDK 17, Android SDK 35, and Gradle 8.9. On Windows, the included setup script installs an isolated toolchain under `.tooling`:

```powershell
.\setup-toolchain.ps1
.\build.ps1
```

The debug APK is written under `app\build\outputs\apk\debug`.

To install it over ADB:

```powershell
.\install.ps1 -DeviceIp 192.168.1.50
```

For a signed production build, set `MOVY_KEYSTORE_FILE`, `MOVY_KEYSTORE_PASSWORD`, `MOVY_KEY_ALIAS`, and `MOVY_KEY_PASSWORD`, then run:

```powershell
.\build.ps1 -Configuration Release
```

## Releases

Pull requests run lint, unit tests, and a debug build. Pushing a tag such as `v1.4.0` creates a signed GitHub Release when the four signing secrets documented above are configured in the repository.

The app is a website client, so changes to the upstream site can affect navigation or playback. Please open an issue with the Fire TV model, Fire OS version, page, and exact remote-control steps needed to reproduce a problem.

See [privacy](docs/PRIVACY.md), [security](SECURITY.md), and [contributing](CONTRIBUTING.md) for project policies.

## License

The client source is available under the [MIT License](LICENSE). Third-party websites and media retain their own rights and terms.
