CREATE OR REPLACE FUNCTION public.frame_price(_frame integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
 SELECT (ARRAY[50,50,100,100,150,150,200,250,300,350,400,500,600,800,1000,1000,1000,1000,1000,1000,300,300,300,0,0,0,0,0])[_frame]
$function$;