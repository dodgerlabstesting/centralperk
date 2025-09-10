#!/usr/bin/env node

/**
 * Security Monitoring Test Script
 *
 * This script tests the security monitoring system by simulating various attack patterns.
 * Run this script to verify that security events are properly detected and logged.
 *
 * Usage: node test-security.js
 */

const https = require('https');
const http = require('http');

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

// Test configurations
const TESTS = [
  {
    name: 'SQL Injection Test',
    endpoint: '/api/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: "admin' OR '1'='1",
      password: 'test'
    }),
    expectedEvent: 'SQL_INJECTION_ATTEMPT'
  },
  {
    name: 'XSS Test',
    endpoint: '/api/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': '<script>alert("xss")</script>'
    },
    body: JSON.stringify({
      username: 'test',
      password: 'test'
    }),
    expectedEvent: 'XSS_ATTEMPT'
  },
  {
    name: 'Suspicious User Agent Test',
    endpoint: '/api/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'sqlmap/1.5.5#stable'
    },
    body: JSON.stringify({
      username: 'test',
      password: 'test'
    }),
    expectedEvent: 'SUSPICIOUS_USER_AGENT'
  },
  {
    name: 'Brute Force Test',
    endpoint: '/api/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'test',
      password: 'wrongpassword'
    }),
    count: 6, // Exceed rate limit
    expectedEvent: 'BRUTE_FORCE_ATTEMPT'
  }
];

function makeRequest(options, data) {
  return new Promise((resolve, reject) => {
    const url = new URL(options.endpoint, BASE_URL);
    const requestOptions = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: options.method,
      headers: options.headers
    };

    const req = http.request(requestOptions, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: body
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (data) {
      req.write(data);
    }
    req.end();
  });
}

async function runTest(test) {
  console.log(`\n🧪 Running: ${test.name}`);
  console.log(`   Endpoint: ${test.endpoint}`);
  console.log(`   Expected Event: ${test.expectedEvent}`);

  try {
    const count = test.count || 1;
    let lastResponse;

    for (let i = 0; i < count; i++) {
      if (count > 1) {
        console.log(`   Attempt ${i + 1}/${count}`);
      }

      lastResponse = await makeRequest(test, test.body);
      console.log(`   Status: ${lastResponse.status}`);

      // Small delay between requests
      if (i < count - 1) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    if (lastResponse.status === 429) {
      console.log(`   ✅ Rate limit triggered (429)`);
    } else if (lastResponse.status === 400) {
      console.log(`   ✅ Bad request detected (400)`);
    } else {
      console.log(`   ℹ️  Response status: ${lastResponse.status}`);
    }

  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }
}

async function runAllTests() {
  console.log('🚨 Security Monitoring Test Suite');
  console.log('==================================');
  console.log(`Testing against: ${BASE_URL}`);
  console.log('\n⚠️  Note: Make sure the application is running before running these tests.');
  console.log('⚠️  These tests will trigger security events and may send email notifications.');
  console.log('⚠️  Check the application logs and email inbox for security alerts.\n');

  for (const test of TESTS) {
    await runTest(test);
  }

  console.log('\n🎯 Test Summary:');
  console.log('================');
  console.log('✅ All tests completed!');
  console.log('📧 Check your email for security notifications');
  console.log('📋 Check application logs for security events');
  console.log('🔍 Verify that events were properly logged and alerts were sent');
}

// Run tests if this script is executed directly
if (require.main === module) {
  runAllTests().catch(console.error);
}

module.exports = { runAllTests, TESTS };
