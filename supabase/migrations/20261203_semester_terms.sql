-- Semester dates, so the timetable stops producing classes outside them.
--
-- A weekly timetable says which weekdays a subject meets but not which weeks,
-- so once a semester ended every following week still filled with classes.
-- Each term holds its first and last day of classes and any breaks inside it.
--
-- They live on the profile rather than in a table of their own: a person has a
-- handful, they are always read and written together, and riding on the
-- profile row means they sync through the path that already exists. The client
-- validates their shape on the way in and again on the way out.

alter table public.profiles
  add column if not exists terms jsonb not null default '[]'::jsonb;

-- jsonb_array_length raises on anything but an array, so the type is checked
-- first inside a CASE, which, unlike AND, guarantees the order.
alter table public.profiles
  drop constraint if exists profiles_terms_shape,
  add constraint profiles_terms_shape check (
    case
      when jsonb_typeof(terms) = 'array'
        then jsonb_array_length(terms) <= 40 and pg_column_size(terms) <= 65536
      else false
    end
  );
