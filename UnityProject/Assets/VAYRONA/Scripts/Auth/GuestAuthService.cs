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
        public long expires_at;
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
    /// Supabase anonymous auth for the Unity prototype.
    /// Restore the session through Supabase before opening protected screens.
    /// PlayerPrefs is prototype-only storage: replace it with Android Keystore /
    /// iOS Keychain-backed storage before shipping a production build.
    /// </summary>
    public sealed class GuestAuthService : MonoBehaviour
    {
        private const string SessionKey = "vayrona.auth.session.v1";
        private const long ExpirySafetyWindowSeconds = 30;

        public AuthSession CurrentSession { get; private set; }
        public string LastError { get; private set; }

        public bool HasValidSession =>
            CurrentSession != null &&
            !string.IsNullOrEmpty(CurrentSession.access_token) &&
            CurrentSession.expires_at > DateTimeOffset.UtcNow.ToUnixTimeSeconds() + ExpirySafetyWindowSeconds;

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
                SetCommonHeaders(request);

                yield return request.SendWebRequest();

                if (request.result != UnityWebRequest.Result.Success)
                {
                    LastError = "Guest sign-in failed: " + request.error;
                    onError?.Invoke(LastError);
                    yield break;
                }

                var session = ParseSession(request.downloadHandler.text);
                if (!StoreSession(session))
                {
                    LastError = "Supabase returned an incomplete guest session.";
                    onError?.Invoke(LastError);
                    yield break;
                }

                LastError = null;
                onSuccess?.Invoke(CurrentSession);
            }
        }

        /// <summary>
        /// Loads the refresh token and exchanges it with Supabase. A local token
        /// alone is never treated as proof that the user is still signed in.
        /// </summary>
        public IEnumerator RestoreSession(Action<AuthSession> onSuccess, Action<string> onError)
        {
            if (!TryRestoreLocalSession())
            {
                const string message = "No saved guest session was found.";
                LastError = message;
                onError?.Invoke(message);
                yield break;
            }

            if (!SupabaseConfig.IsConfigured)
            {
                const string message = "Supabase key is not configured.";
                LastError = message;
                onError?.Invoke(message);
                yield break;
            }

            var body = JsonUtility.ToJson(new RefreshRequest
            {
                refresh_token = CurrentSession.refresh_token
            });

            using (var request = new UnityWebRequest(
                SupabaseConfig.ProjectUrl.TrimEnd('/') + "/auth/v1/token?grant_type=refresh_token", "POST"))
            {
                request.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(body));
                request.downloadHandler = new DownloadHandlerBuffer();
                SetCommonHeaders(request);

                yield return request.SendWebRequest();

                if (request.result != UnityWebRequest.Result.Success)
                {
                    LastError = "Session restore failed: " + request.error;
                    if (request.responseCode == 400 || request.responseCode == 401)
                        ClearLocalSession();
                    onError?.Invoke(LastError);
                    yield break;
                }

                var session = ParseSession(request.downloadHandler.text);
                if (!StoreSession(session))
                {
                    LastError = "Supabase returned an incomplete refreshed session.";
                    ClearLocalSession();
                    onError?.Invoke(LastError);
                    yield break;
                }

                LastError = null;
                onSuccess?.Invoke(CurrentSession);
            }
        }

        public IEnumerator SignOut(Action onComplete = null)
        {
            if (CurrentSession != null &&
                !string.IsNullOrEmpty(CurrentSession.access_token) &&
                SupabaseConfig.IsConfigured)
            {
                using (var request = new UnityWebRequest(
                    SupabaseConfig.ProjectUrl.TrimEnd('/') + "/auth/v1/logout", "POST"))
                {
                    request.downloadHandler = new DownloadHandlerBuffer();
                    SetCommonHeaders(request);
                    request.SetRequestHeader("Authorization", "Bearer " + CurrentSession.access_token);
                    yield return request.SendWebRequest();
                }
            }

            ClearLocalSession();
            onComplete?.Invoke();
        }

        /// <summary>
        /// Loads local data only. Call RestoreSession before allowing protected UI.
        /// </summary>
        public bool TryRestoreLocalSession()
        {
            if (!PlayerPrefs.HasKey(SessionKey))
                return false;

            try
            {
                CurrentSession = JsonUtility.FromJson<AuthSession>(PlayerPrefs.GetString(SessionKey));
            }
            catch (Exception)
            {
                ClearLocalSession();
                return false;
            }

            return CurrentSession != null && !string.IsNullOrEmpty(CurrentSession.refresh_token);
        }

        public void ClearLocalSession()
        {
            PlayerPrefs.DeleteKey(SessionKey);
            PlayerPrefs.Save();
            CurrentSession = null;
        }

        private static void SetCommonHeaders(UnityWebRequest request)
        {
            request.SetRequestHeader("Content-Type", "application/json");
            request.SetRequestHeader("apikey", SupabaseConfig.PublishableKey);
        }

        private static AuthSession ParseSession(string json)
        {
            var session = JsonUtility.FromJson<AuthSession>(json);
            if (session != null && session.expires_at <= 0 && session.expires_in > 0)
                session.expires_at = DateTimeOffset.UtcNow.ToUnixTimeSeconds() + session.expires_in;
            return session;
        }

        private bool StoreSession(AuthSession session)
        {
            if (session == null ||
                string.IsNullOrEmpty(session.access_token) ||
                string.IsNullOrEmpty(session.refresh_token) ||
                session.user == null ||
                string.IsNullOrEmpty(session.user.id))
                return false;

            if (session.expires_at <= 0 && session.expires_in > 0)
                session.expires_at = DateTimeOffset.UtcNow.ToUnixTimeSeconds() + session.expires_in;

            CurrentSession = session;
            PlayerPrefs.SetString(SessionKey, JsonUtility.ToJson(session));
            PlayerPrefs.Save();
            return true;
        }

        [Serializable]
        private sealed class RefreshRequest
        {
            public string refresh_token;
        }
    }
}
