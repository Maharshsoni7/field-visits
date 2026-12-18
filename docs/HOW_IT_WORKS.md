# How Field Visits works

The main idea: **save on the phone first, send to the server afterwards.** Saving never needs the internet. Sending is a separate step that is allowed to fail and try again.

## In simple words

Think of the app as a notebook and a postman.

- **Notebook:** the phone's database
- **Postman:** sync
- **Office:** the server

### How it works

1. The agent visits a shop and taps **Save**.
2. The app writes the visit in the notebook straight away. Now it is safe.
3. The postman checks if there is internet.
   - **Yes:** he takes the visit to the office, and the app marks it "synced".
   - **No:** the visit stays in the notebook, and he tries again later.
4. When the internet comes back, he delivers everything that is waiting.

The cloud icon means "not delivered yet". No icon means "delivered".

### Common questions

| Question | Answer |
| --- | --- |
| What if there is no internet? | The visit still saves. It is sent later |
| What if the app closes? | The visit is still in the notebook. The postman tries again when the app opens |
| What if the same visit is sent twice? | Each visit has its own ID, so the office keeps only one |
| What if a visit is edited? | The notebook is updated, and the postman delivers the new version |

### Which function does what

| In simple words | Function |
| --- | --- |
| Write in the notebook | `addVisit()` |
| Show the list on screen | `refresh()` |
| Call the postman | `syncNow()` |
| Is there internet? | `isOnline()` |
| Deliver to the office | `sendVisit()` |
| Mark as delivered | `markSynced()` |

### The whole app in one line

> Save on the phone first, send to the server later, and keep trying until it is delivered.

## Follow one visit, step by step

This follows one visit, "Corner Store", from the Save button to the server. There are three places to remember:

```
SCREEN   App.tsx         what the agent sees
PHONE    db.ts           SQLite, where visits are kept safe
SERVER   fakeServer.ts   where visits must end up
```

`sync.ts` is the delivery person who carries visits from PHONE to SERVER.

### Part 1: Tap Save (the same online or offline)

```
Agent taps Save
      |
      v
save()             VisitForm.tsx   Are shop name and outcome filled in?
      |
      v
saveVisit()        App.tsx         Adds id, time and status "waiting"
      |
      v
addVisit()         db.ts           Writes to the PHONE. The visit is now safe
      |
      v
refresh()          App.tsx         SCREEN shows Corner Store with the cloud icon
      |
      v
syncNow()          sync.ts         Calls the delivery person
```

The PHONE now has: `Corner Store | waiting`

### Part 2: The delivery person works

```
syncNow()
      |
      v
getUnsyncedVisits()      Which visits are "waiting"? Corner Store
      |
      v
isOnline()               Is there internet?
      |
      +-- YES --> sendVisit()      Send it to the SERVER
      |               |
      |               v
      |           markSynced()     PHONE: waiting becomes synced
      |               |
      |               v
      |           refresh()        The cloud icon disappears
      |
      +-- NO ---> Send nothing. The visit stays "waiting"
                      |
                      v
                  Try again after 2s, 4s, 8s, up to 60s
```

### Part 3: The internet comes back

```
Internet returns
      |
      v
addNetworkStateListener()   App.tsx notices
      |
      v
syncNow()                   Part 2 runs again, now on the YES path
```

If the app was closed while offline, nothing is lost. When it opens again, `useEffect` in `App.tsx` calls `syncNow()`, which finds the waiting visit and sends it.

### The same visit over time, starting offline

| Time | What happens | PHONE | SERVER | Cloud icon |
| --- | --- | --- | --- | --- |
| 10:00 | Saved with no internet | `waiting` | nothing | shown |
| 10:01 | Tries again, still offline | `waiting` | nothing | shown |
| 10:05 | Internet returns, visit is sent | `synced` | Corner Store | gone |

### Remember just this

1. **Save** puts the visit on the PHONE as `waiting`.
2. **Sync** sends every `waiting` visit to the SERVER.
3. **Success** changes it to `synced`. **Failure** changes nothing, so it is tried again.

The sections below explain each part in more detail.

## 1. The big picture

