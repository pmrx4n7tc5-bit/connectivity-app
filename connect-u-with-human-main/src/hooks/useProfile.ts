import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (!error && data) setProfile(data);
      setLoading(false);
    };

    fetchProfile();
  }, []);

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!profile) return { error: "No profile loaded" };

    const { error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("user_id", profile.user_id);

    if (!error) {
      setProfile({ ...profile, ...updates });
    }
    return { error: error?.message || null };
  };

  return { profile, loading, updateProfile, setProfile };
}
