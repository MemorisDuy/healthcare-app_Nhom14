const http = require('http');

// Health check - simplified to just check server status without exit
const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/health',
  method: 'GET',
  timeout: 5000
};

const req = http.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const healthData = JSON.parse(data);
      if (res.statusCode === 200 && healthData.status === 'healthy') {
        console.log('✅ Health check passed');
        process.exit(0); // Exit health check process, not server
      } else {
        console.log('⚠️  Health check warning:', healthData);
        process.exit(1); // Exit with error
      }
    } catch (err) {
      console.log('⚠️  Health check parse error:', err.message);
      process.exit(1);
    }
  });
});

req.on('error', (err) => {
  console.log('⚠️  Health check connection error:', err.message);
  process.exit(1);
});

req.on('timeout', () => {
  console.log('⚠️  Health check timeout');
  req.destroy();
  process.exit(1);
});

req.end();

