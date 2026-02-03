#!/usr/bin/env node
const readline = require('readline');
const crypto = require('crypto');
require('dotenv').config();

function base64url(buf) {
  return buf
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function deriveApiKey(clientId, secret) {
  return base64url(
    crypto.createHmac('sha256', secret).update(clientId).digest(),
  );
}

function ask(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) =>
    rl.question(question, (ans) => {
      rl.close();
      resolve(ans);
    }),
  );
}

(async () => {
  const secret = process.env.SMS_MASTER_SECRET;
  if (!secret) {
    console.error('❌ Missing SMS_MASTER_SECRET in .env');
    process.exit(1);
  }

  // allow passing clientId as arg too
  let clientId = process.argv[2];

  if (!clientId) {
    clientId = await ask('Enter service name (x-client-id): ');
  }

  clientId = String(clientId || '').trim();
  if (!clientId) {
    console.error('❌ clientId is required');
    process.exit(1);
  }

  const apiKey = deriveApiKey(clientId, secret);

  console.log('\n✅ Generated credentials:');
  console.log('x-client-id:', clientId);
  console.log('x-api-key:  ', apiKey);
  console.log("\nTip: store x-api-key in that service's env/secret store.\n");
})();
