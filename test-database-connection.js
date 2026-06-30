// Database Connection Test
const { Client } = require('pg');

async function testDatabaseConnection() {
    console.log('🧪 Testing Database Connection...');
    console.log('=====================================');

    // Database configuration from .env
    const dbConfig = {
        host: 'localhost',
        port: 5432,
        database: 'postgres', // Connect to default postgres database first
        user: 'postgres',
        password: 'pawans'
    };

    console.log('📋 Connection Config:');
    console.log(`   Host: ${dbConfig.host}`);
    console.log(`   Port: ${dbConfig.port}`);
    console.log(`   User: ${dbConfig.user}`);
    console.log(`   Database: ${dbConfig.database}`);

    try {
        // Test 1: Connect to default postgres database
        console.log('\n1️⃣ Testing connection to default postgres database...');
        const defaultClient = new Client(dbConfig);
        await defaultClient.connect();
        console.log('✅ Successfully connected to PostgreSQL server');

        // Test 2: Check if rfid_management database exists
        console.log('\n2️⃣ Checking if rfid_management database exists...');
        const result = await defaultClient.query(
            "SELECT datname FROM pg_database WHERE datname = 'rfid_management'"
        );

        if (result.rows.length > 0) {
            console.log('✅ rfid_management database exists');
        } else {
            console.log('❌ rfid_management database does NOT exist');
            
            // Test 3: Try to create the database
            console.log('\n3️⃣ Attempting to create rfid_management database...');
            try {
                await defaultClient.query('CREATE DATABASE rfid_management');
                console.log('✅ Successfully created rfid_management database');
            } catch (createError) {
                console.log('❌ Failed to create database:', createError.message);
            }
        }

        await defaultClient.end();

        // Test 4: Try to connect to rfid_management database
        console.log('\n4️⃣ Testing connection to rfid_management database...');
        const rfidClient = new Client({
            ...dbConfig,
            database: 'rfid_management'
        });

        try {
            await rfidClient.connect();
            console.log('✅ Successfully connected to rfid_management database');
            
            // Test basic query
            const testResult = await rfidClient.query('SELECT NOW() as current_time');
            console.log('✅ Database query successful:', testResult.rows[0].current_time);
            
            await rfidClient.end();
        } catch (rfidError) {
            console.log('❌ Failed to connect to rfid_management:', rfidError.message);
        }

    } catch (error) {
        console.log('❌ Database connection failed:', error.message);
        console.log('📝 Error details:', error.code);
        
        if (error.code === 'ECONNREFUSED') {
            console.log('💡 Suggestion: PostgreSQL server might not be running');
        } else if (error.code === '28P01') {
            console.log('💡 Suggestion: Authentication failed - check username/password');
        } else if (error.code === '3D000') {
            console.log('💡 Suggestion: Database does not exist');
        }
    }

    console.log('\n=====================================');
    console.log('🎯 Database Test Complete!');
}

// Install pg if not already installed
try {
    require('pg');
    testDatabaseConnection();
} catch (e) {
    console.log('❌ pg module not found. Installing...');
    console.log('Run: npm install pg');
}