import { Pool } from '@neondatabase/serverless';

async function test() {
    const connectionString = "postgresql://neondb_owner:npg_sklZWh4ENb9u@ep-morning-wildflower-aj5p7zuw-pooler.c-3.us-east-2.aws.neon.tech/neondb?sslmode=require";
    console.log("Testing with string:", connectionString.substring(0, 20) + "...");

    try {
        const pool = new Pool({ connectionString });
        console.log("Pool created, connecting...");
        const client = await pool.connect();
        console.log("Connected successfully!");
        const res = await client.query('SELECT NOW()');
        console.log("Query result:", res.rows[0]);
        client.release();
        await pool.end();
    } catch (err) {
        console.error("Connection failed:", err);
    }
}

test();
