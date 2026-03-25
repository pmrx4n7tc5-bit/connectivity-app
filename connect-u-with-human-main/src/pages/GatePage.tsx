import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock, ShieldCheck } from "lucide-react";

interface GatePageProps {
  onUnlock: () => void;
}

const GatePage = ({ onUnlock }: GatePageProps) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === "SCHULE2026") {
      sessionStorage.setItem("app_unlocked", "true");
      onUnlock();
    } else {
      setError(true);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-8 text-center">
        <div className="flex justify-center">
          <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <ShieldCheck className="h-8 w-8 text-primary" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Geschützter Zugang
          </h1>
          <p className="text-sm text-muted-foreground">
            Der Zugang zu dieser App ist eingeschränkt. Bitte gib das Projektpasswort ein, um fortzufahren.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="password"
              placeholder="Passwort eingeben"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(false);
              }}
              className="pl-10"
              autoFocus
            />
          </div>

          {error && (
            <p className="text-sm text-destructive font-medium">
              Falsches Passwort – Zugang verweigert.
            </p>
          )}

          <Button type="submit" className="w-full">
            Zugang freischalten
          </Button>
        </form>
      </div>
    </div>
  );
};

export default GatePage;
