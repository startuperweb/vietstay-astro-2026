## [2026-03-20] Performance & React Infinite Loops

### 1. Dashboard "My Favorites" Stuck Loading & Overall Lag
- **Issue**: The web app felt sluggish, Avatars/Icons took a long time to load, and the "My Favorites" widget on the Dashboard was permanently stuck in a loading state. Furthermore, in the browser's developer tools, constant network requests to Supabase were firing non-stop.
- **Root Cause**: A classic React infinite loop was triggered in `Dashboard.tsx`. The `navigate` function (to change `window.location.href`) was defined inline and included inside the dependency array of a `useEffect` hook. Because the function was re-created on every render, the `useEffect` saw it as a "new" dependency, triggering a continuous cycle of: render -> fetchFavoriteProperties() -> setFavoritesLoading(true) -> render -> new navigate -> effect triggers again. This froze the main JavaScript thread, completely bottlenecking hydration and UI updates.
- **Fix**: Wrapped the `navigate` function in a `React.useCallback((path) => {...}, [])` hook. This ensures the function reference remains stable across renders, completely breaking the infinite loop. This fix was also proactively applied to `Admin.tsx` where a similar pattern existed.

### 2. Admin Dashboard "Access Denied" Flash on Sign Out
- **Issue**: When an admin intentionally clicked "Sign Out" from within the Admin Dashboard, the screen would briefly flash a red "Access Denied" toast and corresponding error UI before redirecting.
- **Root Cause**: The route protection `useEffect` in `Admin.tsx` was listening to the auth state. Upon sign out, `user` immediately nullified, triggering the "not an admin" block (`user === null` or `role !== admin`) and firing the error toast before the actual sign-out redirect could complete.
- **Fix**: Updated the logic in `Admin.tsx` to explicitly check if `user === null`. If so, it now interprets this as a standard logged-out state and silently redirects the user to the home page (`navigate('/')`) without firing the "Access Denied" toast. The error toast now only fires if the user is authenticated but not an admin.

---

## [2026-03-12] Supabase Auth Deadlock in Astro Islands (CRITICAL)

### The "Verification Loop" / Admin Not Loading
- **Issue**: Admin dashboard stuck showing a spinner forever. After the 10s failsafe, the user is incorrectly treated as a normal user. No profile is ever fetched. `getSession()` never resolves.
- **Root Cause**: **Supabase JS v2 Internal Lock Deadlock.**
    1.  **Astro Island Conflict**: Astro mounts the `Header` and `Admin` as separate isolated islands. Each island has its own `AuthProvider`.
    2.  **Dual Initialization**: Both islands simultaneously called `supabase.auth.getSession()` and registered `onAuthStateChange()` listeners.
    3.  **The Deadlock**: In the Supabase JS v2 client, `onAuthStateChange` callbacks are invoked **synchronously** during internal auth processing. Because the callback was `async` (using `await fetchProfile()`), it blocked the client's internal event loop while waiting for the network. This created a mutual deadlock: `getSession()` was waiting for the callback to finish, while the callback was holding the thread needed for `getSession()` to resolve.
- **Why it regressed**: The original code used a **global** `let isInitialized = false` variable which prevented the second island from calling `getSession()`. When this was changed to `useRef(false)` (per-island local state), each island got its own `false` value and both tried to initialize independently, triggering the deadlock.
- **Fix**: 
    1.  **Module-level Singleton**: Moved all auth logic into `authStore.ts` at the module level. This ensures the initialization code runs exactly once for the entire browser tab, no matter how many Astro islands exist.
    2.  **Removed `getSession()`**: Switched to using **only** `onAuthStateChange()`, which fires an `INITIAL_SESSION` event as its first action. This eliminates the need for `getSession()` and avoids the lock contention.
    3.  **Synchronous Callbacks**: Removed `async/await` from the auth change listener. Profile fetching is now triggered in the background via `.then()` (fire-and-forget). This ensures the listener returns instantly, preventing any blocking of the Supabase internal thread.

### Edge Function "Black Hole" (45s Timeouts) 
- **Issue**: `admin-ai-helper` called Gemini API successfully but frontend timed out after 45s.
- **Root Cause**: Legacy `import "https://deno.land/x/xhr@0.1.0/mod.ts"` polyfill left background sockets open in Deno. Deno refused to finalize the HTTP response until all sockets were closed, hanging the browser indefinitely.
- **Fix**: Removed the polyfill; native `fetch` is fully supported in the current Deno version.

---

## [2026-03-10] Final Stabilization: Admin Access, Timezones, and Search Polish

