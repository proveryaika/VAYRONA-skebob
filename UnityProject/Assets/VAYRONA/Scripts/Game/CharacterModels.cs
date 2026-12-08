using System;
using System.Collections.Generic;

namespace VAYRONA.Game
{
    public enum SpawnPoint
    {
        Station,
        LastExit,
        Home,
        FamilyHome,
        Faction,
        Apartment
    }

    [Serializable]
    public sealed class CharacterSummary
    {
        public string id;
        public string account_id;
        public string character_name;
        public int slot;
        public bool has_spawned;
    }

    public static class CharacterRules
    {
        public const int MaxCharactersPerAccount = 3;

        public static IReadOnlyList<SpawnPoint> GetAvailableSpawns(bool hasSpawned)
        {
            return hasSpawned
                ? new[] { SpawnPoint.LastExit, SpawnPoint.Station }
                : new[] { SpawnPoint.Station };
        }

        public static bool CanCreateCharacter(int currentCount)
        {
            return currentCount >= 0 && currentCount < MaxCharactersPerAccount;
        }

        public static bool IsSpawnAvailable(SpawnPoint point, bool hasSpawned)
        {
            if (point == SpawnPoint.Station) return true;
            if (point == SpawnPoint.LastExit) return hasSpawned;
            return false; // Home/family/faction/apartment remain locked for the first milestone.
        }
    }
}
