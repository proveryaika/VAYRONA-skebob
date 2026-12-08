# VAYRONA CRMP — Android starter

This repository contains the first Unity/C# starter layer for VAYRONA CRMP.

## Target
- Android
- Unity (free Personal tier, subject to Unity eligibility terms)
- Supabase Auth + Postgres
- GitHub as the source repository

## Current scope
- Project architecture and setup notes
- Supabase anonymous sign-in REST client
- Session persistence for the current app installation
- Character/spawn domain models and client-side UI flow contracts

## Important
This is a source-code starter, not a finished APK or a complete 3D game. A Unity editor/build environment is still required to create scenes, import assets, and produce an Android APK. You can keep editing the repository from an Android phone, but compiling a full Unity project is not realistically supported on-device.

## Setup
1. Create a Unity 3D project using a Unity version supported by your Android build tools.
2. Copy the contents of `UnityProject/Assets/VAYRONA` into the matching Assets folder.
3. In `Scripts/Config/SupabaseConfig.cs`, set the project URL and publishable/anon key. Never put a service-role key in the client or GitHub.
4. Apply the SQL migration in `supabase/migrations` to your Supabase project.
5. Configure Google OAuth in Supabase when ready. VK ID requires a separate OAuth integration and provider configuration.
6. Build an Android test APK from Unity.

## Authentication design
- Guest uses Supabase anonymous auth.
- The auth session is saved locally so it survives app restarts on the same installation.
- Clearing app data or uninstalling may remove that local session; an unlinked guest account cannot be recovered.
- Google/VK accounts should be linked to an existing guest identity when upgrading, rather than silently creating a second profile.
- Account login is a unique account handle; character names are separate.

## First milestone
Build and test the login flow, account handle setup, server selection, three-character limit, and spawn availability rules before creating the full 3D map.
