# Project Summary & Current Status

## 1. Project Vision & Current Status

The primary goal of **Danang Dream Rentals** (VietStay) is to build a premium, curated rental platform for expats and digital nomads in Vietnam, starting with Da Nang and Hoi An. The core mission is to provide a "frictionless experience" by offering vetted, high-quality properties with transparent pricing, Western-standard amenities, English-first service, and AI-assisted workflows.

The project has transitioned from its Minimum Viable Product (MVP) phase into a fully integrated platform. We have successfully implemented a hybrid AI search system, a sophisticated administrative CRM portal, secure user/payment directories, and deep-linked notification routing.

### Most Recent Accomplishments:

*   **Nuclear RPC Cleanup & Database Stability**: Resolved legacy database issues by executing a cleanup migration that dropped overloaded signatures of `search_properties`. Properties are now queried via a unified, robust `search_properties_v2` RPC, preventing SQL function ambiguity.
*   **'Rented' Status Visibility & Lease Expirations**: 'Rented' properties are now visible in search results with a red **Reserved / Under Offer** badge to serve as SEO and social proof. Added a manual lease tracking field (`rented_until`) in the Admin Property Form.
*   **Notification Deep-Linking (Admin & Tenant)**: 
    *   **SQL Triggers**: Updated database triggers and the `send-inquiry-notification` Deno Edge Function to inject specific parameters (e.g., `?tab=inquiries&inquiryId=...` or `?tab=payments&requestId=...`) directly into notification URL links.
    *   **Admin Dashboard Auto-Navigation**: The admin console automatically matches the active tab, scrolls directly to the targeted inquiry or payment record, and highlights it using a glowing primary ring.
    *   **User Portal Highlights**: Deep links now automatically scroll to and expand specific payment requests in the user's `PaymentsPortal` or highlight inquiries on the user `Dashboard`.
*   **Secure User Purging & Cascading Resets**: Implemented the `purge-user-data` Edge Function that wipes user auth profiles and associated records (inquiries, payments, favorites, and timeline events) securely. If a deleted user was renting a property, the system automatically resets the property status back to `available`.
*   **Sidebar Refactoring & Navigation**: Reordered the tenant account sidebar navigation, placing "Dashboard" at the top and adding a direct link to the new "Payments" page. Connected the "Support" link directly to the `/contact` page.

---

## 2. Technical Architecture

*   **Frontend:** React, Vite, TypeScript, Tailwind CSS, shadcn/ui.
*   **Backend:** Supabase (PostgreSQL, serverless Deno Edge Functions, Auth, Storage).
*   **AI Integration:** Google's Gemini models for natural language query parsing and expert re-ranking.
*   **Maps & Pinning:** Leaflet integration with smart building-level jittering to prevent pin overlap.

---

## 3. The Hybrid AI Search & Filtering

The search bar uses a two-pass AI flow combined with traditional controls:

1.  **AI Extraction (Pass 1)**: Gemini parses the user's natural language input (e.g., *"2-bedroom near Cam An beach with workspace under 15M"*) and translates it into a flat JSON object of database filters (e.g., `p_min_bedrooms`, `p_max_rent`, etc.).
2.  **Database Retrieval**: The system executes `search_properties_v2` using these structured parameters.
3.  **AI Refinement & Re-ranking (Pass 2)**: Gemini evaluates the qualitative descriptions of search results against the original user query (filtering out contradictions, re-ranking based on subjective terms like "bright" or "quiet").
4.  **UI Synchronization**: Extracted search filters are sent back to the frontend to pre-populate the advanced filtering sidebar, allowing the user to seamlessly switch between conversational AI search and traditional manual filters.

---

## 4. Key Workflows

### Admin Property Onboarding
1. Enter property specifics and amenities checklist in the Admin dashboard.
2. **Coordinates**: Copy GPS coordinates directly from Google Maps and paste them into a single "Map Coordinates" field, which parses latitude and longitude automatically.
3. **Lease Dates**: For occupied properties, toggle the status to "Rented" and input the `rented_until` date.

### Inquiry & Payment Pipeline
1. User submits an inquiry on a property.
2. Database trigger creates a notification for admins and fires the `send-inquiry-notification` Edge Function (sending emails with deep links).
3. Admin triggers a pre-filled WhatsApp lead message to initiate agency contact.
4. When a deal is struck, Admin requests a fee/deposit. The tenant is notified via deep-link, opens the payment options, scans the generated **VietQR** code, and uploads a bank receipt.
5. Admin verifies the receipt, automatically updating the property status to `reserved` (or `rented`).

---

## 5. Recent Bug Fixes & Stability

*   **TypeScript Lint Fixes**: Resolved all compilation errors in `src-vite/pages/Dashboard.tsx` including missing `cn` imports, strict null-checks for `user?.id` variables, and implicit `any` parameter bindings.
*   **Prop Interface Alignment**: Updated properties on `InquiryManagement` and `AdminPaymentManagement` to accept `inquiryId` and `requestId` props respectively to enable clean, error-free TS compile pathways for deep-linking.
*   **UI Layout Improvements**: Fixed container overlaps in the tenant dashboard and layout clipping in the Admin User Management detail drawer.

---

## 6. Next Steps & Future Roadmap

- [ ] **Stripe Checkout Webhook**: Complete the backend integration for Stripe credit card payments (currently hardcoded as "Coming Soon").
- [ ] **Automated Expiration Alerts**: Build an automated serverless cron function or trigger to notify admins and landlords 30 days before a property's `rented_until` date expires.
- [ ] **Lease Preserving Purge**: Add a checkbox option to the Admin Purge drawer to let admins choose whether to keep a property marked as "Rented" (e.g., if a tenant stays long-term but is removed from the app directory) or release it to "Available".
- [ ] **SEO & Metadata Enhancements**: Optimize metadata tags and social sharing previews for dynamic property detail pages.
- [ ] **AI Video Tagging**: Implement a model to auto-tag property details (balcony, kitchen, natural light) directly from uploaded video walkthroughs.
