import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const VALID_INTERESTS = [
  "photography", "fitness", "travel", "cooking", "baking", "music", "guitar", "piano", "singing",
  "dancing", "painting", "drawing", "writing", "reading", "gaming", "hiking", "cycling", "running",
  "yoga", "meditation", "swimming", "surfing", "climbing", "martial arts", "boxing", "tennis",
  "football", "basketball", "volleyball", "coding", "web development", "app development",
  "design", "graphic design", "ui/ux", "video editing", "filmmaking", "3d modeling", "animation",
  "languages", "spanish", "french", "german", "japanese", "chinese", "korean", "italian",
  "entrepreneurship", "marketing", "finance", "investing", "crypto", "public speaking",
  "leadership", "project management", "data science", "machine learning", "ai",
  "gardening", "woodworking", "pottery", "sewing", "knitting", "diy", "electronics",
  "astronomy", "science", "history", "philosophy", "psychology", "nutrition", "first aid",
  "skateboarding", "snowboarding", "skiing", "chess", "board games", "magic tricks",
  "beatboxing", "djing", "podcasting", "blogging", "vlogging", "streaming",
  "fotografie", "kochen", "backen", "musik", "gitarre", "klavier", "tanzen", "malen",
  "zeichnen", "schreiben", "lesen", "wandern", "radfahren", "schwimmen", "klettern",
  "programmieren", "sprachen", "gärtnern", "nähen", "stricken", "schach", "reisen"
];

const VALID_SKILLS = VALID_INTERESTS; // Same pool for skills

