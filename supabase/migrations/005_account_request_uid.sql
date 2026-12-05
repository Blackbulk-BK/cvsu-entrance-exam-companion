ALTER TABLE public.account_requests
  ADD COLUMN IF NOT EXISTS auth_user_id UUID;
