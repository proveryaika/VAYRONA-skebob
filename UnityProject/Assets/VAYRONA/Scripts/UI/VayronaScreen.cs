using UnityEngine;
using VAYRONA.Auth;

namespace VAYRONA.UI
{
    public enum VayronaScreen
    {
        Welcome,
        AccountLogin,
        ServerList,
        CharacterList,
        CharacterCreate,
        SpawnSelect,
        World
    }

    /// <summary>
    /// Lightweight screen router with a client-side auth gate.
    /// Database access must also be protected by Supabase RLS policies.
    /// </summary>
    public sealed class VayronaScreenRouter : MonoBehaviour
    {
        [System.Serializable]
        public sealed class ScreenEntry
        {
            public VayronaScreen screen;
            public GameObject root;
        }

        [SerializeField] private ScreenEntry[] screens;
        [SerializeField] private GuestAuthService authService;

        public VayronaScreen CurrentScreen { get; private set; }

        public void Show(VayronaScreen target)
        {
            if (RequiresAuthentication(target) &&
                (authService == null || !authService.HasValidSession))
            {
                Debug.LogWarning("Blocked protected screen without a valid Supabase session: " + target);
                target = VayronaScreen.Welcome;
            }

            bool found = false;
            if (screens == null)
            {
                Debug.LogWarning("VAYRONA screen list is not configured.");
                return;
            }

            foreach (var entry in screens)
            {
                if (entry == null || entry.root == null) continue;
                bool active = entry.screen == target;
                entry.root.SetActive(active);
                if (active) found = true;
            }

            if (found) CurrentScreen = target;
            else Debug.LogWarning("VAYRONA screen is not assigned: " + target);
        }

        private static bool RequiresAuthentication(VayronaScreen screen)
        {
            switch (screen)
            {
                case VayronaScreen.ServerList:
                case VayronaScreen.CharacterList:
                case VayronaScreen.CharacterCreate:
                case VayronaScreen.SpawnSelect:
                case VayronaScreen.World:
                    return true;
                default:
                    return false;
            }
        }
    }
}
