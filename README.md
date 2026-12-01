# LolChecklist

A League of Legends champion achievement tracker built with Angular 21.

## Overview

Track your personal achievements across all League of Legends champions. Mark champions as completed for various goals like "0 Deaths", "10+ Mastery", "Earn S+", and more.

**Features:**
- ✅ Live champion data from Riot's Data Dragon API
- 💾 Progress saved locally in your browser
- 🎯 Filter champions by role (Top/Jungle/Mid/Bottom/Support)
- 🎲 Reroll to randomize champion order
- 📥📤 Export/import your progress as JSON

## Live Demo

🌐 [https://vinuvicho.github.io/LolChecklist/](https://vinuvicho.github.io/LolChecklist/) *(update with your actual GitHub username)*

## Development

### Prerequisites
- Node.js (with npm 10.9.4+)
- Angular CLI 21.2+

### Setup
```bash
npm install
npm start
```

Navigate to `http://localhost:4200/`

### Build for Production
```bash
npm run build
```

The build artifacts will be stored in the `docs/` directory, ready for GitHub Pages deployment.

## Tech Stack
- **Angular 21** - Modern standalone components with signals
- **TypeScript 5.9** - Strict type safety
- **Tailwind CSS v4** - Utility-first styling
- **RxJS** - Reactive data management

## Deployment

This project is configured for GitHub Pages deployment from the `docs/` folder.

**Setup GitHub Pages:**
1. Push to GitHub
2. Go to repository Settings → Pages
3. Set Source to "Deploy from a branch"
4. Select branch: `main`, folder: `/docs`
5. Build with `npm run build` and commit the `docs/` folder
6. Push and your site will be live!

## License

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.31.
