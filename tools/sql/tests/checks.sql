-- Each line prints: check | result. Run on the old rules and on the new ones and compare. Made-up players only.
\set QUIET on
\pset tuples_only on
\pset format unaligned
\set VERBOSITY terse
set client_min_messages = error;
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set C '''cccccccc-0000-4000-8000-000000000003'''
\set X '''eeeeeeee-0000-4000-8000-000000000009'''
\set Z '''dddddddd-0000-4000-8000-000000000004'''
truncate public.docs, public.admin_attempts, public.admin_sessions, public.admin_secret, public.tp_trades, public.tp_listings, public.push_queue, public.push_subs, public.content_reports, public.user_blocks, public.photo_queue;
delete from auth.users;
insert into auth.users(id,email) values (:A,'a@x'),(:B,'b@x'),(:C,'c@x'),(:X,'x@x'),(:Z,'z@x');
insert into public.admin_secret values (1, extensions.crypt('12345678', extensions.gen_salt('bf',4)));
insert into public.admin_sessions values (:Z, now()+interval '1 year','AB_VARSITY_ADMIN');
do $$ begin if to_regclass('public.admin_accounts') is not null then execute 'delete from public.admin_accounts'; execute 'insert into public.admin_accounts(uid) select uid from public.admin_sessions'; end if; end $$;
insert into public.docs(coll,id,data) values ('profiles',:A,'{"name":"Al"}'),('profiles',:B,'{"name":"Bo"}'),('profiles',:C,'{"name":"Cy"}'),('config','settings','{"week":1}'),
 ('picks',:A,'{"inv":{"cards":{"c1":{"e":1}},"tp":50}}'),('picks',:B,'{"inv":{"cards":{"c2":{"e":1}},"tp":0},"ban":{"m":"x"}}'),
 ('groups','g1',jsonb_build_object('name','L','code','ABC-1','ownerId',:A,'cb',:A,'mode','draft','size',3,'members',jsonb_build_object(:A,1,:B,2),'chat',jsonb_build_object('m1',jsonb_build_object('u',:A,'t','hi','at',1)),
   'trades',jsonb_build_object('t1',jsonb_build_object('id','t1','from',:A,'to',:B,'status','pending','give','["p1"]'::jsonb),'t2',jsonb_build_object('id','t2','from',:B,'to',:A,'status','pending')))),
 ('groups','g2',jsonb_build_object('name','D','code','ABC-2','ownerId',:A,'mode','draft','members',jsonb_build_object(:A,1,:B,2),'draft',jsonb_build_object('status','live','order',jsonb_build_array(:A,:B),'picks','{}'::jsonb))),
 ('mocks','k1',jsonb_build_object('ownerId',:A,'status','lobby','size',4,'members',jsonb_build_object(:A,1),'picks','{}'::jsonb));
insert into public.push_subs(endpoint,uid,sport,p256dh,auth) values ('https://phone/of/x/xxxxxxxx',:X,'fb','k','a');
create or replace function public.t_doc(c text, i text) returns jsonb language sql security definer as $$ select data from public.docs where coll=c and id=i $$;

