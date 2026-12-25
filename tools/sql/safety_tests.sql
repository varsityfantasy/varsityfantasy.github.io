-- Checks for safety.sql + mod_alerts.sql + safety_alerts.sql on an empty LOCAL database with made-up accounts. Every line should start with PASS. Never run on the live project.
\set QUIET on
\pset tuples_only on
\pset format unaligned
set client_min_messages = error;
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set C '''cccccccc-0000-4000-8000-000000000003'''
\set Z '''dddddddd-0000-4000-8000-000000000004'''
truncate public.docs, public.admin_sessions, public.push_queue, public.push_subs, public.content_reports, public.user_blocks, public.photo_queue, public.photo_results; delete from auth.users;
insert into auth.users(id,email) values (:A,'a@x'),(:B,'b@x'),(:C,'c@x'),(:Z,'z@x');
insert into public.admin_sessions(uid,expires_at) values (:Z, now()+interval '1 year');
do $$ begin if to_regclass('public.admin_accounts') is not null then execute 'delete from public.admin_accounts'; execute 'insert into public.admin_accounts(uid) select uid from public.admin_sessions'; end if; end $$;
insert into public.docs(coll,id,data) values ('profiles',:A,'{"name":"Al"}'),('profiles',:B,'{"name":"Bo"}'),('profiles',:C,'{"name":"Cy"}');
insert into public.push_subs(endpoint,uid,sport,p256dh,auth) values ('https://p/z/xxxxxxxxxxx',:Z,'bb','k','a'),('https://p/b/xxxxxxxxxxx',:B,'fb','k','a');
create or replace function public.t_doc(c text, i text) returns jsonb language sql security definer as $$ select data from public.docs where coll=c and id=i $$;
create or replace function public.t_q(u text, p text) returns bigint language sql security definer as $$ select count(*) from public.push_queue where uid::text=u and key like p $$;
create or replace function public.t_n(t text) returns bigint language plpgsql security definer as $$ declare n bigint; begin execute 'select count(*) from public.'||quote_ident(t) into n; return n; end $$;
create or replace function public.t_res(u text) returns public.photo_results language sql security definer as $$ select * from public.photo_results where uid::text=u $$;
create or replace function public.ok(n text, c boolean) returns text language sql as $$ select case when c then 'PASS ' else 'FAIL ' end||n $$;
create or replace function public.fails(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
-- filter
select ok('filter: '||t, clean_text(t) <> t) from unnest(array['what the fuck','f.u.c.k you','f u c k','s h i t','kys','kill yourself','you BITCH','n1gga','dickhead']) t;
select ok('filter leaves alone: '||t, clean_text(t) = t) from unnest(array['Dick Butkus','Hancock','Scunthorpe','Sky Sports','class','pass it','Essex','He fumbled','Nigeria','kick it','D''Angelo Shittu','cocktail','good luck this week!','night game']) t;
set role authenticated; set request.uid = :A;
insert into public.docs(coll,id,data) values ('groups','g',jsonb_build_object('name','Fuck Yall','code','C-1','ownerId',:A,'mode','draft','members',jsonb_build_object(:A,1),'note',jsonb_build_object('t','shit happens','at',1)));
select merge_doc('groups','g',jsonb_build_object('tx',jsonb_build_object('x1',jsonb_build_object('k','commish','a','rename','n','Fuck Yall','u',:A,'by',:A,'at',1)))) is null \g /dev/null
select ok('league name filtered', t_doc('groups','g')->>'name'='*** Yall'), ok('league notice filtered', t_doc('groups','g')->'note'->>'t'='*** happens'), ok('name in the moves list filtered', t_doc('groups','g')->'tx'->'x1'->>'n'='*** Yall');
select merge_doc('profiles',:A,'{"school":"Shit High"}') is null \g /dev/null
select ok('typed school filtered', t_doc('profiles',:A)->>'school'='*** High');
insert into public.docs(coll,id,data) values ('picks',:A,jsonb_build_object('gft',jsonb_build_object('n1',jsonb_build_object('to',:B,'a',5,'at',1,'m','hey bitch'))));
select ok('gift note filtered', t_doc('picks',:A)->'gft'->'n1'->>'m'='hey ***'), ok('gift still alerts the friend', t_q(:B,'gf|%')=1);
set request.uid = :B; select join_league('groups','C-1',0) \g /dev/null
set request.uid = :C; select join_league('groups','C-1',0) \g /dev/null
select merge_doc('groups','g',jsonb_build_object('chat',jsonb_build_object('m1',jsonb_build_object('u',:C,'t','@Bo you suck','at',1)))) is null \g /dev/null
select ok('chat mention alerts before a block', t_q(:B,'cm|g|m1')=1);
-- report
set request.uid = :B;
insert into public.content_reports(target_uid,kind,ref,excerpt) values (:A,'chat','groups/g/m1','words the reporter made up');
insert into public.content_reports(target_uid,kind,ref) values (:A,'league','groups/g'),(:A,'gift','picks/'||:A||'/n1'),(:C,'profile','x');
select ok('a second open report of the same thing is refused', fails($$insert into public.content_reports(target_uid,kind,ref) values ('cccccccc-0000-4000-8000-000000000003','profile','x')$$));
select ok('a report of something that is gone is refused', fails($$insert into public.content_reports(target_uid,kind,ref) values ('c','chat','groups/g/none')$$));
select ok('nobody files a report as someone else', fails($$insert into public.content_reports(reporter,target_uid,kind,ref) values ('aaaaaaaa-0000-4000-8000-000000000001','c','league','groups/g')$$));
select ok('player cannot read reports', (select count(*)=0 from public.content_reports));
select ok('admin gets one phone alert per report and sport', t_q(:Z,'mod-report-%')=8 and t_q(:Z,'%')=8), ok('players get none', t_q(:B,'mod-%')=0);
-- block
insert into public.user_blocks(blocker,blocked) values (:B,:C),(:B,:A);
set request.uid = :C;
select merge_doc('groups','g',jsonb_build_object('chat',jsonb_build_object('m2',jsonb_build_object('u',:C,'t','@Bo again','at',2)))) is null \g /dev/null
select ok('blocked: no chat alert', t_q(:B,'cm|g|m2')=0), ok('the message itself still saves', t_doc('groups','g')->'chat'->'m2'->>'t'='@Bo again');
set request.uid = :A;
select merge_doc('picks',:A,jsonb_build_object('gft',jsonb_build_object('n2',jsonb_build_object('to',:B,'a',5,'at',2,'m','hi')))) is null \g /dev/null
select merge_doc('groups','g',jsonb_build_object('trades',jsonb_build_object('t1',jsonb_build_object('id','t1','from',:A,'to',:B,'status','pending')))) is null \g /dev/null
select ok('blocked: no gift alert', t_q(:B,'gf|%n2')=0), ok('blocked: no trade alert', t_q(:B,'to|g|t1')=0);
set request.uid = :B; delete from public.user_blocks where blocked = :A;
set request.uid = :A;
select merge_doc('picks',:A,jsonb_build_object('gft',jsonb_build_object('n3',jsonb_build_object('to',:B,'a',5,'at',3)))) is null \g /dev/null
select ok('unblocked: alerts come back', t_q(:B,'gf|%n3')=1);
-- photos
set request.uid = :C;
select merge_doc('profiles',:C,'{"photo":"data:image/jpeg;base64,AAAA"}') is null \g /dev/null
select ok('photo hidden until approved', not t_doc('profiles',:C) ? 'photo'), ok('admin gets one photo alert per sport', t_q(:Z,'mod-photo-%')=2);
select ok('player cannot approve', fails($$select photo_review('cccccccc-0000-4000-8000-000000000003',true)$$)), ok('player cannot take things down', fails($$select mod_clear('league','groups','g')$$));
set request.uid = :Z;
select photo_review(:C,true,true) \g /dev/null
select ok('approve tells them (one alert per app)', t_q(:C,'photo|%')=2 and (select ok and chk from t_res(:C)));
select photo_review(:C,true) \g /dev/null
select ok('approving twice sends nothing new', t_q(:C,'photo|%')=2 and (select chk from t_res(:C)));
select ok('approve shows the photo', t_doc('profiles',:C)->>'photo' like 'data:%'), ok('queue empty', t_n('photo_queue')=0);
select ok('admin sees the real message, not the reporter''s words', excerpt='@Bo you suck' and target_uid=:C) from public.content_reports where kind='chat';
select ok('admin sees the league''s name and notice', excerpt='*** Yall: *** happens') from public.content_reports where kind='league';
select mod_clear('league','groups','g') \g /dev/null
select mod_clear('gift','picks',:A,'n1') \g /dev/null
select mod_clear('name','profiles',:C) \g /dev/null
select ok('league taken down', t_doc('groups','g')->>'name'='League' and not t_doc('groups','g') ? 'note'), ok('gift note taken down, gift kept', not t_doc('picks',:A)->'gft'->'n1' ? 'm' and t_doc('picks',:A)->'gft'->'n1' ? 'a'), ok('name taken down', t_doc('profiles',:C)->>'name'='Varsity player');
select mod_remove_photo(:C) \g /dev/null
select ok('photo removed', not t_doc('profiles',:C) ? 'photo');
set request.uid = :C;
select merge_doc('profiles',:C,'{"photo":"data:image/jpeg;base64,BBBB"}') is null \g /dev/null
set request.uid = :Z; select photo_review(:C,false) \g /dev/null
select ok('reject keeps it hidden and clears the queue', not t_doc('profiles',:C) ? 'photo' and t_n('photo_queue')=0), ok('reject tells them, replacing the old alert', t_q(:C,'photo|%')=2 and (select not ok and not chk from t_res(:C)));
set request.uid = :A; select ok('nobody else sees the answer', (select count(*) from photo_results)=0), ok('nobody can write an answer', fails($$insert into photo_results(uid,ok) values (auth.uid(),true)$$));
set request.uid = :C; select ok('you see your own answer', (select count(*) from photo_results)=1);
-- account deletion
set request.uid = :C;
select merge_doc('profiles',:C,'{"photo":"data:image/jpeg;base64,CCCC"}') is null \g /dev/null
set request.uid = :A;
select merge_doc('groups','g',jsonb_build_object('tx',jsonb_build_object('x2',jsonb_build_object('k','commish','a','remove','u',:C,'n','Cy','by',:A,'at',2)))) is null \g /dev/null
set request.uid = :C;
select delete_my_account() \g /dev/null
select ok('deleted account: profile, photo, chat, league spot gone', t_doc('profiles',:C) is null and t_n('photo_queue')=0 and not t_doc('groups','g')->'chat' ? 'm1' and not t_doc('groups','g')->'chat' ? 'm2' and not t_doc('groups','g')->'members' ? :C);
select ok('deleted account: name gone from the moves list, the move stays', t_doc('groups','g')->'tx'->'x2'->>'a'='remove' and not t_doc('groups','g')->'tx'->'x2' ? 'n'), ok('deleted account: blocks and reports about it gone', t_n('user_blocks')=0 and t_n('content_reports')=2);
reset role;
select ok('deleted account: login gone', not exists (select 1 from auth.users where id=:C)), ok('deleted account: photo answer gone', t_n('photo_results')=0);
