import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Check, X, Trash2, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAllEvents, type DbEvent } from "@/hooks/useEvents";
import { useUserRole } from "@/hooks/useUserRole";
import { categoryLabels } from "@/data/mapData";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  approved: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  rejected: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

const AdminPanelPage = () => {
  const navigate = useNavigate();
  const { isAdmin, loading: roleLoading } = useUserRole();
  const { events, loading, refetch } = useAllEvents();
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const handleAction = async (event: DbEvent, action: "approved" | "rejected" | "delete") => {
    setActionLoading(event.id);
    if (action === "delete") {
      const { error } = await supabase.from("events").delete().eq("id", event.id);
      if (error) toast.error(error.message);
      else toast.success("Event gelöscht");
    } else {
      const { error } = await supabase.from("events").update({ status: action }).eq("id", event.id);
      if (error) toast.error(error.message);
      else toast.success(action === "approved" ? "Event genehmigt" : "Event abgelehnt");
    }
    await refetch();
    setActionLoading(null);
  };

  if (roleLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Wird geladen...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4 px-6">
        <Shield className="w-12 h-12 text-muted-foreground" />
        <h2 className="text-lg font-semibold text-foreground">Zugang verweigert</h2>
        <p className="text-sm text-muted-foreground text-center">Du brauchst Admin-Rechte, um diese Seite aufzurufen.</p>
        <Button variant="outline" onClick={() => navigate("/map")}>Zurück zur Karte</Button>
      </div>
    );
  }

  const pendingEvents = events.filter((e) => e.status === "pending");
  const otherEvents = events.filter((e) => e.status !== "pending");

  return (
    <div className="min-h-screen pb-24 bg-background">
      <div className="px-4 pt-10 pb-4 bg-card border-b border-border">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/map")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">Admin-Bereich</h1>
            <p className="text-xs text-muted-foreground">{pendingEvents.length} zur Prüfung</p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4 max-w-lg mx-auto">
        {pendingEvents.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Ausstehende Events</h2>
            {pendingEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} onAction={handleAction} actionLoading={actionLoading} />
            ))}
          </div>
        )}

        {pendingEvents.length === 0 && (
          <div className="text-center py-8">
            <Check className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Keine ausstehenden Events</p>
          </div>
        )}

        {otherEvents.length > 0 && (
          <div className="space-y-3 mt-6">
            <h2 className="text-sm font-semibold text-foreground">Alle Events</h2>
            {otherEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} onAction={handleAction} actionLoading={actionLoading} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const EventCard = ({
  event,
  onAction,
  actionLoading,
}: {
  event: DbEvent;
  onAction: (ev: DbEvent, action: "approved" | "rejected" | "delete") => void;
  actionLoading: string | null;
}) => {
  const busy = actionLoading === event.id;
  const catLabel = (categoryLabels as Record<string, string>)[event.category] || event.category;

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{event.title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{catLabel} · {event.location} · {event.date}</p>
        </div>
        <Badge className={statusColors[event.status] || ""}>{event.status}</Badge>
      </div>
      <p className="text-xs text-muted-foreground line-clamp-2">{event.description}</p>
      <div className="flex gap-2">
        {event.status === "pending" && (
          <>
            <Button size="sm" className="flex-1 gap-1 text-xs" disabled={busy} onClick={() => onAction(event, "approved")}>
              <Check className="w-3 h-3" /> Genehmigen
            </Button>
            <Button size="sm" variant="outline" className="flex-1 gap-1 text-xs" disabled={busy} onClick={() => onAction(event, "rejected")}>
              <X className="w-3 h-3" /> Ablehnen
            </Button>
          </>
        )}
        <Button size="sm" variant="destructive" className="gap-1 text-xs" disabled={busy} onClick={() => onAction(event, "delete")}>
          <Trash2 className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
};

export default AdminPanelPage;
