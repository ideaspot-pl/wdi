# Implementacja aplikacji ToDo List

Wciel się w rolę doświadczonego programisty frontendowego. Zaimplementuj w bieżącym projekcie IDE kompletną, działającą aplikację zgodnie z poniższymi wymaganiami. Sprawdź istniejące pliki przed rozpoczęciem prac. Jeżeli projekt jest pusty, zainicjalizuj go. Nie rozszerzaj zakresu funkcjonalnego bez potrzeby.

## 1. Cel i zakres

Osobista aplikacja webowa SPA do zarządzania zadaniami przez jednego użytkownika. Działa w przeglądarce, bez backendu, kont użytkowników i logowania. Dane są przechowywane lokalnie.

Poza zakresem: kategorie, podzadania, zadania cykliczne, przeciąganie i upuszczanie, przypomnienia, rozbudowane statystyki, import i eksport, synchronizacja, PWA i Service Worker.

## 2. Technologie

- Vue 3, wyłącznie Options API, komponenty Single File Components (`.vue`), `defineComponent`, TypeScript w trybie `strict`.
- HTML5, LESS, Bootstrap 5.3.x, Bootstrap Icons. Własne style w LESS, Bootstrap jako lokalna zależność npm; dostosowanie przez klasy i zmienne CSS Bootstrap, bez konieczności użycia Sass.
- Vite, npm, `vue-tsc`, ESLint, Prettier, Vitest i narzędzie pomiaru pokrycia Vitest.
- Bez Composition API, `<script setup>`, Pinia, Vue Router i zbędnych zależności. Wszystkie zasoby wykonawcze lokalne, bez CDN.
- Wybierz kompatybilne stabilne wersje zależności, zachowując wskazane wersje główne; dołącz plik blokady npm.

## 3. Architektura

Zastosuj prostą, modułową architekturę warstwową:

| Warstwa | Odpowiedzialność |
|---|---|
| `src/domain/` | Model `Task`, typ `Priority`, walidacja i reguły biznesowe, interfejs `TaskRepository`. Bez zależności od Vue, DOM i LocalStorage. |
| `src/application/` | `TaskService`: przypadki użycia, koordynacja operacji na zadaniach, filtrowanie, wyszukiwanie i sortowanie. Zależność od interfejsu repozytorium. |
| `src/infrastructure/` | `LocalStorageTaskRepository`: serializacja, odczyt, walidacja i zapis danych; obsługa błędów pamięci. |
| `src/presentation/` | Komponenty Vue, formularze, komunikaty, reaktywny stan i obsługa zdarzeń. |
| `src/styles/` | Globalne style i zmienne LESS. |

Stan zadań i ustawień widoku utrzymuj w nadrzędnym komponencie Vue (`data`, `computed`, `methods`), przekazuj przez typowane `props` i `emits`. Warstwa prezentacji wywołuje serwis; adapter implementuje interfejs repozytorium. Połącz zależności w punkcie startowym aplikacji. Stosuj SOLID, DRY, KISS i YAGNI bez nadmiernych abstrakcji. Logika biznesowa musi być testowalna niezależnie od UI.

## 4. Model danych

| Pole | Typ | Reguła |
|---|---|---|
| `id` | `string` | Unikalny UUID, generowany przy tworzeniu, niezmienny. |
| `title` | `string` | Wymagany, po `trim`: 1–150 znaków. |
| `description` | `string` | Opcjonalny dla użytkownika, domyślnie pusty, maks. 2000 znaków. |
| `completed` | `boolean` | Domyślnie `false`. |
| `priority` | `low` / `medium` / `high` | Domyślnie `medium`. |
| `dueDate` | `string \| null` | Opcjonalna poprawna data kalendarzowa `YYYY-MM-DD`; bez strefy czasowej. |
| `createdAt` | `string` | Data utworzenia ISO 8601 UTC, niezmienna. |
| `updatedAt` | `string` | Data ostatniej modyfikacji ISO 8601 UTC. |
| `completedAt` | `string \| null` | Data ukończenia ISO 8601 UTC lub `null` dla aktywnego zadania. |

Wszystkie pola istnieją w zapisanym obiekcie. Dopuszczaj powtarzające się tytuły i terminy z przeszłości. Zadanie jest przeterminowane, gdy jest aktywne, a jego termin poprzedza bieżącą lokalną datę kalendarzową. Termin na dziś nie jest przeterminowany.

## 5. Wymagania funkcjonalne

