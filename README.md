# Field Visits

A small app for a field agent who visits shops all day, often with no signal. Log a visit, see today's visits, and trust that nothing is lost when the network drops.

Built with React Native (Expo), TypeScript and SQLite.

## Run it

You need Node 22.13 or newer, and an iOS simulator (Xcode) or Android emulator.

```bash
npm install && npm run ios
```

Use `npm run android` for Android. The first run installs Expo Go on the simulator. There is no server to start and nothing to configure.

Run the tests with `npm test`.

## Try the offline flow

1. Tap **Signal: on** to turn the pretend signal off.
2. Log a visit. It appears at once and changes to **Failed, will retry**.
3. Close the app fully and reopen it. The visit is still there. The switch goes back to on when the app restarts, so the visit now syncs.
4. Or, without restarting, tap **Signal: off** to bring the signal back and watch it change to **Synced**.

The app uses this switch, not the phone's real connection, so airplane mode has no effect on it.

## How it works

Every visit is saved to SQLite on the phone first. Sending it is a separate step that is allowed to fail.

| File | Job |
| --- | --- |
| `App.tsx` | Today's screen, and connects the pieces |
| `src/VisitForm.tsx`, `src/VisitList.tsx` | The form and the list |
| `src/db.ts` | Saves and reads visits |
| `src/sync.ts` | Sends unsynced visits and retries |
| `src/fakeServer.ts` | Stands in for a real API |

Choices worth knowing:

- **Retry:** after a failed run it waits 2s, 4s, 8s and so on, up to one minute. It also tries when the app opens, when a visit is saved, when the signal returns, and when **Retry now** is tapped.
- **No duplicates:** each visit gets its id on the phone and the server saves by that id. If a reply is lost and the visit is sent again, it is still one visit.
- **Hanging requests:** a send with no answer after 10 seconds counts as failed, so it cannot block later visits.
- **Older visits:** the list shows today only, but unsent visits from earlier days still sync and are included in the count at the top.

## Tests

- `src/__tests__/sync.test.ts` covers retry, timeouts, one failure not blocking others, and visits logged during a sync.
- `src/__tests__/App.test.tsx` uses the real screens and SQL: log with no signal, reopen, bring the signal back, sync. It runs on Node's SQLite, not the phone's.

## Limits

- The fake server keeps visits in memory, so it forgets them on restart.
- Sync runs only while the app is open.

## What I'd do next

First, sync in the background, so visits go out even if the agent never reopens the app. After that: a real API with real connection detection, separate handling for visits the server rejects for good (today they retry forever), and a shop front photo.
