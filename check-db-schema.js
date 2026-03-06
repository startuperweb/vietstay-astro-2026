const { createClient } = require('@supabase/supabase-js');

// These should be set in the environment or hardcoded for a quick test
const supabaseUrl = "https://mkphrcqocxspjkmfpsen.supabase.co";
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY; // I'll use the one from .env if possible

if (!supabaseKey) {
    console.error("VITE_SUPABASE_PUBLISHABLE_KEY is missing");
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
    console.log("--- Checking Properties ---");
    const { data: pData, error: pErr } = await supabase.from('properties').select('*').limit(1);
    if (pErr) console.error("Properties Error:", pErr);
    else if (pData && pData.length > 0) console.log("Properties Columns:", Object.keys(pData[0]));
    else console.log("Properties table empty or inaccessible");

    console.log("\n--- Checking User Favorites ---");
    const { data: fData, error: fErr } = await supabase.from('user_favorites').select('*').limit(1);
    if (fErr) console.error("User Favorites Error:", fErr);
    else if (fData && fData.length > 0) console.log("User Favorites Columns:", Object.keys(fData[0]));
    else console.log("User Favorites table empty or inaccessible");
}

check();
