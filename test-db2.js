import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://mkphrcqocxspjkmfpsen.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1rcGhyY3FvY3hzcGprbWZwc2VuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYyODEyMzAsImV4cCI6MjA3MTg1NzIzMH0.lGw-vZTcwQgjfUYXH4eTjiL3e-ifS-sWn4ewX3U9ecg';

const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
    const { data, error } = await supabase
        .from('properties')
        .select('id, title, city, area, is_pet_friendly, is_beachfront, has_balcony, is_riverfront')
        .eq('city', 'Hoi An');

    if (error) console.error(error);
    else {
        console.log("Hoi An properties:", data.length);
        console.log("Pet friendly:", data.filter(d => d.is_pet_friendly).length);
        console.log("City side:", data.filter(d => d.area === 'City Side').length);
        console.log("Beachfront:", data.filter(d => d.is_beachfront).length);
    }
}

check();
