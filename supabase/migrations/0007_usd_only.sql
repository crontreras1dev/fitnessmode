-- USD is now the only supported currency. Convert any existing profiles that
-- used another currency so they keep passing validation on their next edit.

update public.profiles set currency = 'USD' where currency <> 'USD';
