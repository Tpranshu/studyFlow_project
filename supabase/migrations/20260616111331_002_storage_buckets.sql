-- Create storage buckets for file uploads
INSERT INTO storage.buckets (id, name, public, avif_autodetection) VALUES
  ('notes', 'notes', true, false),
  ('avatars', 'avatars', true, false);

-- Create storage policies for notes bucket
CREATE POLICY "notes_select_own" ON storage.objects FOR SELECT
  TO authenticated USING (bucket_id = 'notes' AND auth.uid()::text = (string_to_array(name, '/'))[1]);

CREATE POLICY "notes_insert_own" ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'notes' AND auth.uid()::text = (string_to_array(name, '/'))[1]);

CREATE POLICY "notes_delete_own" ON storage.objects FOR DELETE
  TO authenticated USING (bucket_id = 'notes' AND auth.uid()::text = (string_to_array(name, '/'))[1]);

-- Create storage policies for avatars bucket  
CREATE POLICY "avatars_select" ON storage.objects FOR SELECT
  TO authenticated USING (bucket_id = 'avatars');

CREATE POLICY "avatars_insert_own" ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (string_to_array(name, '/'))[1]);

CREATE POLICY "avatars_update_own" ON storage.objects FOR UPDATE
  TO authenticated USING (bucket_id = 'avatars' AND auth.uid()::text = (string_to_array(name, '/'))[1]);

CREATE POLICY "avatars_delete_own" ON storage.objects FOR DELETE
  TO authenticated USING (bucket_id = 'avatars' AND auth.uid()::text = (string_to_array(name, '/'))[1]);