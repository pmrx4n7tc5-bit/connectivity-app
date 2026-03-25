import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

interface ConversationPreview {
  type: "dm";
  otherUser: Tables<"profiles">;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

interface GroupChatPreview {
  type: "event";
  eventId: string;
  eventTitle: string;
  lastMessage: string;
  lastMessageTime: string;
}

type ChatItem = ConversationPreview | GroupChatPreview;

const ChatListPage = () => {
  const navigate = useNavigate();
  const [chatItems, setChatItems] = useState<ChatItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      const dmPromise = (async (): Promise<ChatItem[]> => {
        const { data: msgs } = await supabase
          .from("messages")
          .select("*")
          .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
          .order("created_at", { ascending: false });

        if (!msgs || msgs.length === 0) return [];

        const convMap = new Map<string, Tables<"messages">>();
        for (const msg of msgs) {
          const otherId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
          if (!convMap.has(otherId)) convMap.set(otherId, msg);
        }

        const otherIds = Array.from(convMap.keys());
        const { data: profiles } = await supabase
          .from("profiles")
          .select("*")
          .in("user_id", otherIds);

        if (!profiles) return [];
        const profileMap = new Map(profiles.map((p) => [p.user_id, p]));

        const unreadCounts = new Map<string, number>();
        for (const msg of msgs) {
          if (msg.receiver_id === user.id && !msg.is_read) {
            unreadCounts.set(msg.sender_id, (unreadCounts.get(msg.sender_id) || 0) + 1);
          }
        }

        const items: ChatItem[] = [];
        for (const [otherId, lastMsg] of convMap) {
          const prof = profileMap.get(otherId);
          if (!prof) continue;
          items.push({
            type: "dm",
            otherUser: prof,
            lastMessage: lastMsg.message_text,
            lastMessageTime: lastMsg.created_at,
            unreadCount: unreadCounts.get(otherId) || 0,
          });
        }
        return items;
      })();

      const eventPromise = (async (): Promise<ChatItem[]> => {
        const { data: participations } = await supabase
          .from("event_participants")
          .select("event_id")
          .eq("user_id", user.id)
          .eq("status", "attending");

        if (!participations || participations.length === 0) return [];

        const eventIds = participations.map((p) => p.event_id);

        const { data: events } = await supabase
          .from("events")
          .select("id, title")
          .in("id", eventIds);

        if (!events) return [];
        const eventMap = new Map(events.map((e) => [e.id, e.title]));

        const items: ChatItem[] = [];
        for (const eid of eventIds) {
          const { data: lastMsgs } = await supabase
            .from("event_messages")
            .select("message_text, created_at")
            .eq("event_id", eid)
            .order("created_at", { ascending: false })
            .limit(1);

          const lastMsg = lastMsgs?.[0];
          items.push({
            type: "event",
            eventId: eid,
            eventTitle: eventMap.get(eid) || "Event",
            lastMessage: lastMsg?.message_text || "Noch keine Nachrichten",
            lastMessageTime: lastMsg?.created_at || new Date(0).toISOString(),
          });
        }
        return items;
      })();

      const [dmItems, eventItems] = await Promise.all([dmPromise, eventPromise]);
      const all = [...dmItems, ...eventItems].sort(
        (a, b) => new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime()
      );
      setChatItems(all);
      setLoading(false);
    };

    fetchAll();

    const channel = supabase
      .channel("chat-list")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => fetchAll())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "event_messages" }, () => fetchAll())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
    if (diffDays === 0) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (diffDays === 1) return "Gestern";
    return d.toLocaleDateString("de-DE");
  };

  return (
    <div className="min-h-screen pb-20">
      <div className="px-6 pt-12">
        <h1 className="text-xl font-bold text-foreground">Nachrichten</h1>
        <p className="text-sm text-muted-foreground mt-1">Deine Unterhaltungen</p>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : chatItems.length === 0 ? (
          <div className="text-center py-12 px-6">
            <p className="text-muted-foreground text-sm">Noch keine Nachrichten. Fang an, dich zu vernetzen!</p>
          </div>
        ) : (
          chatItems.map((item) => {
            if (item.type === "dm") {
              const avatar = item.otherUser.avatar || item.otherUser.username.slice(0, 2).toUpperCase();
              return (
                <button
                  key={`dm-${item.otherUser.user_id}`}
                  onClick={() => navigate(`/chat/db-${item.otherUser.user_id}`)}
                  className="w-full flex items-center gap-3 px-6 py-4 hover:bg-muted/50 transition-colors text-left"
                >
                  <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center text-primary-foreground font-bold text-sm shrink-0">
                    {avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-sm text-foreground">{item.otherUser.username}</h3>
                      <div className="flex items-center gap-2">
                        {item.unreadCount > 0 && (
                          <span className="bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                            {item.unreadCount > 99 ? "99+" : item.unreadCount}
                          </span>
                        )}
                        <span className="text-[11px] text-muted-foreground">{formatTime(item.lastMessageTime)}</span>
                      </div>
                    </div>
                    <p className={`text-sm truncate mt-0.5 ${item.unreadCount > 0 ? "text-foreground font-medium" : "text-muted-foreground"}`}>{item.lastMessage}</p>
                  </div>
                </button>
              );
            }

            return (
              <button
                key={`event-${item.eventId}`}
                onClick={() => navigate(`/event-chat/${item.eventId}`)}
                className="w-full flex items-center gap-3 px-6 py-4 hover:bg-muted/50 transition-colors text-left"
              >
                <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center text-accent-foreground shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-foreground">{item.eventTitle}</h3>
                    <span className="text-[11px] text-muted-foreground">{formatTime(item.lastMessageTime)}</span>
                  </div>
                  <p className="text-sm truncate mt-0.5 text-muted-foreground">{item.lastMessage}</p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ChatListPage;