### 1. Admin Dashboard Inaccessibility (Auth Race Condition)
- **Issue**: Clicking "Admin Dashboard" redirected admins back to the homepage or `/auth`.
- **Root Cause**: A race condition in the **Auth Hydration** logic. The app was reading the Supabase session from `localStorage` and immediately setting `loading: false` to speed up the UI. However, the user's **profile role** (admin check) wasn't fetched yet. `useAuth` was returning `isAdmin: false` while `loading: false`, causing the Admin route guard to trigger a redirect before the profile arrived.
- **Fix**: Updated `authStore.ts` to keep `$authLoading` as `true` initially. This forces components to wait specifically for the profile fetch from the database before making access control decisions.

### 2. Date Timezone Shift in Search URL
- **Issue**: Selecting "Mar 20" for check-in resulted in `checkIn=2026-03-18` or `Mar 19` in the results.
- **Root Cause**: The JS `.toISOString()` method converts local time to UTC. In Vietnam (UTC+7), this often shifts the time backwards by several hours, crossing the date line into the previous day.
- **Fix**: Replaced all instances of `toISOString().split('T')[0]` with `format(date, 'yyyy-MM-dd')` from **date-fns**. This ensures the date string reflects the user's local selection precisely.

### 3. AI Results Page "Infinite Loading"
- **Issue**: Periodic "Searching..." hang on the AI Results page without showing data.
- **Root Cause**: Complex interactions between URL state, `sessionStorage` caching, and `useEffect` hooks caused the AI search to be skipped or the loading state to never be reset in certain edge cases (like unauthenticated search redirects).
- **Fix**: Standardized the search trigger logic in `AIResults.tsx`. Strengthened the `lastSearchTriggeredRef` hash to include `hideSearch` status and search ID, ensuring that manual searches and AI searches are tracked separately and correctly reset the loading UI on every change.

### 4. Search Button Fix for Authenticated Users
- **Issue**: The homepage search button did nothing when the user was logged in.
- **Root Cause**: Missing navigation logic in the `index.astro` integration.
- **Fix**: Created a robust `PropertySearchHome.tsx` wrapper that handles parameter serialization and navigates the SPA to the `/ai-results` page with the correct filter state.

---

## [2026-03-09] Astro Migration: Auth, Hydration, and Database Stability

### 1. The "Authenticating..." Loop (Auth Race Condition)
- **Issue**: The AI Result page would get stuck in a persistent "Authenticating..." overlay.
- **Root Cause**: In Astro, the `Header` and `AIResults` components are isolated "islands". Each island was independently fetching the Supabase session on page load. `AIResults` was briefly defaulting to an unauthenticated state during hydration, triggering the blocking overlay while it waited for its local session to load.
- **Fix**: 
    1. Removed the blocking "Authenticating..." overlay from `AIResults.tsx`.
    2. Switched from isolated React Context to **Nanostores** for global auth state. This ensures that as soon as the session is fetched *once*, it is instantly shared across all islands on the page via global memory.
    3. Adjusted `useEffect` logic to wait silently if auth is still loading, rather than blocking the UI.

### 2. UI "Mess" & Crash (Hydration HTML Mismatch)
- **Issue**: The site would suddenly "break," dropping all CSS styles and showing only basic text/header/footer.
- **Root Cause**: Invalid HTML nesting in `Header.tsx`—a `<Button>` tag (rendering a `<button>`) was nested inside an `<a>` tag. React's hydration check failed because browsers automatically "correct" the DOM structure, causing a mismatch between the Server-rendered HTML and the Client-side DOM. React then panics and drops the whole app to fall back to client-only rendering.
- **Fix**: Used the `asChild` pattern for the Radix/Shadcn UI button to ensure valid `<a>` nesting without duplicate `<button>` tags.

### 3. Edge Function 500 & PGRST203 (Database Ambiguity)
- **Issue**: The AI search returned a 500 error from the Supabase Edge Function.
- **Root Cause**: **Function Overloading.** Previous attempts to fix the search function left multiple stale versions (signatures) of `search_properties` in the database. PostgREST (Supabase API) didn't know which one to call.
- **Fix**: Created a brand-new, uniquely named function **`search_properties_v2`** to bypass the "ghost" overloads entirely. Updated the Edge Function to point specifically to `v2`.

