-- Predlogi serij s spleta (ogrevalna, vaje, glavna, zaključek): enkrat na teden jih dopolni opravilo.
-- Trener jih pregleda v Treningi → Knjižnica in doda v knjižnico; dokler niso dodani, jih generator ne uporablja.
CREATE TABLE IF NOT EXISTS public.training_set_suggestions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id   uuid NOT NULL REFERENCES public.trainers(id) ON DELETE CASCADE,
  phase        text NOT NULL CHECK (phase IN ('ogrevalna', 'vaje', 'glavna', 'zakljucek')),
  levels       text[] NOT NULL CHECK (cardinality(levels) > 0 AND levels <@ ARRAY['A', 'B', 'C']),
  text         text NOT NULL CHECK (length(trim(text)) > 0),
  main_type    text CHECK (main_type IN ('sprint')),
  why          text,
  source_title text,
  source_url   text CHECK (source_url LIKE 'https://%'),
  status       text NOT NULL DEFAULT 'predlog' CHECK (status IN ('predlog', 'potrjen', 'zavrnjen')),
  set_id       uuid REFERENCES public.training_sets(id) ON DELETE SET NULL,
  decided_at   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (trainer_id, phase, text)
);
CREATE INDEX IF NOT EXISTS training_set_suggestions_status_idx ON public.training_set_suggestions (trainer_id, status);

ALTER TABLE public.training_set_suggestions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.training_set_suggestions FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_set_suggestions TO authenticated;
DROP POLICY IF EXISTS training_set_suggestions_own ON public.training_set_suggestions;
CREATE POLICY training_set_suggestions_own ON public.training_set_suggestions
  FOR ALL TO authenticated
  USING (public.is_super_admin() OR trainer_id = public.current_trainer_id())
  WITH CHECK (public.is_super_admin() OR trainer_id = public.current_trainer_id());
