import { MapPin, Globe } from "lucide-react";
import { MatchResult } from "@/data/mockData";
import TagBadge from "./TagBadge";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface UserCardProps {
  matchResult: MatchResult & { activityScore?: number; personScore?: number };
  showDualScore?: boolean;
}

const UserCard = ({ matchResult, showDualScore = false }: UserCardProps) => {
  const { user, matchScore, matchReasons } = matchResult;
  const activityScore = (matchResult as any).activityScore;
  const personScore = (matchResult as any).personScore;
  const navigate = useNavigate();

  return (
    <div className="bg-card rounded-2xl p-5 shadow-card animate-fade-in border border-border">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center text-primary-foreground font-bold text-sm shrink-0">
          {user.avatar}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground truncate">{user.name}</h3>
            <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
              {matchScore}% Match
            </span>
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" /> {user.location}
            </span>
            <span className="flex items-center gap-1">
              <Globe className="w-3 h-3" /> {user.connectionType}
            </span>
          </div>

          {showDualScore && activityScore != null && personScore != null && (
            <div className="flex gap-3 mt-2">
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                <span className="text-[10px] text-muted-foreground">Aktivität {activityScore}%</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-secondary" />
                <span className="text-[10px] text-muted-foreground">Kompatibilität {personScore}%</span>
              </div>
            </div>
          )}

          <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{user.bio}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mt-3">
        {user.skills.slice(0, 3).map((skill) => (
          <TagBadge key={skill} variant="primary">{skill}</TagBadge>
        ))}
        {user.interests.slice(0, 2).map((interest) => (
          <TagBadge key={interest} variant="sage">{interest}</TagBadge>
        ))}
      </div>

      {matchReasons.length > 0 && (
        <div className="mt-3 flex items-start gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg p-2.5">
          <span className="shrink-0">✨</span>
          <span>{matchReasons.slice(0, 2).join(" · ")}</span>
        </div>
      )}

      <div className="flex gap-2 mt-4">
        <Button
          size="sm"
          className="flex-1 rounded-xl"
          onClick={() => navigate(`/chat/${user.id}`)}
        >
          Verbinden
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl"
          onClick={() => navigate(`/user/${user.id}`)}
        >
          Profil ansehen
        </Button>
      </div>
    </div>
  );
};

export default UserCard;
