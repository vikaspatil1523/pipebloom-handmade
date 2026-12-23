-- Run AFTER you have created your user in Authentication > Users.
-- Replace the email below with yours, then Run. It should report 1 row.
insert into public.admin_users (user_id, email)
select id, email from auth.users where lower(email) = lower('YOUR-EMAIL@example.com')
on conflict (user_id) do nothing
returning email;
