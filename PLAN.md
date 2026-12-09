# PLAN — BookTracker web (PWA + Capacitor)

Port **funcional**, no paridad 1:1. Origen: `Cielo882/BookTracker-Mini`
(Android, Kotlin, 75 archivos / 6.921 líneas, 19 layouts / 2.899 líneas).

Estado: decisiones cerradas. **F0 y F1 en marcha.**

---

## 0. Decisiones cerradas

1. **Repo**: fork del original a `miguehm/BookTracker-Mini`. El port vive ahí,
   sustituyendo el código Kotlin.
2. **Estadísticas**: solo tarjetas con contadores. Sin gráfica.
3. **Compartir**: como **imagen** (tarjeta 1080×1920), igual que hoy.
4. **App Kotlin**: se archiva al alcanzar paridad funcional.

---

## 1. Alcance

### Entra

- Biblioteca con estados: por leer / leyendo / terminado, y favoritos.
- Búsqueda en las tres APIs y alta de un resultado en la biblioteca.
- Detalle: rating 1–5, reseña, fechas de inicio/fin, favorito, borrar.
- **Compartir como imagen**: tarjeta 1080×1920 con portada, título, autor, rating
  y reseña, enviada por el share sheet del sistema.
- Estadísticas: totales por estado y promedio de rating (tarjetas).
- Ajustes: tema (sistema/claro/oscuro), idioma (es/en), exportar e importar JSON.
- Perfil mínimo: nombre.
- Empaquetado: PWA instalable + APK con Capacitor.

### Se colapsa

| Origen | Destino |
|---|---|
| `ToReadFragment`, `ReadingFragment`, `FinishedFragment`, `FavoritesFragment` (649 líneas + 4 layouts) | Una ruta `/` con tabs de estado y filtro de favoritos |
| `MainActivity` con drawer **y** bottom nav (614 líneas) | Un solo shell con bottom nav (4 destinos) |
| `SettingsFragment` (473 líneas + 489 de layout) | Tema, idioma, export, import, legal |
| `ReadingLogFragment` + `BookStatsAdapter` | Se funden en `/stats` |
| `ShareBookHelper` (536 líneas de Canvas) | Un componente DOM de tarjeta + rasterizado a PNG (~120 líneas) |

### Se corta (con justificación)

| Corte | Por qué |
|---|---|
| Onboarding de 3 pasos + `DrawableAvatarView` (273 líneas de Canvas, 3 fragmentos, 3 layouts) | Cero valor funcional; se sustituye por nombre + avatar de inicial |
| Firebase Analytics + Crashlytics (`AnalyticsHelper`, `CrashlyticsHelper`, botones de prueba en ajustes) | Sin equivalente fiable en WebView; opcional después con plugins |
| Splash propia animada | Splash de `@capacitor/assets` |
| Gráfica por mes (`MPAndroidChart`) | Decisión: tarjetas con contadores |
| `car-ui-lib`, `Theme.BookTracker` (segundo tema), permisos de almacenamiento legacy | No se usan o son deuda |

---

## 2. Stack

Igual que `miguehm/kh-webpage`, ya probado en esta máquina
(`npm ci` 9,5 s · `npm run build` 3,9 s · 907 KiB precacheados):

- React 19 + TypeScript + Vite 8
- Tailwind CSS 4 + shadcn/ui sobre Radix (se añaden a medida que se usan)
- Dexie 4 (IndexedDB) como base local
- zustand (estado de UI) + react-router 7
- i18next + react-i18next (reusa los 175 strings de `es` y `en`)
- zod para validar respuestas de las APIs y los backups importados
- `html-to-image` para la tarjeta de compartir (F4)
- Vitest + `fake-indexeddb`
- Capacitor 8: `@capacitor/app`, `@capacitor/share`; `vite-plugin-pwa` (F7)

Sin backend propio. La app es local-first y habla directo con las tres APIs públicas.

---

## 3. Modelo de datos (Dexie)