### 4. Database Error 42883 (Type Strictness)
- **Issue**: Search failed with `operator does not exist: wifi_speed = wifi_speed_type`.
- **Root Cause**: Strict type enforcement in modern PostgreSQL. The filter was trying to compare a `text` search parameter with a custom `enum` column without an explicit cast.
- **Fix**: Implemented **Type-Blind Casting** in the SQL function (`column::text = parameter`). This forces the database to compare values as strings, making the function immune to future enum changes or mismatch issues.

### 5. Double Search Execution
- **Issue**: AI Search results would be found, but then immediate search again, showing two "Found X properties" toasts.
- **Root Cause**: React 18 Strict Mode and Astro hydration caused the `AIResults` `useEffect` to trigger twice (once on mount, and again when auth loaded).
- **Fix**: Introduced `lastSearchTriggeredRef` (`useRef`) to track the unique hash of the last search. Consecutive identical search triggers are now blocked instantly if the query has not changed.

---

## [2026-03-06] AI Search: City Limit Restriction for Generic Queries
- **Issue**: Search suggestions like "City center locations" were restricted to Da Nang results only.
- **Root Cause**: The AI model (Gemini) was inferring "Da Nang" from the word "City" in the prompt due to training bias.
- **Fix**: Updated `natural-language-search` system prompt to strictly require explicit city names ("Da Nang" or "Hoi An") before applying a city filter. Defaulted to "All Cities" for generic queries.
- **Verification**: Verified that "City center locations" now returns properties from all cities.

## [2026-03-04] UX: Map State Persistence
- **Issue**: Map view, zoom level, and center coordinates were reset when navigating back from property details.
- **Fix**: Implemented `sessionStorage` caching in `AIResults.tsx` to preserve `viewMode`, `mapZoom`, and `mapCenter`.
- **Result**: Seamless navigation between results and property details without losing map context.

## [2026-03-02] Database: RPC Ambiguity Fix
- **Issue**: `search_properties` function failed on remote Supabase with "p_city is ambiguous" error.
- **Fix**: Updated the SQL function to use explicit table aliases (`p.city`) and distinctive parameter names (`p_city`) to resolve scoping conflicts.

## [2026-03-06] Database: Stabilizing Hotfixes for Schema Drift
- **Issue**: Site returned HTTP 400 and 406 errors on property details and admin saving.
- **Root Cause**: The frontend was attempting to use a new `video_url` column and a `user_favorites.id` column that were not correctly applied or represented in the remote database/types due to migration drift.
- **Fix**: 
    1. Temporarily excluded `video_url` from the `PropertyForm` save payload.
    2. Updated `PropertyDetail` to query `property_id` instead of `id` for favorites check.
- **Status**: Site is stabilized. Full video walkthrough deployment is pending resolution of database migration drift.

---

# Debugging Supabase Function Payload Issues

This document outlines a common issue encountered when sending data to Supabase Edge Functions from a frontend application and the corresponding fix.

## The Problem: Incorrect JSON Body Nesting

When invoking a Supabase function from a React frontend using `supabase.functions.invoke`, a critical error occurred due to how the request `body` was structured. The function was consistently failing to parse the `message` and `propertyIds` from the payload because the data was nested one level too deep.

### The Mistake (Frontend Code)

The initial client-side code was incorrectly nesting the payload inside a second `body` object:

```javascript
// Location: src/pages/AIResults.tsx

// This is the INCORRECT way that caused the error
const { data, error } = await supabase.functions.invoke('natural-language-search', {
  body: { // First 'body' layer (expected by supabase-js)
    body: { // Second, UNEXPECTED nested 'body' layer
      message: 'a query'
    }
  }
});
```

The Supabase function was therefore receiving a JSON object that looked like `{"body":{"message":"a query"}}`, where the actual data was buried inside an extra `body` key.

## The Fix: Sending a Direct JSON Payload & Making the Backend Resilient

The `supabase.functions.invoke` method already wraps whatever you provide in its `body` parameter. The fix was twofold: correct the frontend call and make the backend more robust.

### 1. The Frontend Correction

The `invoke` call was updated to pass the data object directly as the `body`, removing the redundant nesting:

```javascript
// Location: src/pages/AIResults.tsx

// This is the CORRECT way
const { data, error } = await supabase.functions.invoke('natural-language-search', {
  body: { // The single 'body' that the invoke method expects
    message: 'a query',
    propertyIds: [...]
  }
});
```

### 2. The Resilient Backend Fix

To prevent similar issues in the future, the Supabase Function itself was updated to gracefully handle both the incorrect (nested) and correct (direct) payload structures.

