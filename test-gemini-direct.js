/**
 * Test Gemini API Key
 * Kiểm tra xem API key có hoạt động không
 */

const axios = require('axios');
require('dotenv').config();

const API_KEY = process.env.GEMINI_API_KEY;

console.log('🔍 Testing Gemini API Key...');
console.log('API Key:', API_KEY ? `${API_KEY.substring(0, 20)}...` : 'NOT FOUND');
console.log('');

async function testGeminiAPI() {
    try {
        // Test với model gemini-2.5-flash
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;
        
        console.log('📡 Đang gọi Gemini API...');
        console.log('URL:', url.replace(API_KEY, 'API_KEY'));
        console.log('');
        
        const response = await axios.post(url, {
            contents: [{
                parts: [{
                    text: 'Xin chào! Hãy trả lời bằng tiếng Việt: 2+2=?'
                }]
            }]
        }, {
            timeout: 10000
        });
        
        console.log('✅ SUCCESS! API Key hoạt động!');
        console.log('');
        console.log('📝 Response:');
        if (response.data?.candidates?.[0]?.content?.parts?.[0]?.text) {
            console.log(response.data.candidates[0].content.parts[0].text);
        } else {
            console.log(JSON.stringify(response.data, null, 2));
        }
        
    } catch (error) {
        console.error('❌ ERROR! API Key không hoạt động!');
        console.log('');
        
        if (error.response) {
            console.log('Status:', error.response.status);
            console.log('Status Text:', error.response.statusText);
            console.log('');
            console.log('Error Details:');
            console.log(JSON.stringify(error.response.data, null, 2));
            console.log('');
            
            if (error.response.status === 403) {
                console.log('💡 Giải pháp cho lỗi 403:');
                console.log('1. Kiểm tra API key có đúng không');
                console.log('2. Vào https://makersuite.google.com/app/apikey');
                console.log('3. Tạo API key MỚI');
                console.log('4. Đảm bảo Generative Language API đã được enable');
                console.log('5. Thử lại với API key mới');
            } else if (error.response.status === 404) {
                console.log('💡 Giải pháp cho lỗi 404:');
                console.log('1. Model có thể không tồn tại hoặc đã deprecated');
                console.log('2. Thử model khác: gemini-1.5-pro hoặc gemini-pro');
            } else if (error.response.status === 400) {
                console.log('💡 Giải pháp cho lỗi 400:');
                console.log('1. Kiểm tra format request');
                console.log('2. API key có thể đã hết quota');
            }
        } else {
            console.log('Error:', error.message);
        }
    }
}

testGeminiAPI();
