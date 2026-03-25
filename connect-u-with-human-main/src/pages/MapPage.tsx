import { useState, useMemo, lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { Calendar, Clock, MapPin, Users, Filter, X, Globe, ChevronDown, ChevronUp, MessageCircle, Plus, Shield, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import {
  mockMeetingSpots,
  MeetingSpot,
  EventCategory,
  categoryColors,
  categoryLabels,
  spotTypeLabels,
} from "@/data/mapData";
import MapErrorBoundary from "@/components/MapErrorBoundary";
import { useEvents, useMyParticipations, type DbEvent } from "@/hooks/useEvents";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const MapView = lazy(() => import("@/components/MapView"));

const allCategories: EventCategory[] = ["food", "sports", "learning", "social", "business", "wellness", "arts", "tech"];

const toMapEvent = (ev: DbEvent) => ({
  id: ev.id,
  name: ev.title,
  category: ev.category as EventCategory,
  lat: ev.lat,
  lng: ev.lng,
  location: ev.location,
  address: ev.address,
  date: ev.date,
  time: ev.time,
  description: ev.description,
  estimatedParticipants: 0,
  interestedCount: 0,
  attendingCount: 0,
  isOnline: ev.is_online,
});

const MapPage = () => {
  const navigate = useNavigate();
  const { events: dbEvents, loading: eventsLoading } = useEvents();
  const { participations, refetch: refetchParticipations } = useMyParticipations();
  const { isAdmin } = useUserRole();

  const [selectedEvent, setSelectedEvent] = useState<ReturnType<typeof toMapEvent> | null>(null);
  const [selectedDbEvent, setSelectedDbEvent] = useState<DbEvent | null>(null);
  const [selectedSpot, setSelectedSpot] = useState<MeetingSpot | null>(null);
  const [activeCategories, setActiveCategories] = useState<Set<EventCategory>>(new Set(allCategories));
  const [showOnline, setShowOnline] = useState(true);
  const [showPhysical, setShowPhysical] = useState(true);
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showInterestedOnly, setShowInterestedOnly] = useState(false);

  const interestedEventIds = useMemo(
    () => new Set(participations.filter((p) => p.status === "interested").map((p) => p.event_id)),
    [participations]
  );
  const attendingEventIds = useMemo(
    () => new Set(participations.filter((p) => p.status === "attending").map((p) => p.event_id)),
    [participations]
  );

  const toggleCategory = (cat: EventCategory) => {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const mapEvents = useMemo(() => dbEvents.map(toMapEvent), [dbEvents]);

  const filteredEvents = useMemo(() => {
    return mapEvents.filter((ev) => {
      if (!activeCategories.has(ev.category)) return false;
      if (ev.isOnline && !showOnline) return false;
      if (!ev.isOnline && !showPhysical) return false;
      if (dateFilter) {
        const evDate = new Date(ev.date);
        if (evDate.toDateString() !== dateFilter.toDateString()) return false;
      }
      if (showInterestedOnly && !interestedEventIds.has(ev.id)) return false;
      return true;
    });
  }, [mapEvents, activeCategories, showOnline, showPhysical, dateFilter, showInterestedOnly, interestedEventIds]);

  const handleParticipation = async (eventId: string, status: "attending" | "interested") => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const existing = participations.find((p) => p.event_id === eventId);

    if (existing && existing.status === status) {
      await supabase.from("event_participants").delete().eq("id", existing.id);
    } else if (existing) {
      await supabase.from("event_participants").update({ status }).eq("id", existing.id);
    } else {
      await supabase.from("event_participants").insert({ event_id: eventId, user_id: user.id, status });
    }
    await refetchParticipations();
    toast.success(status === "attending" ? "Event beigetreten!" : "Als interessiert markiert");
  };

  const detailPanel = selectedEvent || selectedSpot;

  return (
    <div className="min-h-screen pb-20 flex flex-col">
      {/* Header */}
      <div className="px-4 pt-10 pb-3 bg-card border-b border-border z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Karte</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Events & Treffpunkte entdecken</p>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => navigate("/admin")}>
                <Shield className="w-3.5 h-3.5" /> Admin
              </Button>
            )}
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => navigate("/create-event")}>
              <Plus className="w-3.5 h-3.5" /> Event
            </Button>
            <Button
              variant={filtersOpen ? "default" : "outline"}
              size="sm"
              onClick={() => setFiltersOpen(!filtersOpen)}
              className="gap-1.5"
            >
              <Filter className="w-3.5 h-3.5" />
              {filtersOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </Button>
          </div>
        </div>

        {/* Filters panel */}
        {filtersOpen && (
          <div className="mt-3 space-y-3 animate-fade-in">
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1.5">Kategorien</p>
              <div className="flex flex-wrap gap-1.5">
                {allCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => toggleCategory(cat)}
                    className={cn(
                      "px-2.5 py-1 rounded-full text-[11px] font-medium transition-all border",
                      activeCategories.has(cat)
                        ? "text-primary-foreground border-transparent"
                        : "bg-card text-muted-foreground border-border"
                    )}
                    style={activeCategories.has(cat) ? { background: categoryColors[cat] } : {}}
                  >
                    {categoryLabels[cat]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setShowPhysical(!showPhysical)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border",
                  showPhysical
                    ? "gradient-primary text-primary-foreground border-transparent"
                    : "bg-card text-muted-foreground border-border"
                )}
              >
                <MapPin className="w-3 h-3" /> Vor Ort
              </button>
              <button
                onClick={() => setShowOnline(!showOnline)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border",
                  showOnline
                    ? "gradient-primary text-primary-foreground border-transparent"
                    : "bg-card text-muted-foreground border-border"
                )}
              >
                <Globe className="w-3 h-3" /> Online
              </button>
              <button
                onClick={() => setShowInterestedOnly(!showInterestedOnly)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border",
                  showInterestedOnly
                    ? "gradient-primary text-primary-foreground border-transparent"
                    : "bg-card text-muted-foreground border-border"
                )}
              >
                <Star className="w-3 h-3" /> Meine Favoriten
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8">
                    <Calendar className="w-3 h-3" />
                    {dateFilter ? format(dateFilter, "d. MMM yyyy", { locale: de }) : "Beliebiges Datum"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarPicker
                    mode="single"
                    selected={dateFilter}
                    onSelect={setDateFilter}
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
              {dateFilter && (
                <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => setDateFilter(undefined)}>
                  <X className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Map */}
      <div className="flex-1 relative" style={{ minHeight: "calc(100vh - 200px)" }}>
        <MapErrorBoundary>
          <Suspense
            fallback={
              <div className="absolute inset-0 flex items-center justify-center bg-muted">
                <div className="flex flex-col items-center gap-2">
                  <MapPin className="w-6 h-6 animate-pulse text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Karte wird geladen…</p>
                </div>
              </div>
            }
          >
            <MapView
              events={filteredEvents}
              spots={mockMeetingSpots}
              onSelectEvent={(ev) => {
                setSelectedEvent(ev);
                setSelectedDbEvent(dbEvents.find((d) => d.id === ev.id) || null);
                setSelectedSpot(null);
              }}
              onSelectSpot={(spot) => { setSelectedSpot(spot); setSelectedEvent(null); setSelectedDbEvent(null); }}
            />
          </Suspense>
        </MapErrorBoundary>

        {/* Detail panel */}
        {detailPanel && (
          <div className="absolute bottom-0 left-0 right-0 z-[1000] bg-card border-t border-border rounded-t-2xl shadow-soft max-h-[55%] overflow-y-auto animate-slide-up">
            <div className="p-4">
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1 pr-2">
                  {selectedEvent && (
                    <>
                      <Badge
                        className="text-[10px] text-primary-foreground mb-1.5"
                        style={{ background: categoryColors[selectedEvent.category] }}
                      >
                        {categoryLabels[selectedEvent.category]}
                      </Badge>
                      {selectedEvent.isOnline && (
                        <Badge variant="outline" className="text-[10px] ml-1.5">
                          <Globe className="w-2.5 h-2.5 mr-0.5" /> Online
                        </Badge>
                      )}
                    </>
                  )}
                  {selectedSpot && (
                    <Badge variant="secondary" className="text-[10px] mb-1.5">
                      {spotTypeLabels[selectedSpot.type]}
                    </Badge>
                  )}
                  <h3 className="text-base font-bold text-foreground">
                    {selectedEvent?.name || selectedSpot?.name}
                  </h3>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={() => { setSelectedEvent(null); setSelectedSpot(null); setSelectedDbEvent(null); }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {selectedEvent && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">{selectedEvent.description}</p>
                  <div className="flex flex-col gap-1.5 text-xs text-foreground">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                      {selectedEvent.address}, {selectedEvent.location}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                      {format(new Date(selectedEvent.date), "EEEE, d. MMMM yyyy", { locale: de })}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                      {selectedEvent.time}
                    </span>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      variant={attendingEventIds.has(selectedEvent.id) ? "default" : "outline"}
                      className="flex-1 text-xs h-9"
                      onClick={() => handleParticipation(selectedEvent.id, "attending")}
                    >
                      {attendingEventIds.has(selectedEvent.id) ? "✓ Teilnehmen" : "Beitreten"}
                    </Button>
                    <Button
                      size="sm"
                      variant={interestedEventIds.has(selectedEvent.id) ? "secondary" : "outline"}
                      className="flex-1 text-xs h-9"
                      onClick={() => handleParticipation(selectedEvent.id, "interested")}
                    >
                      {interestedEventIds.has(selectedEvent.id) ? "★ Interessiert" : "☆ Interessiert"}
                    </Button>
                  </div>
                  {attendingEventIds.has(selectedEvent.id) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-xs gap-1.5 text-muted-foreground"
                      onClick={() => navigate(`/event-chat/${selectedEvent.id}`)}
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Gruppenchat öffnen
                    </Button>
                  )}
                </div>
              )}

              {selectedSpot && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">{selectedSpot.description}</p>
                  <div className="flex flex-col gap-1.5 text-xs text-foreground">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                      {selectedSpot.address}, {selectedSpot.location}
                    </span>
                  </div>
                  {selectedSpot.upcomingActivity && (
                    <div className="bg-muted rounded-xl p-3">
                      <p className="text-xs font-semibold text-foreground mb-1">Nächste Aktivität</p>
                      <p className="text-xs text-foreground">{selectedSpot.upcomingActivity.label}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {selectedSpot.upcomingActivity.day}, {selectedSpot.upcomingActivity.time} · {selectedSpot.upcomingActivity.peopleCount} Leute dabei
                      </p>
                    </div>
                  )}
                  {!selectedSpot.upcomingActivity && (
                    <div className="bg-muted rounded-xl p-3">
                      <p className="text-xs text-muted-foreground">Keine geplanten Aktivitäten. Sei der Erste!</p>
                    </div>
                  )}
                  <Button size="sm" className="w-full text-xs h-9">
                    Aktivität planen
                  </Button>
                </div>
              )}

              <div className="mt-3 pt-3 border-t border-border">
                <p className="text-[10px] text-muted-foreground text-center">
                  🔒 Es werden nur öffentliche Events und Orte angezeigt. Keine privaten Standorte.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MapPage;