```mermaid
flowchart LR
  Agent([Agent]) --> Form[VisitForm.tsx]
  Form -->|onSave| App[App.tsx]
  App -->|addVisit or updateVisit| DB[(SQLite on the phone)]
  DB -->|today's visits| App
  App --> List[VisitList.tsx]
  App -->|syncNow| Sync[sync.ts]
  Sync -->|read unsynced, mark synced| DB
  Sync -->|sendVisit| Server[fakeServer.ts]
```

| File | Job |
| --- | --- |
| `App.tsx` | Home screen. Connects the form, database and sync |
| `src/VisitForm.tsx` | Form to log or edit a visit |
| `src/VisitList.tsx` | Draws the list |
| `src/SearchBar.tsx` | Search field |
| `src/db.ts` | All SQL. The only file that touches the database |
| `src/sync.ts` | Sends unsynced visits and retries |
| `src/fakeServer.ts` | Pretends to be the server, and checks the internet |
| `src/visits.ts` | The shape of a visit, the outcomes, and what "today" means |

The form and list do not know about the database, and `sync.ts` does not know about the screens. That makes each part easy to read and test alone.

## 2. What happens when Save is tapped

```mermaid
sequenceDiagram
  actor Agent
  participant Form as VisitForm.save
  participant App as App.saveVisit
  participant DB as SQLite
  participant Sync as sync.syncNow
  participant Server as Fake server

  Agent->>Form: Tap Save
  Form->>Form: Check shop name and outcome
  Form->>App: onSave(shopName, outcome, note)
  App->>App: keepPhoto, copy the photo if there is one
  App->>DB: addVisit, status waiting
  DB-->>App: Saved on the phone
  App->>App: Close the form
  App->>DB: refresh, read today's visits
  DB-->>App: List with the new visit and cloud icon
  App->>Sync: syncNow
  Sync->>DB: getUnsyncedVisits
  Sync->>Server: sendVisit
  Server-->>Sync: Success
  Sync->>DB: markSynced
  Sync->>App: onChange, which is refresh
  App-->>Agent: Cloud icon disappears
```

The same steps with the function called each time:

| Step | Function | What it does |
| --- | --- | --- |
| 1 | `save()` in `VisitForm.tsx` | Shows a message and stops if the shop name or outcome is missing. Trims extra spaces. Disables the button so a double tap cannot save twice |
| 2 | `saveVisit()` in `App.tsx` | New visit: adds an `id`, the time and `status: 'waiting'`. Edit: keeps the same `id` and time |
| 3 | `keepPhoto()` in `photos.ts` | Copies a new photo to permanent storage |
| 4 | `addVisit()` or `updateVisit()` in `db.ts` | Writes to SQLite. **From here the visit is safe** |
| 5 | `setFormOpen(false)` | Closes the form, only after the write worked |
| 6 | `refresh()` in `App.tsx` | Reads the list and the unsynced count again |
| 7 | `syncNow()` in `sync.ts` | Starts sending. The agent does not wait for it |

If step 3 or 4 fails, the form stays open with the text still in it and shows "Could not save on this phone. Please try again."

## 3. How data is stored

One SQLite file, `visits.db`, with one table:

```mermaid
erDiagram
  VISITS {
    TEXT id PK "unique id made on the phone"
    TEXT shopName
    TEXT outcome "one of four choices"
    TEXT note "empty when there is none"
    INTEGER createdAt "time in milliseconds"
    TEXT status "waiting or synced"
    TEXT photo "file name, empty when there is none"
  }
```

An example row:

| id | shopName | outcome | note | createdAt | status | photo |
| --- | --- | --- | --- | --- | --- | --- |
| `3f2b...` | Corner Store | Order placed | Ask for Sam | 1797000000000 | waiting | `9c1d...jpg` |

The photo itself is a file in the app's documents folder. Before saving, `keepPhoto()` in `src/photos.ts` copies it there from the temporary folder. The table stores only the file name.

The SQL used, all in `src/db.ts`:

