ALTER TABLE public.konfirmasi_kehadiran
ADD COLUMN IF NOT EXISTS tampilkan_publik boolean NOT NULL DEFAULT false;

CREATE OR REPLACE VIEW public.konfirmasi_publik
WITH (security_barrier = true) AS
SELECT nama, kehadiran, pesan
FROM public.konfirmasi_kehadiran
WHERE tampilkan_publik IS TRUE;

GRANT SELECT ON public.konfirmasi_publik TO anon;

NOTIFY pgrst, 'reload schema';
