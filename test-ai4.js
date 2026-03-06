import fs from 'fs';
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://mkphrcqocxspjkmfpsen.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1rcGhyY3FvY3hzcGprbWZwc2VuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYyODEyMzAsImV4cCI6MjA3MTg1NzIzMH0.lGw-vZTcwQgjfUYXH4eTjiL3e-ifS-sWn4ewX3U9ecg';

async function testSearch(query) {
    try {
        const response = await fetch(`${supabaseUrl}/functions/v1/natural-language-search`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${supabaseKey}`
            },
            body: JSON.stringify({ query })
        });

        const data = await response.json();
        return { query, ...data };
    } catch (err) {
        console.error(err);
        return { query, error: err.message };
    }
}

async function run() {
    const r1 = await testSearch("City center locations");
    const r2 = await testSearch("Pet-friendly places");
    fs.writeFileSync('result.json', JSON.stringify([r1, r2], null, 2));
}

run();
