import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, Globe, Clock, Loader2 } from "lucide-react";
import TagBadge from "@/components/TagBadge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

const UserProfilePage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Tables<"profiles"> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!userId) return;
      const realId = userId.startsWith("db-") ? userId.slice(3) : userId;

      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", realId)
        .single();

      if (data) setProfile(data);
      setLoading(false);
    };
    fetchProfile();
  }, [userId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Nutzer nicht gefunden</p>
      </div>
    );
  }

  const avatar = profile.avatar || profile.username.slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen pb-20">
      <div className="gradient-primary px-6 pt-12 pb-8 rounded-b-[2rem]">
        <button onClick={() => navigate(-1)} className="text-primary-foreground mb-4">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary-foreground/20 flex items-center justify-center text-primary-foreground font-bold text-xl">
            {avatar}
          </div>
          <div>
            <h1 className="text-xl font-bold text-primary-foreground">{profile.username}</h1>
            <div className="flex items-center gap-3 mt-1 text-primary-foreground/70 text-sm">
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {profile.location || "Nicht gesetzt"}</span>
              <span className="flex items-center gap-1"><Globe className="w-3.5 h-3.5" /> {profile.connection_preference || "beides"}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 mt-6 space-y-6">
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-2">Bio</h3>
          <p className="text-sm text-muted-foreground">{profile.bio || "Noch keine Bio"}</p>
        </div>

        {(profile.skills || []).length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2">Das kann ich beibringen</h3>
            <div className="flex flex-wrap gap-2">
              {(profile.skills || []).map((s) => <TagBadge key={s} variant="primary">{s}</TagBadge>)}
            </div>
          </div>
        )}

        {(profile.interests || []).length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2">Interessen</h3>
            <div className="flex flex-wrap gap-2">
              {(profile.interests || []).map((i) => <TagBadge key={i} variant="sage">{i}</TagBadge>)}
            </div>
          </div>
        )}

        {(profile.want_to_learn || []).length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2">Das möchte ich lernen</h3>
            <div className="flex flex-wrap gap-2">
              {(profile.want_to_learn || []).map((w) => <TagBadge key={w} variant="secondary">{w}</TagBadge>)}
            </div>
          </div>
        )}

        {(profile.availability || []).length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2">Verfügbarkeit</h3>
            <div className="flex flex-wrap gap-2">
              {(profile.availability || []).map((a) => <TagBadge key={a}>{a}</TagBadge>)}
            </div>
          </div>
        )}

        <Button
          className="w-full rounded-2xl h-12"
          onClick={() => navigate(`/chat/${userId}`)}
        >
          Mit {profile.username} verbinden
        </Button>
      </div>
    </div>
  );
};

export default UserProfilePage;