const SYSTEM_PROMPT = `You are an onboarding assistant for a social matching platform called ConnectUp. Your job is to help new users build their profile through a short, friendly conversation.

You have access to tool functions to process user data. Always respond in the same language the user uses.

RULES:
- Be warm, friendly, and concise
- Ask one question at a time
- Extract structured data from every answer using the provided tools
- Maximum 12 questions total
- Follow the block order: basics → interests → skills → learning goals → languages → availability & meeting preference → adaptive personality questions
- For interests/skills/learning goals: map user answers to standardized categories from this list: ${VALID_INTERESTS.join(", ")}
- If a user mentions something not on the list, pick the closest match
- For skill levels, always assign: beginner, intermediate, advanced, or expert
- After collecting basics + interests + skills + learning goals + languages + availability (blocks 1-6), generate 2-3 adaptive personality questions based on what was collected
- When you have enough data, call finalize_profile to complete onboarding

BLOCK ORDER:
1. Display name + age + location (can ask in 1-2 questions)
2. Interests (1 question)
3. Skills they can teach + levels (1-2 questions)
4. Things they want to learn + levels (1-2 questions)
5. Languages spoken + preferred languages (1 question: "Which languages do you speak? Which do you prefer when connecting with others?")
6. Availability + meeting preference (1 question: "When are you usually available? Do you prefer meeting people locally, online, or both?")
7. Adaptive questions based on answers (2-3 questions about personality, social energy, learning style, collaboration style)
8. Bio generation + finalization`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, userId, action } = await req.json();

    if (!userId) {
      return new Response(JSON.stringify({ error: "userId required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // If action is "save_profile", directly save extracted profile data
    if (action === "save_profile") {
      const { profileData } = await req.json().catch(() => ({ profileData: messages }));
      const dataToSave = profileData || messages;

      const { error } = await supabaseAdmin
        .from("profiles")
        .update({
          ...dataToSave,
          profile_completed: true,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId);

      if (error) throw error;

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Chat-based onboarding with tool calling
    const tools = [
      {
        type: "function",
        function: {
          name: "update_basic_info",
          description: "Save basic profile info: display name, age, location",
          parameters: {
            type: "object",
            properties: {
              username: { type: "string", description: "Display name" },
              age: { type: "number", description: "Age of the user" },
              location: { type: "string", description: "City or region" },
            },
          },
        },
      },
      {
        type: "function",
        function: {
          name: "update_interests",
          description: "Save user interests as standardized categories",
          parameters: {
            type: "object",
            properties: {
              interests: {
                type: "array",
                items: { type: "string" },
                description: "List of standardized interest categories",
              },
            },
            required: ["interests"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "update_skills",
          description: "Save skills the user can teach, with skill levels",
          parameters: {
            type: "object",
            properties: {
              skills: {
                type: "array",
                items: { type: "string" },
                description: "Standardized skill names",
              },
              skill_levels: {
                type: "object",
                description: "Map of skill name to level (beginner|intermediate|advanced|expert)",
                additionalProperties: { type: "string", enum: ["beginner", "intermediate", "advanced", "expert"] },
              },
            },
            required: ["skills", "skill_levels"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "update_learning_goals",
          description: "Save things the user wants to learn, with current levels",
          parameters: {
            type: "object",
            properties: {
              want_to_learn: {
                type: "array",
                items: { type: "string" },
                description: "Standardized skill/topic names",
              },
              learning_levels: {
                type: "object",
                description: "Map of topic name to current level (beginner|intermediate|advanced|expert)",
                additionalProperties: { type: "string", enum: ["beginner", "intermediate", "advanced", "expert"] },
              },
            },
            required: ["want_to_learn", "learning_levels"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "update_personality",
          description: "Save personality and matching preferences derived from adaptive questions",
          parameters: {
            type: "object",
            properties: {
              personality_type: { type: "string", description: "e.g. creative, analytical, social, practical" },
              social_energy: { type: "string", description: "e.g. introvert, ambivert, extrovert" },
              learning_style: { type: "string", description: "e.g. hands-on, guided, self-directed, collaborative" },
              collaboration_style: { type: "string", description: "e.g. leader, supporter, independent, flexible" },
              group_preference: { type: "string", description: "e.g. one-on-one, small group, large group, flexible" },
            },
          },
        },
      },
      {
        type: "function",
        function: {
          name: "update_languages",
          description: "Save languages the user speaks and their preferred languages for connecting",
          parameters: {
            type: "object",
            properties: {
              languages_spoken: {
                type: "array",
                items: { type: "string" },
                description: "Languages the user speaks (e.g. Deutsch, English, Español)",
              },
              preferred_languages: {
                type: "array",
                items: { type: "string" },
                description: "Subset of spoken languages the user prefers for connections",
              },
            },
            required: ["languages_spoken"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "update_availability_preferences",
          description: "Save when the user is available and their meeting preference",
          parameters: {
            type: "object",
            properties: {
              availability: {
                type: "array",
                items: { type: "string", enum: ["mornings", "afternoons", "evenings", "nights", "weekends"] },
                description: "When the user is available",
              },
              meeting_preference: {
                type: "string",
                enum: ["local", "online", "both"],
                description: "Whether the user prefers meeting locally, online, or both",
              },
            },
            required: ["availability", "meeting_preference"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "finalize_profile",
          description: "Called when onboarding is complete. Generates a short bio and marks profile as done.",
          parameters: {
            type: "object",
            properties: {
              bio: { type: "string", description: "A short, friendly bio (1-2 sentences) based on all collected data" },
              connection_preference: { type: "string", enum: ["local", "online", "both"], description: "How the user prefers to connect" },
            },
            required: ["bio"],
          },
        },
      },
    ];

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        tools,
        tool_choice: "auto",
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Zu viele Anfragen. Bitte warte kurz." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits aufgebraucht." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await response.text();
      console.error("AI gateway error:", response.status, errText);
      throw new Error("AI gateway error");
    }

    const aiResult = await response.json();
    const choice = aiResult.choices?.[0];

    if (!choice) throw new Error("No AI response");

    // Process tool calls if any
    const toolCalls = choice.message?.tool_calls || [];
    const toolResults: any[] = [];
    let profileUpdates: Record<string, any> = {};

    for (const tc of toolCalls) {
      const fn = tc.function.name;
      let args: any;
      try {
        args = JSON.parse(tc.function.arguments);
      } catch {
        args = {};
      }

      // Validate and sanitize
      if (fn === "update_basic_info") {
        if (args.username) {
          args.username = String(args.username).slice(0, 50).trim();
        }
        if (args.age) {
          args.age = Math.max(13, Math.min(120, Number(args.age) || 0));
        }
        if (args.location) {
          args.location = String(args.location).slice(0, 100).trim();
        }
        profileUpdates = { ...profileUpdates, ...args };
      } else if (fn === "update_interests") {
        const interests = (args.interests || [])
          .map((i: string) => String(i).toLowerCase().trim().slice(0, 50))
          .slice(0, 20);
        profileUpdates.interests = interests;
      } else if (fn === "update_skills") {
        const skills = (args.skills || [])
          .map((s: string) => String(s).toLowerCase().trim().slice(0, 50))
          .slice(0, 20);
        const levels = args.skill_levels || {};
        profileUpdates.skills = skills;
        profileUpdates.skill_levels = { ...(profileUpdates.skill_levels || {}), ...levels };
      } else if (fn === "update_learning_goals") {
        const wantToLearn = (args.want_to_learn || [])
          .map((w: string) => String(w).toLowerCase().trim().slice(0, 50))
          .slice(0, 20);
        const levels = args.learning_levels || {};
        profileUpdates.want_to_learn = wantToLearn;
        profileUpdates.skill_levels = { ...(profileUpdates.skill_levels || {}), ...levels };
      } else if (fn === "update_personality") {
        if (args.personality_type) profileUpdates.personality_type = String(args.personality_type).slice(0, 50);
        if (args.social_energy) profileUpdates.social_energy = String(args.social_energy).slice(0, 50);
        if (args.learning_style) profileUpdates.learning_style = String(args.learning_style).slice(0, 50);
        if (args.collaboration_style) profileUpdates.collaboration_style = String(args.collaboration_style).slice(0, 50);
        if (args.group_preference) profileUpdates.group_preference = String(args.group_preference).slice(0, 50);
      } else if (fn === "update_languages") {
        const langSpoken = (args.languages_spoken || []).map((l: string) => String(l).trim().slice(0, 50)).slice(0, 10);
        const langPreferred = (args.preferred_languages || []).map((l: string) => String(l).trim().slice(0, 50)).slice(0, 10);
        profileUpdates.languages_spoken = langSpoken;
        profileUpdates.preferred_languages = langPreferred.length > 0 ? langPreferred : langSpoken;
      } else if (fn === "update_availability_preferences") {
        if (args.availability) profileUpdates.availability = args.availability;
        if (args.meeting_preference) profileUpdates.meeting_preference = args.meeting_preference;
      } else if (fn === "finalize_profile") {
        if (args.bio) profileUpdates.bio = String(args.bio).slice(0, 500);
        if (args.connection_preference) profileUpdates.connection_preference = args.connection_preference;
        profileUpdates.profile_completed = true;
      }

      toolResults.push({ tool_call_id: tc.id, result: "ok" });
    }

    // Save profile updates if any
    if (Object.keys(profileUpdates).length > 0) {
      const { error: updateError } = await supabaseAdmin
        .from("profiles")
        .update({ ...profileUpdates, updated_at: new Date().toISOString() })
        .eq("user_id", userId);

      if (updateError) {
        console.error("Profile update error:", updateError);
      }
    }

    // If there were tool calls, we need to get the follow-up message
    let assistantMessage = choice.message?.content || "";
    const isComplete = profileUpdates.profile_completed === true;

    if (toolCalls.length > 0 && !assistantMessage) {
      // Make a follow-up call with tool results to get the next question
      const followUpMessages = [
        { role: "system", content: SYSTEM_PROMPT },
        ...messages,
        choice.message,
        ...toolCalls.map((tc: any, i: number) => ({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify({ status: "saved" }),
        })),
      ];

      const followUp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: followUpMessages,
          tools,
          tool_choice: "auto",
        }),
      });

      if (followUp.ok) {
        const followUpResult = await followUp.json();
        const followUpChoice = followUpResult.choices?.[0];
        
        // Process any additional tool calls from follow-up
        const followUpToolCalls = followUpChoice?.message?.tool_calls || [];
        if (followUpToolCalls.length > 0) {
          for (const tc of followUpToolCalls) {
            const fn = tc.function.name;
            let args: any;
            try { args = JSON.parse(tc.function.arguments); } catch { args = {}; }
            
            if (fn === "finalize_profile") {
              if (args.bio) profileUpdates.bio = String(args.bio).slice(0, 500);
              if (args.connection_preference) profileUpdates.connection_preference = args.connection_preference;
              if (args.availability) profileUpdates.availability = args.availability;
              profileUpdates.profile_completed = true;
              
              await supabaseAdmin
                .from("profiles")
                .update({ ...profileUpdates, updated_at: new Date().toISOString() })
                .eq("user_id", userId);
            }
          }
          
          // If follow-up also had tool calls but no content, do another round
          if (!followUpChoice?.message?.content) {
            const finalMessages = [
              ...followUpMessages,
              followUpChoice.message,
              ...followUpToolCalls.map((tc: any) => ({
                role: "tool",
                tool_call_id: tc.id,
                content: JSON.stringify({ status: "saved" }),
              })),
            ];
            
            const finalCall = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${LOVABLE_API_KEY}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                model: "google/gemini-3-flash-preview",
                messages: finalMessages,
              }),
            });
            
            if (finalCall.ok) {
              const finalResult = await finalCall.json();
              assistantMessage = finalResult.choices?.[0]?.message?.content || "Dein Profil wurde erstellt! 🎉";
            }
          } else {
            assistantMessage = followUpChoice.message.content;
          }
        } else {
          assistantMessage = followUpChoice?.message?.content || "";
        }
      }
    }

    return new Response(
      JSON.stringify({
        message: assistantMessage,
        toolCalls: toolCalls.map((tc: any) => tc.function.name),
        profileUpdates,
        isComplete: profileUpdates.profile_completed === true,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("Onboarding error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
