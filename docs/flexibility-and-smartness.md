# Danang Dream Rentals - Flexibility & Intelligence Roadmap

This document explores how to make the platform "smarter" for users and more flexible for administrators, reducing manual workload and improving conversion.

---

## 1. Smarter Property Lifecycle Management

### Saved/Draft Property Ads
- **Problem**: In the current system, deleting a property is permanent. If an apartment is rented out for 12 months, the admin shouldn't have to delete it and re-enter all data later.
- **Solution**: Add an `is_archived` column or a `Status: Occupied` state. 
- **Reactivation**: When a tenant gives notice, the admin clicks "Reactivate" to move it back to the "Available" pool. All photos, descriptions, and map pins are preserved.

### Availability Waitlists
- **Smart Logic**: If a user favorites an "Occupied" property, the system should ask: *"This is currently taken, would you like a WhatsApp alert when it becomes available again?"*
- **Automated Alerts**: When the admin changes the state to "Available," a background job (or Edge Function) automatically notifies everyone on the waitlist.

### Vacancy Prediction (AI "Coming Soon")
- **Logic**: Use the `lease_end_date` (can be added to the properties table) to automatically flag properties as "Coming Soon" 30 days before they become vacant.
- **Why?**: This allows the platform to secure the *next* tenant before the current one even moves out, ensuring zero vacancy for the landlord.

---

## 2. AI-Driven User Experience

### "Second Best" Recommendations
- **Scenario**: A user finds their "Dream Rental," but it's already booked.
- **AI Smartness**: Instead of a "Not Available" message, the AI should dynamically generate: *"This property is taken, but based on its Style (Modern), Location (My khe), and Price (15M), you should check out these 3 nearly identical spots nearby."*

### Natural Language Search "Memory"
- **Context Awareness**: If a user searches "2-bedroom in My Khe" and later searches "under 10 million," the AI should remember the location and assume they mean "2-bedroom in My Khe under 10 million."

### Automated Listing Optimization
- **Image Intelligence**: Use Gemini Vision to analyze uploaded photos. It can automatically:
    - **Tag Amenities**: (e.g., "I see a pool and a washing machine, may I add those to the list?")
    - **Draft Captions**: "Bright, airy bedroom with custom wood flooring."
    - **Predict Pricing**: Compare the property to similar ones in the same ward and suggest a competitive rent.

---

## 3. Administrative Flexibility

### Bulk Actions
- **Utility**: Admins should be able to "Pause all Hoi An listings" or "Increase prices by 5% during high season" in bulk rather than editing each one manually.

### Multi-Channel Syncing
- **Smart Sync**: Create a "Copy as Social Media Post" button for each property that formats the description specifically for Facebook Groups or Instagram, including the correct emojis and the WhatsApp link.

---

## 4. Proposed Database Additions

| Column Name | Type | Purpose |
|-------------|------|---------|
| `is_archived` | boolean | To hide properties from search without deleting them. |
| `lease_end_date` | date | To predict future availability and "Coming Soon" status. |
| `owner_contact_private` | string | Internal details for the admin to contact the landlord. |
| `internal_notes` | text | Shared notes between admins about the property's quirks. |
