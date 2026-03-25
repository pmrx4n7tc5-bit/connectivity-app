
ALTER TABLE public.messages ADD COLUMN is_read boolean NOT NULL DEFAULT false;

-- Allow receivers to update their own messages (to mark as read)
CREATE POLICY "Receivers can mark messages as read"
ON public.messages
FOR UPDATE
TO authenticated
USING (auth.uid() = receiver_id)
WITH CHECK (auth.uid() = receiver_id);
