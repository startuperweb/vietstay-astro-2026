import fs from 'fs';

async function runTest() {
  const url = 'https://mkphrcqocxspjkmfpsen.supabase.co/functions/v1/natural-language-search';
  const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1rcGhyY3FvY3hzcGprbWZwc2VuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYyODEyMzAsImV4cCI6MjA3MTg1NzIzMH0.lGw-vZTcwQgjfUYXH4eTjiL3e-ifS-sWn4ewX3U9ecg';
  
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${anonKey}`,
      },
      body: JSON.stringify({ query: 'Beachfront villas' })
    });
    
    if (!res.ok) {
      console.error('Error status:', res.status);
      return;
    }
    
    const data = await res.json();
    fs.writeFileSync('out.json', JSON.stringify(data, null, 2), 'utf8');
    console.log("Saved to out.json");
  } catch (e) {
    console.error(e);
  }
}

runTest();
