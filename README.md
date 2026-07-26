# TraceTrust Frontend (Agreement Management System)

A high-performance, premium Agreement Management frontend built using modern React, Rsbuild, and Tailwind CSS v4.

## 🚀 Tech Stack

- **Core**: React 19, TypeScript, React Router DOM (useRoutes hook)
- **Build Tool**: Rsbuild (Webpack-based, optimized for fast compilation & HMR)
- **Styling**: Tailwind CSS v4
- **State & Data Fetching**: TanStack Query v5 (React Query)
- **Security**: HttpOnly-like Cookie Token Storage (instead of localStorage)
- **Linter & Formatter**: Biome (highly performant alternative to ESLint & Prettier)
- **i18n**: i18next, react-i18next (Feature-based translation keys)

---

## 📂 Project Structure

```text
src/
├── components/          # Reusable shared UI elements (Button, Card, Input)
├── config/              # App constants, configuration, and Axios client
├── constants/           # Shared static routing and numerical constants
├── features/            # Feature modules (Auth, Dashboard, etc.)
│   ├── auth/            # Authentication features (Login, Register APIs & states)
│   └── dashboard/       # Main contract overview & workspace features
├── i18n/                # Localization setup (Vietnamese/English translation configs)
├── providers/           # App-level Context/Query providers
├── routes/              # Routing definitions mapping paths using useRoutes
├── screens/             # Page-level screen wrappers mapping routes to features
├── utils/               # Helper utilities (cookies, jwt parser, tailwind-merge)
├── App.tsx              # Application entrypoint wrapping routes
└── index.tsx            # DOM mounting entrypoint
```

---

## ⚙️ Configuration & Environment Variables

Create a `.env` file in the root directory:

```env
# Public API Context URL for Spring Boot backend
PUBLIC_API_URL=http://localhost:8080/api/v1
```

---

## 🛠️ Commands & Development Scripts

Run the following commands using `pnpm`:

| Command | Action |
| :--- | :--- |
| `pnpm dev` | Start development server at `http://localhost:3000` |
| `pnpm build` | Compile production-ready assets |
| `pnpm preview` | Preview production build locally |
| `pnpm lint` | Perform fast code syntax checks with Biome |
| `pnpm format` | Auto-format codebase styles |
| `pnpm check` | Run full verification (lint + format + imports checks) |
| `pnpm check:fix` | Automatically fix formatting and safe lint warnings |
