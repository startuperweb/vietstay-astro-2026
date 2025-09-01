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
