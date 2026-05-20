// List all available models then test the first generateContent-capable one
const API_KEY = "AIzaSyDUyFP0UoSlbYpRxOb0f54IysQgu4w1WVU";

(async () => {
  console.log("\n📋 Listing available models for this API key...\n");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`
  );
  const data = await res.json();

  // Filter models that support generateContent
  const genModels = data.models
    .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m) => m.name.replace("models/", ""));

  console.log(`Found ${genModels.length} models supporting generateContent:\n`);
  genModels.forEach((m) => console.log(`  • ${m}`));

  // Test the first available one
  if (genModels.length > 0) {
    const model = genModels[0];
    console.log(`\n🧪 Testing live call with: ${model}\n`);

    const chatRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: "Reply with just: Hello from Gemini!" }] }],
        }),
      }
    );
    const chatData = await chatRes.json();

    if (chatRes.ok && chatData.candidates?.[0]?.content?.parts?.[0]?.text) {
      console.log(`✅ LIVE CALL WORKING!`);
      console.log(`   Model: ${model}`);
      console.log(`   Response: "${chatData.candidates[0].content.parts[0].text.trim()}"`);
    } else {
      console.log(`❌ Call failed:`);
      console.log(`   ${chatData.error?.message || JSON.stringify(chatData)}`);
    }
  }

  console.log("\nDone.\n");
})();