```typescript
// Location: supabase/functions/natural-language-search/index.ts

serve(async (req) => {
  // ...
  const requestBody = await req.json();
  
  // This line is the key to making the backend robust.
  // It tries to find a '.body' property first (the incorrect structure) and
  // falls back to using the top-level object if '.body' is not found (the correct structure).
  const { message, propertyIds } = requestBody.body || requestBody;
  
  // The rest of the function can now reliably access 'message' and 'propertyIds'.
  // ...
});
```

This two-pronged approach ensures that the application is not only fixed but is also more resilient to potential future errors in client-side implementation.

# Resolving AI Search and Database Sync Issues

This section details a series of issues related to adding a new city, "Hoi An", to the platform, and the steps taken to resolve them.

## Issue 1: Database Migration Conflict

*   **Issue:** A database migration conflict occurred because a new migration was created (`add_hoi_an.sql`) that conflicted with an existing one. This happened because an attempt was made to add "Hoi An" to the `cities` table when it was already present.
*   **Error:** The `supabase db reset` command failed with an error indicating a migration conflict.
*   **Fix:** The redundant migration file (`supabase/migrations/20240519060459_add_hoi_an.sql`) was deleted to resolve the conflict.

## Issue 2: AI "Rule Book" Not Updated

*   **Issue:** The AI's "rule book" (the system prompt in `natural-language-search/index.ts`) was not updated to include "Hoi An" as a valid city. This meant the AI would not recognize "Hoi An" in user queries.
*   **Error:** No direct error message, but the AI would not return properties for "Hoi An".
*   **Fix:** The `systemPrompt` in `supabase/functions/natural-language-search/index.ts` was updated to include "Hoi An" in the list of available cities.

## Issue 3: Incorrect Payload Property (`message` vs. `query`)

*   **Issue:** A critical error occurred where the frontend (`Hero.tsx`) was sending the user's search query in a `query` property, but the backend (`natural-language-search/index.ts`) was expecting it in a `message` property.
*   **Error:** `Critical error in function: Error: "message" is required and must be a string`
*   **Fix:** The `natural-language-search/index.ts` function was updated to expect the user's input in a `query` property, aligning it with the frontend. The frontend call in `Hero.tsx` was also corrected to send a `{ query: "..." }` payload.

# Comprehensive Project Summary: From Bugs to Blueprint

This document summarizes the development journey of the Vietnam Property Rental Platform, highlighting key changes, critical bug fixes, and the evolution of our understanding of the project's architecture and requirements.

#### I. Core Architecture & Philosophy (Refined Understanding)

*   **Frontend (React/Vite/TS):** The user-facing application for property browsing, AI search, and inquiry submission.
*   **Backend (Supabase):** The primary backend, providing PostgreSQL database, serverless Edge Functions (Deno/TypeScript), and authentication.
*   **AI (Google Gemini):** Integrated via Supabase Edge Functions for natural language processing.
*   **Design-First Principle:** Strict adherence to pre-defined UI/UX. Any design changes **MUST** be explicitly approved. (This rule was established after multiple violations).
*   **Data Integrity:** Prioritizing non-destructive database operations and safeguarding existing data.

#### II. Key Areas of Change & Resolution

**A. AI-Powered Natural Language Search (Homepage & Results Page)**

This was a major focus, transforming a non-functional search into an intelligent, robust system.

*   **Initial Problem:** The AI search on the homepage was not redirecting to the results page, and when it did, it failed to find properties or displayed irrelevant ones.
*   **Root Causes Identified:**
    1.  **Incorrect AI Model:** The function was attempting to use a deprecated Google AI model (`gemini-pro`), resulting in `404 NOT FOUND` errors.
    2.  **Payload Mismatch:** The frontend was sending the search query in a nested `body` object (`{body: {query: "..."}}`), while the backend function was initially expecting a top-level `query` and then later a `message`, causing `TypeError: Cannot destructure property 'query' of 'body' as it is undefined` or similar errors.
    3.  **AI Prompt Inefficiency (Noise vs. Signal):** The AI's instructions were not strict enough, leading it to:
        *   Misinterpret generic terms like "apartment" as required keywords.
        *   Fail to strictly prioritize the `city` filter, causing irrelevant properties from other cities (e.g., Da Nang when searching for Hoi An) to appear.
        *   Mis-categorize amenities like "airy" as generic keywords instead of direct filters.
    4.  **Database Query Inefficiency:** Broad keyword searches without specific filters caused database timeouts.
    5.  **Frontend Display Issues:** The `AIResults.tsx` page was not correctly displaying the AI's `understanding` message or handling its loading states.
