using System;
using System.Collections;
using System.Text;
using System.Text.RegularExpressions;
using UnityEngine;
using UnityEngine.Networking;
using UnityEngine.UI;
using UnityEngine.EventSystems;

namespace VayronaMusic
{
    [Serializable] public class AuthUser { public string id; }
    [Serializable] public class AuthSession { public string access_token; public string refresh_token; public AuthUser user; }

    public class VayronaMusicApp : MonoBehaviour
    {
        const string RefreshKey = "vayrona.refresh.v1";
        const string UsernameKey = "vayrona.username.v1";

        Canvas canvas;
        Font font;
        InputField usernameField, passwordField;
        Text statusText;
        bool isRegister = true;
        string activeUsername = "";

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]
        static void Bootstrap()
        {
            if (FindObjectOfType<VayronaMusicApp>() != null) return;
            var go = new GameObject("VAYRONA MUSIC App");
            DontDestroyOnLoad(go);
            go.AddComponent<VayronaMusicApp>();
        }

        void Awake()
        {
            font = Resources.GetBuiltinResource<Font>("Arial.ttf");
            BuildEventSystem();
            BuildCanvas();
            TryRestoreSession();
        }

        void BuildEventSystem()
        {
            if (FindObjectOfType<EventSystem>() != null) return;
            var go = new GameObject("EventSystem");
            go.AddComponent<EventSystem>();
            go.AddComponent<StandaloneInputModule>();
        }

        void BuildCanvas()
        {
            var go = new GameObject("VayronaCanvas");
            go.transform.SetParent(transform, false);
            canvas = go.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvas.sortingOrder = 20;
            go.AddComponent<CanvasScaler>().uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            go.GetComponent<CanvasScaler>().referenceResolution = new Vector2(1080, 1920);
            go.GetComponent<CanvasScaler>().matchWidthOrHeight = 0.5f;
            go.AddComponent<GraphicRaycaster>();
            ShowAuth();
        }

        void ClearCanvas()
        {
            for (int i = canvas.transform.childCount - 1; i >= 0; i--)
                Destroy(canvas.transform.GetChild(i).gameObject);
        }

        GameObject Panel(Transform parent, string name, Color color, Vector2 size)
        {
            var go = new GameObject(name, typeof(RectTransform), typeof(Image));
            go.transform.SetParent(parent, false);
            var rt = go.GetComponent<RectTransform>();
            rt.sizeDelta = size;
            go.GetComponent<Image>().color = color;
            return go;
        }

        Text AddText(Transform parent, string value, int size, Color color, TextAnchor align = TextAnchor.MiddleLeft)
        {
            var go = new GameObject("Text", typeof(RectTransform), typeof(Text));
            go.transform.SetParent(parent, false);
            var t = go.GetComponent<Text>();
            t.font = font; t.text = value; t.fontSize = size; t.color = color;
            t.alignment = align; t.horizontalOverflow = HorizontalWrapMode.Wrap;
            t.verticalOverflow = VerticalWrapMode.Overflow;
            t.supportRichText = false;
            return t;
        }

        InputField AddInput(Transform parent, string hint, bool secret)
        {
            var go = new GameObject("Input_" + hint, typeof(RectTransform), typeof(Image), typeof(InputField), typeof(LayoutElement));
            go.transform.SetParent(parent, false);
            go.GetComponent<Image>().color = new Color(0.15f, 0.13f, 0.19f);
            go.GetComponent<LayoutElement>().preferredHeight = 112;
            var rt = go.GetComponent<RectTransform>();
            rt.sizeDelta = new Vector2(900, 112);
            var text = AddText(go.transform, "", 34, Color.white);
            text.rectTransform.anchorMin = Vector2.zero; text.rectTransform.anchorMax = Vector2.one;
            text.rectTransform.offsetMin = new Vector2(28, 12); text.rectTransform.offsetMax = new Vector2(-28, -12);
            var placeholder = AddText(go.transform, hint, 32, new Color(0.62f, 0.58f, 0.68f));
            placeholder.rectTransform.anchorMin = Vector2.zero; placeholder.rectTransform.anchorMax = Vector2.one;
            placeholder.rectTransform.offsetMin = new Vector2(28, 12); placeholder.rectTransform.offsetMax = new Vector2(-28, -12);
            var field = go.GetComponent<InputField>();
            field.textComponent = text; field.placeholder = placeholder;
            field.contentType = secret ? InputField.ContentType.Password : InputField.ContentType.Standard;
            field.characterLimit = secret ? 128 : 24;
            return field;
        }