Base `booktracker`, versión 1. Copia exacta de `BookEntity`, para que el JSON
que ya exporta la app Android se importe sin traducción.

```ts
export type ReadingStatus = 'TO_READ' | 'READING' | 'FINISHED'

export interface Book {
  id: number                  // primary key
  title: string
  authors: string[]
  subjects: string[]
  languages: string[]
  formats: Record<string, string>
  readingStatus: ReadingStatus
  rating: number | null       // 1..5
  startDate: number | null    // epoch ms
  finishDate: number | null
  review: string | null
  isFavorite: boolean
  dateAdded: number
}

db.version(1).stores({
  books: 'id, readingStatus, isFavorite, dateAdded, finishDate',
  settings: 'key',            // { key: 'theme'|'language'|'profileName', value }
})
```

Las 17 queries del `BookDao` se reducen a 4: `where('readingStatus').equals()`,
`filter(b => b.isFavorite)`, orden por `dateAdded`/`finishDate`, y agregados en
memoria con `toArray()` (la biblioteca es de decenas a miles de filas).

---

## 4. Búsqueda remota (verificado con `curl` y cabecera `Origin`)

| API | Petición | CORS |
|---|---|---|
| OpenLibrary | `GET https://openlibrary.org/search.json?q={q}&limit=20` | `*` |
| Google Books | `GET https://www.googleapis.com/books/v1/volumes?q={q}&maxResults=20` | refleja el origen |
| Gutendex | `GET https://gutendex.com/books?search={q}&page=1` | `*` (responde 301 a la ruta con slash: usar la URL canónica) |

- Consulta en paralelo con `Promise.allSettled` (equivalente al `supervisorScope`
  actual): si fallan las tres y no hay resultados, se muestra error.
- Google Books devuelve **429** sin API key desde IPs compartidas: aceptar una
  `apiKey` opcional en ajustes y degradar con aviso si una fuente falla.
- Filtro por idioma y dedupe por `title+author` en minúsculas, como ahora.
- Ids: se conserva el esquema actual (Gutendex nativo; OpenLibrary `hash+1_000_000`;
  Google `hash+2_000_000`) para que el import de datos no colisione.

---

## 5. Rutas y componentes

| Ruta | Contenido |
|---|---|
| `/` | Biblioteca: tabs por estado, filtro favoritos, acción «añadir» |
| `/book/:id` | Detalle en sheet: rating, reseña, fechas, favorito, borrar, compartir |
| `/search` | Buscador con resultados de las tres fuentes y botón de alta |
| `/stats` | Tarjetas: leídos, por leer, leyendo, promedio de rating |
| `/settings` | Tema, idioma, perfil, export/import, legal |

Componentes compartidos: `AppShell`, `BottomNav`, `BookRow`, `BookDetailSheet`,
`RatingStars`, `StatusTabs`, `SearchResultRow`, `EmptyState`, `StatCard`,
`ShareCard` (DOM 1080×1920 rasterizado con `html-to-image`).

---

## 6. Fases

**F0 — Esqueleto**
Vite + TS + Tailwind + router + Dexie + Vitest.
Salida: `npm run build` y `npm run test` en verde con el shell y rutas vacías.

**F1 — Datos**
Esquema Dexie, repositorio de libros, import/export JSON, estadísticas.
Salida: tests con `fake-indexeddb` que insertan, filtran por estado, agregan
promedios e importan un backup con el formato de Gson.

**F2 — Biblioteca**
`/` con tabs, favoritos, alta vacía y borrado con confirmación.
Salida: crear 10 libros de prueba, filtrar por cada estado, borrar uno.

**F3 — Búsqueda**
Tres clientes con zod, `Promise.allSettled`, dedupe, alta del resultado.
Salida: buscar «dune» en Chrome y añadir un resultado; las tres fuentes responden
o degradan sin romper la pantalla.

**F4 — Detalle y compartir**
Rating, reseña, fechas, favorito; tarjeta 1080×1920 y share sheet
(`navigator.share` en web, `@capacitor/share` en Android).
Salida: editar cada campo, recargar y verificar persistencia; generar el PNG y
compartirlo en un móvil real.

