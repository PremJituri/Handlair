CREATE TABLE public.enquiry_email_daily_counts (
  day date PRIMARY KEY,
  sent integer NOT NULL DEFAULT 0
);
ALTER TABLE public.enquiry_email_daily_counts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.enquiry_email_daily_counts FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.claim_enquiry_email_slot() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  today date := (now() AT TIME ZONE 'Asia/Kolkata')::date;
  n integer;
BEGIN
  DELETE FROM public.enquiry_email_daily_counts WHERE day < today - 30;
  INSERT INTO public.enquiry_email_daily_counts AS c (day, sent) VALUES (today, 1)
  ON CONFLICT (day) DO UPDATE SET sent = c.sent + 1 WHERE c.sent < 100
  RETURNING c.sent INTO n;
  RETURN n IS NOT NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_enquiry_email_slot() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_enquiry_email_slot() TO service_role;