# AI UX Critic

A production-ready Next.js application for AI-powered UX analysis and critique.

## Tech Stack

- **Next.js** (latest, App Router)
- **TypeScript**
- **Tailwind CSS**
- **ESLint** + **Prettier**

## Project Structure

```
ai-ux-critic/
├── app/
│   ├── api/
│   │   ├── upload/          # Image upload endpoint
│   │   ├── vision/          # Vision analysis endpoint
│   │   ├── heuristics/      # Heuristic engine endpoint
│   │   └── critique/        # UX critique generation endpoint
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── lib/
│   ├── upload/              # Image upload utilities
│   ├── vision/              # Vision analysis logic
│   ├── heuristics/          # Heuristic evaluation engine
│   └── critique/            # UX critique generation
├── components/              # React components (to be added)
└── public/                  # Static assets (to be added)
```

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check code formatting

## Features (To Be Implemented)

- Image upload functionality
- Vision analysis integration
- Heuristic evaluation engine
- UX critique generation

