using System;
using System.Collections;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;
using VAYRONA.Config;

namespace VAYRONA.Auth
{
    [Serializable]
    public sealed class AuthSession
    {
        public string access_token;
        public string refresh_token;
        public int expires_in;
        public string token_type;
        public AuthUser user;
    }

    [Serializable]
    public sealed class AuthUser
    {
        public string id;
        public string aud;
        public string role;
    }

    /// <summary>
    /// Minimal anonymous sign-in client. For production, add refresh-token rotation,
    /// expiry handling, sign-out, and identity linking before release.
    /// </summary>
    public sealed class GuestAuthService : MonoBehaviour
    {
        private const string SessionKey = "vayrona.auth.session.v1";

        public AuthSession CurrentSession { get; private set; }
        public string LastError { get; private set; }

        public IEnumerator SignInAsGuest(Action<AuthSession> onSuccess, Action<string> onError)
        {
            if (!SupabaseConfig.IsConfigured)
            {
                const string message = "Supabase key is not configured.";
                LastError = message;
                onError?.Invoke(message);
                yield break;
            }

            var url = SupabaseConfig.ProjectUrl.TrimEnd('/') + "/auth/v1/signup";
            using (var request = new UnityWebRequest(url, "POST"))
            {
                request.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes("{}"));
                request.downloadHandler = new DownloadHandlerBuffer();
                request.SetRequestHeader("Content-Type", "application/json");
                request.SetRequestHeader("apikey", SupabaseConfig.PublishableKey);

                yield return request.SendWebRequest();

                if (request.result != UnityWebRequest.Result.Success)
                {
                    LastError = "Guest sign-in failed: " + request.error;
                    onError?.Invoke(LastError);
                    yield break;
                }

                var session = JsonUtility.FromJson<AuthSession>(request.downloadHandler.text);
                if (session == null || string.IsNullOrEmpty(session.access_token) ||
                    session.user == null || string.IsNullOrEmpty(session.user.id))
                {
                    LastError = "Supabase returned an incomplete guest session.";
                    onError?.Invoke(LastError);
                    yield break;
                }

                CurrentSession = session;
                PlayerPrefs.SetString(SessionKey, JsonUtility.ToJson(session));
                PlayerPrefs.Save();
                onSuccess?.Invoke(session);
            }
        }

        public bool TryRestoreLocalSession()
        {
            if (!PlayerPrefs.HasKey(SessionKey))
                return false;

            var json = PlayerPrefs.GetString(SessionKey);
            CurrentSession = JsonUtility.FromJson<AuthSession>(json);
            return CurrentSession != null && !string.IsNullOrEmpty(CurrentSession.access_token);
        }

        public void ClearLocalSession()
        {
            PlayerPrefs.DeleteKey(SessionKey);
            PlayerPrefs.Save();
            CurrentSession = null;
        }
    }
}
