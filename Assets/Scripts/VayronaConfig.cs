using UnityEngine;

namespace VayronaMusic
{
    public static class VayronaConfig
    {
        // This is a public client key. Never place a secret/service_role key in the app.
        public const string SupabaseUrl = "https://prymfqmgptdmzbqwxhov.supabase.co";
        public const string SupabasePublishableKey = "sb_publishable_UX4shpvjQ2sJ9XdQZ-uNzQ_xkiCRO7C";

        public const string ProfilesTable = "user_profiles";
        public const string InternalLoginDomain = "login.vayrona.invalid";
    }
}
