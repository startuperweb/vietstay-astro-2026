
const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSchema() {
    const { data, error } = await supabase.rpc('get_table_columns', { table_name: 'properties' });

    if (error) {
        // If RPC fails, try a direct query via REST API if possible, or just log
        console.log('RPC failed, trying information_schema...');
        const { data: cols, error: colError } = await supabase
            .from('properties')
            .select('*')
            .limit(1);

        if (colError) {
            console.error('Error fetching sample property:', colError);
        } else if (cols && cols.length > 0) {
            console.log('Columns in properties table:', Object.keys(cols[0]));
            if (Object.keys(cols[0]).includes('ward')) {
                console.log('Column "ward" EXISTS');
            } else {
                console.log('Column "ward" is MISSING');
            }
        } else {
            console.log('No properties found to check columns.');
        }
    } else {
        console.log('Columns:', data);
    }
}

checkSchema();
