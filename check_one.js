
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

// Extract from project's integrtion if possible or just hardcode for this check
const supabaseUrl = "https://mkphrcqocxspjkmfpsen.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1rcGhyY3FvY3hzcGprbWZwc2VuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYyODEyMzAsImV4cCI6MjA3MTg1NzIzMH0.lGw-vZTcwQgjfUYXH4eTjiL3e-ifS-sWn4ewX3U9ecg-sWn4ewX3U9ecg-sWn4ewX3U9ecg";

const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
    const { data, error } = await supabase
        .from('properties')
        .select('title, address, latitude, longitude')
        .ilike('title', '%Charming Hoi An Townhouse%');

    if (error) {
        console.error(error);
        return;
    }
    console.log(JSON.stringify(data, null, 2));
}

check();
