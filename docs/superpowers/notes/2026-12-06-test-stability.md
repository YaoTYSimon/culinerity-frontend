# Test stability findings (2026-12-06)

## "Hangs" and timeouts in full `npx vitest run`

Three full runs on a loaded dev Mac each showed 6 to 9 tests failing with
"Test timed out in 5000ms", yet the failing tests differed every run (LocalAuthService,
App, CookView, NearbyMap, nearbyPrivacy, Menu and others) and each reported a duration of
about 400 to 1000 s. Total CPU time was only about 270 s.

Root cause: the machine itself was asleep. `pmset -g log` shows repeated "Maintenance Sleep"
spans of 908, 411, 984, 991 and 1047 s (DarkWake cycles) that line up with the runs, and the
908 s span matches the reported 906 s i18n "hang". Workers froze mid-test, then timers fired
on wake. It is not a test bug: the i18n language-switch test runs in about 160 ms and awaits
nothing that can stay pending.

Re-run under `caffeinate -ims` (keeps the Mac awake), the full suite is 445 files, 1971 tests,
all passing in 16.6 to 18.4 s, three runs out of three, even at load average 45. The slowest
file is `src/App.test.tsx` (about 6.5 s); the slowest single test is about 1.3 s, well inside the
5 s default. Worker count, `testTimeout` and pool settings were not changed: nothing measured
needs it.

For long runs on a laptop: `caffeinate -ims npx vitest run`. If the runner reports a test that
"timed out" but took minutes, check `pmset -g log | grep Sleep` before suspecting the test.

## Stale `import.meta.glob` (photos.test.ts)

Vitest 5 turns `fsModuleCache` on by default (`node_modules/.vitest-cache`). Its entry for
`src/assets/photos/index.ts` is keyed on that file's own content, so adding or removing a
`.jpg` kept serving the old glob result. Reproduced with a probe test: a new jpg was missing
until `--fsModuleCache=false`. Appending a line to index.ts only worked by changing the key.

Fix: `fsModuleCache: false` in the `test` block of `vite.config.ts`. Cost measured with
`--fsModuleCache=true/false` alternated: 16.9 and 17.7 s with, 17.7 and 18.5 s without, about
0.8 s (under 5 %). No production code changed.
