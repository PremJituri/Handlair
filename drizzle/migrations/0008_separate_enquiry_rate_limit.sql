CREATE TABLE public.enquiry_rate_limits (
  key text PRIMARY KEY,
  attempts integer NOT NULL DEFAULT 0,
  window_start timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.enquiry_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.enquiry_rate_limits FROM PUBLIC, anon, authenticated;
CREATE INDEX enquiry_rate_limits_window_start_idx ON public.enquiry_rate_limits (window_start);

CREATE FUNCTION public.check_enquiry_limit(limit_key text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF limit_key IS NULL OR limit_key !~ '^[a-f0-9]{64}$' THEN
    RETURN false;
  END IF;
  DELETE FROM public.enquiry_rate_limits WHERE window_start < now() - interval '15 minutes' AND key <> limit_key;
  INSERT INTO public.enquiry_rate_limits(key, attempts) VALUES (limit_key, 1)
  ON CONFLICT(key) DO UPDATE SET
    attempts = CASE WHEN enquiry_rate_limits.window_start < now() - interval '15 minutes' THEN 1 ELSE enquiry_rate_limits.attempts + 1 END,
    window_start = CASE WHEN enquiry_rate_limits.window_start < now() - interval '15 minutes' THEN now() ELSE enquiry_rate_limits.window_start END
  RETURNING attempts INTO n;
  RETURN n <= 10;
END;
$$;
REVOKE ALL ON FUNCTION public.check_enquiry_limit(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_enquiry_limit(text) TO service_role;