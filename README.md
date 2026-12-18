# Field Visits

A small app for a field agent who visits shops all day, often with no signal. Log a visit, see today's visits, and trust that nothing is lost when the network drops.

Built with React Native (Expo), TypeScript and SQLite.

## Demo

[<img src="docs/demo.png" alt="The app offline, with one visit not synced yet" width="240">](docs/demo.mp4)

Tap the picture to watch the [2 minute recording](docs/demo.mp4). The Mac's Wi-Fi was really turned off and on, outside the picture:

- **0:06** Log a visit with a photo while online
- **1:18** Save a visit while offline. The crossed-out cloud icon appears
- **1:33** Wi-Fi is back. The visit syncs by itself and the icon disappears
- **1:38** Search by shop name, then open a visit to edit

## Run it

You need Node 22.13 or newer, and an iOS simulator (Xcode) or Android emulator.

```bash
npm install && npm run ios
```

Use `npm run android` for Android. The first run installs Expo Go on the simulator. There is no server to start and nothing to configure.

Run the tests with `npm test`.

## Try the offline flow

The app uses the device's real internet connection. The iOS simulator shares your Mac's, so turn off the Mac's Wi-Fi (and any cable). On an Android emulator, use airplane mode.

1. Go offline and log a visit. It appears at once with a crossed-out cloud icon, which means it is not synced.
2. Close the app fully and reopen it. The visit is still there.
3. Go back online. The visit syncs and the icon disappears. If the simulator is slow to notice, tap **Retry now**.

A visit with no icon is synced. Tap a visit to edit it. The change is saved on the phone and synced the same way.

A visit can have a photo of the shop front. The iOS simulator has no camera, so use **Library** there. **Camera** needs a real phone.

Use the search field to filter today's visits by shop name.

## How it works

Every visit is saved to SQLite on the phone first. Sending it is a separate step that is allowed to fail.

| File | Job |
| --- | --- |
| `App.tsx` | Today's screen, and connects the pieces |
| `src/VisitForm.tsx`, `src/VisitList.tsx`, `src/SearchBar.tsx` | The form, the list and search |
| `src/PhotoField.tsx`, `src/photos.ts` | Picking a photo and keeping it on the phone |
| `src/db.ts` | Saves and reads visits |
| `src/sync.ts` | Sends unsynced visits and retries |
| `src/fakeServer.ts` | Stands in for a real API, and fails when there is no internet |

For a full walkthrough with diagrams, see [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md).

Choices worth knowing:

- **Retry:** after a failed run it waits 2s, 4s, 8s and so on, up to one minute. It also tries when the app opens, when a visit is saved, when the internet returns, and when **Retry now** is tapped.
- **No duplicates:** each visit gets its id on the phone and the server saves by that id. If a reply is lost and the visit is sent again, it is still one visit.
- **Long lists:** visits are sent 10 at a time, the internet is checked before each group, and the list only draws the rows near the screen.
- **Photos:** each photo is copied to permanent storage, and the database keeps only its file name, because iOS can change the app's folder path.
- **Edits:** an edited visit goes back to not synced. If it is edited while being sent, the late reply does not mark the new version as synced.
- **Hanging requests:** a send with no answer after 10 seconds counts as failed, so it cannot block later visits.
- **Older visits:** the list shows today only, but unsent visits from earlier days still sync and are included in the count at the top.

## Tests

- `src/__tests__/sync.test.ts` covers retry, timeouts, one failure not blocking others, and visits logged during a sync.
- `src/__tests__/App.test.tsx` uses the real screens and SQL: log with no internet, reopen, go back online, sync, edit, search and add a photo. It runs on Node's SQLite and a pretend connection, not the phone's.

## Limits

- The fake server keeps visits in memory, so it forgets them on restart.
- Sync runs only while the app is open.
- The fake server receives a photo's file name, not the image. A real API would need to upload it.
- Removed or replaced photos are not deleted from the phone.
- Only run on the iOS simulator so far. The Android version builds but has not been tried, and neither has the camera.

## What I'd do next

First, sync in the background, so visits go out even if the agent never reopens the app. After that: a real API, separate handling for visits the server rejects for good (today they retry forever), and photo upload.