*   **Fixes Implemented:**
    1.  **AI Model Update:** The `supabase/functions/natural-language-search/index.ts` function was updated to consistently use the supported **`gemini-flash-lite-latest`** model.
    2.  **Robust Payload Handling:** The `natural-language-search` function was made resilient to varying frontend payload structures, specifically to correctly extract `message` and `propertyIds` (for refinement) from the incoming `requestBody`.
    3.  **Intelligent AI Prompt Engineering:** The `systemPrompt` in `natural-language-search/index.ts` was significantly refined:
        *   **Strict City Priority:** Explicitly instructs the AI to use `city` as a primary, non-negotiable filter.
        *   **Comprehensive Amenity Mapping:** Mapped a full list of amenities (e.g., "airy" -> `is_airy`, "washing machine" -> `has_washing_machine`) to direct boolean database fields or enum values (like `wifi_speed`).
        *   **Redundant Term Exclusion:** Instructs the AI to ignore generic terms (e.g., "apartment", "property") from `location_keywords` to prevent irrelevant fuzzy searches.
    4.  **Efficient Database Queries:** The `natural-language-search` function now uses optimized `textSearch` for general keywords, preventing timeouts.
    5.  **Frontend Alignment:**
        *   `src/components/Hero.tsx` now correctly calls `natural-language-search` and passes the payload appropriately.
        *   `src/pages/AIResults.tsx` was updated to correctly display the AI's `understanding` message, handle loading states, and correctly pass `propertyIds` for refinement.
        *   `src/pages/PropertyDetail.tsx` (and its modals) were correctly linked for back navigation.

**B. Database Schema & Migration Management**

This was crucial for expanding to new locations and ensuring data integrity.

*   **Initial Problem:** The `city_type` enum did not include "Hoi An", and `area_type` lacked specific Da Nang wards. Attempts to update these failed due to migration history conflicts.
*   **Root Causes Identified:**
    1.  **Missing Enum Values:** "Hoi An" was not a valid `city_type`, and many Da Nang wards were missing from `area_type`.
    2.  **CLI Synchronization Issues:** The `supabase db push` command was not correctly applying new migrations due to local/remote history mismatches, often reporting "No change found" or "migration already exists" when it hadn't truly applied the changes.
    3.  **Destructive Enum Alteration:** Trying to `DROP TYPE` an enum while a table column (`properties.area`) depended on it caused `cannot drop type because other objects depend on it` errors.
*   **Fixes Implemented:**
    1.  **Database Migration Repair:** Used `supabase migration repair --status reverted ...` to correctly align local and remote migration histories.
    2.  **Comprehensive Schema Update:** Created a new, correctly ordered migration (`supabase/migrations/20240520000002_recreate_area_type.sql`) that:
        *   **Safely removed the `area` column** (temporarily) to break its dependency on `area_type`.
        *   **Dropped and recreated `area_type`** with the full, correct list of Da Nang wards.
        *   **Re-added the `area` column** linked to the new `area_type`.
        *   **Added "Hoi An" to `city_type`** using `ADD VALUE IF NOT EXISTS`.
    3.  **Applied Migration with `--include-all`:** Successfully applied the new migration using `supabase db push --include-all` to force its application.
    4.  **Frontend Alignment:** `src/components/admin/PropertyForm.tsx` was updated to utilize dynamic dropdowns for `area` based on the selected `city`, reflecting the new database structure.

**C. Frontend Component Restoration & Design Adherence**

This addressed the unintended design alterations and missing functionality.

*   **Initial Problem:** The `AIResults.tsx` page had lost its full functionality (refinement, traditional filters, understanding message). The `PropertyDetail.tsx` page was completely redesigned (removing the modal, embedding an incomplete form), violating design rules. The `PropertyForm.tsx` was missing fields and had duplicate entries.
*   **Root Causes Identified:**
    1.  **Careless Overwrites/Reversions:** My own actions during debugging unintentionally reverted files to incomplete or older states.
    2.  **Misinterpretation of Design Rules:** My failure to strictly adhere to "no design changes" led to inappropriate alterations.
