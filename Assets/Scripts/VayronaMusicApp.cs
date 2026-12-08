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
                string registerBody = "{\"username\":\"" + Escape(username) + "\",\"password\":\"" + Escape(password) + "\"}";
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
            string body = "{\"email\":\"" + Escape(AliasEmail(username)) + "\",\"password\":\"" + Escape(password) + "\"}";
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

        Color BgColor = new Color(0.045f, 0.035f, 0.065f);
        Color SurfaceColor = new Color(0.105f, 0.085f, 0.145f);
        Color AccentColor = new Color(0.62f, 0.32f, 0.96f);
        Color MutedColor = new Color(0.68f, 0.64f, 0.75f);

        void FullBackground()
        {
            var bg = Panel(canvas.transform, "Background", BgColor, Vector2.zero);
            var rt = bg.GetComponent<RectTransform>();
            rt.anchorMin = Vector2.zero; rt.anchorMax = Vector2.one;
            rt.offsetMin = Vector2.zero; rt.offsetMax = Vector2.zero;
        }

        RectTransform Anchored(Transform parent, string name, Vector2 min, Vector2 max, Vector2 offsetMin, Vector2 offsetMax)
        {
            var go = new GameObject(name, typeof(RectTransform));
            go.transform.SetParent(parent, false);
            var rt = go.GetComponent<RectTransform>();
            rt.anchorMin = min; rt.anchorMax = max;
            rt.offsetMin = offsetMin; rt.offsetMax = offsetMax;
            return rt;
        }

        Text PlaceText(Transform parent, string value, int size, Color color, Vector2 min, Vector2 max, TextAnchor align = TextAnchor.MiddleLeft)
        {
            var t = AddText(parent, value, size, color, align);
            t.rectTransform.anchorMin = min; t.rectTransform.anchorMax = max;
            t.rectTransform.offsetMin = new Vector2(8, 0); t.rectTransform.offsetMax = new Vector2(-8, 0);
            t.fontStyle = FontStyle.Normal;
            return t;
        }

        void BuildBottomNav(string current)
        {
            var bar = Panel(canvas.transform, "BottomNavigation", new Color(0.075f, 0.06f, 0.105f), Vector2.zero);
            var rt = bar.GetComponent<RectTransform>();
            rt.anchorMin = new Vector2(0, 0); rt.anchorMax = new Vector2(1, 0.105f);
            rt.offsetMin = Vector2.zero; rt.offsetMax = Vector2.zero;
            var layout = bar.AddComponent<HorizontalLayoutGroup>();
            layout.padding = new RectOffset(12, 12, 12, 8);
            layout.spacing = 4; layout.childControlWidth = true; layout.childControlHeight = true;
            layout.childForceExpandWidth = true; layout.childForceExpandHeight = true;
            NavItem(bar.transform, "⌂\nГлавная", current == "Главная", ShowHome);
            NavItem(bar.transform, "⌕\nПоиск", current == "Поиск", () => ShowSection("Поиск"));
            NavItem(bar.transform, "♡\nКоллекция", current == "Коллекция", () => ShowSection("Коллекция"));
            NavItem(bar.transform, "◉\nПрофиль", current == "Профиль", ShowProfile);
        }

        void NavItem(Transform parent, string label, bool selected, Action action)
        {
            var go = new GameObject("Nav_" + label, typeof(RectTransform), typeof(Image), typeof(Button), typeof(LayoutElement));
            go.transform.SetParent(parent, false);
            go.GetComponent<Image>().color = Color.clear;
            var t = AddText(go.transform, label, 23, selected ? new Color(0.82f, 0.59f, 1f) : MutedColor, TextAnchor.MiddleCenter);
            t.rectTransform.anchorMin = Vector2.zero; t.rectTransform.anchorMax = Vector2.one;
            t.rectTransform.offsetMin = Vector2.zero; t.rectTransform.offsetMax = Vector2.zero;
            go.GetComponent<Button>().onClick.AddListener(() => action());
        }

        Transform CreateScrollContent(out ScrollRect scroll)
        {
            var viewport = Panel(canvas.transform, "FeedViewport", Color.clear, Vector2.zero);
            var vrt = viewport.GetComponent<RectTransform>();
            vrt.anchorMin = new Vector2(0, 0.105f); vrt.anchorMax = new Vector2(1, 0.82f);
            vrt.offsetMin = new Vector2(0, 0); vrt.offsetMax = new Vector2(0, 0);
            var mask = viewport.AddComponent<Mask>(); mask.showMaskGraphic = false;
            scroll = viewport.AddComponent<ScrollRect>();
            scroll.horizontal = false; scroll.vertical = true; scroll.movementType = ScrollRect.MovementType.Clamped;

            var contentGo = new GameObject("FeedContent", typeof(RectTransform), typeof(VerticalLayoutGroup), typeof(ContentSizeFitter));
            contentGo.transform.SetParent(viewport.transform, false);
            var crt = contentGo.GetComponent<RectTransform>();
            crt.anchorMin = new Vector2(0, 1); crt.anchorMax = new Vector2(1, 1);
            crt.pivot = new Vector2(0.5f, 1); crt.anchoredPosition = Vector2.zero; crt.sizeDelta = Vector2.zero;
            var v = contentGo.GetComponent<VerticalLayoutGroup>();
            v.padding = new RectOffset(34, 34, 20, 42); v.spacing = 26;
            v.childControlWidth = true; v.childControlHeight = false;
            v.childForceExpandWidth = true; v.childForceExpandHeight = false;
            contentGo.GetComponent<ContentSizeFitter>().verticalFit = ContentSizeFitter.FitMode.PreferredSize;
            scroll.content = crt; scroll.viewport = vrt;
            return contentGo.transform;
        }

        void AddFeedHeading(Transform parent, string title, string subtitle = "")
        {
            var titleGo = new GameObject("SectionHeading", typeof(RectTransform), typeof(VerticalLayoutGroup), typeof(LayoutElement));
            titleGo.transform.SetParent(parent, false);
            titleGo.GetComponent<LayoutElement>().preferredHeight = string.IsNullOrEmpty(subtitle) ? 62 : 94;
            var v = titleGo.GetComponent<VerticalLayoutGroup>();
            v.spacing = 0; v.childControlWidth = true; v.childControlHeight = false;
            v.childForceExpandWidth = true; v.childForceExpandHeight = false;
            var a = AddText(titleGo.transform, title, 38, Color.white);
            a.fontStyle = FontStyle.Bold;
            if (!string.IsNullOrEmpty(subtitle))
                AddText(titleGo.transform, subtitle, 23, MutedColor);
        }

        void AddHero(Transform parent)
        {
            var hero = Panel(parent, "HeroFeature", new Color(0.24f, 0.105f, 0.39f), new Vector2(0, 330));
            var le = hero.AddComponent<LayoutElement>(); le.preferredHeight = 330; le.minHeight = 330;
            var rt = hero.GetComponent<RectTransform>(); rt.sizeDelta = new Vector2(0, 330);
            var overlay = Panel(hero.transform, "HeroGlow", new Color(0.39f, 0.18f, 0.62f), Vector2.zero);
            var ort = overlay.GetComponent<RectTransform>();
            ort.anchorMin = new Vector2(0.68f, 0); ort.anchorMax = Vector2.one;
            ort.offsetMin = Vector2.zero; ort.offsetMax = Vector2.zero;
            PlaceText(hero.transform, "VAYRONA\nSELECTION", 23, new Color(0.89f, 0.75f, 1f),
                new Vector2(0.06f, 0.60f), new Vector2(0.72f, 0.92f));
            var heading = PlaceText(hero.transform, "Твоя музыка.\nТвои правила.", 39, Color.white,
                new Vector2(0.05f, 0.19f), new Vector2(0.88f, 0.66f));
            heading.fontStyle = FontStyle.Bold;
            PlaceText(hero.transform, "Персональное пространство VAYRONA", 19, new Color(0.88f, 0.82f, 0.94f),
                new Vector2(0.06f, 0.04f), new Vector2(0.95f, 0.20f));
        }

        void AddChipRow(Transform parent)
        {
            var row = new GameObject("QuickFilters", typeof(RectTransform), typeof(HorizontalLayoutGroup), typeof(LayoutElement));
            row.transform.SetParent(parent, false);
            row.GetComponent<LayoutElement>().preferredHeight = 66;
            var h = row.GetComponent<HorizontalLayoutGroup>();
            h.spacing = 12; h.childControlWidth = false; h.childControlHeight = true;
            h.childForceExpandWidth = false; h.childForceExpandHeight = true;
            string[] labels = { "Для тебя", "Новинки", "Настроение", "Жанры" };
            for (int i = 0; i < labels.Length; i++)
            {
                var chip = Panel(row.transform, "Chip", i == 0 ? AccentColor : SurfaceColor, new Vector2(0, 58));
                chip.AddComponent<LayoutElement>().preferredWidth = i == 2 ? 210 : 160;
                chip.GetComponent<LayoutElement>().preferredHeight = 58;
                var text = AddText(chip.transform, labels[i], 22, Color.white, TextAnchor.MiddleCenter);
                text.rectTransform.anchorMin = Vector2.zero; text.rectTransform.anchorMax = Vector2.one;
                text.rectTransform.offsetMin = Vector2.zero; text.rectTransform.offsetMax = Vector2.zero;
            }
        }

        void AddCoverRow(Transform parent, string title, string subtitle, string[] names, Color[] colors)
        {
            AddFeedHeading(parent, title, subtitle);
            var row = new GameObject("CoverRow", typeof(RectTransform), typeof(HorizontalLayoutGroup), typeof(LayoutElement));
            row.transform.SetParent(parent, false);
            row.GetComponent<LayoutElement>().preferredHeight = 300;
            var h = row.GetComponent<HorizontalLayoutGroup>();
            h.spacing = 18; h.childControlWidth = false; h.childControlHeight = true;
            h.childForceExpandWidth = false; h.childForceExpandHeight = true;
            for (int i = 0; i < names.Length; i++)
            {
                var card = Panel(row.transform, "MusicCard", colors[i % colors.Length], new Vector2(260, 290));
                var le = card.AddComponent<LayoutElement>(); le.preferredWidth = 260; le.preferredHeight = 290;
                var cr = card.GetComponent<RectTransform>(); cr.sizeDelta = new Vector2(260, 290);
                var art = Panel(card.transform, "Artwork", new Color(colors[i % colors.Length].r * 0.72f, colors[i % colors.Length].g * 0.72f, colors[i % colors.Length].b * 0.72f), Vector2.zero);
                var ar = art.GetComponent<RectTransform>();
                ar.anchorMin = new Vector2(0.12f, 0.31f); ar.anchorMax = new Vector2(0.88f, 0.92f);
                ar.offsetMin = Vector2.zero; ar.offsetMax = Vector2.zero;
                PlaceText(art.transform, "V", 76, new Color(1f, 1f, 1f, 0.86f), Vector2.zero, Vector2.one, TextAnchor.MiddleCenter);
                var label = PlaceText(card.transform, names[i], 23, Color.white, new Vector2(0.05f, 0.08f), new Vector2(0.95f, 0.29f));
                label.fontStyle = FontStyle.Bold;
                PlaceText(card.transform, "Скоро появится", 17, new Color(0.88f, 0.84f, 0.92f),
                    new Vector2(0.05f, 0.01f), new Vector2(0.95f, 0.12f));
            }
        }

        void ShowHome()
        {
            ClearCanvas();
            FullBackground();
            var top = Panel(canvas.transform, "TopBar", BgColor, Vector2.zero);
            var tr = top.GetComponent<RectTransform>();
            tr.anchorMin = new Vector2(0, 0.82f); tr.anchorMax = Vector2.one;
            tr.offsetMin = new Vector2(30, 0); tr.offsetMax = new Vector2(-30, -10);
            PlaceText(top.transform, "◈  VAYRONA", 32, new Color(0.82f, 0.58f, 1f),
                new Vector2(0, 0.53f), new Vector2(0.72f, 0.95f)).fontStyle = FontStyle.Bold;
            PlaceText(top.transform, "Привет, " + activeUsername, 27, Color.white,
                new Vector2(0, 0.10f), new Vector2(0.75f, 0.56f));
            var avatar = Panel(top.transform, "Avatar", AccentColor, new Vector2(90, 90));
            var av = avatar.GetComponent<RectTransform>();
            av.anchorMin = new Vector2(0.82f, 0.34f); av.anchorMax = new Vector2(0.98f, 0.82f);
            av.offsetMin = Vector2.zero; av.offsetMax = Vector2.zero;
            PlaceText(avatar.transform, "V", 34, Color.white, Vector2.zero, Vector2.one, TextAnchor.MiddleCenter);
            var content = CreateScrollContent(out ScrollRect scroll);
            AddHero(content);
            AddChipRow(content);
            AddCoverRow(content, "Подборка VAYRONA", "Музыкальное пространство ждёт своих первых треков",
                new string[] { "Твой микс", "На повторе", "Открытия", "Новое звучание" },
                new Color[] { new Color(0.35f, 0.17f, 0.56f), new Color(0.18f, 0.30f, 0.43f), new Color(0.48f, 0.22f, 0.38f), new Color(0.25f, 0.39f, 0.36f) });
            AddCoverRow(content, "Настроение", "Выбирай атмосферу",
                new string[] { "Спокойствие", "Энергия", "Фокус", "Вечер" },
                new Color[] { new Color(0.22f, 0.34f, 0.48f), new Color(0.53f, 0.22f, 0.25f), new Color(0.28f, 0.28f, 0.48f), new Color(0.40f, 0.25f, 0.48f) });
            AddBottomSpacer(content);
            BuildBottomNav("Главная");
        }

        void AddBottomSpacer(Transform parent)
        {
            var go = new GameObject("BottomSpace", typeof(RectTransform), typeof(LayoutElement));
            go.transform.SetParent(parent, false);
            go.GetComponent<LayoutElement>().preferredHeight = 30;
        }

        void ShowSection(string section)
        {
            ClearCanvas();
            FullBackground();
            var top = Panel(canvas.transform, "TopBar", BgColor, Vector2.zero);
            var tr = top.GetComponent<RectTransform>();
            tr.anchorMin = new Vector2(0, 0.82f); tr.anchorMax = Vector2.one;
            tr.offsetMin = new Vector2(34, 0); tr.offsetMax = new Vector2(-34, -12);
            PlaceText(top.transform, "◈  VAYRONA", 30, new Color(0.82f, 0.58f, 1f),
                new Vector2(0, 0.58f), new Vector2(1, 0.98f)).fontStyle = FontStyle.Bold;
            PlaceText(top.transform, section, 39, Color.white,
                new Vector2(0, 0.08f), new Vector2(1, 0.64f)).fontStyle = FontStyle.Bold;
            var content = CreateScrollContent(out ScrollRect scroll);
            if (section == "Поиск")
            {
                var searchBox = Panel(content, "SearchBox", SurfaceColor, new Vector2(0, 100));
                searchBox.AddComponent<LayoutElement>().preferredHeight = 100;
                PlaceText(searchBox.transform, "⌕   Поиск артистов, альбомов и треков", 25, MutedColor,
                    new Vector2(0.04f, 0), new Vector2(0.96f, 1));
                AddFeedHeading(content, "Популярные направления", "Выбирай, что хочется услышать");
                AddCoverRow(content, "Жанры", "", new string[] { "Поп", "Хип-хоп", "Электроника", "Рок" },
                    new Color[] { new Color(0.43f, 0.20f, 0.48f), new Color(0.24f, 0.27f, 0.48f), new Color(0.20f, 0.39f, 0.43f), new Color(0.46f, 0.25f, 0.25f) });
            }
            else
            {
                AddFeedHeading(content, section == "Коллекция" ? "Твоя коллекция" : "Твоя музыка рядом",
                    "Здесь будут храниться любимые треки и подборки");
                AddHero(content);
                AddFeedHeading(content, "Пока здесь пусто", "Когда появится каталог, ты сможешь сохранять музыку в один тап.");
            }
            AddBottomSpacer(content);
            BuildBottomNav(section == "Коллекция" ? "Коллекция" : "Поиск");
        }

        void ShowProfile()
        {
            ClearCanvas();
            FullBackground();
            var top = Panel(canvas.transform, "TopBar", BgColor, Vector2.zero);
            var tr = top.GetComponent<RectTransform>();
            tr.anchorMin = new Vector2(0, 0.82f); tr.anchorMax = Vector2.one;
            tr.offsetMin = new Vector2(34, 0); tr.offsetMax = new Vector2(-34, -12);
            PlaceText(top.transform, "◈  VAYRONA", 30, new Color(0.82f, 0.58f, 1f),
                new Vector2(0, 0.58f), new Vector2(1, 0.98f)).fontStyle = FontStyle.Bold;
            PlaceText(top.transform, "Профиль", 42, Color.white,
                new Vector2(0, 0.08f), new Vector2(1, 0.64f)).fontStyle = FontStyle.Bold;
            var content = CreateScrollContent(out ScrollRect scroll);
            var avatar = Panel(content, "ProfileAvatar", AccentColor, new Vector2(180, 180));
            avatar.AddComponent<LayoutElement>().preferredHeight = 180;
            PlaceText(avatar.transform, "V", 76, Color.white, Vector2.zero, Vector2.one, TextAnchor.MiddleCenter);
            AddFeedHeading(content, activeUsername, "Твой аккаунт VAYRONA MUSIC");
            var details = Panel(content, "AccountDetails", SurfaceColor, new Vector2(0, 120));
            details.AddComponent<LayoutElement>().preferredHeight = 120;
            PlaceText(details.transform, "Имя пользователя     " + activeUsername, 25, Color.white,
                new Vector2(0.04f, 0), new Vector2(0.96f, 1));
            var exit = AddButton(content, "Выйти из аккаунта", SignOut, false);
            exit.GetComponent<LayoutElement>().preferredHeight = 94;
            BuildBottomNav("Профиль");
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
