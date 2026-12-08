using UnityEngine;

namespace VAYRONA.UI
{
    public sealed class GuestWarningController : MonoBehaviour
    {
        [SerializeField] private GameObject warningPanel;

        public void ShowWarning()
        {
            if (warningPanel != null) warningPanel.SetActive(true);
        }

        public void ConfirmWarning()
        {
            if (warningPanel != null) warningPanel.SetActive(false);
        }

        public void CancelWarning()
        {
            if (warningPanel != null) warningPanel.SetActive(false);
        }
    }
}
