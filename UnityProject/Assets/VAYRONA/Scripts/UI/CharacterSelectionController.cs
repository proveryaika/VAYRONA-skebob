using System;
using System.Collections.Generic;
using UnityEngine;
using VAYRONA.Game;

namespace VAYRONA.UI
{
    public sealed class CharacterSelectionController : MonoBehaviour
    {
        public event Action<int> CreateCharacterRequested;
        public event Action<CharacterSummary> CharacterSelected;

        private readonly List<CharacterSummary> characters = new List<CharacterSummary>();

        public IReadOnlyList<CharacterSummary> Characters => characters;
        public bool CanCreate => CharacterRules.CanCreateCharacter(characters.Count);

        public void SetCharacters(IEnumerable<CharacterSummary> items)
        {
            characters.Clear();
            if (items == null) return;
            foreach (var item in items)
            {
                if (item != null) characters.Add(item);
            }
        }

        public void RequestCreateCharacter()
        {
            if (!CanCreate)
            {
                Debug.LogWarning("На аккаунте уже есть 3 персонажа.");
                return;
            }
            CreateCharacterRequested?.Invoke(characters.Count + 1);
        }

        public void SelectCharacter(string characterId)
        {
            var selected = characters.Find(c => c.id == characterId);
            if (selected == null)
            {
                Debug.LogWarning("Character not found.");
                return;
            }
            CharacterSelected?.Invoke(selected);
        }
    }
}
