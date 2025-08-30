import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');

    if (!OPENAI_API_KEY) {
      throw new Error('OpenAI API key not configured');
    }

    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      throw new Error('Supabase configuration missing');
    }

    const { query } = await req.json();
    
    if (!query || typeof query !== 'string') {
      throw new Error('Query is required and must be a string');
    }

    console.log('Processing natural language query:', query);

    // Initialize Supabase client
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    // Create a carefully engineered prompt for GPT
    const systemPrompt = `You are an API that converts natural language real estate queries into structured JSON filters for a Vietnamese property rental platform.

Available filter parameters (only include parameters mentioned in the query):
- city: "Da Nang", "Hanoi", or "Ho Chi Minh City"
- area: specific area names like "An Thuong", "Hoan Kiem", "Ba Dinh", etc.
- min_price: minimum monthly rent in USD
- max_price: maximum monthly rent in USD
- bedrooms: minimum number of bedrooms (1, 2, 3, or 4+)
- bathrooms: minimum number of bathrooms (1, 2, or 3+)
- amenities: array of amenities. Map user terms to these exact values:
  - "wifi" or "internet" or "strong wifi" -> "wifi_fast"
  - "pool" or "swimming" -> "has_pool"
  - "gym" or "fitness" -> "has_gym"
  - "parking" or "car" -> "has_parking"
  - "workspace" or "office" or "desk" -> "workspace"
  - "airy" or "air" or "ventilation" -> "is_airy"
  - "bright" or "light" or "sunny" -> "is_bright"
  - "balcony" or "terrace" -> "has_balcony"
  - "furnished" or "furniture" -> "is_furnished"
  - "kitchen" -> "has_kitchen"
  - "tv" or "television" -> "has_tv"
  - "washing machine" or "laundry" -> "has_washing_machine"
  - "air conditioning" or "ac" or "aircon" -> "has_air_conditioning"
- location_keywords: array of location-related terms like "beach", "city center", "quiet", "downtown"

Respond ONLY with a valid JSON object. If no specific criteria are mentioned, return an empty object {};

Examples:
"Apartment near the beach with strong wifi" -> {"location_keywords": ["beach"], "amenities": ["wifi_fast"]}
"2 bedroom apartment in Da Nang under $100" -> {"city": "Da Nang", "bedrooms": 2, "max_price": 100}
"Airy apartment with gym and pool" -> {"amenities": ["is_airy", "has_gym", "has_pool"]}`;

    // Call OpenAI API
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: query }
        ],
        temperature: 0.1,
        max_tokens: 500,
      }),
    });

    if (!openaiResponse.ok) {
      const errorText = await openaiResponse.text();
      console.error('OpenAI API error:', errorText);
      throw new Error(`OpenAI API error: ${openaiResponse.status}`);
    }

    const openaiData = await openaiResponse.json();
    const aiResponse = openaiData.choices[0].message.content.trim();
    
    console.log('AI response:', aiResponse);

    // Parse the JSON response from AI
    let filters;
    try {
      filters = JSON.parse(aiResponse);
    } catch (parseError) {
      console.error('Failed to parse AI response as JSON:', aiResponse);
      // Fallback to simple text search
      filters = {};
    }

    // Build Supabase query
    let queryBuilder = supabase
      .from('properties')
      .select(`
        *,
        property_images (
          image_url,
          alt_text
        )
      `)
      .eq('status', 'available');

    // Apply filters - more flexible city matching
    if (filters.city && filters.city !== 'all') {
      // Use case-insensitive partial matching for city
      queryBuilder = queryBuilder.ilike('city', `%${filters.city}%`);
    }

    if (filters.area) {
      queryBuilder = queryBuilder.eq('area', filters.area);
    }

    if (filters.min_price) {
      queryBuilder = queryBuilder.gte('monthly_rent_usd', filters.min_price);
    }

    if (filters.max_price) {
      queryBuilder = queryBuilder.lte('monthly_rent_usd', filters.max_price);
    }

    if (filters.bedrooms) {
      queryBuilder = queryBuilder.gte('bedrooms', filters.bedrooms);
    }

    if (filters.bathrooms) {
      queryBuilder = queryBuilder.gte('bathrooms', filters.bathrooms);
    }

    // Apply amenity filters
    if (filters.amenities && Array.isArray(filters.amenities)) {
      for (const amenity of filters.amenities) {
        switch (amenity) {
          case 'wifi_fast':
            queryBuilder = queryBuilder.in('wifi_speed', ['fast', 'fiber']);
            break;
          case 'has_pool':
            queryBuilder = queryBuilder.eq('has_pool', true);
            break;
          case 'has_gym':
            queryBuilder = queryBuilder.eq('has_gym', true);
            break;
          case 'has_parking':
            queryBuilder = queryBuilder.eq('has_parking', true);
            break;
          case 'workspace':
            queryBuilder = queryBuilder.in('workspace_type', ['simple_desk', 'ergonomic_setup']);
            break;
          case 'is_airy':
            queryBuilder = queryBuilder.eq('is_airy', true);
            break;
          case 'is_bright':
            queryBuilder = queryBuilder.eq('is_bright', true);
            break;
          case 'has_balcony':
            queryBuilder = queryBuilder.eq('has_balcony', true);
            break;
          case 'is_furnished':
            queryBuilder = queryBuilder.eq('is_furnished', true);
            break;
          case 'has_kitchen':
            queryBuilder = queryBuilder.eq('has_kitchen', true);
            break;
          case 'has_tv':
            queryBuilder = queryBuilder.eq('has_tv', true);
            break;
          case 'has_washing_machine':
            queryBuilder = queryBuilder.eq('has_washing_machine', true);
            break;
          case 'has_air_conditioning':
            queryBuilder = queryBuilder.eq('has_air_conditioning', true);
            break;
        }
      }
    }

    // Apply location keyword filters (simple text search fallback)
    if (filters.location_keywords && Array.isArray(filters.location_keywords)) {
      for (const keyword of filters.location_keywords) {
        if (keyword.toLowerCase().includes('beach')) {
          queryBuilder = queryBuilder.or('address.ilike.*beach*,area.ilike.*beach*,title.ilike.*beach*');
        }
        if (keyword.toLowerCase().includes('center') || keyword.toLowerCase().includes('downtown')) {
          queryBuilder = queryBuilder.or('address.ilike.*center*,area.ilike.*center*,title.ilike.*center*');
        }
      }
    }

    // Order results (featured first, then by price)
    queryBuilder = queryBuilder.order('is_featured', { ascending: false });
    queryBuilder = queryBuilder.order('monthly_rent_usd', { ascending: true });

    // Execute query
    const { data: properties, error } = await queryBuilder;

    if (error) {
      console.error('Supabase query error:', error);
      throw error;
    }

    console.log(`Found ${properties?.length || 0} properties matching query`);

    return new Response(JSON.stringify({
      query: query,
      filters: filters,
      properties: properties || [],
      count: properties?.length || 0
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in natural-language-search function:', error);
    return new Response(JSON.stringify({ 
      error: error.message,
      query: '',
      properties: [],
      count: 0
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});