-- signed out
set role anon; set request.uid = '';
select 'ATTACK signed out reads profiles|'||count(*) from public.docs where coll='profiles';
select 'ATTACK signed out reads league chat and codes|'||count(*) from public.docs where coll='groups';
select 'OK     signed out reads app settings|'||count(*) from public.docs where coll='config';
select 'ATTACK signed out pulls the 14 MB feed|'||public.mp_export_text('a','b');
-- a stranger with an account
set role authenticated; set request.uid = :X;
select 'ATTACK stranger reads another league|'||count(*) from public.docs where coll='groups';
select 'OK     signed-in reads names for leaderboards|'||count(*) from public.docs where coll='profiles';
select 'ATTACK stranger may try the admin PIN|'||public.admin_verify_pin('00000000');
select 'OK     nobody but admins lists accounts|'||(public.is_admin())::text;
select public.merge_doc('mocks','k1','{"status":"cancelled"}') is null \g /dev/null
select 'ATTACK stranger cancels someone''s mock draft|'||(public.t_doc('mocks','k1')->>'status');
select public.merge_doc('mocks','k1',jsonb_build_object('members',jsonb_build_object(:X,5))) is null \g /dev/null
select 'OK     joining a mock lobby|'||(public.t_doc('mocks','k1')->'members' ? :X)::text;
insert into public.docs(coll,id,data) values ('groups','gx',jsonb_build_object('name','you suck','code','XX-1','ownerId',:B,'members','{}'::jsonb));
select 'OK     cannot start a league as somebody else|'||coalesce(public.t_doc('groups','gx')->>'name','refused');
insert into public.docs(coll,id,data) values ('groups','gy',jsonb_build_object('name','you suck','code','XX-2','ownerId',:X,'members',jsonb_build_object(:X,1,:C,1)));
select 'ATTACK new league with a stranger already in it|'||(public.t_doc('groups','gy')->'members' ? :C)::text;
select 'OK     new league works|'||(public.t_doc('groups','gy')->'members' ? :X)::text;
-- a member (B) of league g1, owned by A
set request.uid = :B;
select 'OK     member reads own league|'||count(*) from public.docs where coll='groups' and id='g1';
select public.merge_doc('groups','g1',jsonb_build_object('ownerId',:B)) is null \g /dev/null
select 'ATTACK member makes himself commissioner|'||(public.t_doc('groups','g1')->>'ownerId' = :B)::text;
update public.docs set data = jsonb_set(data,'{ownerId}',to_jsonb(:A::text)) where coll='groups' and id='g1';
select public.merge_doc('groups','g1',jsonb_build_object('chat',jsonb_build_object('m9',jsonb_build_object('u',:A,'t','fake','at',2)))) is null \g /dev/null
select 'ATTACK member writes chat as another player|'||coalesce((public.t_doc('groups','g1')->'chat'->'m9'->>'u' = :A),false)::text;
select public.merge_doc('groups','g1',jsonb_build_object('chat',jsonb_build_object('m8',jsonb_build_object('u',:B,'t','mine','at',2)))) is null \g /dev/null
select 'OK     own chat message saved|'||coalesce(public.t_doc('groups','g1')->'chat'->'m8'->>'t','lost');
select public.merge_doc('groups','g1','{"chat":{"m1":null}}') is null \g /dev/null
select 'ATTACK member deletes another player''s message|'||(jsonb_typeof(public.t_doc('groups','g1')->'chat'->'m1')='null')::text;
select public.merge_doc('groups','g1',jsonb_build_object('chat',jsonb_build_object('m1',jsonb_build_object('r',jsonb_build_object(:B,'x'))))) is null \g /dev/null
select 'OK     reaction saved|'||coalesce(public.t_doc('groups','g1')->'chat'->'m1'->'r'->>:B,'lost');
select public.merge_doc('groups','g1','{"trades":{"t2":{"status":"accepted"}}}') is null \g /dev/null
select 'ATTACK player accepts his own offer for the other team|'||(public.t_doc('groups','g1')->'trades'->'t2'->>'status');
select public.merge_doc('groups','g1','{"trades":{"t1":{"status":"accepted","w":3,"give":["stolen"]}}}') is null \g /dev/null
select 'OK     accepting an offer sent to you|'||(public.t_doc('groups','g1')->'trades'->'t1'->>'status');
select 'ATTACK changes the offer while accepting|'||(public.t_doc('groups','g1')->'trades'->'t1'->'give'->>0);
select public.merge_doc('groups','g1',jsonb_build_object('tx',jsonb_build_object('x1',jsonb_build_object('k','x"><img src=x onerror=1>','u','b','by',:B)))) is null \g /dev/null
select 'ATTACK code hidden in a league move|'||coalesce((public.t_doc('groups','g1')->'tx'->'x1'->>'k' like '%<img%'),false)::text;
select public.merge_doc('groups','g1',jsonb_build_object('tx',jsonb_build_object('x2',jsonb_build_object('k','add','u',:B,'by',:B,'add','["p"]'::jsonb)))) is null \g /dev/null
select 'OK     normal league move saved|'||coalesce(public.t_doc('groups','g1')->'tx'->'x2'->>'k','lost');
select public.merge_doc('groups','g1',jsonb_build_object('members',jsonb_build_object(:A,null))) is null \g /dev/null
select 'ATTACK member kicks the commissioner|'||(public.t_doc('groups','g1')->'members'->>:A is null)::text;
-- draft: A is first
select public.merge_doc('groups','g2',jsonb_build_object('draft',jsonb_build_object('picks',jsonb_build_object('0',jsonb_build_object('uid',:A,'key','bad'))))) is null \g /dev/null
select 'ATTACK member makes another player''s draft pick|'||coalesce(public.t_doc('groups','g2')->'draft'->'picks'->'0'->>'key','no pick');
set request.uid = :A;
select public.merge_doc('groups','g2',jsonb_build_object('draft',jsonb_build_object('picks',jsonb_build_object('0',jsonb_build_object('uid',:A,'key','p7'))))) is null \g /dev/null
set request.uid = :B;
select public.merge_doc('groups','g2',jsonb_build_object('draft',jsonb_build_object('picks',jsonb_build_object('1',jsonb_build_object('uid',:B,'key','p8'))))) is null \g /dev/null
select 'OK     two picks in turn|'||(public.t_doc('groups','g2')->'draft'->'picks'->'0'->>'key')||' '||coalesce(public.t_doc('groups','g2')->'draft'->'picks'->'1'->>'key','lost');
-- leaving, the way the app does it (whole league saved without you)
insert into public.docs(coll,id,data) select 'groups','g2',jsonb_set(public.t_doc('groups','g2'),'{members}',jsonb_build_object(:A,1)) on conflict (coll,id) do update set data=excluded.data;
select 'OK     member leaves a league|'||(public.t_doc('groups','g2')->'members'->>:B is null)::text||' others stay '||(public.t_doc('groups','g2')->'members' ? :A)::text;
set request.uid = :C;
select 'OK     join by code|'||public.join_league('groups','abc-1',0);
set request.uid = :X;
select 'ATTACK 4th team in a 3-team league|'||public.join_league('groups','abc-1',0);
-- commissioner tools
set request.uid = :A;
select public.merge_doc('groups','g1',jsonb_build_object('name','New','tdl',5,'note',jsonb_build_object('t','yo'))) is null \g /dev/null
select 'OK     commissioner renames|'||(public.t_doc('groups','g1')->>'name');
insert into public.docs(coll,id,data) select 'groups','g1',public.t_doc('groups','g1') #- array['members',:C] on conflict (coll,id) do update set data=excluded.data;
select 'OK     commissioner removes a team|'||(public.t_doc('groups','g1')->'members'->>:C is null)::text;
select public.merge_doc('groups','g1',jsonb_build_object('ownerId',:B)) is null \g /dev/null
select 'OK     commissioner hands off|'||(public.t_doc('groups','g1')->>'ownerId' = :B)::text;
-- report, block, word filter, photo approval (safety.sql, v1254)
insert into public.docs(coll,id,data) values ('groups','g5',jsonb_build_object('name','S','code','ABC-5','ownerId',:A,'mode','draft','members',jsonb_build_object(:A,1)));
set request.uid = :B; select public.join_league('groups','ABC-5',0) \g /dev/null
set request.uid = :C; select public.join_league('groups','ABC-5',0) \g /dev/null
select public.merge_doc('groups','g5',jsonb_build_object('chat',jsonb_build_object('s1',jsonb_build_object('u',:C,'t','you bitch, 6 < 7','at',1),'s2',jsonb_build_object('u',:C,'t','ok','at',2)))) is null \g /dev/null
select 'OK     word filter in chat|'||coalesce(public.t_doc('groups','g5')->'chat'->'s1'->>'t','lost');
set request.uid = :B;
insert into public.content_reports(target_uid,kind,ref,excerpt) values (:C,'chat','groups/g5/s1','x');
insert into public.user_blocks(blocker,blocked) values (:B,:C) on conflict (blocker,blocked) do update set blocked=excluded.blocked;
select 'OK     block saved, seen only by you|'||count(*) from public.user_blocks;
select 'OK     reports hidden from players|'||count(*) from public.content_reports;
select public.merge_doc('profiles',:B,'{"photo":"data:image/jpeg;base64,AAAA"}') is null \g /dev/null
select 'OK     new photo waits for approval|'||(public.t_doc('profiles',:B) ? 'photo')::text||' queued '||(select count(*) from public.photo_queue);
select public.photo_review(:B,true) \g /dev/null
select 'OK     player cannot approve a photo|'||(public.t_doc('profiles',:B) ? 'photo')::text;
select public.t_doc('groups','g5') as stale \gset
set request.uid = :Z;
select 'OK     admin sees the report and the photo|'||(select count(*) from public.content_reports)||' '||(select count(*) from public.photo_queue);
select public.photo_review(:B,true) \g /dev/null
select 'OK     admin approves the photo|'||coalesce(public.t_doc('profiles',:B)->>'photo','no');
select public.mod_delete_chat('groups','g5','s1') \g /dev/null
select 'OK     admin deletes the reported message|'||(not (public.t_doc('groups','g5')->'chat' ? 's1'))::text;
update public.content_reports set resolved_at = now();
select 'OK     admin closes the report|'||count(*) from public.content_reports where resolved_at is not null;
set request.uid = :B;
insert into public.docs(coll,id,data) values ('groups','g5',(:'stale'::jsonb) #- array['members',:B]) on conflict (coll,id) do update set data=excluded.data;
select 'ATTACK old copy brings a deleted message back|'||(public.t_doc('groups','g5')->'chat' ? 's1')::text;
select 'OK     other messages stay|'||(public.t_doc('groups','g5')->'chat' ? 's2')::text;
-- the commissioner runs a draft and then leaves
set request.uid = :A;
insert into public.docs(coll,id,data) values ('groups','g3',jsonb_build_object('name','R','code','ABC-3','ownerId',:A,'mode','draft','members',jsonb_build_object(:A,1)));
set request.uid = :B; select public.join_league('groups','ABC-3',0) \g /dev/null
select public.merge_doc('groups','g3',jsonb_build_object('draft',jsonb_build_object('slots',jsonb_build_object(:B,jsonb_build_object('n',1,'at',1))))) is null \g /dev/null
select 'OK     member claims a draft slot|'||coalesce(public.t_doc('groups','g3')->'draft'->'slots'->:B->>'n','lost');
set request.uid = :A;
select public.merge_doc('groups','g3',jsonb_build_object('draft',jsonb_build_object('status','live','order',jsonb_build_array(:B,:A),'clock',60,'picks','{}'::jsonb))) is null \g /dev/null
select public.merge_doc('groups','g3',jsonb_build_object('draft',jsonb_build_object('paused',5))) is null \g /dev/null
set request.uid = :B;
select public.merge_doc('groups','g3',jsonb_build_object('draft',jsonb_build_object('picks',jsonb_build_object('0',jsonb_build_object('uid',:B,'key','q1'))))) is null \g /dev/null
select 'OK     no picks while paused (new rules)|'||coalesce(public.t_doc('groups','g3')->'draft'->'picks'->'0'->>'key','none');
set request.uid = :A;
select public.merge_doc('groups','g3',jsonb_build_object('draft',jsonb_build_object('paused',null,'resumedAt',6))) is null \g /dev/null
select public.merge_doc('groups','g3',jsonb_build_object('draft',jsonb_build_object('picks',jsonb_build_object('0',jsonb_build_object('uid',:B,'key','auto1','auto',true))))) is null \g /dev/null
select 'OK     commissioner''s app autopicks for an absent team|'||coalesce(public.t_doc('groups','g3')->'draft'->'picks'->'0'->>'key','lost');
set request.uid = :B;
select public.merge_doc('groups','g3',jsonb_build_object('draft',jsonb_build_object('picks',jsonb_build_object('0',jsonb_build_object('uid',:B,'key','late')),'auto',jsonb_build_object(:B,true)))) is null \g /dev/null
select 'ATTACK a made pick gets replaced|'||(public.t_doc('groups','g3')->'draft'->'picks'->'0'->>'key');
select 'OK     autopick switch saved|'||coalesce(public.t_doc('groups','g3')->'draft'->'auto'->>:B,'lost');
set request.uid = :A;
insert into public.docs(coll,id,data) select 'groups','g3',jsonb_set(public.t_doc('groups','g3') #- array['members',:A],'{ownerId}',to_jsonb(:B::text)) on conflict (coll,id) do update set data=excluded.data;
select 'OK     commissioner leaves, next team takes over|'||(public.t_doc('groups','g3')->'members'->>:A is null)::text||' '||(public.t_doc('groups','g3')->>'ownerId' = :B)::text;
-- tokens, gifts, Wrapped
set request.uid = :X;
select public.merge_doc('picks',:X,jsonb_build_object('gft',jsonb_build_object('n1',jsonb_build_object('to',:A,'a',-9999,'at',1)),'inv',jsonb_build_object('tp',99999))) is null \g /dev/null
select 'ATTACK minus gift takes tokens from a player|'||coalesce(public.t_doc('picks',:X)->'gft'->'n1'->>'a','refused');
select 'ATTACK sets his own Portal tokens|'||coalesce(public.t_doc('picks',:X)->'inv'->>'tp','refused');
select public.merge_doc('picks',:X,jsonb_build_object('gft',jsonb_build_object('n2',jsonb_build_object('to',:A,'a','<img src=x onerror=alert(1)>','at',1)))) is null \g /dev/null
select 'ATTACK gift that runs code on the other phone|'||coalesce(public.t_doc('picks',:X)->'gft'->'n2'->>'a','refused');
select public.merge_doc('picks',:X,jsonb_build_object('gft',jsonb_build_object('n3',jsonb_build_object('to',:A,'a',25,'at',1,'m','gl <3')))) is null \g /dev/null
select 'OK     normal gift|'||coalesce(public.t_doc('picks',:X)->'gft'->'n3'->>'a','lost')||' '||coalesce(public.t_doc('picks',:X)->'gft'->'n3'->>'m','');
set request.uid = :B;
select public.merge_doc('picks',:B,'{"ban":null}') is null \g /dev/null
select 'ATTACK banned account lifts its own ban|'||(jsonb_typeof(public.t_doc('picks',:B)->'ban') is distinct from 'object')::text;
set request.uid = :A;
select public.merge_doc('picks',:A,'{"wr":{"s":5,"g":{"aaaaaaaa-abc":5,"ffffffff-zzz":5}}}') is null \g /dev/null
select 'OK     Wrapped share bonus and gift link|'||(public.t_doc('picks',:A)->'wr' ? 's')::text||' '||(public.t_doc('picks',:A)->'wr'->'g' ? 'aaaaaaaa-abc')::text;
set request.uid = :C;
select public.merge_doc('picks',:C,jsonb_build_object('wr',jsonb_build_object('c',jsonb_build_object('code','aaaaaaaa-abc','by',:A,'at',50)))) is null \g /dev/null
select 'OK     friend claims the Wrapped gift|'||coalesce(public.t_doc('picks',:C)->'wr'->'c'->>'code','lost');
set request.uid = :X;
select public.merge_doc('picks',:X,jsonb_build_object('wr',jsonb_build_object('c',jsonb_build_object('code','aaaaaaaa-abc','by',:A,'at',1)))) is null \g /dev/null
select 'ATTACK second person takes the same gift with a faked time|'||coalesce(public.t_doc('picks',:X)->'wr'->'c'->>'at','refused');
-- Transfer Portal still works
set request.uid = :A;
select 'OK     lists a card|'||(public.tp_list('','c1','e',10,20,24) is not null)::text;
reset role; create temp table if not exists lid as select id from public.tp_listings limit 0; truncate lid; insert into lid select id from public.tp_listings where status='open' limit 1; grant select on lid to authenticated;
set role authenticated; set request.uid = :C;
select 'OK     buys it|'||public.tp_buy((select id from lid),500);
select 'OK     card moved, seller paid|'||coalesce(public.t_doc('picks',:C)->'inv'->'cards'->'c1'->>'e','no')||' '||(public.t_doc('picks',:A)->'inv'->>'tp');
-- profile, account, admin
select public.merge_doc('profiles',:C,'{"name":"D''Andre \"DJ\" Lee","school":"St. John''s"}') is null \g /dev/null
select 'OK     names keep their marks|'||(public.t_doc('profiles',:C)->>'name')||', '||(public.t_doc('profiles',:C)->>'school');
set request.uid = :Z;
select 'OK     admin reads every league|'||(count(*)>2)::text from public.docs where coll='groups';
select public.merge_doc('picks',:B,'{"ban":null}') is null \g /dev/null
select 'OK     admin lifts a ban|'||(jsonb_typeof(public.t_doc('picks',:B)->'ban') is distinct from 'object')::text;
select 'OK     admin PIN works for a listed admin|'||public.admin_verify_pin('12345678');
set request.uid = :C;
select public.delete_my_account() is null \g /dev/null
select 'OK     delete my account|'||(public.t_doc('profiles',:C) is null)::text;
reset role;
select 'OK     PIN locks after 5 wrong tries|'||string_agg(r,' ') from (select public.admin_pin_ok('1')::text r from generate_series(1,5)) q;
select 'ATTACK right PIN on the 6th signed-out try|'||public.admin_pin_ok('12345678')::text;
