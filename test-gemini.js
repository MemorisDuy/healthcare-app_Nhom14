/**
 * Test Gemini API connection
 */

require('dotenv').config();
const axios = require('axios');

async function testGeminiAPI() {
    try {
        console.log('🧪 Testing Gemini API...\n');
        
        const apiKey = process.env.GEMINI_API_KEY;
        console.log('API Key:', apiKey ? `${apiKey.substring(0, 20)}...` : 'NOT FOUND');
        
        if (!apiKey) {
            throw new Error('GEMINI_API_KEY not found in .env file!');
        }
        
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`;
        
        console.log('\n📡 Sending test request...');
        
        const response = await axios.post(url, {
            contents: [{
                parts: [{
                    text: 'Hello, this is a test message. Please respond briefly.'
                }]
            }],
            generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 100,
            }
        }, {
            timeout: 10000,
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        console.log('\n✅ API Response Status:', response.status);
        
        if (response.data?.candidates?.[0]?.content?.parts?.[0]?.text) {
            const reply = response.data.candidates[0].content.parts[0].text;
            console.log('\n💬 AI Response:', reply);
            console.log('\n✅ Gemini API is working correctly!');
        } else {
            console.log('\n⚠️ Unexpected response format');
            console.log('Response data:', JSON.stringify(response.data, null, 2));
        }
        
        process.exit(0);
        
    } catch (error) {
        console.error('\n❌ Error testing Gemini API:');
        
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Status Text:', error.response.statusText);
            console.error('Data:', JSON.stringify(error.response.data, null, 2));
        } else if (error.request) {
            console.error('No response received');
            console.error('Error:', error.message);
        } else {
            console.error('Error:', error.message);
        }
        
        process.exit(1);
    }
}

testGeminiAPI();
