using System.Text.RegularExpressions;

namespace VAYRONA.Auth
{
    public static class AccountLoginRules
    {
        private static readonly Regex Pattern =
            new Regex("^[A-Za-z0-9_]{3,20}$", RegexOptions.Compiled);

        public static bool IsValid(string value)
        {
            return !string.IsNullOrWhiteSpace(value) && Pattern.IsMatch(value);
        }

        public static string Explain(string value)
        {
            if (string.IsNullOrWhiteSpace(value))
                return "Придумай логин аккаунта.";
            if (value.Length < 3 || value.Length > 20)
                return "Логин должен содержать от 3 до 20 символов.";
            if (!Pattern.IsMatch(value))
                return "Используй только латинские буквы, цифры и знак подчёркивания.";
            return string.Empty;
        }
    }
}
