/**
 * test-live-edge-function.js — End-to-end test against the deployed edge function
 * 
 * Signs in with Supabase Auth then tests the orchestration function.
 * Simulates exactly what the mobile app does.
 * 
 * Usage: node test-live-edge-function.js <email> <password>
 * Example: node test-live-edge-function.js test@example.com mypassword123
 */

const SUPABASE_URL = "https://brutkiwckykdryidkcop.supabase.co";
const ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJydXRraXdja3lrZHJ5aWRrY29wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg5NzIxMTUsImV4cCI6MjA5NDU0ODExNX0.a3xXlb3BBTOZsAtO0nqWZimoKP8-bBxvGbEsTYwX8Ks";

async function signIn(email, password) {
  console.log(`🔐 Signing in as ${email}...`);
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      "apikey": ANON_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });
  
  if (!res.ok) {
    const err = await res.json();
    console.log(`❌ Auth failed: ${err.error_description || err.msg || JSON.stringify(err)}`);
    return null;
  }
  
  const data = await res.json();
  console.log(`✅ Signed in! User ID: ${data.user?.id}`);
  return data.access_token;
}

async function testEdgeFunction(message, accessToken) {
  console.log(`\n📤 Sending: "${message}"`);
  const start = Date.now();
  
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/orchestrate-service-request`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "apikey": ANON_KEY,
      },
      body: JSON.stringify({
        rawInput: message,
        conversationHistory: [],
      }),
    });

    const elapsed = Date.now() - start;
    const data = await res.json();

    if (res.ok && data.status !== 'error') {
      console.log(`✅ Response (${elapsed}ms):`);
      console.log(`   Status: ${data.status}`);
      console.log(`   Message: "${(data.message || '').substring(0, 300)}"`);
      console.log(`   Suggested Actions: ${JSON.stringify(data.suggestedActions || [])}`);
      if (data.bookingConfirm) {
        console.log(`   📋 Booking Confirm: ${data.bookingConfirm.providerName} (${data.bookingConfirm.serviceType})`);
      }
      if (data.traces?.length > 0) {
        console.log(`   Traces: ${data.traces.length} steps`);
        data.traces.forEach((t, i) => {
          console.log(`     [${i + 1}] ${t.action} → ${t.status} (${t.duration_ms || '?'}ms)`);
        });
      }
      console.log(`   Total time: ${data.total_duration_ms}ms`);
      return data;
    } else {
      console.log(`❌ Error (${res.status}, ${elapsed}ms): ${JSON.stringify(data).substring(0, 400)}`);
      return null;
    }
  } catch (e) {
    console.log(`❌ Network error: ${e.message}`);
    return null;
  }
}

(async () => {
  const email = process.argv[2];
  const password = process.argv[3];

  if (!email || !password) {
    console.log("Usage: node test-live-edge-function.js <email> <password>");
    console.log("Example: node test-live-edge-function.js test@example.com mypassword123");
    process.exit(1);
  }

  console.log("═══════════════════════════════════════════════════");
  console.log("  Ustad G — Live Edge Function Test");
  console.log("═══════════════════════════════════════════════════\n");

  // Sign in
  const token = await signIn(email, password);
  if (!token) {
    console.log("\n❌ Cannot proceed without auth. Make sure you have a valid account.");
    process.exit(1);
  }

  // Test 1: General chat (this is what was failing!)
  await testEdgeFunction("kon ho ap", token);

  // Test 2: Service request  
  await testEdgeFunction("Mujhe G-13 mein AC technician chahiye", token);

  console.log("\n\n✅ All tests completed!");
  console.log("If both returned valid messages, the LLM is working correctly.");
  console.log("\nDone.");
})();
