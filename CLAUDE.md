# LolChecklist - Project Documentation for Claude

## Project Overview
LolChecklist is an Angular 21 web app for tracking personal "achievements" (e.g. 0 Deaths, 10 Mastery, Earn S+) across every League of Legends champion. Champion data and images are fetched live from Riot's Data Dragon API; progress is stored locally in the browser and can be exported/imported as a JSON file.

**Purpose**: League of Legends pre-game checklist / per-champion achievement tracker
**Tech Stack**: Angular 21, TypeScript 5.9, Tailwind CSS v4, RxJS
**Package Manager**: npm 10.9.4

---

## Project Structure

```
LolChecklist/
├── src/
│   ├── app/
│   │   ├── app.ts / app.html / app.css   # Root component, renders ChampionChecklist
│   │   ├── app.config.ts                 # Providers: router, HttpClient, error listeners
│   │   ├── app.routes.ts                 # Currently empty (no routing yet)
│   │   ├── components/
│   │   │   ├── champion-checklist/       # Main feature: filtering, progress, save/load, orchestrates state
│   │   │   ├── champion-card/            # Single champion image + achievement checkboxes
│   │   │   ├── achievement-progress-list/# Progress bars for each tracked achievement
│   │   │   └── achievement-settings/     # Settings popup (<dialog>): reset progress, create/edit/delete custom achievements
│   │   ├── data/
│   │   │   ├── achievements.ts           # DEFAULT_ACHIEVEMENTS (static list), presets, custom-achievement ID/name constants
│   │   │   ├── easter-eggs.ts            # Per-champion icon overrides
│   │   │   └── champion-roles.ts         # Hardcoded champion-name-to-role mapping for role filters
│   │   ├── models/
│   │   │   ├── champion.ts               # Champion + Data Dragon response types
│   │   │   └── achievement.ts            # Achievement, NewAchievement, preset + easter egg types
│   │   ├── utils/
│   │   │   └── achievement-validation.ts # Icon/URL validation + sanitizing untrusted custom achievements
│   │   └── services/
│   │       └── data-dragon.ts            # HTTP calls to Riot's Data Dragon CDN
│   ├── main.ts                 # Application entry point
│   ├── index.html              # Main HTML file
│   └── styles.css              # Global styles (Tailwind imports)
├── public/                     # Static assets (favicon, etc.)
├── angular.json                # Angular CLI configuration
├── package.json                # Dependencies and scripts
├── tsconfig*.json              # TypeScript configuration
├── tailwind.config.ts          # Tailwind CSS configuration
└── CLAUDE.md                   # This file
```

### Key behaviors to know about
- **Data source**: Champion list + images come live from `ddragon.leagueoflegends.com` (no API key needed, no backend).
- **Persistence**: Completion state is a `Record<achievementId, championId[]>` saved to `localStorage` under `lolChecklist.completedChampionIdsByAchievement`, and kept in sync via an `effect()`.
- **Custom achievements**: Created in the Settings popup (icon = one grapheme/emoji and name required, `iconUrl` optional http(s)). IDs start at `CUSTOM_ACHIEVEMENT_ID_START` (1000) so they never collide with built-in ones. Definitions are saved to `localStorage` under `lolChecklist.customAchievements`; they show up in the Custom List picker (not auto-selected). Deleting one also removes its progress and its custom-list pick. "Reset progress" (any achievement except Simple) deletes that achievement's entry from the completion record. Reset and delete both ask for inline confirmation.
- **Save/Load file**: Users can export/import via file download/upload (`saveToFile` / `loadFromFile` in [champion-checklist.ts](src/app/components/champion-checklist/champion-checklist.ts)). Format: `{ "completed": <the completion record>, "customAchievements": [...] }`. Legacy files (a bare completion record, no `completed` key) still load and are treated as having no custom achievements. Loading replaces both the progress and the custom achievements; all file/localStorage input goes through `sanitizeCustomAchievements`.
- **Role filters & reroll**: Role-to-champion mapping is a hardcoded static list (not from Data Dragon); "Reroll" shuffles display order client-side only (not persisted).
- **Undo/Redo (misclick safety net)**: `ChampionChecklist` keeps exactly one `lastCardChange` (champion + the achievement IDs that flipped + direction + `undone` flag). It's set only by champion-card toggles (`toggleAchievement` / `toggleAllAchievements`) and cleared by everything else (preset/custom-list/role/search/reroll changes, settings create/edit/delete/reset, file load), so the Undo/Redo buttons are only enabled right after a card interaction. Undo is also bound to Ctrl+Z and Redo to Ctrl+Shift+Z (document `keydown`; ignored while typing in a text field or while the settings popup is open). Pressing either shows a short bottom toast ("Enabled/Disabled achievement for {champion}"). Not persisted.
- **State ownership**: `ChampionChecklist` owns all state; `ChampionCard`, `AchievementProgressList` and `AchievementSettings` are presentational (inputs/outputs only). `ChampionCard` receives full `Achievement` objects (not IDs) so custom achievements render without a static lookup.

