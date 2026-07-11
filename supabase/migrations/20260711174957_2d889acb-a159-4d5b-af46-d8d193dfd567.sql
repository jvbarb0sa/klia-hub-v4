DROP POLICY IF EXISTS "Users upload own ticket attachments" ON storage.objects;

CREATE POLICY "Users upload own ticket attachments"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'ticket-attachments'
  AND (auth.uid())::text = (storage.foldername(name))[1]
  AND (
    has_role(auth.uid(), 'internal'::app_role)
    OR (storage.foldername(name))[2] IN (SELECT accessible_project_ids(auth.uid()))
  )
);