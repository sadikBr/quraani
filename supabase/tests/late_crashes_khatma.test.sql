-- TESTS ONLY — do not run this in Supabase's SQL Editor (see run.sh).
\set ON_ERROR_STOP 1
\set QUIET 1

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'owner@k.com'), ('00000000-0000-0000-0000-0000000000d2', 'member@k.com'),
  ('00000000-0000-0000-0000-0000000000d3', 'other@k.com'), ('00000000-0000-0000-0000-0000000000d4', 'outsider@k.com');
select (extract(epoch from now() - interval '7 days') * 1000)::bigint as in_time, (extract(epoch from now()) * 1000)::bigint as now_ms,
  current_date - 9 as closed \gset

-- Late entries -------------------------------------------------------------------------------------
set role authenticated;
set request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d1"}';
select public.push_halaqa('halaqa-khatma', '{"base": 0, "data": {"name": "حلقة"}}',
  '[{"id": "student-one", "base": 0, "data": {"name": "أحمد", "joinedOn": "2026-10-01"}}, {"id": "student-two", "base": 0, "data": {"name": "عمر", "joinedOn": "2026-10-01"}}]',
  format('[{"date": "%s", "student": "student-one", "session": "session-1", "base": 0, "data": {"attendance": "present", "recitations": []}}]', :'closed')::jsonb);
select public.push_halaqa('halaqa-khatma', null, '[]',
  format('[{"date": "%s", "student": "student-one", "session": "session-1", "base": 1, "data": {"attendance": "late", "recitations": []}}]', :'closed')::jsonb);
select test.ok((select data ->> 'attendance' from public.halaqa_entries where halaqa = 'halaqa-khatma') = 'present', 'a closed day refuses a change that says no time');
select public.push_halaqa('halaqa-khatma', null, '[]',
  format('[{"date": "%s", "student": "student-one", "session": "session-1", "base": 1, "data": {"attendance": "late", "recitations": [], "editedAt": %s}}]', :'closed', :now_ms)::jsonb);
select test.ok((select data ->> 'attendance' from public.halaqa_entries where halaqa = 'halaqa-khatma') = 'present', 'nor one made after it closed');
select test.ok(public.push_halaqa('halaqa-khatma', null, '[]',
  format('[{"date": "%s", "student": "student-one", "session": "session-1", "base": 1, "data": {"attendance": "late", "recitations": [], "editedAt": %s}}]', :'closed', :in_time)::jsonb)
  -> 'entries' ->> (:'closed' || '|student-one') = '2', 'one recorded in time is taken, however late it arrives');
select test.ok((select data ->> 'attendance' from public.halaqa_entries where halaqa = 'halaqa-khatma') = 'late', 'and it landed');
select public.push_halaqa('halaqa-khatma', null, '[]',
  format('[{"date": "%s", "student": "student-one", "session": "session-1", "base": 2, "data": {"attendance": "absent", "recitations": [], "editedAt": %s}}]', :'closed', :in_time - 1000)::jsonb);
select test.ok((select data ->> 'attendance' from public.halaqa_entries where halaqa = 'halaqa-khatma') = 'late', 'an earlier change does not go over a later one');

-- Crash reports -------------------------------------------------------------------------------------
reset role; set role anon;
select test.ok(public.report_crash('{"install": "phone-0001", "version": "1.1.0", "build": 12, "fatal": true, "name": "TypeError", "message": "x is undefined", "stack": "at a", "at": 1766750000000}'), 'a report is taken without an account');
select test.fails('select public.report_crash(''{"install": "x"}'')', 'invalid_report', 'a report without its id is refused');
select test.fails('select public.report_crash(''[]'')', 'invalid_report', 'nor anything else');
select test.ok(public.report_crash('{"install": "phone-0001", "build": "nonsense", "at": "never"}'), 'odd values do no harm');
select test.fails('select * from public.crash_reports', 'permission denied', 'no one reads them through the app');
select count(public.report_crash('{"install": "phone-0002", "name": "E"}')) from generate_series(1, 40);
reset role;
select test.ok((select count(*) from public.crash_reports where install = 'phone-0002') = 20, 'twenty a day from one phone');
select test.ok((select phones from private.crash_summary where error like 'TypeError%') = 1, 'the summary groups them');
select test.ok((select fatal and build = 12 and happened_at is not null from public.crash_reports where name = 'TypeError'), 'kept as sent');

-- The halaqa's khatma --------------------------------------------------------------------------------
set role authenticated;
set request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d1"}';
select test.ok(public.halaqa_khatma('halaqa-khatma') -> 'khatma' = 'null'::jsonb, 'none to begin with');
select public.start_halaqa_khatma('halaqa-khatma') -> 'khatma' ->> 'id' as khatma \gset
select test.ok(public.start_halaqa_khatma('halaqa-khatma') -> 'khatma' ->> 'id' = :'khatma', 'starting again changes nothing');
select public.halaqa_invite('halaqa-khatma', 'member') ->> 'code' as code \gset

set request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d4"}';
select test.fails('select public.halaqa_khatma(''halaqa-khatma'')', 'not_in_halaqa', 'an outsider sees nothing');
select test.fails(format('select public.take_khatma_juz(''halaqa-khatma'', %L, 1)', :'khatma'), 'not_in_halaqa', 'and takes nothing');
select test.fails('select * from public.halaqa_khatma_parts', 'permission denied', 'nor reads the table');

