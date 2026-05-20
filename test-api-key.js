// Quick test script for Google Maps API key
// Usage: node test-api-key.js

const API_KEY = "AIzaSyDUyFP0UoSlbYpRxOb0f54IysQgu4w1WVU";

const tests = [
  {
    name: "Geocoding API",
    url: `https://maps.googleapis.com/maps/api/geocode/json?address=G-13+Islamabad+Pakistan&key=${API_KEY}`,
  },
  {
    name: "Places API (Nearby Search)",
    url: `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=33.6844,73.0479&radius=1000&key=${API_KEY}`,
  },
  {
    name: "Distance Matrix API",
    url: `https://maps.googleapis.com/maps/api/distancematrix/json?origins=33.6844,73.0479&destinations=33.7000,73.0500&key=${API_KEY}`,
  },
];

async function testAPI({ name, url }) {
  try {
    const res = await fetch(url);
    const data = await res.json();

    const status = data.status || data.rows?.[0]?.elements?.[0]?.status;

    if (status === "OK") {
      console.log(`✅ ${name} — WORKING`);
    } else if (status === "REQUEST_DENIED") {
      console.log(`❌ ${name} — DENIED (${data.error_message || "API not enabled"})`);
    } else if (status === "OVER_QUERY_LIMIT") {
      console.log(`⚠️  ${name} — QUOTA EXCEEDED`);
    } else {
      console.log(`⚠️  ${name} — Status: ${status}`);
      if (data.error_message) console.log(`   Error: ${data.error_message}`);
    }
  } catch (err) {
    console.log(`❌ ${name} — NETWORK ERROR: ${err.message}`);
  }
}

(async () => {
  console.log("\n🔑 Testing Google Maps API Key...\n");
  console.log("─".repeat(50));

  for (const test of tests) {
    await testAPI(test);
  }

  console.log("─".repeat(50));
  console.log("\nDone.\n");
})();
