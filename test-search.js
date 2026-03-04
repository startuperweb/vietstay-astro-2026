fetch('https://mkphrcqocxspjkmfpsen.supabase.co/functions/v1/natural-language-search', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1rcGhyY3FvY3hzcGprbWZwc2VuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYyODEyMzAsImV4cCI6MjA3MTg1NzIzMH0.lGw-vZTcwQgjfUYXH4eTjiL3e-ifS-sWn4ewX3U9ecg'
    },
    body: JSON.stringify({ query: 'a nice apartment with a pool' })
}).then(r => r.text()).then(console.log).catch(console.error);
