# Moje zadania

Prywatna, responsywna aplikacja SPA do zarządzania osobistą listą zadań. Nie wymaga backendu ani konta; zadania i motyw są przechowywane w pamięci LocalStorage bieżącego profilu przeglądarki.

## Wymagania

- Node.js 20.19+ lub 22.12+ oraz npm
- Aktualna przeglądarka z obsługą ES2022, LocalStorage i API `crypto.randomUUID`
- HTTPS lub `localhost` dla środowiska produkcyjnego

Wszystkie zależności wykonawcze, w tym Bootstrap i Bootstrap Icons, są instalowane lokalnie przez npm. Aplikacja nie używa CDN, telemetrii ani zewnętrznych usług.

## Uruchomienie

```sh
npm ci
npm run dev
```

Komendy jakościowe i build:

```sh
npm run typecheck
npm run lint
npm run test
npm run test:coverage
npm run build
npm run preview
```

Build statyczny trafia do `dist/`. Katalog można opublikować na dowolnym statycznym serwerze WWW. `npm run preview` uruchamia lokalny podgląd builda.

## Architektura

- `src/domain/` — model zadania, walidacja, reguły dat i interfejs repozytorium; bez zależności od UI i pamięci przeglądarki.
- `src/application/` — `TaskService`: przypadki użycia, zapis transakcyjny, limity, liczniki, filtry, wyszukiwanie i sortowanie.
- `src/infrastructure/` — adapter LocalStorage, walidacja odczytanego JSON i wersjonowany format zapisu.
- `src/presentation/` — komponenty Vue 3 Options API, formularz, karty, komunikaty i integracja cyklu życia z modalami/toastami Bootstrap.
- `src/styles/` — globalne style LESS, responsywność i zmienne motywu.

Punkt startowy tworzy repozytorium i serwis, a następnie przekazuje serwis do głównego komponentu. Testy serwisu używają pamięci testowej, niezależnej od przeglądarki.

## Dane i prywatność

Zadania są przechowywane pod kluczem `todo.tasks` jako JSON `{ "version": 1, "tasks": [...] }`; motyw zapisuje się osobno pod `todo.theme`. Aplikacja waliduje wszystkie pola, status ukończenia i unikalność identyfikatorów przy odczycie. Uszkodzone lub nieobsługiwane dane blokują modyfikacje i nie są automatycznie nadpisywane.

LocalStorage nie jest szyfrowany. Zadania mogą zostać utracone po wyczyszczeniu danych przeglądarki i są dostępne dla osób korzystających z tego samego profilu przeglądarki. Dane nie są synchronizowane między kartami, urządzeniami ani profilami. W razie błędu zapisu bieżący stan aplikacji pozostaje bez zmian; limit wynosi 1000 zadań.

## Weryfikacja jakościowa

Automatyczne testy jednostkowe obejmują walidację, reguły terminów, CRUD, znaczniki czasu, liczniki, wyszukiwanie/filtry/sortowanie oraz prawidłowe, uszkodzone i niedostępne LocalStorage. Vitest wymusza minimum 50% pokrycia linii, instrukcji, funkcji i rozgałęzień dla plików `src/`.

Ręcznie sprawdzono w podglądzie produkcyjnym: dodanie/edycję, zmianę statusu, usuwanie i anulowanie, odtworzenie po odświeżeniu, oba motywy, obsługę klawiaturą i powrót fokusu z modala. Przy 320 px szerokości widoku również lista 1000 zadań nie powodowała poziomego przewijania. W sesji kontrolnej nie zarejestrowano wyjątków strony.

Podstawowy pomiar wykonano w zintegrowanej przeglądarce Chromium na podglądzie produkcyjnym `localhost`, przy widoku 1280 × 900 px, bez emulacji ograniczeń CPU/sieci i na 1000 syntetycznych zadań. W pojedynczej próbie LCP wyniósł około 256 ms, sortowanie około 94 ms, a filtrowanie statusu około 47 ms; czas mierzono do dwóch kolejnych klatek animacji po zmianie kontrolki. To orientacyjny wynik tego środowiska, nie certyfikat dla nieokreślonego urządzenia referencyjnego. Nie wykonano pełnego audytu WCAG ani ręcznej macierzy Chrome/Firefox/Edge/Safari.

`npm ci`, `npm run typecheck`, `npm run lint`, `npm run test` i `npm run build` zakończyły się powodzeniem. Pokrycie i progi są skonfigurowane, ale pomiaru `npm run test:coverage` nie wykonano zgodnie z decyzją użytkownika. Podczas instalacji npm zgłosił 7 advisories o poziomie moderate; nie przeprowadzono ich audytu ani remediacji.