---

## Angular-Specific Conventions

### Component Architecture
- **Standalone Components Only**: All components use `standalone: true` (implicit in Angular 21)
- **Signal-Based State**: Use Angular signals for reactive state management
  - Example: `protected readonly myState = signal('initial value')`
  - Prefer `input()` / `output()` functions over `@Input()` / `@Output()` decorators
  - Use `computed()` for derived state, `effect()` for side effects (e.g. persistence)
  - Use `toSignal()` (from `@angular/core/rxjs-interop`) to bridge Observables (e.g. HTTP calls) into signals
- **Component Naming**:
  - Class name: PascalCase without "Component" suffix (e.g., `App`, `ChampionCard`, `ChampionChecklist`)
  - File name: kebab-case with `.ts` extension (e.g., `app.ts`, `champion-card.ts`)
  - Selector: Use `app-` prefix (e.g., `app-root`, `app-champion-card`)

### File Organization
- **Template Files**: Separate `.html` files, NOT inline templates
  - Use `templateUrl: './component-name.html'`
- **Style Files**: Separate `.css` files
  - Use `styleUrl: './component-name.css'` (singular, not `styleUrls`)
- **Co-location**: Component files live together:
  ```
  feature/
  ├── feature.ts
  ├── feature.html
  └── feature.css
  ```

### Imports and Dependencies
- **Explicit Imports**: Always import dependencies in component `imports` array
- **No NgModules**: This project does not use `@NgModule` - use standalone components exclusively
- **Dependency Injection**: Use `inject()` function instead of constructor injection

### Routing
- Routes are defined in [app.routes.ts](src/app/app.routes.ts) — currently empty; this is a single-view app with no routing yet

---

## TypeScript Guidelines

### Type Safety
- **Strict Mode**: TypeScript strict mode is enabled - honor all type checks
- **No `any`**: Avoid using `any` type - use `unknown` or specific types
- **Explicit Return Types**: Add return types to functions when not obvious
- **Null Safety**: Handle null/undefined explicitly

