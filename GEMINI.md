# GEMINI.md

## Project Overview

This project is a modern web application for a property rental platform in Vietnam, named "Danang Dream Rentals". It's built with a React frontend (using Vite, TypeScript, Tailwind CSS, and shadcn-ui) and a Supabase backend.

The application provides a curated directory of rental properties, starting with Da Nang and Hoi An. It features an AI-powered natural language search, an admin panel for property and inquiry management, and a direct WhatsApp notification system for new inquiries.

### Core Technologies

*   **Frontend:** React, Vite, TypeScript, Tailwind CSS, shadcn-ui
*   **Backend:** Supabase (PostgreSQL, Serverless Functions, Auth, Storage)
*   **AI:** Google's Gemini models for natural language search and an AI chat assistant.

### Key Features

*   **AI-Powered Search:** Users can search for properties using natural language queries (e.g., "a 2 bedroom apartment near the beach with a pool").
*   **Property Listings:** Detailed property pages with images, amenities, and rental information.
*   **Admin Dashboard:** A protected area for administrators to manage properties and view user inquiries.
*   **WhatsApp Integration:** A critical feature where user inquiries trigger a pre-filled WhatsApp message to the agency for immediate notification.
*   **AI Chat Assistant:** A conversational AI to help users with their property search and provide information about the area.

## Building and Running

### Prerequisites

*   Node.js and npm
*   Supabase CLI (for backend development)

### Key Commands

The following commands are available in `package.json`:

*   `npm run dev`: Starts the Vite development server for the frontend. The application will be available at `http://localhost:8080`.
*   `npm run build`: Builds the frontend application for production.
*   `npm run lint`: Lints the codebase using ESLint.
*   `npm run preview`: Serves the production build locally for preview.

### Supabase Development

For backend development, you will need to use the Supabase CLI. The Supabase project is configured in `supabase/config.toml`.

*   `supabase start`: Starts the local Supabase stack.
*   `supabase db push`: Applies new database migrations from the `supabase/migrations` directory.
*   `supabase functions deploy <function-name>`: Deploys a serverless function.

## Development Conventions

### Database Migrations

All changes to the database schema (tables, columns, types, etc.) **must** be done by creating new migration files in the `supabase/migrations/` directory. After creating a migration, apply it using `supabase db push`.

### AI Prompts

The system prompts for the AI models are located in the serverless functions (`supabase/functions/natural-language-search/index.ts` and `supabase/functions/ai-chat/index.ts`). These prompts are carefully engineered to produce specific JSON outputs. **Do not modify these prompts without understanding the downstream consequences**, as it can break the application's search functionality.

### WhatsApp Notification Flow

The user inquiry process triggers a direct WhatsApp message to the business. This is a key feature. Do not remove or alter this flow without explicit instruction. The phone number is currently hardcoded in the frontend components like `ViewingRequestModal.tsx`.

### Frontend Structure

*   **Pages:** Located in `src/pages`, these are the top-level components for each route.
*   **Components:** Reusable components are located in `src/components`. UI components from shadcn-ui are in `src/components/ui`.
*   **Supabase Integration:** The Supabase client is initialized in `src/integrations/supabase/client.ts`.
*   **Routing:** The application uses `react-router-dom` for routing. Routes are defined in `src/App.tsx`.

### Environment Variables

The project uses a `.env` file for environment variables. This file is not checked into source control. The Supabase URL and anon key are required for the application to connect to the backend.
