import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, MapPin, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { categoryLabels } from "@/data/mapData";
import AddressAutocomplete, { type SelectedLocation } from "@/components/AddressAutocomplete";

const categories = Object.entries(categoryLabels);

const CreateEventPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<SelectedLocation | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "social",
    date: "",
    time: "",
    image_url: "",
    is_online: false,
  });

  const update = (field: string, value: string | boolean) =>
    setForm((p) => ({ ...p, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location) {
      toast.error("Bitte wähle eine gültige Adresse aus den Vorschlägen.");
      return;
    }
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { toast.error("Du musst eingeloggt sein"); setLoading(false); return; }

    const { error } = await supabase.from("events").insert({
      title: form.title.trim(),
      description: form.description.trim(),
      lat: location.lat,
      lng: location.lng,
      location: location.address.split(",").slice(-3, -1).join(",").trim() || location.address,
      address: location.address,
      category: form.category,
      date: form.date,
      time: form.time.trim(),
      image_url: form.image_url.trim() || null,
      is_online: form.is_online,
      created_by: user.id,
      status: "pending",
    });

    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Event eingereicht! Ein Admin wird es in Kürze prüfen.");
      navigate("/map");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen pb-24 bg-background">
      <div className="px-4 pt-10 pb-4 bg-card border-b border-border">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/map")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">Event erstellen</h1>
            <p className="text-xs text-muted-foreground">Neues Event zur Prüfung einreichen</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-4 max-w-lg mx-auto">
        <Input placeholder="Event-Titel" required value={form.title} onChange={(e) => update("title", e.target.value)} maxLength={100} />
        <Textarea placeholder="Beschreibung" required value={form.description} onChange={(e) => update("description", e.target.value)} maxLength={500} rows={3} />

        <Select value={form.category} onValueChange={(v) => update("category", v)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {categories.map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">Veranstaltungsort</label>
          <AddressAutocomplete value={location} onChange={setLocation} />
        </div>

        <Input type="date" required value={form.date} onChange={(e) => update("date", e.target.value)} />
        <Input placeholder="Uhrzeit (z. B. 18:00–20:00)" required value={form.time} onChange={(e) => update("time", e.target.value)} maxLength={50} />

        <Input placeholder="Bild-URL (optional)" value={form.image_url} onChange={(e) => update("image_url", e.target.value)} />

        <div className="flex items-center gap-3">
          <Switch checked={form.is_online} onCheckedChange={(v) => update("is_online", v)} />
          <span className="text-sm text-foreground">Online-Event</span>
        </div>

        <div className="bg-muted rounded-xl p-3">
          <p className="text-xs text-muted-foreground">
            <MapPin className="w-3 h-3 inline mr-1" />
            Dein Event wird von einem Admin geprüft, bevor es auf der Karte erscheint.
          </p>
        </div>

        <Button type="submit" className="w-full gap-2" disabled={loading || !location}>
          <Send className="w-4 h-4" />
          {loading ? "Wird eingereicht..." : "Event einreichen"}
        </Button>
      </form>
    </div>
  );
};

export default CreateEventPage;