- **Dodawanie:** formularz modalny z tytułem, opisem, priorytetem i terminem. Walidacja przed zapisem; niepoprawne dane blokują operację i wyświetlają komunikaty przy polach.
- **Edycja:** ten sam formularz z aktualnymi wartościami zadania; zmiana `updatedAt`, zachowanie identyfikatora, daty utworzenia i statusu.
- **Usuwanie:** pojedyncze zadanie po potwierdzeniu w oknie modalnym; anulowanie nie zmienia danych.
- **Status:** przełączanie aktywne/ukończone za pomocą checkboxa; aktualizacja `updatedAt` i `completedAt` (ustawienie daty przy ukończeniu, `null` przy ponownym otwarciu).
- **Liczniki:** wszystkie, aktywne i ukończone zadania; aktualizowane natychmiast po skutecznej operacji, niezależnie od filtrów.
- **Wyszukiwanie:** po tytule i opisie, bez rozróżniania wielkości liter, dopasowanie fragmentu tekstu.
- **Filtrowanie:** status (wszystkie, aktywne, ukończone), priorytet (wszystkie, niski, średni, wysoki) i termin (wszystkie, na dziś, przeterminowane, bez terminu). Filtry i wyszukiwanie działają łącznie. Zapewnij reset filtrów i wyszukiwania.
- **Sortowanie:** data utworzenia (najnowsze/najstarsze), priorytet (wysoki–niski), termin (najbliższy pierwszy, brak terminu na końcu), tytuł (A–Z, porządek `pl-PL`). Domyślnie najnowsze zadania; deterministyczna kolejność przy remisach. Sortowanie nie modyfikuje zapisanych zadań.
- **Trwałość:** zapis po każdej skutecznej operacji CRUD i zmianie statusu; odtworzenie danych po odświeżeniu i ponownym otwarciu aplikacji w tym samym profilu i originie przeglądarki.
- **Motyw:** jasny i ciemny, przełączane przez użytkownika; zapamiętanie wyboru w LocalStorage. Domyślnie preferencja systemowa.

## 6. Przechowywanie i obsługa błędów

- LocalStorage: osobne klucze `todo.tasks` (JSON z wersją schematu `1` i tablicą zadań) oraz `todo.theme`.
- Brak danych oznacza pustą listę. Waliduj strukturę, typy, daty, priorytety, zgodność statusu z `completedAt` i unikalność identyfikatorów po odczycie.
- Uszkodzony JSON, niepoprawny schemat, nieobsługiwana wersja lub niedostępny odczyt: pokaż czytelny błąd, nie nadpisuj danych automatycznie, zablokuj modyfikacje do przywrócenia poprawnego odczytu. Nie usuwaj istniejących danych bez zgody użytkownika.
- Nieudany zapis (np. brak miejsca): zachowaj poprzedni stan zadań, pokaż błąd i nie sygnalizuj sukcesu. Błąd zapisu motywu nie blokuje zarządzania zadaniami.
- Limit obsługiwanej kolekcji: 1000 zadań; przy próbie przekroczenia wyświetl komunikat. Brak synchronizacji między kartami; nie gwarantuj bezpiecznej równoczesnej edycji w wielu kartach.

## 7. UI/UX

- Nowoczesny, responsywny panel w języku polskim, oparty na Bootstrap 5.3 i własnych stylach LESS.
- Nagłówek z nazwą aplikacji, przełącznikiem motywu i przyciskiem „Nowe zadanie”. Trzy karty liczników: wszystkie, aktywne, ukończone.
- Pasek wyszukiwania, filtrów i sortowania oraz lista kart zadań. Każda karta: checkbox, tytuł, opis (jeśli istnieje), tekstowy priorytet, termin (jeśli istnieje), przyciski edycji i usunięcia.
- Czytelne wyróżnienie zadań ukończonych i przeterminowanych; status i priorytet rozpoznawalne nie tylko po kolorze.
- Modale dodawania, edycji i potwierdzania usunięcia. Poprawna integracja komponentów Bootstrap z cyklem życia Vue, bez bezpośredniej modyfikacji DOM zarządzanego przez Vue poza mechanizmami komponentów Bootstrap.
- Komunikaty Toast po skutecznych operacjach oraz dostępne komunikaty błędów. Osobne stany: brak zadań i brak wyników wyszukiwania/filtrowania. Formularze zachowują dane przy błędzie zapisu.
- Motywy przez `data-bs-theme` i własne zmienne stylów. Daty prezentuj w formacie `pl-PL`. Brak poziomego przewijania od 320 px; kontrolki zawijają się na małych ekranach.

## 8. Wymagania niefunkcjonalne

