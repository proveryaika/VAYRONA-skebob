using UnityEngine;

namespace VAYRONA.Game
{
    /// <summary>
    /// Places the selected character at a configured spawn marker in the active scene.
    /// Create empty GameObjects in the Unity scene and assign them in the Inspector.
    /// </summary>
    public sealed class WorldSpawnController : MonoBehaviour
    {
        [SerializeField] private Transform stationSpawn;
        [SerializeField] private Transform lastExitSpawn;

        public bool TrySpawn(GameObject player, SpawnPoint point)
        {
            if (player == null) return false;

            Transform marker = point == SpawnPoint.Station ? stationSpawn :
                point == SpawnPoint.LastExit ? lastExitSpawn : null;

            if (marker == null)
            {
                Debug.LogWarning("No spawn marker assigned for: " + point);
                return false;
            }

            player.transform.SetPositionAndRotation(marker.position, marker.rotation);
            return true;
        }
    }
}
