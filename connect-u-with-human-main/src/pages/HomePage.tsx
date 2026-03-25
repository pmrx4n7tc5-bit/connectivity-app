import { useState, useEffect } from "react";
import { Search, Sparkles, Users, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { MatchResult } from "@/data/mockData";
import UserCard from "@/components/UserCard";
import TagBadge from "@/components/TagBadge";

const quickSearches = [
  "Ich möchte backen lernen",
  "Ich suche eine Lerngruppe",
  "Motivationsgruppe starten",
  "Fotografie lernen",
  "Fitness-Buddy finden",
];

const HomePage = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [suggestedPeople, setSuggestedPeople] = useState<MatchResult[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);

  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setLoadingSuggestions(false); return; }

        const { data, error } = await supabase.functions.invoke("person-match", {
          body: { currentUserId: user.id },
        });

        if (!error && data?.results) {
          setSuggestedPeople(data.results);
        }
      } catch (e) {
        console.error("Failed to load suggestions:", e);
      } finally {
        setLoadingSuggestions(false);
      }
    };
    fetchSuggestions();
  }, []);

  const handleSearch = () => {
    if (query.trim()) {
      navigate(`/discover?q=${encodeURIComponent(query)}`);
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <div className="gradient-primary px-6 pt-12 pb-10 rounded-b-[2rem]">
        <h1 className="text-2xl font-bold text-primary-foreground">
          Connectivity
        </h1>
        <p className="text-primary-foreground/80 text-sm mt-1">
          Finde Leute. Lerne zusammen. Wachse zusammen.
        </p>

        {/* Search Bar */}
        <div className="mt-6 relative">
          <input
            type="text"
            placeholder="Was möchtest du lernen oder machen?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-full bg-card text-foreground rounded-2xl pl-12 pr-4 py-4 text-sm placeholder:text-muted-foreground shadow-soft outline-none focus:ring-2 focus:ring-primary/30"
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          {query && (
            <button
              onClick={handleSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 gradient-primary rounded-xl p-2"
            >
              <ArrowRight className="w-4 h-4 text-primary-foreground" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Searches */}
      <div className="px-6 mt-6">
        <h2 className="text-sm font-semibold text-foreground mb-3">Probier mal</h2>
        <div className="flex flex-wrap gap-2">
          {quickSearches.map((q) => (
            <button
              key={q}
              onClick={() => navigate(`/discover?q=${encodeURIComponent(q)}`)}
              className="bg-card border border-border rounded-full px-4 py-2 text-xs text-foreground hover:border-primary transition-colors shadow-card"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Suggested People */}
      <div className="px-6 mt-8">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Leute, die zu dir passen</h2>
        </div>

        {loadingSuggestions && (
          <div className="text-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Passende Leute werden gesucht…</p>
          </div>
        )}

        {!loadingSuggestions && suggestedPeople.length === 0 && (
          <div className="bg-card rounded-2xl p-5 shadow-card border border-border text-center">
            <p className="text-sm text-muted-foreground">
              Vervollständige dein Profil, um Vorschläge zu erhalten!
            </p>
            <Button
              size="sm"
              className="mt-3 rounded-xl"
              onClick={() => navigate("/profile")}
            >
              Profil bearbeiten
            </Button>
          </div>
        )}

        <div className="space-y-4">
          {suggestedPeople.slice(0, 5).map((result) => (
            <UserCard key={result.user.id} matchResult={result} />
          ))}
        </div>
      </div>

      {/* Features */}
      <div className="px-6 mt-8 space-y-4">
        <h2 className="text-sm font-semibold text-foreground">So funktioniert's</h2>

        <div className="bg-card rounded-2xl p-5 shadow-card border border-border animate-fade-in">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center mb-3">
            <Sparkles className="w-5 h-5 text-primary-foreground" />
          </div>
          <h3 className="font-semibold text-foreground">Beschreibe dein Ziel</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Schreib in eigenen Worten, was du lernen, beibringen oder erreichen möchtest.
          </p>
        </div>

        <div className="bg-card rounded-2xl p-5 shadow-card border border-border animate-fade-in" style={{ animationDelay: "0.1s" }}>
          <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center mb-3">
            <Search className="w-5 h-5 text-secondary-foreground" />
          </div>
          <h3 className="font-semibold text-foreground">Smarte Matches</h3>
          <p className="text-sm text-muted-foreground mt-1">
            KI versteht, was du suchst, und findet Leute mit passenden Skills, Interessen und Verfügbarkeit.
          </p>
        </div>

        <div className="bg-card rounded-2xl p-5 shadow-card border border-border animate-fade-in" style={{ animationDelay: "0.2s" }}>
          <div className="w-10 h-10 rounded-xl bg-sage/30 flex items-center justify-center mb-3">
            <Users className="w-5 h-5 text-sage-foreground" />
          </div>
          <h3 className="font-semibold text-foreground">Vernetzen & wachsen</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Schreib Nachrichten, triff dich und lerne gemeinsam oder arbeite an Zielen zusammen.
          </p>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
