// tests/setup.js
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_12345';
process.env.JWT_EXPIRES_IN = '1h';
process.env.MONGODB_URI = 'mongodb://localhost:27017/hintro_test';
process.env.GROQ_API_KEY = 'test_groq_key';
process.env.DISCORD_WEBHOOK_URL = 'https://discord.com/api/webhooks/test/test';
