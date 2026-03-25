import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/// <reference lib="deno.ns" />

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
async function getAIScore(userA: any, userB: any) {
  try {
    const res = await fetch(${Deno.env.get("SUPABASE_URL")}/functions/v1/ai-match, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("SUPABASE_ANON_KEY")}`,
      },
      body: JSON.stringify({ userA, userB }),
    });

    const data = await res.json();
    return Math.min(Math.max(data.score || 0, 0), 100);
  } catch {
    return 0;
  }
}
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { query, currentUserId, filterType = "all" } = await req.json();
    if (!query) throw new Error("Missing query");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Step 1: Semantic expansion via LLM tool calling
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content:
              "You extract structured activity information from user queries about learning, teaching, or doing activities together. Always call the provided tool.",
          },
          { role: "user", content: query },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "extract_activity",
              description: "Extract the primary activity and semantically related concepts from a user query.",
              parameters: {
                type: "object",
                properties: {
                  primaryActivity: {
                    type: "string",
                    description: "The main activity mentioned (e.g. 'cooking', 'guitar', 'running')",
                  },
                  relatedConcepts: {
                    type: "array",
                    items: { type: "string" },
                    description:
                      "5-10 semantically related terms, synonyms, or closely related skills (e.g. for 'cooking': ['baking','chef','cuisine','recipes','food','kitchen','meal prep'])",
                  },
                  intent: {
                    type: "string",
                    enum: ["learn", "teach", "do_together"],
                    description: "What the user wants to do",
                  },
                },
                required: ["primaryActivity", "relatedConcepts", "intent"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "extract_activity" } },
      }),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "Payment required." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${status}`);
    }

    const aiData = await aiResponse.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    let parsed = { primaryActivity: query, relatedConcepts: [] as string[], intent: "learn" };
    if (toolCall?.function?.arguments) {
      try {
        parsed = JSON.parse(toolCall.function.arguments);
      } catch {
        // fallback to defaults
      }
    }

    const { primaryActivity, relatedConcepts, intent } = parsed;
    const allTerms = [primaryActivity, ...relatedConcepts].map((t) => t.toLowerCase());

    // Step 2: Fetch all profiles
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const sb = createClient(supabaseUrl, supabaseKey);

    const [{ data: profiles, error: dbError }, { data: adminRoles }] = await Promise.all([
      sb.from("profiles").select("*"),
      sb.from("user_roles").select("user_id").eq("role", "admin"),
    ]);
    if (dbError) throw new Error(`DB error: ${dbError.message}`);

    const adminIds = new Set((adminRoles || []).map((r: any) => r.user_id));

    // Get current user profile for person scoring
    let currentProfile: any = null;
    if (currentUserId) {
      currentProfile = (profiles || []).find((p: any) => p.user_id === currentUserId);
    }

    // Step 3: Score each profile
    const results = (profiles || [])
      .filter((p: any) => p.user_id !== currentUserId && !adminIds.has(p.user_id))
      .map((p: any) => {
        const skills = (p.skills || []).map((s: string) => s.toLowerCase());
        const interests = (p.interests || []).map((i: string) => i.toLowerCase());
        const wantToLearn = (p.want_to_learn || []).map((w: string) => w.toLowerCase());
        const bio = (p.bio || "").toLowerCase();
        const reasons: string[] = [];

        // --- Activity Relevance Score (0-100) ---
        let activityScore = 0;

        // Direct match on primary activity
        const primaryLower = primaryActivity.toLowerCase();
        const hasDirectSkill = skills.some((s: string) => s.includes(primaryLower) || primaryLower.includes(s));
        const hasDirectInterest = interests.some((i: string) => i.includes(primaryLower) || primaryLower.includes(i));
        if (hasDirectSkill) {
          activityScore += 40;
          reasons.push(`Skilled in ${primaryActivity}`);
        } else if (hasDirectInterest) {
          activityScore += 30;
          reasons.push(`Interested in ${primaryActivity}`);
        }

        // Related concept matches
        let conceptHits = 0;
        for (const term of relatedConcepts.map((c) => c.toLowerCase())) {
          if (skills.some((s: string) => s.includes(term) || term.includes(s))) conceptHits++;
          if (interests.some((i: string) => i.includes(term) || term.includes(i))) conceptHits++;
        }
        activityScore += Math.min(conceptHits * 15, 30);
        if (conceptHits > 0) reasons.push("Related skills/interests");

        // Bio mention
        const bioHits = allTerms.filter((t) => bio.includes(t)).length;
        if (bioHits > 0) activityScore += 10;

        // Study buddy: they also want to learn this
        const studyBuddy = wantToLearn.some(
          (w: string) => allTerms.some((t) => w.includes(t) || t.includes(w))
        );
        if (studyBuddy) {
          activityScore += 20;
          reasons.push("Also wants to learn this");
        }

        activityScore = Math.min(activityScore, 100);

        // --- Person Compatibility Score (0-100) ---
        let personScore = 0;

        if (currentProfile) {
          const cpInterests = (currentProfile.interests || []).map((i: string) => i.toLowerCase());
          const cpSkills = (currentProfile.skills || []).map((s: string) => s.toLowerCase());
          const cpWantToLearn = (currentProfile.want_to_learn || []).map((w: string) => w.toLowerCase());
          const cpAvailability = currentProfile.availability || [];
          const cpLocation = (currentProfile.location || "").toLowerCase();

          // Shared interests (×8, capped 24)
          const shared = interests.filter((i: string) => cpInterests.includes(i));
          personScore += Math.min(shared.length * 8, 24);
          if (shared.length > 0) reasons.push(`Shared interests: ${shared.slice(0, 3).join(", ")}`);

          // Complementary: they teach what you want to learn
          const theyTeach = skills.some((s: string) =>
            cpWantToLearn.some((w: string) => s.includes(w) || w.includes(s))
          );
          if (theyTeach) {
            personScore += 25;
            reasons.push("Can teach you something");
          }

          // Complementary: you teach what they want to learn
          const youTeach = wantToLearn.some((w: string) =>
            cpSkills.some((s: string) => s.includes(w) || w.includes(s))
          );
          if (youTeach) {
            personScore += 10;
            reasons.push("Could learn from you too");
          }

          // Same location
          const pLocation = (p.location || "").toLowerCase();
          if (cpLocation && pLocation && cpLocation === pLocation) {
            personScore += 15;
            reasons.push("Same city");
          }

          // Availability overlap (×6, capped 18)
          const pAvail = p.availability || [];
          const availOverlap = pAvail.filter((a: string) => cpAvailability.includes(a));
          personScore += Math.min(availOverlap.length * 6, 18);
          if (availOverlap.length > 0) reasons.push(`Available: ${availOverlap.join(", ")}`);

          // Connection type compatibility
          const cpPref = currentProfile.connection_preference || "both";
          const pPref = p.connection_preference || "both";
          if (cpPref === pPref || cpPref === "both" || pPref === "both") {
            personScore += 8;
          }
        }

        personScore = Math.min(personScore, 100);

        // --- Final weighted score ---
        const baseScore = Math.round(0.7 * activityScore + 0.3 * personScore);

        const aiScore = await getAIScore(currentProfile, p);
        
        const finalScore = Math.round(0.3 * baseScore + 0.7 * aiScore);
        return {
          user: {
            id: `db-${p.user_id}`,
            name: p.username,
            location: p.location || "Unknown",
            avatar: p.avatar || p.username.slice(0, 2).toUpperCase(),
            interests: p.interests || [],
            skills: p.skills || [],
            wantToLearn: p.want_to_learn || [],
            connectionType: p.connection_preference || "both",
            availability: p.availability || [],
            bio: p.bio || "",
          },
          matchScore: finalScore,
          activityScore,
          personScore,
          matchReasons: [...new Set(reasons)],
        };
      })
      .filter((r: any) => {
        if (r.matchScore < 5) return false;
        if (filterType === "local")
          return r.user.connectionType === "local" || r.user.connectionType === "both";
        if (filterType === "online")
          return r.user.connectionType === "online" || r.user.connectionType === "both";
        return true;
      })
      .sort((a: any, b: any) => b.matchScore - a.matchScore);

    return new Response(
      JSON.stringify({ results, semanticData: { primaryActivity, relatedConcepts, intent } }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("semantic-match error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
