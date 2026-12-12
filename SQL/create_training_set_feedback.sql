-- Ocene serij iz Treningov: ↻ »Ni mi všeč«. Generator in ↻ takšno serijo predlagata redkeje (zadnjih 6 mesecev).
CREATE TABLE IF NOT EXISTS public.training_set_feedback (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id  uuid NOT NULL REFERENCES public.trainers(id) ON DELETE CASCADE,
  phase       text NOT NULL CHECK (phase IN ('ogrevalna', 'vaje', 'glavna', 'zakljucek')),
  fingerprint text NOT NULL CHECK (length(fingerprint) BETWEEN 1 AND 2000),
  text        text CHECK (char_length(text) <= 2000),
  set_id      uuid REFERENCES public.training_sets(id) ON DELETE SET NULL,
  kind        text NOT NULL DEFAULT 'ni_vsec' CHECK (kind IN ('ni_vsec')),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS training_set_feedback_trainer_idx ON public.training_set_feedback (trainer_id, created_at);
CREATE INDEX IF NOT EXISTS training_set_feedback_set_idx ON public.training_set_feedback (set_id);

ALTER TABLE public.training_set_feedback ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.training_set_feedback FROM anon;
GRANT SELECT, INSERT, DELETE ON public.training_set_feedback TO authenticated;
DROP POLICY IF EXISTS training_set_feedback_own ON public.training_set_feedback;
CREATE POLICY training_set_feedback_own ON public.training_set_feedback
  FOR ALL TO authenticated
  USING ((SELECT public.is_super_admin()) OR trainer_id = (SELECT public.current_trainer_id()))
  WITH CHECK ((SELECT public.is_super_admin()) OR trainer_id = (SELECT public.current_trainer_id()));
NOTIFY pgrst, 'reload schema';
