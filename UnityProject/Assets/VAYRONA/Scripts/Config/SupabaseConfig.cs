using UnityEngine;

namespace VAYRONA.Config
{
    /// <summary>
    /// Public client configuration only. Never place a Supabase service-role key here.
    /// </summary>
    public static class SupabaseConfig
    {
        public const string ProjectUrl = "https://prymfqmgptdmzbqwxhov.supabase.co";

        // Replace with the project's publishable key (sb_publishable_...) or legacy anon key.
        // This is a public client key; database access must be protected by RLS.
        public const string PublishableKey = "REPLACE_WITH_SUPABASE_PUBLISHABLE_OR_ANON_KEY";

        public static bool IsConfigured =>
            !string.IsNullOrWhiteSpace(ProjectUrl) &&
            !PublishableKey.StartsWith("REPLACE_", System.StringComparison.Ordinal);
    }
}
