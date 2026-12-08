using System;
using UnityEngine;
using VAYRONA.Game;

namespace VAYRONA.UI
{
    public sealed class SpawnSelectionController : MonoBehaviour
    {
        public event Action<SpawnPoint> SpawnChosen;

        [SerializeField] private GameObject lastExitButton;
        [SerializeField] private GameObject stationButton;
        [SerializeField] private GameObject homeButton;
        [SerializeField] private GameObject familyHomeButton;
        [SerializeField] private GameObject factionButton;
        [SerializeField] private GameObject apartmentButton;

        private bool hasSpawned;

        public void Configure(bool characterHasSpawned)
        {
            hasSpawned = characterHasSpawned;
            SetVisible(lastExitButton, CharacterRules.IsSpawnAvailable(SpawnPoint.LastExit, hasSpawned));
            SetVisible(stationButton, true);
            // These locations are intentionally visible but locked for the first milestone.
            SetVisible(homeButton, true);
            SetVisible(familyHomeButton, true);
            SetVisible(factionButton, true);
            SetVisible(apartmentButton, true);
        }

        public void ChooseLastExit() => Choose(SpawnPoint.LastExit);
        public void ChooseStation() => Choose(SpawnPoint.Station);

        public void ChooseHome() => Locked(SpawnPoint.Home);
        public void ChooseFamilyHome() => Locked(SpawnPoint.FamilyHome);
        public void ChooseFaction() => Locked(SpawnPoint.Faction);
        public void ChooseApartment() => Locked(SpawnPoint.Apartment);

        private void Choose(SpawnPoint point)
        {
            if (!CharacterRules.IsSpawnAvailable(point, hasSpawned))
            {
                Debug.LogWarning("This spawn point is locked.");
                return;
            }
            SpawnChosen?.Invoke(point);
        }

        private void Locked(SpawnPoint point)
        {
            Debug.Log("Spawn point is not available yet: " + point);
        }

        private static void SetVisible(GameObject target, bool visible)
        {
            if (target != null) target.SetActive(visible);
        }
    }
}
