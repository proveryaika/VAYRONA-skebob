using System;
using System.Collections.Generic;

namespace VAYRONA.Game
{
    [Serializable]
    public sealed class ServerInfo
    {
        public string code;
        public string title;
        public bool isOnline;
    }

    public static class ServerCatalog
    {
        // The first milestone intentionally exposes one server only.
        public static IReadOnlyList<ServerInfo> InitialServers =>
            new List<ServerInfo>
            {
                new ServerInfo { code = "server-1", title = "Сервер 1", isOnline = true }
            };
    }
}
