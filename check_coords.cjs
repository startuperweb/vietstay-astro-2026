
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = "https://mkphrcqocxspjkmfpsen.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1rcGhyY3FvY3hzcGprbWZwc2VuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYyODEyMzAsImV4cCI6MjA3MTg1NzIzMH0.lGw-vZTcwQgjfUYXH4eTjiL3e-ifS-sWn4ewX3U9ecg";

const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
    console.log('--- DB CHECK ---');
    const { data: props, error } = await supabase
        .from('properties')
        .select('title, latitude, longitude')
        .ilike('title', '%Charming Hoi An Townhouse%');

    if (error) {
        console.error('ERROR:', error);
    } else {
        console.log(JSON.stringify(props, null, 2));
    }
}

check();
