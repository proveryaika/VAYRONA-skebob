# VAYRONA Supabase Auth setup

The client is a Unity Android app, so protected navigation is implemented as a screen guard rather than web middleware.

## Supabase project setup

1. Open the VAYRONA Supabase project.
2. In Authentication settings, enable anonymous sign-ins for the guest-account flow.
3. Copy the project's publishable key (or legacy anon key) into `Scripts/Config/SupabaseConfig.cs`.
4. Never put a service-role or secret key in the Unity client.
5. Apply migrations in order: `0001_vayrona_core.sql`, then `0002_data_api_grants.sql`.

The grants migration makes the required tables available to the Data API. RLS remains responsible for restricting rows to the signed-in user.

## Unity scene wiring

1. Add `GuestAuthService` to a persistent scene GameObject.
2. Add `VayronaScreenRouter` and assign the screen roots in its Inspector.
3. Add `VayronaAuthBootstrap` and assign the auth service and screen router references.
4. Connect the guest sign-in button to `VayronaAuthBootstrap.SignInAsGuest`.
5. Connect the sign-out button to `VayronaAuthBootstrap.SignOut`.
6. The bootstrap restores the saved session before opening `ServerList`; otherwise it stays on `Welcome`.
7. The router blocks `ServerList`, `CharacterList`, `CharacterCreate`, `SpawnSelect`, and `World` unless the auth service has a current session.

## Security notes

- The screen guard is a user-experience layer, not a security boundary. Keep RLS enabled and enforce ownership in the database for every user-owned table.
- The current prototype stores the refresh token using Unity PlayerPrefs. That is not secure storage. Before production, replace it with Android Keystore / iOS Keychain-backed storage and test token rotation on real devices.
- Anonymous accounts are not recoverable if their local refresh token is lost. Add account linking before users rely on guest accounts for long-term progress.
- This starter flow does not yet implement Google/VK identity linking.