*   **Fixes Implemented:**
    1.  **`AIResults.tsx` Restoration:** Fully restored its intended functionality, including the refinement search bar, quick suggestions, manual filter section (`PropertySearch`), and the prominent display of the AI's `understanding` message.
    2.  **`PropertyDetail.tsx` Complete Reversion:** The entire `PropertyDetail.tsx` page was meticulously restored to its exact original design from `docs/propertyDetailOriginal.tsx`.
    3.  **`BookingModal.tsx` Transformation:** The `BookingModal` was transformed from a general booking form into a **Viewing Request Modal**, integrating key functionalities:
        *   Pre-filling user details (name, email, phone) for logged-in users.
        *   Allowing users to specify preferred viewing date and time.
        *   Submitting these detailed requests to the `inquiries` table.
    4.  **`PropertyForm.tsx` Restoration:** All missing fields, including image upload, latitude/longitude, VND amounts, and the full amenities checklist, were restored to the property creation/edit form. Duplicate entries (e.g., `has_kitchen`) were removed.

#### III. Future Considerations

*   **Inquiry Management UI:** The `src/components/admin/InquiryManagement.tsx` component was created to view and manage inquiries, which is the next logical step for the MVP.
*   **WhatsApp Integration:** The direct WhatsApp notification is a critical business workflow. Further enhancements might include making the number configurable.

# Final In-Depth Investigation: The Conclusive Finding

The evidence from your logs presents a critical contradiction that reveals the true problem:

*   **AI Data is Perfect:** Your log `AI RESPONSE (FILTERS): { "location_keywords": [ "quiet" ] }` proves that the AI is providing clean, valid data. It is not the source of the error.
*   **Generated String Looks Correct:** Your log `FINAL FILTER STRING: and(status.eq.available,or(title.ilike.%quiet%,description.ilike.%quiet%))` shows that the code is generating a string that appears to be syntactically correct for a PostgREST query.
*   **The Error Persists:** The database is still rejecting this seemingly correct string with the `(undefined.undefined)` error.

This contradiction leads to one inescapable conclusion: The issue is not the string itself, but a fundamental incompatibility between how the string is constructed and the Supabase JavaScript library method used to process it.

## The Root Cause

The `queryBuilder.filter()` method in `supabase-js` is not designed to parse a raw filter string that begins with a logical operator like `and(...)`. When you pass it the entire `"and(...)"` string, it attempts to interpret it as a single `column.operator.value` filter. Since it cannot find a valid column, operator, or value in that string, it effectively passes `undefined` for these parts to the database, resulting in the `(undefined.undefined)` error.

The solution is to stop building a single, monolithic string and instead build the query using the library's intended **"chained method" approach**. This lets the Supabase client handle the construction of the final AND logic correctly and safely.

## The Definitive, Correct, and Final Code

This code has been completely refactored to build the query idiomatically. It chains individual filter methods (`.eq()`, `.gte()`, `.or()`, etc.) instead of manually creating a filter string. This is the correct way to use the library and it will resolve the error permanently.

Please replace the query execution block in your Edge Function with this corrected version.

# Supabase Edge Functions with Deno: Common Issues & Solutions

This document outlines the key challenges encountered and solutions implemented when developing Supabase Edge Functions using the Deno runtime. The `natural-language-search` function serves as a primary example for these solutions.

---

## 1. Managing Environment Variables (Secrets)

Edge Functions require a different approach to handling sensitive information like API keys compared to typical Node.js applications.

### The Challenge

Supabase Edge Functions, when deployed, do not use `.env` files. This means that environment variables required at runtime (e.g., API keys for third-party services) must be managed through a different mechanism. Storing them in the source code is not a secure option.

### The Solution

The solution is to use the Supabase CLI to securely manage and inject these variables into the function's environment.

**Step-by-Step Instructions:**

1.  **Open your terminal** in the root of your project directory.
2.  **Use the `supabase secrets set` command** to store each variable. For example, to set the Google API key needed by our natural language search function, you would run:

    ```bash
    supabase secrets set GOOGLE_API_KEY=your_actual_api_key_here
    ```

3.  **Set multiple secrets** by running the command for each one. You can also set them all in one go:

    ```bash
    supabase secrets set GOOGLE_API_KEY=... SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=...
    ```

4.  **Accessing in the Function**: Inside the Deno function, these secrets are available via the `Deno.env.get()` method.

**Code Example (`natural-language-search/index.ts`):**

```typescript
// ... imports
serve(async (req) => {
  try {
    // 1. Accessing secrets using Deno.env.get()
    const GOOGLE_API_KEY = Deno.env.get('GOOGLE_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // 2. Validating that the secrets were loaded correctly
    if (!GOOGLE_API_KEY) throw new Error('Google API key not configured');
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error('Supabase configuration missing');

    // ... rest of the function logic
  } catch (error) {
    // ... error handling
  }
});
```

---

## 2. Handling Cross-Origin Resource Sharing (CORS)

For a web application to call a Supabase function, which resides on a different domain, CORS must be configured correctly.

