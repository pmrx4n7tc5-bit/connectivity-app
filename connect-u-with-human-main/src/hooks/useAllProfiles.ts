import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { UserProfile } from "@/data/mockData";
import type { Tables } from "@/integrations/supabase/types";

function dbProfileToUserProfile(p: Tables<"profiles">): UserProfile {
  return {
    id: `db-${p.user_id}`,
    name: p.username,
    location: p.location || "Unknown",
    avatar: p.avatar || p.username.slice(0, 2).toUpperCase(),
    interests: p.interests || [],
    skills: p.skills || [],
    wantToLearn: p.want_to_learn || [],
    connectionType: (p.connection_preference as "local" | "online" | "both") || "both",
    availability: p.availability || [],
    bio: p.bio || "",
  };
}

export function useAllProfiles() {
  const [dbProfiles, setDbProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from("profiles").select("*");
      if (data) {
        setDbProfiles(data.map(dbProfileToUserProfile));
      }
      setLoading(false);
    };
    fetch();
  }, []);

  return { dbProfiles, loading };
}

export { dbProfileToUserProfile };
