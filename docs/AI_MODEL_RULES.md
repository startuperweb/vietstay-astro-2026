# AI Model Usage Rules

This document outlines the specific AI models to be used in this project. This is a strict guideline to prevent errors from using deprecated or incorrect models.

## **Mandatory Model for All Google AI Calls:**

The only model to be used for all Google Generative AI API calls in this project is:

**`gemini-flash-lite-latest`**

### Rationale:

This model has been confirmed to be available, stable, and compatible with the project's API key. Using any other model identifier (e.g., `gemini-pro`, `gemini-1.5-flash-latest`) will result in a `404 NOT FOUND` error from the Google AI API and will cause the Supabase Edge Function to fail.

### Implementation:

All `fetch` calls to `https://generativelanguage.googleapis.com` within any Supabase Edge Function **MUST** use this exact model string.

**Correct Example:**
```typescript
const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${GOOGLE_API_KEY}`, {
  // ...
});
```
