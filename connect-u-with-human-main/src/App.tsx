import { useState, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";
import BottomNav from "@/components/BottomNav";
import GatePage from "./pages/GatePage";
import AuthPage from "./pages/AuthPage";
import OnboardingPage from "./pages/OnboardingPage";
import HomePage from "./pages/HomePage";
import DiscoverPage from "./pages/DiscoverPage";
import MapPage from "./pages/MapPage";
import CreateEventPage from "./pages/CreateEventPage";
import AdminPanelPage from "./pages/AdminPanelPage";
import EventChatPage from "./pages/EventChatPage";
import ChatListPage from "./pages/ChatListPage";
import ChatPage from "./pages/ChatPage";
import ProfilePage from "./pages/ProfilePage";
import UserProfilePage from "./pages/UserProfilePage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AppContent = () => {
  const location = useLocation();
  const hideBottomNav = /^\/chat\/[^/]+$/.test(location.pathname) || /^\/event-chat\/[^/]+$/.test(location.pathname);

  return (
    <div className="max-w-lg mx-auto min-h-screen relative">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/create-event" element={<CreateEventPage />} />
        <Route path="/admin" element={<AdminPanelPage />} />
        <Route path="/event-chat/:eventId" element={<EventChatPage />} />
        <Route path="/chat" element={<ChatListPage />} />
        <Route path="/chat/:userId" element={<ChatPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/user/:userId" element={<UserProfilePage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {!hideBottomNav && <BottomNav />}
    </div>
  );
};

const App = () => {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem("app_unlocked") === "true"
  );
  const [session, setSession] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileCompleted, setProfileCompleted] = useState<boolean | null>(null);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setAuthLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Check profile_completed status when session exists
  useEffect(() => {
    if (!session?.user?.id) {
      setProfileCompleted(null);
      return;
    }

    const checkProfile = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("profile_completed")
        .eq("user_id", session.user.id)
        .single();

      if (!error && data) {
        setProfileCompleted(data.profile_completed ?? false);
      } else {
        // Profile might not exist yet (just registered), wait a moment
        setTimeout(async () => {
          const { data: retry } = await supabase
            .from("profiles")
            .select("profile_completed")
            .eq("user_id", session.user.id)
            .single();
          setProfileCompleted(retry?.profile_completed ?? false);
        }, 1500);
      }
    };

    checkProfile();
  }, [session?.user?.id]);

  if (!unlocked) {
    return <GatePage onUnlock={() => setUnlocked(true)} />;
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!session) {
    return <AuthPage onAuth={() => {}} />;
  }

  // Show onboarding if profile not completed
  if (profileCompleted === false) {
    return (
      <OnboardingPage
        onComplete={() => setProfileCompleted(true)}
      />
    );
  }

  // Still loading profile status
  if (profileCompleted === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
