-- Lookup data for local development and fresh environments.

insert into public.categories (slug, name, description, sort_order) values
  ('personal-trainer', 'Personal Trainer', 'One-on-one or small group training sessions.', 1),
  ('athletic-coach', 'Athletic Coach', 'Sport-specific performance and conditioning coaching.', 2),
  ('online-coach', 'Online Coach', 'Remote programming, check-ins and accountability.', 3)
on conflict (slug) do nothing;

insert into public.modalities (slug, name, sort_order) values
  ('home', 'At home', 1),
  ('gym', 'Gym', 2),
  ('outdoor', 'Outdoor', 3),
  ('online', 'Online', 4)
on conflict (slug) do nothing;

insert into public.specialties (slug, name, sort_order) values
  ('weight-loss', 'Weight loss', 1),
  ('strength-training', 'Strength training', 2),
  ('muscle-gain', 'Muscle gain', 3),
  ('injury-recovery', 'Injury recovery', 4),
  ('mobility', 'Mobility & flexibility', 5),
  ('hiit', 'HIIT & conditioning', 6),
  ('sports-performance', 'Sports performance', 7),
  ('prenatal-postnatal', 'Prenatal & postnatal', 8),
  ('senior-fitness', 'Senior fitness', 9),
  ('functional', 'Functional training', 10),
  ('crossfit', 'CrossFit', 11),
  ('pilates', 'Pilates', 12),
  ('pilates-reformer', 'Pilates Reformer', 13),
  ('yoga', 'Yoga', 14),
  ('barre', 'Barre', 15),
  ('boxing', 'Boxing & kickboxing', 16),
  ('posture', 'Posture & corrective exercise', 17),
  ('nutrition', 'Nutrition coaching', 18),
  ('body-recomposition', 'Body recomposition', 19),
  ('running', 'Running & endurance', 20),
  ('martial-arts', 'Martial arts', 21),
  ('hypopressive', 'Hypopressive', 22),
  ('triathlon', 'Triathlon', 23),
  ('electrostimulation', 'Electrostimulation', 24)
on conflict (slug) do nothing;

insert into public.equipment (slug, name, sort_order) values
  ('trx', 'TRX / suspension trainer', 1),
  ('dumbbells', 'Dumbbells', 2),
  ('kettlebells', 'Kettlebells', 3),
  ('barbell', 'Barbell & plates', 4),
  ('resistance-bands', 'Resistance bands', 5),
  ('fitball', 'Fitball / Swiss ball', 6),
  ('bosu', 'Bosu', 7),
  ('medicine-ball', 'Medicine ball', 8),
  ('foam-roller', 'Foam roller', 9),
  ('battle-ropes', 'Battle ropes', 10),
  ('jump-rope', 'Jump rope', 11),
  ('pull-up-bar', 'Pull-up bar', 12),
  ('plyo-box', 'Plyo box / step', 13),
  ('agility', 'Agility ladder & cones', 14),
  ('weighted-vest', 'Weighted vest & ankle weights', 15),
  ('sled', 'Push sled', 16),
  ('machines', 'Weight machines', 17),
  ('cardio-machines', 'Cardio machines', 18),
  ('yoga-props', 'Yoga mat, blocks & straps', 19),
  ('reformer', 'Pilates Reformer', 20),
  ('rings', 'Gymnastic rings', 21),
  ('parallettes', 'Parallettes / dip bars', 22),
  ('wall-bars', 'Wall bars', 23),
  ('ab-wheel', 'Ab wheel', 24),
  ('boxing-gear', 'Boxing gloves & bag', 25),
  ('cable-machine', 'Cable / pulley machine', 26)
on conflict (slug) do nothing;

insert into public.session_types (slug, name, sort_order) values
  ('personal', 'Personal (1-on-1)', 1),
  ('semi-personal', 'Semi-personal', 2),
  ('group', 'Group', 3)
on conflict (slug) do nothing;

insert into public.amenities (slug, name, sort_order) values
  ('wi-fi', 'Wi-Fi', 1),
  ('parking', 'Parking', 2),
  ('air-conditioning', 'Air conditioning', 3),
  ('lockers', 'Lockers', 4),
  ('showers', 'Showers', 5),
  ('changing-room', 'Changing room', 6),
  ('equipment-included', 'Equipment included', 7),
  ('water-station', 'Water station', 8),
  ('towels', 'Towels', 9),
  ('pool', 'Pool', 10),
  ('spa', 'Spa', 11),
  ('reception', 'Reception', 12),
  ('bike-parking', 'Bike parking', 13),
  ('card-payment', 'Card payment', 14)
on conflict (slug) do nothing;

insert into public.cities (slug, name, region, country_code, latitude, longitude, is_published) values
  ('madrid', 'Madrid', 'Community of Madrid', 'ES', 40.4168, -3.7038, true),
  ('barcelona', 'Barcelona', 'Catalonia', 'ES', 41.3874, 2.1686, true),
  ('valencia', 'Valencia', 'Valencian Community', 'ES', 39.4699, -0.3763, true),
  ('sevilla', 'Sevilla', 'Andalusia', 'ES', 37.3891, -5.9845, false),
  ('miami', 'Miami', 'Florida', 'US', 25.7617, -80.1918, true),
  ('new-york', 'New York', 'New York', 'US', 40.7128, -74.0060, true),
  ('los-angeles', 'Los Angeles', 'California', 'US', 34.0522, -118.2437, true),
  ('austin', 'Austin', 'Texas', 'US', 30.2672, -97.7431, false),
  ('mexico-city', 'Mexico City', 'CDMX', 'MX', 19.4326, -99.1332, true),
  ('guadalajara', 'Guadalajara', 'Jalisco', 'MX', 20.6597, -103.3496, false),
  ('bogota', 'Bogotá', 'Bogotá D.C.', 'CO', 4.7110, -74.0721, true),
  ('medellin', 'Medellín', 'Antioquia', 'CO', 6.2442, -75.5812, true),
  ('buenos-aires', 'Buenos Aires', 'Buenos Aires', 'AR', -34.6037, -58.3816, true),
  ('santiago', 'Santiago', 'Santiago Metropolitan', 'CL', -33.4489, -70.6693, false),
  ('lima', 'Lima', 'Lima', 'PE', -12.0464, -77.0428, false),
  ('london', 'London', 'England', 'GB', 51.5074, -0.1278, true)
on conflict (slug) do nothing;
