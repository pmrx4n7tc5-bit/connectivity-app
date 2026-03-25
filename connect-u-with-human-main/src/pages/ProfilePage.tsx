import { useState } from "react";
import { useProfile } from "@/hooks/useProfile";
import TagBadge from "@/components/TagBadge";
import { Button } from "@/components/ui/button";
import { MapPin, Globe, Edit3, Check, LogOut, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

const ProfilePage = () => {
  const { profile, loading, updateProfile } = useProfile();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, any>>({});
  const [newInterest, setNewInterest] = useState("");
  const [newSkill, setNewSkill] = useState("");
  const [newLearn, setNewLearn] = useState("");
  const [saving, setSaving] = useState(false);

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
        <p className="text-muted-foreground">Profil nicht gefunden</p>
      </div>
    );
  }

  const current = { ...profile, ...draft };

  const startEditing = () => {
    setDraft({});
    setEditing(true);
  };

  const saveEdits = async () => {
    setSaving(true);
    const { error } = await updateProfile(draft);
    setSaving(false);
    if (error) {
      toast({ title: "Fehler", description: error, variant: "destructive" });
    } else {
      toast({ title: "Profil aktualisiert!" });
      setEditing(false);
      setDraft({});
    }
  };

  const updateDraft = (field: string, value: any) => {
    setDraft((d) => ({ ...d, [field]: value }));
  };

  const addTag = (field: "interests" | "skills" | "want_to_learn", value: string, setter: (v: string) => void) => {
    if (value.trim()) {
      const existing = (current as any)[field] || [];
      updateDraft(field, [...existing, value.trim()]);
      setter("");
    }
  };

  const removeTag = (field: "interests" | "skills" | "want_to_learn", index: number) => {
    const existing = (current as any)[field] || [];
    updateDraft(field, existing.filter((_: string, i: number) => i !== index));
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const avatar = current.avatar || current.username?.slice(0, 2).toUpperCase() || "?";

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <div className="gradient-primary px-6 pt-12 pb-8 rounded-b-[2rem]">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-primary-foreground">Mein Profil</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={editing ? saveEdits : startEditing}
              disabled={saving}
              className="bg-primary-foreground/20 rounded-xl p-2"
            >
              {saving ? (
                <Loader2 className="w-5 h-5 text-primary-foreground animate-spin" />
              ) : editing ? (
                <Check className="w-5 h-5 text-primary-foreground" />
              ) : (
                <Edit3 className="w-5 h-5 text-primary-foreground" />
              )}
            </button>
            <button onClick={handleLogout} className="bg-primary-foreground/20 rounded-xl p-2">
              <LogOut className="w-5 h-5 text-primary-foreground" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 mt-5">
          <div className="w-16 h-16 rounded-full bg-primary-foreground/20 flex items-center justify-center text-primary-foreground font-bold text-xl">
            {avatar}
          </div>
          <div>
            {editing ? (
              <input
                value={current.username}
                onChange={(e) => updateDraft("username", e.target.value)}
                className="bg-primary-foreground/20 text-primary-foreground rounded-lg px-3 py-1 text-lg font-semibold outline-none"
              />
            ) : (
              <h2 className="text-lg font-semibold text-primary-foreground">{current.username}</h2>
            )}
            <div className="flex items-center gap-3 mt-1 text-primary-foreground/70 text-sm">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {current.location || "Nicht gesetzt"}
              </span>
              <span className="flex items-center gap-1">
                <Globe className="w-3.5 h-3.5" /> {current.connection_preference || "beides"}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 mt-6 space-y-6">
        {/* Location & Connection Preference (editable) */}
        {editing && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Standort</label>
              <input
                value={current.location || ""}
                onChange={(e) => updateDraft("location", e.target.value)}
                placeholder="Deine Stadt"
                className="w-full bg-card border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Verbindung</label>
              <select
                value={current.connection_preference || "both"}
                onChange={(e) => updateDraft("connection_preference", e.target.value)}
                className="w-full bg-card border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none mt-1"
              >
                <option value="local">Lokal</option>
                <option value="online">Online</option>
                <option value="both">Beides</option>
              </select>
            </div>
          </div>
        )}

        {/* Bio */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-2">Bio</h3>
          {editing ? (
            <textarea
              value={current.bio || ""}
              onChange={(e) => updateDraft("bio", e.target.value)}
              className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none resize-none"
              rows={3}
              placeholder="Erzähl etwas über dich..."
            />
          ) : (
            <p className="text-sm text-muted-foreground">{current.bio || "Noch keine Bio"}</p>
          )}
        </div>

        {/* Interests */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-2">Interessen</h3>
          <div className="flex flex-wrap gap-2">
            {(current.interests || []).map((item: string, i: number) => (
              <div key={i} className="relative group">
                <TagBadge variant="sage">{item}</TagBadge>
                {editing && (
                  <button
                    onClick={() => removeTag("interests", i)}
                    className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full text-destructive-foreground text-[10px] flex items-center justify-center"
                  >×</button>
                )}
              </div>
            ))}
            {editing && (
              <input
                value={newInterest}
                onChange={(e) => setNewInterest(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTag("interests", newInterest, setNewInterest)}
                placeholder="Hinzufügen..."
                className="bg-muted rounded-full px-3 py-1 text-xs outline-none w-24 text-foreground"
              />
            )}
          </div>
        </div>

        {/* Skills */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-2">Das kann ich beibringen</h3>
          <div className="flex flex-wrap gap-2">
            {(current.skills || []).map((item: string, i: number) => (
              <div key={i} className="relative group">
                <TagBadge variant="primary">{item}</TagBadge>
                {editing && (
                  <button
                    onClick={() => removeTag("skills", i)}
                    className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full text-destructive-foreground text-[10px] flex items-center justify-center"
                  >×</button>
                )}
              </div>
            ))}
            {editing && (
              <input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTag("skills", newSkill, setNewSkill)}
                placeholder="Hinzufügen..."
                className="bg-muted rounded-full px-3 py-1 text-xs outline-none w-24 text-foreground"
              />
            )}
          </div>
        </div>

        {/* Want to learn */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-2">Das möchte ich lernen</h3>
          <div className="flex flex-wrap gap-2">
            {(current.want_to_learn || []).map((item: string, i: number) => (
              <div key={i} className="relative group">
                <TagBadge variant="secondary">{item}</TagBadge>
                {editing && (
                  <button
                    onClick={() => removeTag("want_to_learn", i)}
                    className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full text-destructive-foreground text-[10px] flex items-center justify-center"
                  >×</button>
                )}
              </div>
            ))}
            {editing && (
              <input
                value={newLearn}
                onChange={(e) => setNewLearn(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTag("want_to_learn", newLearn, setNewLearn)}
                placeholder="Hinzufügen..."
                className="bg-muted rounded-full px-3 py-1 text-xs outline-none w-24 text-foreground"
              />
            )}
          </div>
        </div>

        {/* Languages */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-2">Sprachen</h3>
          <div className="flex flex-wrap gap-2">
            {((current as any).languages_spoken || []).map((lang: string, i: number) => (
              <div key={i} className="relative group">
                <TagBadge variant="primary">{lang}</TagBadge>
                {editing && (
                  <button
                    onClick={() => {
                      const existing = ((current as any).languages_spoken || []);
                      updateDraft("languages_spoken", existing.filter((_: string, idx: number) => idx !== i));
                    }}
                    className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full text-destructive-foreground text-[10px] flex items-center justify-center"
                  >×</button>
                )}
              </div>
            ))}
            {editing && (
              <input
                placeholder="Sprache hinzufügen..."
                className="bg-muted rounded-full px-3 py-1 text-xs outline-none w-32 text-foreground"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.target as HTMLInputElement).value.trim()) {
                    const val = (e.target as HTMLInputElement).value.trim();
                    updateDraft("languages_spoken", [...((current as any).languages_spoken || []), val]);
                    (e.target as HTMLInputElement).value = "";
                  }
                }}
              />
            )}
          </div>
          {((current as any).preferred_languages || []).length > 0 && (
            <p className="text-xs text-muted-foreground mt-1">
              Bevorzugt: {((current as any).preferred_languages || []).join(", ")}
            </p>
          )}
        </div>

        {/* Meeting Preference */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-2">Treffen</h3>
          {editing ? (
            <select
              value={(current as any).meeting_preference || "both"}
              onChange={(e) => updateDraft("meeting_preference", e.target.value)}
              className="bg-card border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none"
            >
              <option value="local">Lokal</option>
              <option value="online">Online</option>
              <option value="both">Beides</option>
            </select>
          ) : (
            <TagBadge>{(current as any).meeting_preference || "beides"}</TagBadge>
          )}
        </div>

        {/* Availability */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-2">Verfügbarkeit</h3>
          <div className="flex flex-wrap gap-2">
            {(current.availability || []).map((time: string) => (
              <TagBadge key={time}>{time}</TagBadge>
            ))}
            {editing && (
              <select
                onChange={(e) => {
                  const val = e.target.value;
                  if (val && !(current.availability || []).includes(val)) {
                    updateDraft("availability", [...(current.availability || []), val]);
                  }
                  e.target.value = "";
                }}
                className="bg-muted rounded-full px-3 py-1 text-xs outline-none text-foreground"
                defaultValue=""
              >
                <option value="" disabled>Hinzufügen...</option>
                {["mornings", "afternoons", "evenings", "nights", "weekends"].filter(
                  (t) => !(current.availability || []).includes(t)
                ).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
