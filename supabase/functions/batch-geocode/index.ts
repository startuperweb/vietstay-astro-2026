// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const googleApiKey = Deno.env.get('GOOGLE_API_KEY');

        if (!supabaseUrl || !supabaseServiceKey || !googleApiKey) {
            throw new Error('Missing environment variables');
        }

        const supabase = createClient(supabaseUrl, supabaseServiceKey);

        // Fetch all properties with addresses
        const { data: properties, error: fetchError } = await supabase
            .from('properties')
            .select('id, address')
            .not('address', 'is', null)
            .neq('address', '');

        if (fetchError) throw fetchError;

        const results = [];
        console.log(`Starting batch geocode for ${properties.length} properties...`);

        for (const prop of properties) {
            try {
                const geocodeResponse = await fetch(
                    `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
                        prop.address
                    )}&key=${googleApiKey}`
                );

                const geocodeData = await geocodeResponse.json();

                if (geocodeData.status === 'OK') {
                    const { lat, lng } = geocodeData.results[0].geometry.location;
                    const { error: updateError } = await supabase
                        .from('properties')
                        .update({ latitude: lat, longitude: lng })
                        .eq('id', prop.id);

                    if (updateError) {
                        results.push({ id: prop.id, address: prop.address, status: 'error', message: updateError.message });
                    } else {
                        results.push({ id: prop.id, address: prop.address, status: 'success', lat, lng });
                    }
                } else {
                    results.push({ id: prop.id, address: prop.address, status: 'failed', message: geocodeData.status });
                }
            } catch (err: any) {
                results.push({ id: prop.id, address: prop.address, status: 'exception', message: err.message });
            }

            // Throttle slightly to respect API limits
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        return new Response(JSON.stringify({
            message: `Processed ${properties.length} properties`,
            results
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    } catch (error: any) {
        console.error('Batch geocode error:', error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
});