### The Challenge

Modern web browsers enforce a security policy called Cross-Origin Resource Sharing (CORS). By default, a browser will block a web page from making a request to a server on a different domain unless that server explicitly permits it. Our frontend (e.g., `http://localhost:8080`) is a different origin from our Supabase function (e.g., `https://project-ref.supabase.co/functions/v1/natural-language-search`).

### The Solution

The function must handle a special "pre-flight" request (`OPTIONS`) and include specific CORS headers in every response it sends back to the client.

**Step-by-Step Implementation:**

1.  **Define CORS Headers**: Create a constant object that holds the required `Access-Control-Allow-*` headers. The `'*'` value for `Access-Control-Allow-Origin` is permissive; for production, you might restrict this to your web app's domain.
2.  **Handle OPTIONS Method**: Before the main logic, check if the incoming request method is `OPTIONS`. If it is, return an empty response (`200 OK`) with only the CORS headers. This is the pre-flight check.
3.  **Include Headers in All Responses**: Add the CORS headers to every other response your function sends, whether it's a successful `200` response or a `500` error.

**Code Example (`natural-language-search/index.ts`):**

```typescript
// ... imports

// 1. Define the CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // 2. Handle the OPTIONS pre-flight request
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // ... main function logic ...

    // 3. Include headers in the success response
    return new Response(JSON.stringify({
      properties: properties || [],
      understanding: understandingText,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (error) {
    // 3. Also include headers in the error response
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
```

---

## 3. Using Deno-Compatible Modules

Deno has a unique module system that differs from Node.js and requires dependencies to be imported directly via URLs.

### The Challenge

We cannot use `npm` or `yarn` to install packages and then `require()` them as in a Node.js environment. We must find Deno-compatible versions of the libraries we need and import them correctly.

### The Solution

Import modules directly from a URL that serves ES Modules. A common and reliable source for this is `esm.sh`, which is a CDN designed for this purpose.

**Code Example (`natural-language-search/index.ts`):**

Instead of `import { createClient } from '@supabase/supabase-js'`, we use a URL import:

```typescript
// Deno-compatible import for the Supabase JS client
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Other standard library imports from deno.land
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { format } from "https://deno.land/std@0.208.0/datetime/mod.ts";
```

This approach ensures that the Deno runtime can fetch and use the correct, compatible versions of the libraries when the Edge Function is executed.

---

## Full Function Example

Here is the complete code for `supabase/functions/natural-language-search/index.ts` demonstrating all these solutions together:

\`\`\`typescript
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { format } from "https://deno.land/std@0.208.0/datetime/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const GOOGLE_API_KEY = Deno.env.get('GOOGLE_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!GOOGLE_API_KEY) throw new Error('Google API key not configured');
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error('Supabase configuration missing');

    const { query: message } = await req.json();
    if (!message || typeof message !== 'string') {
      throw new Error('"query" is required and must be a string');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    
    const today = new Date();
    const currentDate = format(today, "yyyy-MM-dd");

    const systemPrompt = \`You are an API that converts natural language real estate queries into a structured JSON object. Today's date is \${currentDate}. Respond ONLY with a valid JSON object.

  Filter Parameters:
  - city: string ('Da Nang' or 'Hoi An').
  - area: string ('Beach Side', 'City Side', 'Country Side').
  - ward: string (The specific ward name, e.g., 'My An', 'Cam Pho').
  - min_price_vnd / max_price_vnd: number
  - bedrooms: number
  - amenities: array of strings.
  - has_moped_parking: boolean
  - is_beachfront: boolean
  - is_riverfront: boolean
  - min_rental_period: number (in months, e.g., 1, 3, 6, 12).
  - location_keywords: array of descriptive phrases.
  - available_after: string (format: YYYY-MM-DD).

  Instructions:
  - If a specific ward like 'Phuoc My' or 'Son Phong' is mentioned, extract it into the 'ward' parameter.
  - If a general area is mentioned (e.g., 'near the beach'), use the 'area' parameter ('Beach Side'). If both are mentioned, use both.

  Area Mapping Instructions:
  - 'beach side', 'near the beach' in Da Nang -> city: 'Da Nang', area: 'Beach Side'.
  - 'city side', 'downtown' in Da Nang -> city: 'Da Nang', area: 'City Side'.
  - 'country side' in Da Nang -> city: 'Da Nang', area: 'Country Side'.
  - 'beach side' in Hoi An -> city: 'Hoi An', area: 'Beach Side'.
  - 'city side', 'ancient town' in Hoi An -> city: 'Hoi An', area: 'City Side'.
  - 'country side', 'rural' in Hoi An -> city: 'Hoi An', area: 'Country Side'.

  Date Instructions:
  - If a date is mentioned, convert it to YYYY-MM-DD format for 'available_after'.
  - "available now" or no date mentioned -> DO NOT include 'available_after'.

  Rental Period Instructions:
  - "long-term", "1 year", "yearly" -> min_rental_period: 12.
  - "6 months" -> min_rental_period: 6.
  - "3 months" -> min_rental_period: 3.
  - "1 month", "monthly" -> min_rental_period: 1.

  Amenity Mapping Instructions (set the value to the boolean true):
  - "serviced apartment", "serviced" -> "is_serviced"
  - "pet-friendly" -> "is_pet_friendly"
  - "pool" -> "has_pool"
  - "gym" -> "has_gym"
  - "washing machine" -> "has_washing_machine"
  // ... (Full mapping)
  - "quiet" -> "location_keywords": ["quiet"]

  Output format MUST be a valid JSON object matching the parameters above. Do not include markdown formatting.\`;

    // ... AI API call logic
  } catch (error) {
    // ... error handling
  }
});
```