set request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d2"}';
select public.join_halaqa(:'code', 'سعيد', current_date) ->> 'student' as said \gset
select test.fails('select public.start_halaqa_khatma(''halaqa-khatma'')', 'not_teacher', 'a member does not start one');
select test.ok(public.take_khatma_juz('halaqa-khatma', :'khatma', 1) #>> '{khatma,parts,0,mine}' = 'true', 'a member takes a juz''');
select test.fails(format('select public.take_khatma_juz(''halaqa-khatma'', %L, 2, ''student-one'')', :'khatma'), 'not_teacher', 'but gives none to others');
select test.fails(format('select public.take_khatma_juz(''halaqa-khatma'', %L, 31)', :'khatma'), 'invalid_juz', 'there are thirty');

set request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d3"}';
select public.join_halaqa(:'code', 'يونس', current_date) ->> 'student' as yunus \gset
select test.fails(format('select public.take_khatma_juz(''halaqa-khatma'', %L, 1)', :'khatma'), 'juz_taken', 'a juz'' is taken once');
select test.fails(format('select public.finish_khatma_juz(''halaqa-khatma'', %L, 1)', :'khatma'), 'not_yours', 'no one marks another''s');
select test.fails(format('select public.leave_khatma_juz(''halaqa-khatma'', %L, 1)', :'khatma'), 'not_yours', 'nor gives it back');
select test.ok((select p ->> 'name' = 'سعيد' and p ->> 'mine' = 'false' from jsonb_array_elements(public.halaqa_khatma('halaqa-khatma') #> '{khatma,parts}') p), 'everyone sees who took it');
select public.take_khatma_juz('halaqa-khatma', :'khatma', 5);
select public.take_khatma_juz('halaqa-khatma', :'khatma', 6);
select public.finish_khatma_juz('halaqa-khatma', :'khatma', 6);
select public.leave_halaqa('halaqa-khatma', current_date);

set request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d1"}';
select test.ok((select jsonb_agg(p -> 'juz') = '[1, 6]' from jsonb_array_elements(public.halaqa_khatma('halaqa-khatma') #> '{khatma,parts}') p),
  'who leaves gives back what they had not read, and what they read stays');
select test.ok(public.take_khatma_juz('halaqa-khatma', :'khatma', 2, 'student-one') #>> '{khatma,parts,1,name}' = 'أحمد', 'a supervisor gives one to a participant');
select test.fails(format('select public.take_khatma_juz(''halaqa-khatma'', %L, 3, ''student-none'')', :'khatma'), 'not_participant', 'of the halaqa');
select test.ok(public.take_khatma_juz('halaqa-khatma', :'khatma', 3) #>> '{khatma,parts,2,mine}' = 'true', 'or takes one');
select test.fails(format('select public.leave_khatma_juz(''halaqa-khatma'', %L, 9)', :'khatma'), 'juz_free', 'a free one is not given back');
select test.ok(public.finish_khatma_juz('halaqa-khatma', :'khatma', 1) #>> '{khatma,parts,0,done}' = 'true', 'a supervisor marks any read');
select test.ok(public.finish_khatma_juz('halaqa-khatma', :'khatma', 1, false) #>> '{khatma,parts,0,done}' = 'false', 'and takes it back');
select count(public.take_khatma_juz('halaqa-khatma', :'khatma', n)) from generate_series(1, 30) n where n not in (1, 2, 3, 6);
select count(public.finish_khatma_juz('halaqa-khatma', :'khatma', n)) from generate_series(1, 29) n;
select test.ok(public.halaqa_khatma('halaqa-khatma') #> '{khatma,completed_at}' = 'null'::jsonb, 'twenty-nine do not finish it');
select test.ok(public.finish_khatma_juz('halaqa-khatma', :'khatma', 30) #> '{khatma,completed_at}' <> 'null'::jsonb, 'the thirtieth does');
select test.ok((public.halaqa_khatma('halaqa-khatma') ->> 'finished')::int = 1, 'and it is counted');
select test.fails(format('select public.finish_khatma_juz(''halaqa-khatma'', %L, 30, false)', :'khatma'), 'khatma_closed', 'a finished one stays finished');
select public.start_halaqa_khatma('halaqa-khatma') -> 'khatma' ->> 'id' as second \gset
select test.ok((public.halaqa_khatma('halaqa-khatma') #>> '{khatma,number}') = '2', 'the next is the second');
select test.ok(public.stop_halaqa_khatma('halaqa-khatma', :'second') #>> '{khatma,number}' = '1', 'stopped, the last finished shows again');
select public.start_halaqa_khatma('halaqa-khatma') -> 'khatma' ->> 'id' as third \gset
select test.ok((public.halaqa_khatma('halaqa-khatma') #>> '{khatma,number}') = '2', 'and the next is still the second');
select public.stop_halaqa_khatma('halaqa-khatma', :'third');
select public.start_halaqa_khatma('halaqa-khatma') -> 'khatma' ->> 'id' as fourth \gset
select public.take_khatma_juz('halaqa-khatma', :'fourth', 4, :'said');
select public.remove_halaqa_member('halaqa-khatma', '00000000-0000-0000-0000-0000000000d2');
select test.ok(public.halaqa_khatma('halaqa-khatma') #> '{khatma,parts}' = '[]'::jsonb, 'who is taken out gives theirs back');
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000d1';
select test.ok((select count(*) from public.halaqa_khatmas) = 0, 'a deleted account takes its halaqat''s khatmas along');
