import { Home, Search, Map, MessageCircle, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";

const navItems = [
  { icon: Home, label: "Start", path: "/" },
  { icon: Search, label: "Entdecken", path: "/discover" },
  { icon: Map, label: "Karte", path: "/map" },
  { icon: MessageCircle, label: "Chats", path: "/chat" },
  { icon: User, label: "Profil", path: "/profile" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const unreadCount = useUnreadMessages();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border shadow-soft">
      <div className="flex items-center justify-around max-w-lg mx-auto h-16">
        {navItems.map(({ icon: Icon, label, path }) => {
          const active = location.pathname === path;
          const showBadge = path === "/chat" && unreadCount > 0;
          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all relative ${
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${active ? "stroke-[2.5]" : ""}`} />
                {showBadge && (
                  <span className="absolute -top-1.5 -right-2.5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