        Button AddButton(Transform parent, string label, Action action, bool primary = true)
        {
            var go = new GameObject("Button_" + label, typeof(RectTransform), typeof(Image), typeof(Button), typeof(LayoutElement));
            go.transform.SetParent(parent, false);
            go.GetComponent<Image>().color = primary ? new Color(0.48f, 0.20f, 0.83f) : new Color(0.19f, 0.16f, 0.24f);
            go.GetComponent<LayoutElement>().preferredHeight = 112;
            var text = AddText(go.transform, label, 34, Color.white, TextAnchor.MiddleCenter);
            text.rectTransform.anchorMin = Vector2.zero; text.rectTransform.anchorMax = Vector2.one;
            text.rectTransform.offsetMin = Vector2.zero; text.rectTransform.offsetMax = Vector2.zero;
            go.GetComponent<Button>().onClick.AddListener(() => action());
            return go.GetComponent<Button>();
        }

        Transform CreateColumn()
        {
            var go = new GameObject("Content", typeof(RectTransform), typeof(VerticalLayoutGroup), typeof(ContentSizeFitter));
            go.transform.SetParent(canvas.transform, false);
            var rt = go.GetComponent<RectTransform>();
            rt.anchorMin = new Vector2(0.07f, 0.05f); rt.anchorMax = new Vector2(0.93f, 0.95f);
            rt.offsetMin = Vector2.zero; rt.offsetMax = Vector2.zero;
            var layout = go.GetComponent<VerticalLayoutGroup>();
            layout.spacing = 24; layout.padding = new RectOffset(10, 10, 24, 24);
            layout.childControlWidth = true; layout.childControlHeight = false;
            layout.childForceExpandWidth = true; layout.childForceExpandHeight = false;
            go.GetComponent<ContentSizeFitter>().verticalFit = ContentSizeFitter.FitMode.PreferredSize;
            return go.transform;
        }

        void AddGap(Transform p, float h)
        {
            var go = new GameObject("Space", typeof(RectTransform), typeof(LayoutElement));
            go.transform.SetParent(p, false);
            go.GetComponent<LayoutElement>().preferredHeight = h;
        }

        void ShowAuth()
        {
            ClearCanvas();
            var bg = Panel(canvas.transform, "Background", new Color(0.055f, 0.045f, 0.075f), Vector2.zero);
            var br = bg.GetComponent<RectTransform>();
            br.anchorMin = Vector2.zero; br.anchorMax = Vector2.one; br.offsetMin = Vector2.zero; br.offsetMax = Vector2.zero;
            var col = CreateColumn();
            AddGap(col, 150);
            var logo = AddText(col, "◈  VAYRONA MUSIC", 58, new Color(0.78f, 0.55f, 1f), TextAnchor.MiddleCenter);
            logo.fontStyle = FontStyle.Bold;
            AddText(col, isRegister ? "Создай свой аккаунт" : "С возвращением", 42, Color.white, TextAnchor.MiddleCenter);
            AddText(col, "Музыка начинается с тебя", 27, new Color(0.72f, 0.68f, 0.78f), TextAnchor.MiddleCenter);
            AddGap(col, 34);
            usernameField = AddInput(col, "Придуманное имя", false);
            passwordField = AddInput(col, "Пароль (не менее 8 символов)", true);
            AddText(col, "Имя: 3–24 символа, латиница, цифры или _", 22, new Color(0.68f, 0.63f, 0.73f));
            statusText = AddText(col, "", 24, new Color(1f, 0.55f, 0.65f));
            AddButton(col, isRegister ? "Зарегистрироваться" : "Войти", SubmitAuth);
            AddButton(col, isRegister ? "У меня уже есть аккаунт — войти" : "Создать новый аккаунт",
                () => { isRegister = !isRegister; ShowAuth(); }, false);
            AddGap(col, 24);
            AddText(col, "Пока без песен — мы готовим платформу.", 22, new Color(0.55f, 0.51f, 0.62f), TextAnchor.MiddleCenter);
        }

        void SetStatus(string message, bool error = true)
        {
            if (statusText != null) statusText.text = message;
        }

        string AliasEmail(string username)
        {
            return username.Trim().ToLowerInvariant() + "@" + VayronaConfig.InternalLoginDomain;
        }

        string Escape(string value)
        {
            return value.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", "\\n").Replace("\r", "");
        }

        void SubmitAuth()
        {
            string username = usernameField.text.Trim();
            string password = passwordField.text;
            if (!Regex.IsMatch(username, "^[A-Za-z0-9_]{3,24}$"))
            { SetStatus("Имя: 3–24 символа, только A–Z, цифры и _"); return; }
            if (password.Length < 8)
            { SetStatus("Пароль должен содержать минимум 8 символов"); return; }
            if (VayronaConfig.SupabasePublishableKey.Contains("PASTE_"))
            { SetStatus("Сначала добавь publishable key в VayronaConfig.cs"); return; }
            StartCoroutine(AuthRequest(isRegister, username, password));
        }

