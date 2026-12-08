using UnityEngine;

namespace VAYRONA.Config
{
    /// <summary>
    /// Public client configuration only. Never place a Supabase service-role key here.
    /// </summary>
    public static class SupabaseConfig
    {
        public const string ProjectUrl = "https://prymfqmgptdmzbqwxhov.supabase.co";

        // Public publishable key. Database access must be protected by RLS.
        public const string PublishableKey = "sb_publishable_UX4shpvjQ2sJ9XdQZ-uNzQ_xkiCRO7C";

        public static bool IsConfigured =>
            !string.IsNullOrWhiteSpace(ProjectUrl) &&
            !PublishableKey.StartsWith("REPLACE_", System.StringComparison.Ordinal);
    }
}
