ALTER TABLE public.revenues
  ADD CONSTRAINT revenues_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
