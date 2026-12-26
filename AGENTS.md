# Riverwise working agreement

**Push every completed new feature and functionality change to GitHub.** The destination is `donal0c/riverwise`. Do not leave finished work only on the Mac.

1. Check the current branch, remote and working tree. Preserve unrelated edits. Use the current feature branch when one exists, otherwise use `main`.
2. Run `npm test` and verify the changed flow. For Android changes, build and test the installed APK on a device or emulator. For coaching changes, check the recommendation, a follow-up question and the offline fallback. Report what you actually tested.
3. Update the README and screenshots when the experience changes. Keep real credentials, local network settings, certificates, signing files, sessions, pairing codes, QR images, installers and raw test output out of Git.
4. Stage only the intended changes. Review the staged diff and run `gitleaks git --pre-commit --staged --redact`. Resolve findings before committing.
5. Commit and push to the matching branch on `origin`. Verify that the GitHub branch points to the local commit. Never force-push. If a check or push fails, fix it or clearly report what remains local.

Keep inspection and advice requests read-only. Respect explicit holds or instructions to keep a change local.
