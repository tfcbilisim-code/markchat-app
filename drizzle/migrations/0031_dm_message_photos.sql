ALTER TABLE public.messages ADD COLUMN image_path text;
ALTER TABLE public.messages ADD CONSTRAINT messages_image_path_check
  CHECK (image_path IS NULL OR (image_path LIKE sender_id::text || '/%' AND char_length(image_path) <= 200));