        IEnumerator AuthRequest(bool register, string username, string password)
        {
            SetStatus("Подключаемся…");
            if (register)
            {
                string registerBody = "{\\"username\\":\\"" + Escape(username) + "\\",\\"password\\":\\"" + Escape(password) + "\\"}";
                using (var create = new UnityWebRequest(VayronaConfig.SupabaseUrl + "/functions/v1/username-register", "POST"))
                {
                    create.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(registerBody));
                    create.downloadHandler = new DownloadHandlerBuffer();
                    create.SetRequestHeader("Content-Type", "application/json");
                    create.SetRequestHeader("apikey", VayronaConfig.SupabasePublishableKey);
                    yield return create.SendWebRequest();
                    if (create.result != UnityWebRequest.Result.Success)
                    {
                        SetStatus(FriendlyError(create.downloadHandler.text));
                        yield break;
                    }
                }
            }

            // Username is mapped internally to a synthetic Auth identity; no email is requested from the listener.
            string url = VayronaConfig.SupabaseUrl + "/auth/v1/token?grant_type=password";
            string body = "{\\"email\\":\\"" + Escape(AliasEmail(username)) + "\\",\\"password\\":\\"" + Escape(password) + "\\"}";
            using (var req = new UnityWebRequest(url, "POST"))
            {
                req.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(body));
                req.downloadHandler = new DownloadHandlerBuffer();
                req.SetRequestHeader("Content-Type", "application/json");
                req.SetRequestHeader("apikey", VayronaConfig.SupabasePublishableKey);
                yield return req.SendWebRequest();
                if (req.result != UnityWebRequest.Result.Success)
                {
                    SetStatus(FriendlyError(req.downloadHandler.text));
                    yield break;
                }
                AuthSession session = JsonUtility.FromJson<AuthSession>(req.downloadHandler.text);
                if (session == null || string.IsNullOrEmpty(session.access_token) || session.user == null)
                {
                    SetStatus("Не удалось получить сессию. Попробуй ещё раз.");
                    yield break;
                }
                SaveSession(session, username);
                activeUsername = username;
                isRegister = false;
                ShowHome();
            }
        }

        IEnumerator SaveProfile(AuthSession session, string username)
        {
            string url = VayronaConfig.SupabaseUrl + "/rest/v1/user_profiles?on_conflict=id";
            string body = "[{\"id\":\"" + Escape(session.user.id) + "\",\"username\":\"" + Escape(username) + "\"}]";
            using (var req = new UnityWebRequest(url, "POST"))
            {
                req.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(body));
                req.downloadHandler = new DownloadHandlerBuffer();
                req.SetRequestHeader("Content-Type", "application/json");
                req.SetRequestHeader("apikey", VayronaConfig.SupabasePublishableKey);
                req.SetRequestHeader("Authorization", "Bearer " + session.access_token);
                req.SetRequestHeader("Prefer", "resolution=merge-duplicates,return=minimal");
                yield return req.SendWebRequest();
                if (req.result != UnityWebRequest.Result.Success)
                    Debug.LogWarning("Profile save failed: " + req.downloadHandler.text);
            }
        }

        void SaveSession(AuthSession s, string username)
        {
            PlayerPrefs.SetString(RefreshKey, s.refresh_token);
            PlayerPrefs.SetString(UsernameKey, username);
            PlayerPrefs.Save();
        }

        void TryRestoreSession()
        {
            string token = PlayerPrefs.GetString(RefreshKey, "");
            if (string.IsNullOrEmpty(token)) return;
            StartCoroutine(Restore(token));
        }

        IEnumerator Restore(string refreshToken)
        {
            string body = "{\"refresh_token\":\"" + Escape(refreshToken) + "\"}";
            using (var req = new UnityWebRequest(VayronaConfig.SupabaseUrl + "/auth/v1/token?grant_type=refresh_token", "POST"))
            {
                req.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(body));
                req.downloadHandler = new DownloadHandlerBuffer();
                req.SetRequestHeader("Content-Type", "application/json");
                req.SetRequestHeader("apikey", VayronaConfig.SupabasePublishableKey);
                yield return req.SendWebRequest();
                if (req.result == UnityWebRequest.Result.Success)
                {
                    var s = JsonUtility.FromJson<AuthSession>(req.downloadHandler.text);
                    if (s != null && !string.IsNullOrEmpty(s.refresh_token))
                    {
                        SaveSession(s, PlayerPrefs.GetString(UsernameKey, ""));
                        activeUsername = PlayerPrefs.GetString(UsernameKey, "Слушатель");
                        ShowHome();
                        yield break;
                    }
                }
                PlayerPrefs.DeleteKey(RefreshKey);
                PlayerPrefs.DeleteKey(UsernameKey);
                PlayerPrefs.Save();
                ShowAuth();
            }
        }

        string FriendlyError(string raw)
        {
            if (raw.Contains("already registered") || raw.Contains("already been registered") || raw.Contains("Username is already taken")) return "Это имя уже занято.";
            if (raw.Contains("Invalid login credentials")) return "Неверное имя или пароль.";
            if (raw.Contains("Password should be")) return "Пароль слишком короткий.";
            if (raw.Contains("email")) return "Не удалось создать аккаунт. Проверь настройки Auth в Supabase.";
            return "Не удалось выполнить запрос. Проверь интернет и настройки Supabase.";
        }

        void ShowHome()
        {
            ClearCanvas();
            var bg = Panel(canvas.transform, "Background", new Color(0.055f, 0.045f, 0.075f), Vector2.zero);
            var br = bg.GetComponent<RectTransform>();
            br.anchorMin = Vector2.zero; br.anchorMax = Vector2.one; br.offsetMin = Vector2.zero; br.offsetMax = Vector2.zero;
            var col = CreateColumn();
            AddText(col, "◈  VAYRONA MUSIC", 52, new Color(0.78f, 0.55f, 1f)).fontStyle = FontStyle.Bold;
            AddText(col, "Привет, " + activeUsername + "!", 42, Color.white);
            AddText(col, "Твоя музыкальная атмосфера", 28, new Color(0.72f, 0.68f, 0.78f));
            AddGap(col, 18);
            AddText(col, "ТВОЯ МУЗЫКА", 23, new Color(0.78f, 0.55f, 1f));
            AddText(col, "Здесь появятся твои рекомендации", 31, Color.white);
            AddText(col, "Пока каталог пуст. Мы добавим музыку позже.", 24, new Color(0.68f, 0.63f, 0.73f));
            AddGap(col, 20);
            AddButton(col, "⌕   Поиск", () => ShowSection("Поиск"));
            AddButton(col, "♡   Моя коллекция", () => ShowSection("Моя коллекция"), false);
            AddButton(col, "♛   Подписка", () => ShowSection("Подписка"), false);
            AddButton(col, "Профиль и выход", ShowProfile, false);
            AddGap(col, 30);
            AddText(col, "Главная     Поиск     Коллекция     Подписка", 25, new Color(0.78f, 0.55f, 1f), TextAnchor.MiddleCenter);
        }

        void ShowSection(string section)
        {
            ClearCanvas();
            var bg = Panel(canvas.transform, "Background", new Color(0.055f, 0.045f, 0.075f), Vector2.zero);
            var br = bg.GetComponent<RectTransform>();
            br.anchorMin = Vector2.zero; br.anchorMax = Vector2.one; br.offsetMin = Vector2.zero; br.offsetMax = Vector2.zero;
            var col = CreateColumn();
            AddText(col, "◈  VAYRONA MUSIC", 48, new Color(0.78f, 0.55f, 1f)).fontStyle = FontStyle.Bold;
            AddText(col, section, 42, Color.white);
            AddText(col, "Раздел пока пуст — музыка появится на следующем этапе.", 28, new Color(0.72f, 0.68f, 0.78f));
            AddButton(col, "← На главную", ShowHome);
        }

        void ShowProfile()
        {
            ClearCanvas();
            var bg = Panel(canvas.transform, "Background", new Color(0.055f, 0.045f, 0.075f), Vector2.zero);
            var br = bg.GetComponent<RectTransform>();
            br.anchorMin = Vector2.zero; br.anchorMax = Vector2.one; br.offsetMin = Vector2.zero; br.offsetMax = Vector2.zero;
            var col = CreateColumn();
            AddText(col, "Профиль", 48, Color.white);
            AddText(col, "Имя пользователя: " + activeUsername, 30, new Color(0.78f, 0.72f, 0.85f));
            AddButton(col, "Выйти из аккаунта", SignOut, false);
            AddButton(col, "← На главную", ShowHome);
        }

        void SignOut()
        {
            PlayerPrefs.DeleteKey(RefreshKey);
            PlayerPrefs.DeleteKey(UsernameKey);
            PlayerPrefs.Save();
            activeUsername = "";
            isRegister = false;
            ShowAuth();
        }
    }
}
