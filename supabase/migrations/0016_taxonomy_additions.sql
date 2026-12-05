-- 0016: more taxonomy terms (data-only, also in seed.sql for fresh
-- environments — no schema changes).

insert into public.specialties (slug, name, sort_order) values
  ('martial-arts', 'Martial arts', 21),
  ('hypopressive', 'Hypopressive', 22),
  ('triathlon', 'Triathlon', 23),
  ('electrostimulation', 'Electrostimulation', 24)
on conflict (slug) do nothing;

insert into public.equipment (slug, name, sort_order) values
  ('rings', 'Gymnastic rings', 21),
  ('parallettes', 'Parallettes / dip bars', 22),
  ('wall-bars', 'Wall bars', 23),
  ('ab-wheel', 'Ab wheel', 24),
  ('boxing-gear', 'Boxing gloves & bag', 25),
  ('cable-machine', 'Cable / pulley machine', 26)
on conflict (slug) do nothing;

insert into public.amenities (slug, name, sort_order) values
  ('towels', 'Towels', 9),
  ('pool', 'Pool', 10),
  ('spa', 'Spa', 11),
  ('reception', 'Reception', 12),
  ('bike-parking', 'Bike parking', 13),
  ('card-payment', 'Card payment', 14)
on conflict (slug) do nothing;
