// Script to clear old tokens and restart browser
// Run this in browser console after updating jwt.js

localStorage.removeItem('authToken');
localStorage.removeItem('userData');
sessionStorage.clear();

console.log('✅ Cleared old tokens');
console.log('📝 Please login again with new 30-day tokens');

// Optional: redirect to login
window.location.href = '/index.html';
