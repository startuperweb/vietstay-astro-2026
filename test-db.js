import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.log("No env");
    process.exit();
}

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
