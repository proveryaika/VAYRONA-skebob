# Working on VAYRONA from an Android phone

You can review and edit source files from the GitHub mobile app or a browser.

## What can be done on the phone
- Read and edit C# and SQL files.
- Review commits and project structure.
- Update documentation and configuration placeholders.
- Manage issues and planned tasks.

## What still needs a Unity build environment
- Create and edit the actual 3D scenes in Unity.
- Import and configure models, materials, lighting, and animations.
- Run the Android build pipeline and produce a tested APK.

A phone-only workflow can prepare the source, but it cannot honestly promise a finished Unity APK from these files alone.

## Current prototype limitations
- Guest sign-in sample does not yet implement refresh-token rotation or production-grade secure token storage.
- Google and VK identity linking are not implemented.
- Database migration is committed to GitHub but has not been applied to the connected Supabase project.
- Character CRUD API, server status polling, and real multiplayer networking are not implemented.
- The station scene and player assets still need to be created in Unity.
