import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const useUnreadMessages = () => {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let userId: string | null = null;

    const fetchCount = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      userId = user.id;

      const { count } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("receiver_id", user.id)
        .eq("is_read", false);

      setUnreadCount(count ?? 0);
    };

    fetchCount();

    const channel = supabase
      .channel("unread-notifications")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const msg = payload.new as { receiver_id: string; is_read: boolean };
          if (msg.receiver_id === userId && !msg.is_read) {
            setUnreadCount((prev) => prev + 1);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        (payload) => {
          const oldMsg = payload.old as { is_read: boolean; receiver_id: string };
          const newMsg = payload.new as { is_read: boolean; receiver_id: string };
          if (newMsg.receiver_id === userId && !oldMsg.is_read && newMsg.is_read) {
            setUnreadCount((prev) => Math.max(0, prev - 1));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return unreadCount;
};

export const markConversationAsRead = async (currentUserId: string, otherUserId: string) => {
  await supabase
    .from("messages")
    .update({ is_read: true })
    .eq("receiver_id", currentUserId)
    .eq("sender_id", otherUserId)
    .eq("is_read", false);
};
