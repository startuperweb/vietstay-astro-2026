// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const { address } = await req.json();
        const apiKey = Deno.env.get('GOOGLE_API_KEY');

        console.log(`Geocoding request for address: "${address}"`);

        if (!address) {
            return new Response(JSON.stringify({ error: 'Address is required' }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        if (!apiKey) {
            console.error('GOOGLE_API_KEY not found in environment');
            return new Response(JSON.stringify({ error: 'Server configuration error: GOOGLE_API_KEY missing' }), {
                status: 500,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;
        const response = await fetch(url);
        const data = await response.json();

        console.log('Geocoding API status:', data.status);

        if (data.status !== 'OK') {
            const errorMsg = data.error_message || `Google API returned status: ${data.status}`;
            console.error('Geocoding API error details:', errorMsg);

            return new Response(JSON.stringify({
                error: `Geocoding failed: ${data.status}`,
                details: errorMsg
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        const { lat, lng } = data.results[0].geometry.location;
        console.log(`Successfully geocoded to: ${lat}, ${lng}`);

        return new Response(JSON.stringify({ lat, lng }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    } catch (error: any) {
        console.error('Unexpected edge function error:', error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
});
