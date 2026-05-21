/**
 * test-gemini-chat-api.js
 * 
 * Tests the Gemini API key using the SAME OpenAI-compatible endpoint
 * that our Supabase Edge Function uses. This confirms end-to-end compatibility.
 * 
 * Also lists available models and recommends the cheapest one for text chat.
 */

const API_KEY = "AIzaSyDUyFP0UoSlbYpRxOb0f54IysQgu4w1WVU";

// Models to test — ordered from cheapest/fastest to most expensive
const MODELS_TO_TEST = [
  "gemini-2.0-flash-lite",    // Cheapest, fastest
  "gemini-2.0-flash",         // Fast, very capable
  "gemini-1.5-flash-8b",      // Ultra cheap legacy
  "gemini-1.5-flash",         // Cheap legacy
  "gemini-2.5-flash",         // Latest but may not be available on all keys
  "gemini-1.5-pro",           // More expensive
];

async function listModels() {
  console.log("📋 Step 1: Listing available models...\n");
  
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`
  );
  
  if (!res.ok) {
    const err = await res.text();
    console.log(`❌ API Key Error (${res.status}): ${err}`);
    return [];
  }
  
  const data = await res.json();
  const genModels = data.models
    .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m) => ({
      name: m.name.replace("models/", ""),
      displayName: m.displayName,
      inputLimit: m.inputTokenLimit,
      outputLimit: m.outputTokenLimit,
    }));

  console.log(`✅ API Key is VALID! Found ${genModels.length} models.\n`);
  console.log("Available generateContent models:");
  genModels.forEach((m) => {
    console.log(`  • ${m.name} (${m.displayName}) — Input: ${m.inputLimit}, Output: ${m.outputLimit}`);
  });
  
  return genModels.map(m => m.name);
}

async function testOpenAIEndpoint(model) {
  console.log(`\n🧪 Testing OpenAI-compatible endpoint with: ${model}`);
  
  const url = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
  
  const body = {
    model: model,
    messages: [
      { role: "system", content: "You are Ustad G, a service booking assistant. Reply in Roman Urdu." },
      { role: "user", content: "kon ho ap?" },
    ],
    temperature: 0.7,
    max_tokens: 200,
  };

  const start = Date.now();
  
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const elapsed = Date.now() - start;
    const data = await res.json();

    if (res.ok && data.choices?.[0]?.message?.content) {
      const reply = data.choices[0].message.content.trim();
      const usage = data.usage || {};
      console.log(`  ✅ SUCCESS (${elapsed}ms)`);
      console.log(`  Model: ${data.model || model}`);
      console.log(`  Tokens: ${usage.prompt_tokens || '?'} in → ${usage.completion_tokens || '?'} out`);
      console.log(`  Reply: "${reply.substring(0, 150)}${reply.length > 150 ? '...' : ''}"`);
      return { success: true, model, elapsed, reply };
    } else {
      console.log(`  ❌ FAILED (${res.status}, ${elapsed}ms)`);
      console.log(`  Error: ${data.error?.message || JSON.stringify(data).substring(0, 200)}`);
      return { success: false, model, error: data.error?.message || `HTTP ${res.status}` };
    }
  } catch (e) {
    console.log(`  ❌ NETWORK ERROR: ${e.message}`);
    return { success: false, model, error: e.message };
  }
}

async function testToolCalling(model) {
  console.log(`\n🔧 Testing tool calling with: ${model}`);
  
  const url = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
  
  const body = {
    model: model,
    messages: [
      { role: "system", content: "You are Ustad G. When a user asks for a service, call search_providers." },
      { role: "user", content: "Mujhe G-13 mein AC technician chahiye" },
    ],
    tools: [
      {
        type: "function",
        function: {
          name: "search_providers",
          description: "Search for service providers",
          parameters: {
            type: "object",
            properties: {
              service_type: { type: "string", description: "Service category" },
              area: { type: "string", description: "Area name" },
              city: { type: "string", description: "City name" },
            },
            required: ["service_type"],
          },
        },
      },
    ],
    tool_choice: "auto",
    temperature: 0.6,
    max_tokens: 400,
  };

  const start = Date.now();
  
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const elapsed = Date.now() - start;
    const data = await res.json();

    if (res.ok && data.choices?.[0]) {
      const choice = data.choices[0];
      if (choice.message.tool_calls?.length > 0) {
        const tc = choice.message.tool_calls[0];
        console.log(`  ✅ TOOL CALL SUCCESS (${elapsed}ms)`);
        console.log(`  Tool: ${tc.function.name}`);
        console.log(`  Args: ${tc.function.arguments}`);
        return { success: true, model, toolCall: true };
      } else {
        console.log(`  ⚠️ No tool call (${elapsed}ms) — model responded with text instead`);
        console.log(`  Text: "${(choice.message.content || '').substring(0, 100)}"`);
        return { success: true, model, toolCall: false };
      }
    } else {
      console.log(`  ❌ FAILED (${res.status}, ${elapsed}ms): ${data.error?.message || 'unknown'}`);
      return { success: false, model, error: data.error?.message };
    }
  } catch (e) {
    console.log(`  ❌ ERROR: ${e.message}`);
    return { success: false, model, error: e.message };
  }
}

// ─── Main ─────────────────────────────────────────────────────────

(async () => {
  console.log("═══════════════════════════════════════════════════");
  console.log("  Ustad G — Gemini API Compatibility Test");
  console.log("═══════════════════════════════════════════════════\n");

  // Step 1: List models
  const availableModels = await listModels();
  
  // Step 2: Test each model with OpenAI-compatible endpoint
  console.log("\n\n═══════════════════════════════════════════════════");
  console.log("  Step 2: Testing OpenAI-compatible endpoint");
  console.log("═══════════════════════════════════════════════════");

  const results = [];
  for (const model of MODELS_TO_TEST) {
    const result = await testOpenAIEndpoint(model);
    results.push(result);
    if (result.success) break; // Stop at first success for speed
  }

  // Step 3: Test tool calling with the working model
  const workingModel = results.find(r => r.success);
  let toolResult = null;
  if (workingModel) {
    console.log("\n\n═══════════════════════════════════════════════════");
    console.log("  Step 3: Testing tool calling (agentic flow)");
    console.log("═══════════════════════════════════════════════════");
    toolResult = await testToolCalling(workingModel.model);
  }

  // Step 4: Summary & Recommendation
  console.log("\n\n═══════════════════════════════════════════════════");
  console.log("  SUMMARY & RECOMMENDATION");
  console.log("═══════════════════════════════════════════════════\n");

  if (workingModel) {
    console.log(`✅ WORKING MODEL: ${workingModel.model}`);
    console.log(`   Latency: ${workingModel.elapsed}ms`);
    console.log(`   Tool Calling: ${toolResult?.toolCall ? '✅ Yes' : '⚠️ No (text-based fallback will work)'}`);
    console.log(`\n📌 RECOMMENDED: Set GEMINI_MODEL="${workingModel.model}" in Supabase secrets`);
    console.log(`\n   Command:`);
    console.log(`   npx supabase secrets set GEMINI_MODEL=${workingModel.model}`);
  } else {
    console.log("❌ No models worked with the OpenAI-compatible endpoint!");
    console.log("   Check that the API key has Generative Language API enabled.");
  }

  console.log("\nDone.\n");
})();
