import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ChatMessage {
  id: string;
  event_id: string;
  user_id: string;
  message_text: string;
  created_at: string;
  username?: string;
}

const EventChatPage = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [eventTitle, setEventTitle] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isAttending, setIsAttending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Du musst eingeloggt sein.");
        navigate("/auth");
        return;
      }
      setCurrentUserId(user.id);

      if (!eventId) return;

      const { data: ev } = await supabase
        .from("events")
        .select("title")
        .eq("id", eventId)
        .single();
      if (ev) setEventTitle((ev as any).title);

      const { data: participation } = await supabase
        .from("event_participants")
        .select("status")
        .eq("event_id", eventId)
        .eq("user_id", user.id)
        .single();

      if (participation?.status === "attending") {
        setIsAttending(true);
      } else {
        setIsAttending(false);
        toast.error("Du musst dem Event beitreten, um den Chat zu nutzen.");
      }
      setLoading(false);
    };
    init();
  }, [eventId, navigate]);

  useEffect(() => {
    if (!eventId || !isAttending) return;

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from("event_messages")
        .select("*")
        .eq("event_id", eventId)
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Failed to load messages:", error);
        toast.error("Nachrichten konnten nicht geladen werden.");
        return;
      }

      const userIds = [...new Set((data || []).map((m: any) => m.user_id))];
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, username")
          .in("user_id", userIds);

        const usernameMap = new Map((profiles || []).map((p) => [p.user_id, p.username]));

        setMessages(
          (data || []).map((m: any) => ({
            ...m,
            username: usernameMap.get(m.user_id) || "Unbekannt",
          }))
        );
      } else {
        setMessages([]);
      }
    };

    fetchMessages();

    const channel = supabase
      .channel(`event-chat-${eventId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "event_messages",
          filter: `event_id=eq.${eventId}`,
        },
        async (payload) => {
          const msg = payload.new as any;
          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            return prev;
          });

          const { data: profile } = await supabase
            .from("profiles")
            .select("username")
            .eq("user_id", msg.user_id)
            .single();

          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            return [...prev, { ...msg, username: profile?.username || "Unbekannt" }];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId, isAttending]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!newMessage.trim() || !currentUserId || !eventId || sending) return;
    setSending(true);

    const { error } = await supabase.from("event_messages").insert({
      event_id: eventId,
      user_id: currentUserId,
      message_text: newMessage.trim(),
    });

    if (error) {
      console.error("Send message error:", error);
      toast.error("Nachricht konnte nicht gesendet werden.");
    } else {
      setNewMessage("");
    }
    setSending(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAttending) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <div className="px-4 pt-10 pb-3 bg-card border-b border-border">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/chat")}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-base font-bold text-foreground">Event-Chat</h1>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-sm text-muted-foreground text-center">
            Du musst dem Event beitreten, um den Gruppenchat zu nutzen.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="px-4 pt-10 pb-3 bg-card border-b border-border">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/chat")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-base font-bold text-foreground">{eventTitle || "Event-Chat"}</h1>
            <p className="text-xs text-muted-foreground">Gruppenchat</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">Noch keine Nachrichten. Schreib einfach mal :)</p>
        )}
        {messages.map((msg) => {
          const isOwn = msg.user_id === currentUserId;
          return (
            <div key={msg.id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] rounded-2xl px-3 py-2 ${isOwn ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                {!isOwn && <p className="text-[10px] font-semibold mb-0.5 opacity-70">{msg.username}</p>}
                <p className="text-sm">{msg.message_text}</p>
                <p className={`text-[10px] mt-1 ${isOwn ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="p-4 bg-card border-t border-border">
        <div className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Nachricht schreiben..."
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            maxLength={500}
          />
          <Button size="icon" onClick={handleSend} disabled={sending || !newMessage.trim()}>
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EventChatPage;
