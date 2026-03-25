import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface DbEvent {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  location: string;
  address: string;
  category: string;
  date: string;
  time: string;
  image_url: string | null;
  status: string;
  is_online: boolean;
  created_by: string;
  created_at: string;
}

export interface DbParticipant {
  id: string;
  event_id: string;
  user_id: string;
  status: string;
}

export function useEvents() {
  const [events, setEvents] = useState<DbEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEvents = useCallback(async () => {
    const { data } = await supabase
      .from("events")
      .select("*")
      .eq("status", "approved")
      .order("date", { ascending: true });
    setEvents((data as DbEvent[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  return { events, loading, refetch: fetchEvents };
}

export function useAllEvents() {
  const [events, setEvents] = useState<DbEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEvents = useCallback(async () => {
    const { data } = await supabase
      .from("events")
      .select("*")
      .order("created_at", { ascending: false });
    setEvents((data as DbEvent[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  return { events, loading, refetch: fetchEvents };
}

export function useEventParticipants(eventId?: string) {
  const [participants, setParticipants] = useState<DbParticipant[]>([]);

  const fetch = useCallback(async () => {
    if (!eventId) return;
    const { data } = await supabase
      .from("event_participants")
      .select("*")
      .eq("event_id", eventId);
    setParticipants((data as DbParticipant[]) || []);
  }, [eventId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { participants, refetch: fetch };
}

export function useMyParticipations() {
  const [participations, setParticipations] = useState<DbParticipant[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    const { data } = await supabase
      .from("event_participants")
      .select("*")
      .eq("user_id", user.id);
    setParticipations((data as DbParticipant[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return { participations, loading, refetch: fetch };
}
