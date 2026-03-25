import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/useProfile";
import { toast } from "@/hooks/use-toast";
import {
  Sparkles,
  Edit3,
  Send,
  Loader2,
  CheckCircle2,
  Bot,
  User,
} from "lucide-react";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

interface OnboardingPageProps {
  onComplete: () => void;
}

const OnboardingPage = ({ onComplete }: OnboardingPageProps) => {
  const { profile } = useProfile();
  const [mode, setMode] = useState<"choose" | "ai" | "manual">("choose");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [complete, setComplete] = useState(false);
  const [progress, setProgress] = useState(0);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Manual mode state
  const [manualData, setManualData] = useState({
    username: profile?.username || "",
    age: profile?.age?.toString() || "",
    location: profile?.location || "",
    bio: profile?.bio || "",
    interests: (profile?.interests || []).join(", "),
    skills: (profile?.skills || []).join(", "),
    want_to_learn: (profile?.want_to_learn || []).join(", "),
    connection_preference: profile?.connection_preference || "both",
    languages_spoken: ((profile as any)?.languages_spoken || []).join(", "),
    preferred_languages: ((profile as any)?.preferred_languages || []).join(", "),
    meeting_preference: (profile as any)?.meeting_preference || "both",
    availability: (profile?.availability || []) as string[],
  });
  const [savingManual, setSavingManual] = useState(false);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const startAiOnboarding = async () => {
    setMode("ai");
    const initial: ChatMsg = {
      role: "assistant",
      content:
        "Hey! 👋 Ich helfe dir, dein Profil zu erstellen, damit wir dir die besten Matches vorschlagen können. Das dauert ungefähr eine Minute.\n\nLass uns starten! Wie möchtest du auf der Plattform genannt werden, wie alt bist du und wo wohnst du?",
    };
    setMessages([initial]);
    setProgress(5);
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg: ChatMsg = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase.functions.invoke("ai-onboarding", {
        body: { messages: newMessages, userId: user.id },
      });

      if (error) throw error;
      if (data?.error) {
        toast({
          title: "Fehler",
          description: data.error,
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      const assistantMsg: ChatMsg = {
        role: "assistant",
        content: data.message || "...",
      };
      setMessages([...newMessages, assistantMsg]);

      // Update progress based on tool calls
      const calls = data.toolCalls || [];
      let newProgress = progress;
      if (calls.includes("update_basic_info")) newProgress = Math.max(newProgress, 20);
      if (calls.includes("update_interests")) newProgress = Math.max(newProgress, 35);
      if (calls.includes("update_skills")) newProgress = Math.max(newProgress, 50);
      if (calls.includes("update_learning_goals")) newProgress = Math.max(newProgress, 60);
      if (calls.includes("update_languages")) newProgress = Math.max(newProgress, 70);
      if (calls.includes("update_availability_preferences")) newProgress = Math.max(newProgress, 78);
      if (calls.includes("update_personality")) newProgress = Math.max(newProgress, 90);
      if (calls.includes("finalize_profile")) newProgress = 100;
      setProgress(newProgress);

      if (data.isComplete) {
        setComplete(true);
        setTimeout(() => onComplete(), 2500);
      }
    } catch (e: any) {
      console.error("Onboarding error:", e);
      toast({
        title: "Fehler",
        description: "Etwas ist schiefgelaufen. Bitte versuche es erneut.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveManualProfile = async () => {
    setSavingManual(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const interests = manualData.interests
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 20);
      const skills = manualData.skills
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 20);
      const want_to_learn = manualData.want_to_learn
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 20);

      const languages_spoken = manualData.languages_spoken
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);
      const preferred_languages = manualData.preferred_languages
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);

      const { error } = await supabase
        .from("profiles")
        .update({
          username: manualData.username.trim().slice(0, 50) || profile?.username,
          age: manualData.age ? Math.max(13, Math.min(120, parseInt(manualData.age))) : null,
          location: manualData.location.trim().slice(0, 100) || null,
          bio: manualData.bio.trim().slice(0, 500) || null,
          interests,
          skills,
          want_to_learn,
          connection_preference: manualData.connection_preference,
          languages_spoken,
          preferred_languages,
          meeting_preference: manualData.meeting_preference,
          availability: manualData.availability,
          profile_completed: true,
          updated_at: new Date().toISOString(),
        } as any)
        .eq("user_id", user.id);

      if (error) throw error;
      toast({ title: "Profil erstellt! 🎉" });
      onComplete();
    } catch (e: any) {
      toast({
        title: "Fehler",
        description: e.message || "Speichern fehlgeschlagen",
        variant: "destructive",
      });
    } finally {
      setSavingManual(false);
    }
  };

  // Mode chooser
  if (mode === "choose") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="w-full max-w-sm space-y-8 text-center">
          <div className="space-y-3">
            <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              Willkommen bei Connectivity!
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Ich helfe dir dabei, dein Profil zu erstellen, damit wir dir
              bessere Matches vorschlagen können.
            </p>
          </div>

          <div className="space-y-3">
            <Button
              onClick={startAiOnboarding}
              className="w-full h-14 rounded-2xl text-base gap-3 gradient-primary border-0"
            >
              <Sparkles className="w-5 h-5" />
              Profil mit KI erstellen
            </Button>
            <Button
              variant="outline"
              onClick={() => setMode("manual")}
              className="w-full h-14 rounded-2xl text-base gap-3"
            >
              <Edit3 className="w-5 h-5" />
              Profil manuell erstellen
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Das KI-Onboarding dauert ca. 1 Minute und erstellt automatisch ein
            vollständiges Profil für dich.
          </p>
        </div>
      </div>
    );
  }

  // Manual mode
  if (mode === "manual") {
    return (
      <div className="min-h-screen pb-8 bg-background">
        <div className="gradient-primary px-6 pt-12 pb-8 rounded-b-[2rem]">
          <h1 className="text-xl font-bold text-primary-foreground">
            Profil erstellen
          </h1>
          <p className="text-primary-foreground/80 text-sm mt-1">
            Fülle dein Profil aus, damit wir passende Matches finden können.
          </p>
        </div>

        <div className="px-6 mt-6 space-y-5 max-w-lg mx-auto">
          <div>
            <label className="text-sm font-medium text-foreground">
              Anzeigename *
            </label>
            <input
              value={manualData.username}
              onChange={(e) =>
                setManualData({ ...manualData, username: e.target.value })
              }
              maxLength={50}
              className="w-full mt-1 bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Dein Name"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-foreground">
                Alter
              </label>
              <input
                type="number"
                value={manualData.age}
                onChange={(e) =>
                  setManualData({ ...manualData, age: e.target.value })
                }
                min={13}
                max={120}
                className="w-full mt-1 bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="25"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">
                Stadt
              </label>
              <input
                value={manualData.location}
                onChange={(e) =>
                  setManualData({ ...manualData, location: e.target.value })
                }
                maxLength={100}
                className="w-full mt-1 bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Berlin"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">
              Über mich
            </label>
            <textarea
              value={manualData.bio}
              onChange={(e) =>
                setManualData({ ...manualData, bio: e.target.value })
              }
              maxLength={500}
              rows={3}
              className="w-full mt-1 bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none resize-none focus:ring-2 focus:ring-primary/30"
              placeholder="Erzähl etwas über dich..."
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">
              Interessen{" "}
              <span className="text-muted-foreground font-normal">
                (kommagetrennt)
              </span>
            </label>
            <input
              value={manualData.interests}
              onChange={(e) =>
                setManualData({ ...manualData, interests: e.target.value })
              }
              className="w-full mt-1 bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Fotografie, Fitness, Reisen"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">
              Skills, die ich beibringen kann{" "}
              <span className="text-muted-foreground font-normal">
                (kommagetrennt)
              </span>
            </label>
            <input
              value={manualData.skills}
              onChange={(e) =>
                setManualData({ ...manualData, skills: e.target.value })
              }
              className="w-full mt-1 bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Fotografie, Video Editing"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">
              Was ich lernen möchte{" "}
              <span className="text-muted-foreground font-normal">
                (kommagetrennt)
              </span>
            </label>
            <input
              value={manualData.want_to_learn}
              onChange={(e) =>
                setManualData({
                  ...manualData,
                  want_to_learn: e.target.value,
                })
              }
              className="w-full mt-1 bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Kochen, Gitarre"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">
              Sprachen, die du sprichst{" "}
              <span className="text-muted-foreground font-normal">(kommagetrennt)</span>
            </label>
            <input
              value={manualData.languages_spoken}
              onChange={(e) => setManualData({ ...manualData, languages_spoken: e.target.value })}
              className="w-full mt-1 bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Deutsch, Englisch, Spanisch"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">
              Bevorzugte Sprachen{" "}
              <span className="text-muted-foreground font-normal">(kommagetrennt)</span>
            </label>
            <input
              value={manualData.preferred_languages}
              onChange={(e) => setManualData({ ...manualData, preferred_languages: e.target.value })}
              className="w-full mt-1 bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Deutsch, Englisch"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Verfügbarkeit</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {["mornings", "afternoons", "evenings", "nights", "weekends"].map((t) => {
                const selected = manualData.availability.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() =>
                      setManualData({
                        ...manualData,
                        availability: selected
                          ? manualData.availability.filter((a) => a !== t)
                          : [...manualData.availability, t],
                      })
                    }
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      selected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card border-border text-foreground hover:border-primary/50"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">
              Treffpräferenz
            </label>
            <select
              value={manualData.meeting_preference}
              onChange={(e) => setManualData({ ...manualData, meeting_preference: e.target.value })}
              className="w-full mt-1 bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="local">Lokal</option>
              <option value="online">Online</option>
              <option value="both">Beides</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">
              Verbindungstyp
            </label>
            <select
              value={manualData.connection_preference}
              onChange={(e) =>
                setManualData({
                  ...manualData,
                  connection_preference: e.target.value,
                })
              }
              className="w-full mt-1 bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="local">Lokal</option>
              <option value="online">Online</option>
              <option value="both">Beides</option>
            </select>
          </div>

          <Button
            onClick={saveManualProfile}
            disabled={savingManual || !manualData.username.trim()}
            className="w-full h-12 rounded-2xl text-base gradient-primary border-0"
          >
            {savingManual ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              "Profil speichern"
            )}
          </Button>

          <button
            onClick={() => setMode("choose")}
            className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Zurück
          </button>
        </div>
      </div>
    );
  }

  // AI chat mode
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="gradient-primary px-6 pt-12 pb-5 rounded-b-[2rem] shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-primary-foreground">
              KI-Onboarding
            </h1>
            <p className="text-primary-foreground/70 text-xs mt-0.5">
              Profil erstellen
            </p>
          </div>
          <button
            onClick={() => setMode("choose")}
            className="text-primary-foreground/70 text-xs hover:text-primary-foreground"
          >
            Abbrechen
          </button>
        </div>
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-primary-foreground/70 mb-1.5">
            <span>Fortschritt</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress
            value={progress}
            className="h-2 bg-primary-foreground/20 [&>div]:bg-primary-foreground"
          />
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-2.5 ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {msg.role === "assistant" && (
              <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-4 h-4 text-primary-foreground" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "gradient-primary text-primary-foreground rounded-br-md"
                  : "bg-card border border-border text-foreground rounded-bl-md"
              }`}
            >
              {msg.content}
            </div>
            {msg.role === "user" && (
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-4 h-4 text-muted-foreground" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-2.5 justify-start">
            <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-primary-foreground" />
            </div>
            <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" />
                <div
                  className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce"
                  style={{ animationDelay: "0.1s" }}
                />
                <div
                  className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce"
                  style={{ animationDelay: "0.2s" }}
                />
              </div>
            </div>
          </div>
        )}

        {complete && (
          <div className="flex flex-col items-center py-6 gap-3 animate-fade-in">
            <CheckCircle2 className="w-12 h-12 text-primary" />
            <p className="text-foreground font-semibold">
              Profil erstellt! 🎉
            </p>
            <p className="text-sm text-muted-foreground">
              Du wirst gleich weitergeleitet…
            </p>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      {!complete && (
        <div className="shrink-0 border-t border-border bg-card px-4 py-3">
          <div className="flex gap-2 max-w-lg mx-auto">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
              placeholder="Deine Antwort…"
              disabled={loading}
              maxLength={500}
              className="flex-1 bg-background border border-border rounded-2xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground"
            />
            <button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="gradient-primary rounded-2xl p-3 disabled:opacity-50 transition-opacity"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 text-primary-foreground animate-spin" />
              ) : (
                <Send className="w-5 h-5 text-primary-foreground" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OnboardingPage;