| Function | SQL | Used for |
| --- | --- | --- |
| `addVisit` | `INSERT` | A new visit |
| `updateVisit` | `UPDATE`, and sets `waiting` again | An edit, so the change is sent too |
| `getTodaysVisits` | `SELECT` between two midnights, newest first | The list |
| `getUnsyncedVisits` | `SELECT` where not synced, oldest first, any day | Sync |
| `countUnsyncedVisits` | `SELECT COUNT(*)` | "3 not synced yet" |
| `markSynced` | `UPDATE` to `synced` | After the server accepts it |

Values are passed separately with `?`, never joined into the SQL text, so a shop name with quotes cannot break the query.

A visit has only two states:

```mermaid
stateDiagram-v2
  [*] --> waiting: Save
  waiting --> synced: Server accepts it
  waiting --> waiting: Offline or failed, try again
  synced --> waiting: Agent edits it
```

## 4. How the list works

1. `getTodaysVisits()` reads all of today's visits in one query. There is **no pagination**, because the data is already on the phone and one day is a short list.
2. The search text filters those visits by shop name, in memory. Search works offline.
3. `FlatList` draws only the rows near the screen, so a very long list still scrolls smoothly.
4. A visit with `status = 'waiting'` shows the crossed-out cloud icon. No icon means synced.

The screen never keeps its own version of the truth. After every change, it reads the database again.

## 5. How sync works

```mermaid
flowchart TD
  Start([syncNow]) --> Running{Already running?}
  Running -->|Yes| Again[Remember to run once more]
  Running -->|No| Read[Read unsynced visits]
  Read --> More{Any left to try?}
  More -->|Yes| Online{Internet?}
  Online -->|No| Wait[Wait, then try again]
  Online -->|Yes| Send[Send up to 10 visits together]
  Send --> Mark[Mark the successful ones synced]
  Mark --> More
  More -->|No| Repeat{Asked to run once more?}
  Repeat -->|Yes| Read
  Repeat -->|No| Ok{Did all succeed?}
  Ok -->|Yes| Done([Done])
  Ok -->|No| Wait
  Wait -->|2s, 4s, 8s, up to 60s| Start
```

Sync starts when:

- the app opens, or comes back to the front
- a visit is saved or edited
- the internet returns
- **Retry now** is tapped
- the retry timer ends

## 6. What happens offline

```mermaid
sequenceDiagram
  actor Agent
  participant App
  participant DB as SQLite
  participant Sync as sync.ts
  participant Server as Fake server

  Note over App,Server: No internet
  Agent->>App: Save a visit
  App->>DB: Write it, status waiting
  App-->>Agent: Shown in the list with the cloud icon
  App->>Sync: syncNow
  Sync->>Sync: isOnline is false, so send nothing
  Sync->>Sync: Try again in 2s, 4s, 8s, up to 60s
  Note over App,Server: Internet returns
  App->>Sync: Network listener calls syncNow
  Sync->>Server: sendVisit
  Server-->>Sync: Success
  Sync->>DB: markSynced
  App-->>Agent: Cloud icon disappears
```

If the app is closed while offline, the visit is still in SQLite. Next time the app opens, sync finds it and sends it.

## 7. Why it was built this way

| Choice | Why |
| --- | --- |
| Save to the phone before sending | If sending came first, no signal would mean no visit |
| SQLite | Survives restarts, handles many rows, and can find "today" or "not synced" directly. With one big JSON value, every change would rewrite everything |
| The phone makes the `id` | It works offline. The server saves by `id`, so sending a visit twice does not create two |
| `markSynced` also checks the content | If a visit is edited while being sent, the late reply must not mark the new version as synced |
| Only one sync at a time | Two runs at once would send the same visits twice for no reason |
| Growing retry gaps | Trying every second wastes battery, and could overload a real server |
| 10 second limit | On weak signal a request can hang forever and block everything behind it |
| 10 visits at a time | 1000 visits one by one would take about 10 minutes with the fake server's 0.6 second delay |
| Unsynced visits from any day | A visit logged late yesterday with no signal must still be sent |

## 8. Limits

- The server is fake. It keeps visits in memory and forgets them when the app restarts. The internet check is real.
- Sync works only while the app is open.
- Visits that have not synced exist only on the phone. Deleting the app loses them.
- A visit the server always refuses would be retried forever.
