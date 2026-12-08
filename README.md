# VAYRONA MUSIC

Android-first music app prototype. The current milestone contains a username/password entry flow and an empty music UI (no tracks or streaming yet).

## Unity setup
1. Open this repository in a Unity project (Unity Editor is required; it does not run natively on Android).
2. Copy the `Assets` folder into the Unity project's `Assets` folder.
3. Add `VayronaMusicApp` to the first scene, or let its runtime bootstrap create the UI.
4. In `Assets/Scripts/VayronaConfig.cs`, set the Supabase project URL and the project's **publishable** key. Never put a secret/service_role key in an Android build.
5. The deployed `username-register` Edge Function creates confirmed Auth users server-side. The app maps usernames internally to synthetic addresses under `login.vayrona.invalid`; users never enter or see an email address.
6. Apply `supabase/migrations/202612080001_vayrona_music_profiles.sql` (already applied to the connected project).

## Important prototype notes
- Passwords are sent over HTTPS to the `username-register` Edge Function, which uses the server-side Supabase Auth Admin API; passwords are never stored in the profile table or app preferences.
- The synthetic email is an internal Supabase Auth identifier only. Users register and sign in with username + password.
- The prototype persists a refresh token in Unity PlayerPrefs to restore a session. PlayerPrefs is not encrypted. Before public release, replace this with Android Keystore-backed secure storage and add rate limiting / account recovery.
- Username is case-insensitive, 3–24 characters, letters, digits, underscore.
- Users who forget their password cannot recover it in this username-only prototype. Consider adding a recovery method before public launch.
- No songs, audio files, streaming, payments, or subscription enforcement are included yet.
- Unity Editor/build and Android device testing have not been performed in this environment.

## Supabase
Project URL: configure locally in `VayronaConfig.cs`.
Required table: `public.user_profiles` with RLS enabled. A migration is included.
