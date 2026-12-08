using System.Collections;
using UnityEngine;
using VAYRONA.UI;

namespace VAYRONA.Auth
{
    /// <summary>
    /// Connects Supabase session restoration/sign-in/sign-out to the screen router.
    /// Attach this component to a scene object and assign both references in the Inspector.
    /// </summary>
    public sealed class VayronaAuthBootstrap : MonoBehaviour
    {
        [SerializeField] private GuestAuthService authService;
        [SerializeField] private VayronaScreenRouter screenRouter;

        private IEnumerator Start()
        {
            if (authService == null || screenRouter == null)
            {
                Debug.LogError("VAYRONA auth bootstrap is missing Inspector references.");
                yield break;
            }

            screenRouter.Show(VayronaScreen.Welcome);
            yield return StartCoroutine(authService.RestoreSession(
                _ => screenRouter.Show(VayronaScreen.ServerList),
                error =>
                {
                    Debug.Log("No restorable VAYRONA session: " + error);
                    screenRouter.Show(VayronaScreen.Welcome);
                }));
        }

        // Wire this method to the guest sign-in button in the Unity Inspector.
        public void SignInAsGuest()
        {
            if (authService == null || screenRouter == null)
            {
                Debug.LogError("VAYRONA auth bootstrap is not configured.");
                return;
            }

            StartCoroutine(authService.SignInAsGuest(
                _ => screenRouter.Show(VayronaScreen.ServerList),
                error => Debug.LogError("VAYRONA guest sign-in failed: " + error)));
        }

        // Wire this method to the sign-out button in the Unity Inspector.
        public void SignOut()
        {
            if (authService == null || screenRouter == null)
                return;

            StartCoroutine(authService.SignOut(
                () => screenRouter.Show(VayronaScreen.Welcome)));
        }
    }
}
