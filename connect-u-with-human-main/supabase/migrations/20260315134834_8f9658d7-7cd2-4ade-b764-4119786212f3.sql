
-- 1. Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- 2. Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 3. Security definer function to check roles (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- 4. RLS policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
ON public.user_roles FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- 5. Create events table
CREATE TABLE public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'social',
  date TEXT NOT NULL,
  time TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  is_online BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- Everyone can see approved events
CREATE POLICY "Anyone can view approved events"
ON public.events FOR SELECT TO authenticated
USING (status = 'approved');

-- Creators can see their own events (any status)
CREATE POLICY "Creators can view own events"
ON public.events FOR SELECT TO authenticated
USING (auth.uid() = created_by);

-- Admins can see all events
CREATE POLICY "Admins can view all events"
ON public.events FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Authenticated users can create events
CREATE POLICY "Users can create events"
ON public.events FOR INSERT TO authenticated
WITH CHECK (auth.uid() = created_by);

-- Admins can update events (approve/reject)
CREATE POLICY "Admins can update events"
ON public.events FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Creators can update their own pending events
CREATE POLICY "Creators can update own pending events"
ON public.events FOR UPDATE TO authenticated
USING (auth.uid() = created_by AND status = 'pending');

-- Admins can delete events
CREATE POLICY "Admins can delete events"
ON public.events FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- 6. Create event_participants table
CREATE TABLE public.event_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status TEXT NOT NULL DEFAULT 'interested',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);

ALTER TABLE public.event_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view event participants"
ON public.event_participants FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Users can join events"
ON public.event_participants FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own participation"
ON public.event_participants FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can leave events"
ON public.event_participants FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- 7. Create event_messages table
CREATE TABLE public.event_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  message_text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.event_messages ENABLE ROW LEVEL SECURITY;

-- Only event attendees can read event messages
CREATE POLICY "Attendees can view event messages"
ON public.event_messages FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.event_participants
    WHERE event_participants.event_id = event_messages.event_id
    AND event_participants.user_id = auth.uid()
    AND event_participants.status = 'attending'
  )
);

-- Only attendees can send messages
CREATE POLICY "Attendees can send event messages"
ON public.event_messages FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1 FROM public.event_participants
    WHERE event_participants.event_id = event_messages.event_id
    AND event_participants.user_id = auth.uid()
    AND event_participants.status = 'attending'
  )
);

-- Enable realtime for event_messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_messages;
