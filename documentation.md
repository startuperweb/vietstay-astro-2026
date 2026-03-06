# Danang Dream Rentals - Documentation

This document provides a comprehensive overview of how the Danang Dream Rentals platform works, its technical architecture, and guides for common operations.

## 1. Project Overview
Danang Dream Rentals is a premium property rental platform specializing in Da Nang and Hoi An. It features an AI-powered natural language search, a real-time interactive map, and a streamlined admin management system.

## 2. Tech Stack
-   **Frontend**: React (Vite), TypeScript, Tailwind CSS, shadcn/ui.
-   **Backend**: Supabase (PostgreSQL, Edge Functions, Auth, Storage).
-   **AI**: Google Gemini (via Edge Functions).
-   **Maps**: Leaflet.js with custom styling and markers.

## 3. Core Features

### AI-Powered Search
-   **How it works**: Users enter queries like "2-bedroom apartment with a pool." The backend Edge Function uses Gemini to translate this into structured database filters.
-   **Two-Pass System**:
-   **Filter Extraction**: Converts text to structured data (City, Bedrooms, Amenities).
    -   **City Filtering**: Strict city matching is now enforced. The AI will only filter for "Da Nang" or "Hoi An" if explicitly mentioned. Generic location words (e.g., "city," "center") will correctly return results from all cities.
    -   **Qualitative Re-ranking**: Gemini reads the text descriptions of matches to prioritize qualitative requests (e.g., "bright," "modern").
-   **Location**: `supabase/functions/natural-language-search/`

### Interactive Map
-   **Pins**: Every property is displayed on the map using real-world coordinates.
-   **Jitter Logic**: To prevent overlap when multiple properties are at the same address, pins are slightly offset automatically.
-   **Match Indicators**: Properties that perfectly match an AI search are highlighted with a glowing green ring.
-   **Location**: `src/components/Map.tsx`

### Admin Dashboard
-   **Property Management**: Admins can Create, Read, Update, and Delete properties.
-   **Video Walkthroughs**: Admins can add a YouTube or Vimeo link to the "Video Walkthrough URL" field. This video is embedded directly on the property details page for users.
-   **Coordinate Management**: Admins copy `latitude, longitude` from Google Maps and paste them into the "Map Coordinates" field for instant pinpointing.
-   **Image Uploads**: Integrated with Supabase Storage. Images are resized and alt-text is generated automatically.
-   **Inquiry Portal**: Admins can track messages sent by users for each property.
-   **Location**: `src/pages/Admin.tsx`

### WhatsApp Notification System
-   When a user clicks "Book a viewing" or "Inquire," the system pre-fills a WhatsApp message with the property title, price, and a link to the listing, allowing for immediate communication.
-   **Location**: `src/components/ViewingRequestModal.tsx`

## 4. Database Schema
-   **properties**: Main table storing all property metadata, coordinates, and prices.
-   **property_images**: Stores public URLs for images uploaded to Supabase Storage.
-   **viewing_requests**: Tracks user inquiries sent through the website.
-   **profiles**: (Future) stores tenant and landlord profile data.

## 5. Maintenance & Common Tasks

### Manual Geocoding (Updating a Pin)
1.  Go to [Google Maps](https://www.google.com/maps).
2.  Find the property location.
3.  **Right-click** the location and click the coordinates (e.g., `15.877, 108.328`) to copy.
4.  In the Admin Panel, paste this into **Map Coordinates**.
5.  Save the property.

### Adding New Amenities
1.  Add the column to the `properties` table in Supabase.
2.  Update `PropertyForm.tsx` to include the checkbox.
3.  Update the AI `systemPrompt` in `natural-language-search/index.ts` so the AI knows how to extract this new amenity.

## 6. Security
-   **RLS (Row Level Security)**: Enabled on all tables.
    -   Public can SELECT (view) properties and images.
    -   Only Authenticated Admins can INSERT, UPDATE, or DELETE.
