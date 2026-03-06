const fetch = require('node-fetch');

const SUPABASE_URL = "https://mkphrcqocxspjkmfpsen.supabase.co";
const ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1rcGhyY3FvY3hzcGprbWZwc2VuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYyODEyMzAsImV4cCI6MjA3MTg1NzIzMH0.lGw-vZTcwQgjfUYXH4eTjiL3e-ifS-sWn4ewX3U9ecg";
const PROPERTY_ID = "4c12f66e-9aa2-4cfa-9922-d31021ec5712";

async function test() {
    console.log("Testing properties GET...");
    const pUrl = `${SUPABASE_URL}/rest/v1/properties?id=eq.${PROPERTY_ID}&select=*`;
    const pRes = await fetch(pUrl, {
        headers: {
            'apikey': ANON_KEY,
            'Authorization': `Bearer ${ANON_KEY}`
        }
    });
    console.log("Properties Status:", pRes.status);
    console.log("Properties Body:", await pRes.text());

    console.log("\nTesting user_favorites GET...");
    const fUrl = `${SUPABASE_URL}/rest/v1/user_favorites?select=id&property_id=eq.${PROPERTY_ID}`;
    const fRes = await fetch(fUrl, {
        headers: {
            'apikey': ANON_KEY,
            'Authorization': `Bearer ${ANON_KEY}`
        }
    });
    console.log("Favorites Status:", fRes.status);
    console.log("Favorites Body:", await fRes.text());
}

test();
