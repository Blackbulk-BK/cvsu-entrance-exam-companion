-- Migration 006: Private Direct Chat strictly for Chen and Yoni (messages, images, videos, files)

CREATE TABLE IF NOT EXISTS public.direct_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_username TEXT NOT NULL CHECK (sender_username IN ('Chen', 'Yoni')),
  body TEXT NOT NULL DEFAULT '',
  attachment_path TEXT,
  attachment_name TEXT,
  attachment_mime TEXT,
  attachment_size INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_direct_messages_created ON public.direct_messages(created_at ASC);

ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only Chen and Yoni read direct messages" ON public.direct_messages
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.username IN ('Chen', 'Yoni')
    )
  );

CREATE POLICY "Only Chen and Yoni insert own direct messages" ON public.direct_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid() AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.username IN ('Chen', 'Yoni')
    )
  );

CREATE POLICY "Only sender can delete own direct message" ON public.direct_messages
  FOR DELETE TO authenticated
  USING (sender_id = auth.uid());

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'direct-chat-media',
  'direct-chat-media',
  FALSE,
  52428800,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'audio/mpeg',
    'audio/wav',
    'audio/webm',
    'application/pdf',
    'text/plain',
    'text/markdown'
  ]
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Only Chen and Yoni access direct chat media" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'direct-chat-media' AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.username IN ('Chen', 'Yoni')
    )
  )
  WITH CHECK (
    bucket_id = 'direct-chat-media' AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.username IN ('Chen', 'Yoni')
    )
  );
