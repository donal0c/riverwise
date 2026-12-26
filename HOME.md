# Home play

The optional home service runs on a Mac on a trusted private /24 network. It checks the network interface and router signature before opening the phone listeners. Do not expose these ports to the internet.

## Set up the Mac

1. Run `npm ci` and `npm test` in the project directory.
2. On your home Wi-Fi, run `node setup-home.mjs` with OpenSSL 3 or later on your PATH. This creates local network settings and a certificate pair. Keep the same pair for upgrades.
3. Supply the server's OpenRouter credential through your environment. Start `node home.mjs` and leave the Mac awake. The desktop table runs separately with `npm start`.

Local settings, TLS keys and pairing sessions live outside the repository in `~/Library/Application Support/Riverwise`. Set `RIVERWISE_HOME` to use another directory. Leave the guest settings at their defaults or set `guest` to a display name in the local settings file. Never put API credentials in the client or in a tracked file.

## Android

Use JDK 17, Android SDK platform 36, Build Tools 35.0.0, zip and an Android signing keystore. Set `JAVA_HOME` and `ANDROID_HOME` as needed. The build uses the local debug keystore by default. Set `RIVERWISE_KEYSTORE` to select another. The signer prompts for its password unless supplied through `RIVERWISE_STORE_PASS`.

Run `bash android/build.sh`. The build packages the public certificate and the two local host addresses. It leaves the private key on the Mac. Install the resulting APK over the previous version with the same signing key to keep your hands.

Open [Android pairing on the Mac](http://127.0.0.1:34953/android). Scan the installer QR on the phone or transfer the APK directly. Tap **Connect live AI** on your turn and enter the six-digit code. It expires after ten minutes or one use. Refresh the Mac page for a new code. Android coaching uses HTTPS on port 34954. Outside the home network you can still play with local tips.

## Guest browser

Open [guest pairing on the Mac](http://127.0.0.1:34953/). Scan the invitation from the guest phone, then bookmark the table in Safari. Each browser stores its own hands. The guest gets local suggestions and can send questions through the Mac. Clearing browser data loses that browser’s progress.

The guest table and installer download use HTTP on port 34952. Use only a trusted network. Keep the QR codes, pairing codes and session cookies private. Stop the home service to disable access. To revoke a pairing, stop the service and remove the relevant session file from the local settings directory before restarting.

## Optional integration tests

`node test-android.mjs` exercises the paired coaching endpoint. `node test-home.mjs` checks guest access and requires the desktop table to be running. Both consume pending pairing codes and make paid model requests. Run them before issuing fresh invites.