- Dostępność: WCAG 2.2 AA, semantyczny HTML, etykiety formularzy, dostępne nazwy przycisków ikonowych, widoczny fokus, odpowiedni kontrast w obu motywach, pełna obsługa klawiaturą, zarządzanie fokusem w modalach i komunikaty dla czytników ekranu.
- Wydajność: LCP ≤ 2,5 s dla produkcyjnej wersji na opisanym profilu pomiarowym; reakcja widoku na operacje na zbiorze 1000 zadań ≤ 100 ms na opisanym urządzeniu referencyjnym. Wykonaj podstawowy pomiar i udokumentuj warunki oraz wynik.
- Kompatybilność: dwie ostatnie stabilne wersje Chrome, Firefox, Edge i Safari; komputery i smartfony.
- Niezawodność: obsługa wyjątków i błędów LocalStorage, bez nieobsłużonych wyjątków w typowych scenariuszach.
- Działanie bez internetu po załadowaniu wszystkich zasobów; ponowne otwarcie lub odświeżenie offline nie jest gwarantowane.
- Prywatność: brak telemetrii, śledzenia, zewnętrznych usług i przesyłania treści zadań.
- Wdrożenie: statyczny serwer WWW, produkcyjny katalog `dist/`; HTTPS lub localhost, bez wymagania backendu.

## 9. Bezpieczeństwo i testy

Podstawowy poziom bezpieczeństwa i testowania:

- Waliduj i normalizuj dane wejściowe w logice biznesowej, niezależnie od walidacji formularza; waliduj również dane z LocalStorage.
- Wyświetlaj treść użytkownika jako tekst (interpolacja Vue). Nie używaj `v-html`, `innerHTML`, `eval` ani dynamicznego wykonywania danych użytkownika.
- Obsługuj błędy odczytu, zapisu i parsowania. Nie zapisuj danych zadań w logach. LocalStorage nie jest szyfrowany; poinformuj w README o ryzyku utraty danych i dostępie osób korzystających z tego samego profilu przeglądarki.
- Vitest: testy jednostkowe modelu i walidacji, operacji CRUD, zmiany statusu i znaczników czasu, filtrów, wyszukiwania, sortowania, liczników oraz repozytorium (poprawne i uszkodzone dane, nieudany zapis). Stosuj deterministyczne dane i izolowaną pamięć testową.
- Minimalne pokrycie kodu wykonywalnego aplikacji: 50% linii, instrukcji, funkcji i rozgałęzień; egzekwuj progi w konfiguracji Vitest, uwzględniając również nietestowane moduły. Wyłącz jedynie testy, pliki deklaracji typów i konfigurację narzędzi.
- Ręcznie sprawdź główne scenariusze UI, responsywność, dostępność, oba motywy, trwałość danych i wydajność. Nie deklaruj spełnienia kryteriów, których nie zweryfikowano.
- CSP, formalny audyt zależności, automatyczne testy komponentów, integracyjne, E2E i dostępności oraz CI/CD nie są wymagane.

## 10. Podstawowe kryteria akceptacji

- Wszystkie wymagania funkcjonalne zrealizowane, bez funkcji spoza zakresu; spełnione wymagania niefunkcjonalne.
- `npm ci`, `npm run build`, `npm run typecheck`, `npm run lint`, `npm run test` i `npm run test:coverage` kończą się pomyślnie; pokrycie co najmniej 50% w każdej z czterech metryk.
- `npm run dev` uruchamia aplikację, a `npm run preview` pozwala sprawdzić build produkcyjny.
- Brak błędów TypeScript i ESLint; poprawny zapis i odczyt danych; brak nieobsłużonych wyjątków w podstawowych scenariuszach.
- `README.md` zawiera instrukcję instalacji, uruchomienia, budowania, testowania i wdrożenia, opis architektury, ograniczenia LocalStorage, wymagania środowiskowe oraz wyniki i ograniczenia weryfikacji jakościowej.

## 11. Sposób realizacji

Zaimplementuj wszystkie potrzebne pliki, konfiguracje, style i testy. Uruchom dostępne polecenia weryfikacyjne, popraw wykryte błędy. Jeśli środowisko uniemożliwia wykonanie któregoś sprawdzenia, wskaż je i nie deklaruj sukcesu. Na końcu podaj zwięzłe podsumowanie wykonanych prac, wyników testów i ewentualnych ograniczeń.

**Domyślne decyzje implementacyjne uzupełniające wywiad:** limity długości pól, domyślne wartości, szczegółowe filtry i sortowanie, wersjonowanie JSON, reakcja na uszkodzone dane, limit kolekcji, domyślny motyw oraz brak synchronizacji kart zostały określone powyżej w celu uniknięcia niejednoznaczności. Są częścią tej specyfikacji.