**F5 — Estadísticas**
Cuatro tarjetas con totales y promedio.
Salida: números cuadran con los datos de F2.

**F6 — Ajustes**
Tema, idioma (es/en), perfil, export/import, enlaces legales.
Salida: cambiar idioma y tema persiste tras recargar; exportar e importar
restaura la biblioteca.

**F7 — Capacitor**
`cap add android`, iconos y splash, botón atrás, safe-area, share nativo.
Salida: `npx cap sync android` y `./gradlew assembleDebug` producen APK.

**F8 — Migración de datos y archivo**
Importar `BookTracker_backup_*.json` exportado por la app Kotlin; archivar el
repo de la app Android con un README que apunte a este.
Salida: biblioteca idéntica en estados, ratings, reseñas y fechas.

---

## 7. Toolchain

- Node 26.12 y npm 12.2 ya presentes en la máquina.
- Capacitor 8 pide `compileSdk/targetSdk 36`, `minSdk 24` y Gradle 8.14.3 (wrapper).
- Verificado en nixpkgs 26.05pre: existen `android-sdk-platforms-36` y
  `android-sdk-build-tools-36.0.0`. El `flake.nix` del proyecto Kotlin se copia
  cambiando `platformVersions = [ "36" ]` y `buildToolsVersions = [ "36.0.0" ]`.
- NixOS: el `aapt2` del SDK sigue siendo necesario para el APK; el wrapper
  `scripts/build.sh` se replica en el proyecto web.

---

## 8. Riesgos

- **Firebase**: se pierde telemetría nativa. Decisión consciente.
- **CORS de terceros**: hoy los tres abren CORS, pero es política ajena. Si
  cambia, la salida es un proxy propio (patrón `hnmd`).
- **429 de Google Books** sin key: mitigado con key opcional y degradación.
- **Sin emulador** en esta máquina: se verifica en Chrome (ventaja real) y el
  wrapper APK en dispositivo físico.
- **Tarjeta de compartir**: `html-to-image` rasteriza el DOM con webfonts; hay
  que precargar la fuente y probar con la portada remota (CORS de imágenes)
  antes de cerrar F4. Plan B: dibujar en `<canvas>` 2D, como la app Kotlin.
- **Back button / safe-area**: se resuelve en `AppShell`, como en kh-webpage.

---

## 9. Repositorio: fork, no worktree

Verificado en la máquina: `git worktree add … -b web` funciona (el `.git` del
worktree es un archivo gitdir de 4 KB; los objetos se comparten con el repo
padre de 4,4 MB) y se elimina limpio, pero **no se usa**:

1. El port es un **rewrite**: ~90% de archivos son nuevos; el diff contra la app
   Kotlin no aporta y el historial común estorba.
2. Un worktree dentro de `~/src/tries/` rompe la convención «un directorio = un
   proyecto»: el inventario lo lee como proyecto propio y borrarlo se lleva la
   rama del padre.
3. El shell de Capacitor genera **su** `android/` con otro Gradle y otro
   `compileSdk` (36 vs 35): dos raíces Gradle en un repo es fricción gratis.

**Decisión**: fork a `miguehm/BookTracker-Mini`, trabajo sobre `main`. El
checkout local `2026-12-09-booktracker-mini` se reapunta al fork cuando exista;
hasta entonces su remoto es el original (solo lectura) y el desarrollo ocurre en
`2026-12-09-booktracker-web`.

---

## 10. Pendiente de terceros

1. **Crear el fork** `miguehm/BookTracker-Mini`. Comprobado hoy: no existe
   (404) y esta máquina no tiene credenciales de la cuenta `miguehm`, así que
   no puedo crearlo desde aquí. Alternativa: `gh repo fork Cielo882/BookTracker-Mini`
   desde tu sesión, o darme un `GH_TOKEN`.
2. Archivar `Cielo882/BookTracker-Mini` no aplica (no es tuyo); lo que se archiva
   es el README del fork.
