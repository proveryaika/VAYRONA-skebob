using UnityEngine;

namespace VayronaMusic
{
    public static class VayronaConfig
    {
        // Set the Supabase publishable key here in your local Unity project.
        // Never use a secret or service_role key in an Android client.
        public const string SupabaseUrl = "https://prymfqmgptdmzbqwxhov.supabase.co";
        public const string SupabasePublishableKey = "PASTE_YOUR_SUPABASE_PUBLISHABLE_KEY_HERE";

        public const string ProfilesTable = "user_profiles";
        public const string InternalLoginDomain = "login.vayrona.invalid";
    }
}
