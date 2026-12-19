# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Cadence is a configurable project management tool with Firebase/Firestore backend and Next.js (React) frontend. The system uses file-based workflow configurations to create customizable Kanban-style boards with cards that move through defined statuses.

## Development Commands

This project uses **pnpm workspaces** for monorepo management. You can run commands from the root directory.

### Root-level Commands
- `pnpm dev` - Start web development server
- `pnpm build` - Build all workspaces (web + functions)
- `pnpm build:web` - Build web frontend only
- `pnpm build:functions` - Build functions only
- `pnpm test` - Run tests in all workspaces
- `pnpm test:web` - Run web tests only
- `pnpm check` - Type check web frontend
- `pnpm lint` - Run linting on all workspaces
- `pnpm format` - Format code in all workspaces
- `pnpm deploy` - Build and deploy everything to Firebase
- `pnpm deploy:web` - Build and deploy web frontend only
- `pnpm deploy:functions` - Build and deploy functions only
- `pnpm serve:functions` - Start Firebase emulators
- `pnpm clean` - Clean all node_modules and build artifacts
- `pnpm install` - Install dependencies for all workspaces

### Web Frontend Commands (Next.js)
- `pnpm --filter cadence dev` - Start development server
- `pnpm --filter cadence build` - Build for production (static export to `web/build`)
- `pnpm --filter cadence start` - Start production server

### Firebase Functions - Filter Commands
- `pnpm --filter functions build` - Compile TypeScript
- `pnpm --filter functions serve` - Start Firebase emulators
- `pnpm --filter functions deploy` - Deploy to Firebase
- `pnpm --filter functions logs` - View function logs

### Shared Utilities - Filter Commands
- `pnpm --filter shared build` - Compile TypeScript shared utilities
- `pnpm --filter shared build:watch` - Watch mode compilation
- `pnpm --filter shared type-check` - Type check without compilation
- `pnpm --filter shared test` - Run Jest tests
- `pnpm --filter shared test:watch` - Run tests in watch mode
- `pnpm --filter shared format` - Format code with Prettier

## Architecture

### Project Structure
- `/web` - Next.js SPA frontend (React, TailwindCSS v4, shadcn/ui)
- `/functions` - Firebase Functions backend (TypeScript)
- `/shared` - Shared TypeScript utilities and logic (used by both web and functions)
- `/api-client` - API client for Firebase Functions
- `/prompts` - Project requirements and specifications
- `firestore.rules` - Firestore security rules
- `firestore.indexes.json` - Database indexes

### Web Frontend Routes (SPA — query param based, no dynamic segments)
- `/` - Dashboard (activities + statistics)
- `/workflows` - Workflow list
- `/workflows/board?workflowId=x` - Kanban board
- `/workflows/configure?workflowId=x` - Workflow configuration viewer

### Core Concepts
The application revolves around **Cards** that move through configurable **Workflows**:

- **Workflows**: JSON configuration files define fields, statuses, transitions, and actions
- **Cards**: Data entities with custom fields, owners, status tracking, and audit logs
- **Statuses**: Workflow states with preconditions, transitions, and UI configuration
- **Field Schemas**: Support number, text, boolean, and URL field types with validation

### Data Model
```
/users/<user-id> = User object
/workflows/<workflow-id>/cards/<card-id> = Card document  
/workflows/<workflow-id>/logs/<log-id> = Audit logs
```

## Key Technologies
- Frontend: Next.js 15, React 19, TailwindCSS v4, shadcn/ui, TypeScript
- Flow Diagram: @xyflow/react (React Flow) + dagre for auto-layout
- Backend: Firebase Functions, Firestore
- Build: Next.js static export (`output: 'export'`, `distDir: 'build'`)
- Hosting: Firebase Hosting (SPA rewrite to index.html)

## UI Style Guide

### Hover Effects
For interactive cards and clickable elements, use consistent hover effects:

**Standard Card Hover Pattern:**
```html
class="hover:shadow-lg hover:border-blue-300 dark:hover:border-blue-600 hover:-translate-y-1 transition-all duration-200"
```

**Components:**
- `hover:shadow-lg` - Enhanced shadow for depth
- `hover:border-blue-300 dark:hover:border-blue-600` - Blue border highlight 
- `hover:-translate-y-1` - Subtle upward lift (1 unit)
- `transition-all duration-200` - Smooth 200ms animation for all effects

**Usage Examples:**
- Workflow listing cards (`/workflows`)
- Project cards
- Interactive buttons and panels
- Any clickable card-like components

**Note:** Always include both light and dark mode variants for border colors.

### Modal Design
Use shadcn/ui `Dialog` component (Radix UI) for all modals. Escape key and backdrop click handled automatically.

### Keyboard Shortcuts
Use `useEffect` with `window.addEventListener('keydown', handler)` and cleanup in return. Guard against input focus and modal state before handling shortcuts.

### Component Library
UI components live in `web/src/components/ui/` (shadcn/ui pattern). Available: Button, Card, Badge, Dialog, Input, Textarea, Label, Select, Tabs, Separator, ScrollArea.

### Path Aliases
- `@/*` → `web/src/*`
- `@cadence/shared/*` → `shared/src/*`
- `@cadence/api-client` → `api-client/src/index.ts`
