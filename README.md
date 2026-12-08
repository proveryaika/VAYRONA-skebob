# VAYRONA MUSIC

Android-first music app prototype. The current milestone contains a username/password entry flow and an empty music UI (no tracks or streaming yet).

## Unity setup
1. Open this repository in a Unity project (Unity Editor is required; it does not run natively on Android).
2. Copy the `Assets` folder into the Unity project's `Assets` folder.
3. Add `VayronaMusicApp` to the first scene, or let its runtime bootstrap create the UI.
4. In `Assets/Scripts/VayronaConfig.cs`, set the Supabase project URL and the project's **publishable** key. Never put a secret/service_role key in an Android build.
5. In Supabase Dashboard > Authentication > Providers > Email, turn **Confirm email OFF** for this username-only prototype. The app maps usernames internally to synthetic addresses under `login.vayrona.invalid`; users never enter or see an email address. This is not email-based account recovery.
6. Apply `supabase/migrations/202612080001_vayrona_music_profiles.sql` (or use the migration already applied to the connected project).

## Important prototype notes
- Passwords are sent only to Supabase Auth over HTTPS; the app does not store passwords.
- The prototype persists a refresh token in Unity PlayerPrefs to restore a session. PlayerPrefs is not encrypted. Before public release, replace this with Android Keystore-backed secure storage and add rate limiting / account recovery.
- Username is case-insensitive, 3–24 characters, letters, digits, underscore.
- Users who forget their password cannot recover it in this username-only prototype. Consider adding a recovery method before public launch.
- No songs, audio files, streaming, payments, or subscription enforcement are included yet.
- Unity Editor/build and Android device testing have not been performed in this environment.

## Supabase
Project URL: configure locally in `VayronaConfig.cs`.
Required table: `public.user_profiles` with RLS enabled. A migration is included.