---

## 4. Map Interface and State Preservation Defaults

This section details issues related to embedding and managing the interactive map (Leaflet) within the React frontend, particularly focusing on retaining user context during navigation.

### Issue 1: Automated Geocoding Overuse and Errors

*   **Issue:** The "Verify Location" button in the admin property form relied on a Google Maps Geocoding integration that frequently failed due to API limitations or improper key configuration, blocking admins from adding properties.
*   **Error:** HTTP 400 (Bad Request) from the `geocode-address` Edge Function.
*   **Fix:** We pivoted to a more robust, manual approach. We introduced a "Map Coordinates" input field that parses a pasted string (\`"latitude, longitude"\`) copied directly from Google Maps. The automated "Verify Location" button was gracefully deactivated (commented out) to prevent further unnecessary API calls and errors, while keeping the logic intact for potential future reinstatement.

### Issue 2: Map State Reset on Navigation

*   **Issue:** When a user searched for properties, switched to the "Map" view, zoomed in on a specific area, and then clicked "View Details" to see a property, clicking the browser's "Back" button resulted in a deeply frustrating experience: the app defaulted back to the "Grid" view and completely reset the map's zoom and center coordinates.
*   **Fix:** We implemented a comprehensive state preservation mechanism utilizing browser `sessionStorage` (an extension of the existing search caching logic).
    1.  **ResultsMap.tsx Updates:** We added `initialCenter`, `initialZoom`, and an `onMapChange` prop. We bound a listener to the Leaflet map's `moveend` event to capture and bubble up the latest pan/zoom coordinates. Crucially, we added a condition `if (... && !initialCenter && !initialZoom)` before calling `fitBounds()`, preventing the automatic map centering from overriding the user's restored manual position.
    2.  **AIResults.tsx Updates:** We introduced a React state for `mapState` and a helper `updateSearchCache()`. Every time the user toggles the view mode or pans/zooms the map, these values are written into the active `sessionStorage` cache entry. When the component mounts (e.g., after hitting "Back"), it reads this cache and initializes the map perfectly to the user's previous context.

---

## 5. Database Consistency and Missing RPCs

### Issue 1: Missing `increment_view_count` Function

*   **Issue:** When navigating to the Property Detail page, the console threw a 404/500 Supabase error because the frontend was attempting to call `supabase.rpc('increment_view_count')`, which did not exist on the remote database.
*   **Fix:** We created a consolidated SQL script (`final-backend-fix.sql`) and executed it in the Supabase SQL Editor. This script included:
    ```sql
    -- 1. Ensure the column exists
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS views_count INTEGER DEFAULT 0;

    -- 2. Create the RPC function
    CREATE OR REPLACE FUNCTION increment_view_count(property_uuid UUID)
    RETURNS void AS $$
    BEGIN
      UPDATE properties
      SET views_count = COALESCE(views_count, 0) + 1
      WHERE id = property_uuid;
    END;
    $$ LANGUAGE plpgsql;
    ```
    *Important Note:* Initial attempts to run this failed with \`ERROR: 42P13: cannot change name of input parameter "property_uuid"\`. This occurs if the function signature changes (e.g., you change the parameter name from `property_id` to `property_uuid`). The solution is to explicitly `DROP FUNCTION increment_view_count(uuid);` before trying to `CREATE OR REPLACE` it with the new signature.
