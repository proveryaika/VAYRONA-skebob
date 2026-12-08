using UnityEngine;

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
    /// Lightweight screen router. Assign screen GameObjects in the Unity Inspector.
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
        public VayronaScreen CurrentScreen { get; private set; }

        public void Show(VayronaScreen target)
        {
            bool found = false;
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
    }
}
