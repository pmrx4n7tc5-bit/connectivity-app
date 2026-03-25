import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, ArrowRight, MapPin, Globe, LayoutGrid, Loader2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { MatchResult } from "@/data/mockData";
import UserCard from "@/components/UserCard";
import { toast } from "@/hooks/use-toast";

type FilterType = "all" | "local" | "online";

interface SemanticMatchResult extends MatchResult {
  activityScore: number;
  personScore: number;
}

const DiscoverPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [results, setResults] = useState<SemanticMatchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [semanticInfo, setSemanticInfo] = useState<{ primaryActivity: string; relatedConcepts: string[] } | null>(null);

  const doSearch = async (q: string, filter: FilterType) => {
    if (!q.trim()) return;
    setLoading(true);
    setSearched(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase.functions.invoke("semantic-match", {
        body: { query: q, currentUserId: user?.id || null, filterType: filter },
      });

      if (error) throw error;
      if (data?.error) {
        toast({ title: "Suchfehler", description: data.error, variant: "destructive" });
        setResults([]);
        return;
      }

      setResults(data.results || []);
      setSemanticInfo(data.semanticData || null);
    } catch (e: any) {
      console.error("Search error:", e);
      toast({ title: "Suche fehlgeschlagen", description: e.message || "Bitte versuche es erneut.", variant: "destructive" });
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      doSearch(initialQuery, activeFilter);
    }
  }, []);

  const handleSearch = () => {
    if (query.trim()) {
      doSearch(query, activeFilter);
      setSearchParams({ q: query });
    }
  };

  const handleFilterChange = (filter: FilterType) => {
    setActiveFilter(filter);
    if (query.trim() && searched) {
      doSearch(query, filter);
    }
  };

  const filters: { key: FilterType; label: string; icon: React.ReactNode }[] = [
    { key: "all", label: "Alle", icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { key: "local", label: "Lokal", icon: <MapPin className="w-3.5 h-3.5" /> },
    { key: "online", label: "Online", icon: <Globe className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="min-h-screen pb-20">
      <div className="px-6 pt-12">
        <h1 className="text-xl font-bold text-foreground">Leute entdecken</h1>
        <p className="text-sm text-muted-foreground mt-1">Finde deinen nächsten Lernpartner oder eine Gruppe</p>

        <div className="mt-5 relative">
          <input
            type="text"
            placeholder="z. B. Gitarre lernen, Kochen, ..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-full bg-card border border-border text-foreground rounded-2xl pl-12 pr-14 py-4 text-sm placeholder:text-muted-foreground shadow-card outline-none focus:ring-2 focus:ring-primary/30"
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <button
            onClick={handleSearch}
            disabled={loading}
            className="absolute right-3 top-1/2 -translate-y-1/2 gradient-primary rounded-xl p-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 text-primary-foreground animate-spin" />
            ) : (
              <ArrowRight className="w-4 h-4 text-primary-foreground" />
            )}
          </button>
        </div>

        <div className="flex gap-2 mt-4">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => handleFilterChange(f.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition-all ${
                activeFilter === f.key
                  ? "gradient-primary text-primary-foreground shadow-soft"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.icon} {f.label}
            </button>
          ))}
        </div>

        {/* Semantic info pill */}
        {semanticInfo && !loading && results.length > 0 && (
          <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground bg-muted/50 rounded-xl p-3 border border-border">
            <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0 text-primary" />
            <span>
              Suche nach <strong className="text-foreground">{semanticInfo.primaryActivity}</strong>
              {semanticInfo.relatedConcepts.length > 0 && (
                <> und verwandt: {semanticInfo.relatedConcepts.slice(0, 5).join(", ")}</>
              )}
            </span>
          </div>
        )}
      </div>

      <div className="px-6 mt-6 space-y-4">
        {loading && (
          <div className="text-center py-12">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Semantische Matches werden gesucht…</p>
          </div>
        )}
        {searched && !loading && results.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-sm">Keine Matches gefunden. Versuch eine andere Suche!</p>
          </div>
        )}
        {!loading &&
          results.map((result) => (
            <UserCard key={result.user.id} matchResult={result} showDualScore />
          ))}
      </div>
    </div>
  );
};

export default DiscoverPage;