### Code Style
- **Access Modifiers**:
  - Use `protected` for template-accessible properties/methods
  - Use `private` for internal-only logic
  - Omit `public` (it's implicit)
- **Readonly**: Use `readonly` for signals and immutable properties
- **Arrow Functions**: Prefer arrow functions for callbacks and inline functions
- **JSDoc**: Existing code uses short JSDoc comments on public signals/methods explaining intent — follow this pattern for non-obvious members

---

## Styling with Tailwind CSS v4

### Setup
- Tailwind CSS v4 is configured via PostCSS
- Global styles imported in [src/styles.css](src/styles.css)
- Component-specific styles in separate `.css` files

### Styling Approach
- **Utility-First**: Use Tailwind utility classes in templates
- **Custom Styles**: Add custom CSS in component `.css` files only when necessary
- **No Inline Styles**: Avoid inline `style=""` attributes
- **Responsive Design**: Use Tailwind responsive prefixes (`sm:`, `md:`, `lg:`, etc.)

---

## Testing

**No automated tests for now.** This is a small, simple webpage — do not write `.spec.ts` files or introduce a test framework unless the user explicitly asks for it.

**Do not test changes yourself.** Don't start the dev server, don't try to run/build/screenshot the app to verify behavior. The user will run and verify the app themselves. Just make the code change and let them check it.

---

## Build and Development

### Available Scripts
```bash
npm start               # Dev server (http://localhost:4200)
npm run build           # Production build
npm run watch           # Development build with watch mode
ng generate <schematic> # Generate components/services/etc
```

### Build Configuration
- **Development**: Source maps enabled, no optimization
- **Production**:
  - Output hashing enabled
  - Build output: `dist/lol-checklist/browser/`

---

## Development Rules

### When Creating Components
1. Generate using Angular CLI or create manually with this structure:
   ```
   component-name/
   ├── component-name.ts
   ├── component-name.html
   └── component-name.css
   ```
2. Use signals for reactive state; `input()`/`output()` for component I/O
3. Keep components focused and single-responsibility — presentational components (like `ChampionCard`) should not own state, only emit events
4. Add imports array with all dependencies
5. Use `protected` for template-accessible members

### When Adding Features
1. Check if routing is needed → update [app.routes.ts](src/app/app.routes.ts)
2. Add any new dependencies via `npm install`
3. Keep components standalone (no NgModules)
4. Do not add tests unless explicitly asked
5. Use Tailwind utilities for styling
6. If the feature changes the persisted data shape, consider backward compatibility for existing `localStorage` data / exported JSON files

### When Modifying Existing Code
1. Maintain signal-based reactivity patterns
2. Keep template files separate (don't inline)
3. Respect TypeScript strict mode
4. Follow existing naming conventions and JSDoc style

### When Writing Templates
1. Use Angular control flow syntax: `@if`, `@for (item of items; track item.id)`, etc.
2. Bind to signals using `()` syntax: `{{ mySignal() }}`
3. Use Tailwind classes for styling
4. Keep templates semantic and accessible

---

## Common Patterns

### Signal-Based Component
```typescript
import { Component, signal, computed } from '@angular/core';

@Component({
  selector: 'app-example',
  imports: [],
  templateUrl: './example.html',
  styleUrl: './example.css'
})
export class Example {
  protected readonly count = signal(0);
  protected readonly doubled = computed(() => this.count() * 2);

  protected increment(): void {
    this.count.update(c => c + 1);
  }
}
```

### Presentational Component with input()/output()
```typescript
import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-example-card',
  imports: [],
  templateUrl: './example-card.html',
  styleUrl: './example-card.css'
})
export class ExampleCard {
  readonly itemId = input.required<number>();
  readonly toggled = output<number>();

  protected onToggle(): void {
    this.toggled.emit(this.itemId());
  }
}
```

---

## Critical Files

### Configuration
- [angular.json](angular.json) - Angular workspace configuration
- [tsconfig.json](tsconfig.json) - TypeScript configuration
- [package.json](package.json) - Dependencies and scripts
- [tailwind.config.ts](tailwind.config.ts) - Tailwind CSS setup

### Application Entry
- [src/main.ts](src/main.ts) - Bootstraps the application
- [src/app/app.config.ts](src/app/app.config.ts) - App-level providers (router, HttpClient)
- [src/app/app.ts](src/app/app.ts) - Root component

### Feature Code
- [src/app/components/champion-checklist/champion-checklist.ts](src/app/components/champion-checklist/champion-checklist.ts) - Main state and orchestration
- [src/app/services/data-dragon.ts](src/app/services/data-dragon.ts) - Riot Data Dragon API client
- [src/app/data/achievements.ts](src/app/data/achievements.ts) - Achievement definitions
- [src/app/data/champion-roles.ts](src/app/data/champion-roles.ts) - Champion-to-role mapping for filters

---

## Notes for Claude

### Before Starting Work
1. Read [package.json](package.json) to understand dependencies
2. Review existing components in `src/app/` for patterns
3. Understand the signal-based architecture

### Code Generation
- Always create separate `.html` and `.css` files for components
- Use Angular 21 modern syntax (signals, standalone components, `input()`/`output()`)
- Follow the established naming conventions and JSDoc style
- Add proper TypeScript types
- Include Tailwind utility classes

### Verifying Changes
- **Do not run, build, or test the app yourself** — the user will verify behavior themselves in the browser
- It's fine to check that TypeScript compiles (e.g. reasoning through types) without starting a dev server or build
- **Do not write automated tests** unless the user explicitly asks for them

### Documentation Updates
- Update this CLAUDE.md when architectural decisions change
- Document new patterns or conventions
- Keep file structure diagram current

---

## Project Status
- **Phase**: Core checklist feature implemented (champion grid, achievements, role filters, reroll, save/load)
- **Angular Version**: 21.2.0
- **Current Features**:
  - Live champion list + images from Data Dragon
  - Achievement tracking per champion with localStorage persistence
  - Role filtering (Top/Jungle/Mid/Bottom/Support/Unsorted)
  - Reroll (shuffle) of champion display order
  - Export/import progress as JSON (including custom achievements)
  - Settings popup: reset progress per achievement, create/edit/delete custom achievements
- **Next Steps**: TBD — check with the user for current priorities
