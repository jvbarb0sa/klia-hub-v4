DROP POLICY IF EXISTS "Users insert own reactions" ON public.message_reactions;
CREATE POLICY "Users insert own reactions" ON public.message_reactions
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.messages m
    WHERE m.id = message_reactions.message_id
      AND public.is_conversation_member(auth.uid(), m.conversation_id)
  )
);

DROP POLICY IF EXISTS "Users insert own reads" ON public.message_reads;
CREATE POLICY "Users insert own reads" ON public.message_reads
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.messages m
    WHERE m.id = message_reads.message_id
      AND public.is_conversation_member(auth.uid(), m.conversation_id)
  )
);