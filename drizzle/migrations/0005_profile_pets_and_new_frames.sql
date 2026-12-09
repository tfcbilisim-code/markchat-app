ALTER TABLE public.profiles ADD COLUMN profile_pet smallint CHECK (profile_pet BETWEEN 1 AND 25);
CREATE OR REPLACE FUNCTION public.frame_price(_frame integer)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$
 SELECT (ARRAY[50,50,100,100,150,150,200,250,300,350,400,500,600,800,1000,1000,1000,1000,1000,1000])[_frame]
$$;