# SmartChef Frontend

React frontend for SmartChef - AI Recipe Generator application.

## Tech Stack

- React 19 + TypeScript
- Vite
- shadcn/ui
- Redux Toolkit (RTK Query)
- Tailwind CSS

## Features

- **Recipe Generator** - Search for recipes using available ingredients
- **Saved Recipes** - Manage your personal cookbook

## Development

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5174`.

## Verification

```bash
npm test
npm run build
npm run lint
npm run format:check
```

`npm run build` includes the strict TypeScript check. Use `npm run format` to apply Prettier formatting. Frontend component tests use Vitest and Testing Library.

## Project Structure

```
src/
├── features/
│   ├── recipe-generation/      # Recipe generation feature
│   └── saved-recipes/          # Saved recipes feature
├── components/
│   └── ui/                     # shadcn/ui components
├── store/
│   ├── api/                    # RTK Query APIs
│   └── slices/                 # Redux slices
├── types/                      # TypeScript types
└── lib/                        # Utility functions
```
