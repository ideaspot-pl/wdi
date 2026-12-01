# Lista zadań

Responsywna polska aplikacja SPA do osobistego zarządzania zadaniami. Zbudowana w Vue 3 (Options API), TypeScript strict, Vite, LESS, Bootstrap 5.3 i Bootstrap Icons. Wymaga Node.js 20.19+ lub 22.12+ oraz npm.

## Instalacja i uruchomienie

```sh
npm ci
npm run dev
```

`npm run build` tworzy statyczny katalog `dist/`. `npm run preview` uruchamia lokalny podgląd builda. Katalog można wdrożyć na statycznym serwerze HTTPS lub localhost. Zależności i zasoby wykonawcze są lokalne.

## Weryfikacja

```sh
npm run typecheck
npm run lint
npm run test
npm run test:coverage
npm run build
```

Ostatnia weryfikacja na Node 24.22.1 / npm 11.19.1: build, typecheck, lint, test i test:coverage przechodzą. Testy: 5/5. Pokrycie: 66,66% linii i instrukcji, 69,33% gałęzi oraz 95% funkcji; minimalny próg każdej metryki wynosi 50%. Preview uruchomił build na `http://127.0.0.1:4174/` (4173 był zajęty).

Nie wykonano pomiaru LCP ani czasu operacji na 1000 zadaniach na opisanym urządzeniu referencyjnym. Nie przeprowadzono ręcznego audytu WCAG, testów wszystkich przeglądarek, zachowania offline ani pełnego przeglądu responsywności. Nie deklarujemy spełnienia tych kryteriów bez wskazanego profilu i ręcznej kontroli.

## Architektura

- `src/domain/` — model, walidacja, filtrowanie/sortowanie/liczniki i kontrakt repozytorium.
- `src/application/` — przypadki użycia CRUD i statusu.
- `src/infrastructure/` — wersjonowany adapter LocalStorage.
- `src/presentation/` — komponent Vue, formularz, filtry, komunikaty i modale.
- `src/styles/` — własny LESS oraz motywy.

## Dane i prywatność

Zadania są przechowywane w `todo.tasks` jako JSON wersji 1, a motyw w osobnym kluczu `todo.theme`. Dane nie są szyfrowane: osoby korzystające z tego samego profilu przeglądarki mogą mieć do nich dostęp. Mogą zostać utracone po wyczyszczeniu danych przeglądarki lub awarii urządzenia. Aplikacja nie synchronizuje kart ani urządzeń, nie ma backendu, telemetrii ani zewnętrznych usług. Błąd odczytu danych blokuje operacje i nie nadpisuje danych. Błąd zapisu nie aktualizuje stanu widoku i pokazuje komunikat. Motyw domyślnie podąża za preferencją systemową.
