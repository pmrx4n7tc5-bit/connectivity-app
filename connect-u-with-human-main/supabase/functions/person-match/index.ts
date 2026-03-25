import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { currentUserId } = await req.json();
    if (!currentUserId) throw new Error("Missing currentUserId");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const sb = createClient(supabaseUrl, supabaseKey);

    const [{ data: profiles, error: dbError }, { data: adminRoles }] = await Promise.all([
      sb.from("profiles").select("*"),
      sb.from("user_roles").select("user_id").eq("role", "admin"),
    ]);
    if (dbError) throw new Error(`DB error: ${dbError.message}`);

    const adminIds = new Set((adminRoles || []).map((r: any) => r.user_id));

    const currentProfile = (profiles || []).find((p: any) => p.user_id === currentUserId);
    if (!currentProfile) {
      return new Response(JSON.stringify({ results: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const cpInterests = (currentProfile.interests || []).map((i: string) => i.toLowerCase());
    const cpSkills = (currentProfile.skills || []).map((s: string) => s.toLowerCase());
    const cpWantToLearn = (currentProfile.want_to_learn || []).map((w: string) => w.toLowerCase());
    const cpAvailability = currentProfile.availability || [];
    const cpLocation = (currentProfile.location || "").toLowerCase();
    const cpPref = currentProfile.connection_preference || "both";

    const results = (profiles || [])
      .filter((p: any) => p.user_id !== currentUserId && !adminIds.has(p.user_id))
      .map((p: any) => {
        const skills = (p.skills || []).map((s: string) => s.toLowerCase());
        const interests = (p.interests || []).map((i: string) => i.toLowerCase());
        const wantToLearn = (p.want_to_learn || []).map((w: string) => w.toLowerCase());
        const reasons: string[] = [];
        let score = 0;

        // Shared interests (×8, capped 24)
        const shared = interests.filter((i: string) => cpInterests.includes(i));
        score += Math.min(shared.length * 8, 24);
        if (shared.length > 0) reasons.push(`Shared interests: ${shared.slice(0, 3).join(", ")}`);

        // They teach what you want to learn (+25)
        const theyTeach = skills.some((s: string) =>
          cpWantToLearn.some((w: string) => s.includes(w) || w.includes(s))
        );
        if (theyTeach) {
          score += 25;
          reasons.push("Can teach you something you want to learn");
        }

        // You teach what they want to learn (+15)
        const youTeach = wantToLearn.some((w: string) =>
          cpSkills.some((s: string) => s.includes(w) || w.includes(s))
        );
        if (youTeach) {
          score += 15;
          reasons.push("Could learn from you too");
        }

        // Same location (+15)
        const pLocation = (p.location || "").toLowerCase();
        if (cpLocation && pLocation && cpLocation === pLocation) {
          score += 15;
          reasons.push("Same city");
        }

        // Availability overlap (×6, capped 18)
        const pAvail = p.availability || [];
        const availOverlap = pAvail.filter((a: string) => cpAvailability.includes(a));
        score += Math.min(availOverlap.length * 6, 18);
        if (availOverlap.length > 0) reasons.push(`Available: ${availOverlap.join(", ")}`);

        // Connection type compatibility (+8)
        const pPref = p.connection_preference || "both";
        if (cpPref === pPref || cpPref === "both" || pPref === "both") {
          score += 8;
        }

        // Skill diversity bonus: count of unique skills (+5 if 3+)
        if (skills.length >= 3) {
          score += 5;
        }

        score = Math.min(score, 100);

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
          matchScore: score,
          matchReasons: [...new Set(reasons)],
        };
      })
      .filter((r: any) => r.matchScore >= 10)
      .sort((a: any, b: any) => b.matchScore - a.matchScore)
      .slice(0, 10);

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("person-match error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
