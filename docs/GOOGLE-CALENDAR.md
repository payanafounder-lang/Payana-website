# Trip calendar and Google Calendar

## What users get
- **My trips › Calendar** (`#calendar`): a month view of the trips you're hosting (green), going on (terracotta) or waiting to join (dashed yellow). Phones show coloured dots under the date.
- **Tap any date** to see that day's trips: cover photo, status, "Day 2 of 3", that day of the trip plan, and buttons for Trip details, Trip planner and (on the day) Trip day. A free future date offers **Create a trip starting this day**, which opens Create a trip with the date filled in.
- **Upcoming trips** list beside the calendar; tapping one jumps to its dates.
- **Google Calendar card**: Connect, "Add new trips automatically" (on by default), "Add all upcoming trips", Disconnect.
- **Automatic sync** when connected and auto-add is on:
  - you **create** a trip → added
  - a host **approves** your join request → added
  - the host **changes the dates** (Manage trip) → event moved
  - you **leave** the trip, or it's **cancelled** → event removed
  - past trips and trips still waiting for approval are never added
- Without connecting: **Add to Google Calendar** on the trip page and the calendar opens Google Calendar with the event filled in (title, all-day dates, plan, trip link). The user taps Save. This already works in the demo.

## How it's built
- Trips now carry real dates: `start` and `end` (`YYYY-MM-DD`, last day included). `dates` stays as the display label. Demo trips got dates matching their labels (all in November 2026).
- `assets/js/services/calendar.js`: dates helpers, Google Calendar link, connect/disconnect, add/update/remove, and the hooks `tripAdded`, `tripUpdated`, `tripRemoved` that screens call.
- `assets/js/views/calendar.js` + `assets/css/calendar.css`: the calendar screen, List/Calendar switch, Google Calendar buttons.
- Hooks: `views/create-trip.js` (publish), `views/trip-details.js` (approval, Add button), `views/manage.js` (date change, cancel, leave). Manage trip now edits dates with two date pickers.
- Events are all-day, titled "<Trip> trip · Payana", with the plan and trip link in the description, and tagged `extendedProperties.private.payanaTrip=<trip id>` so Payana can find its own events.

## Turning on real Google Calendar (test with the team)
1. Google Cloud Console → new project "Payana" → **APIs & Services › Library** → enable **Google Calendar API**.
2. **OAuth consent screen**: External, app name Payana, support email, logo; add scope `https://www.googleapis.com/auth/calendar.events`; add team members as **test users**.
3. **Credentials › Create credentials › OAuth client ID** → Web application → Authorised JavaScript origins: the site address (e.g. `https://withpayana.com`, and the Cloudflare preview address). Not `file://`: open the site from a web address.
4. Put the client ID in `assets/js/config.js` → `googleClientId`. It is not a secret.
5. Open My trips › Calendar → Connect Google Calendar → pick the Google account → allow.

Scope `calendar.events` lets Payana add, change and delete events only; it can't read calendar settings. Google treats it as a **sensitive scope**: before opening to the public, the consent screen needs Google's verification (privacy policy URL, domain verification, demo video). Allow a few weeks.

## Before launch: move sync to the server
The browser version only works while the traveller has Payana open: their access token lasts about an hour and is kept in memory. But approvals usually happen when the **host** acts, while the traveller is away. For production:
- Use the OAuth **authorization-code flow** (offline access) so the backend receives a **refresh token**; store it encrypted per user (`calendar_connections`: user_id, google_sub, refresh_token_encrypted, auto_add, connected_at).
- Store events per trip and user (`calendar_events`: user_id, trip_id, google_event_id, synced_at).
- Run add/update/remove from the server when the trip events happen (trip created, request approved, dates changed, member left, trip cancelled). Retry failures and drop the connection if Google says the token was revoked.
- Disconnect should revoke the token and delete the stored one. Events already in the user's calendar stay (they own them); say so in the UI (it already does).
- Mention Google Calendar in the Privacy Policy (what we write to it, how to disconnect).
