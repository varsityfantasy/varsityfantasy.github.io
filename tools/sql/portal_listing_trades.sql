-- Owner (Dec 9 2026): trading only happens on listed cards. On an open listing you can bid, buy now, or offer one of your cards.
-- The seller accepts or declines. Accepting ends the listing: any top bid is refunded, the seller gets your card, you get theirs
-- (it was already held by the Portal). Other offers on that listing go back to their owners.
alter table public.tp_trades add column if not exists listing uuid;
create index if not exists tp_trades_listing on public.tp_trades(listing) where status='pending';

create or replace function public.tp_trade_offer_listing(p_listing uuid,p_give text,p_gv text) returns uuid
language plpgsql security definer set search_path=public as $$
declare me text:=auth.uid()::text; l tp_listings; tid uuid;
begin
  select * into l from tp_listings where id=p_listing for update;
  if me is null or not found or l.status<>'open' or l.ends_at<=now() then raise exception 'This listing has ended'; end if;
  if l.seller=me then raise exception 'That is your own listing'; end if;
  if (select count(*) from tp_trades where from_uid=me and status='pending')>=10 then raise exception 'You can have 10 open offers at a time'; end if;
  if exists(select 1 from tp_trades where from_uid=me and listing=p_listing and status='pending') then raise exception 'You already offered a trade for this card'; end if;
  if not tp_has(l.pre,me,p_give,p_gv) then raise exception 'You do not own the card you are offering'; end if;
  if tp_has(l.pre,l.seller,p_give,p_gv) then raise exception 'They already own the card you are offering'; end if;
  if tp_has(l.pre,me,l.card,l.ver) then raise exception 'You already own this card'; end if;
  perform tp_card_set(l.pre,me,p_give,p_gv,0);   -- held while the offer is open
  insert into tp_trades(pre,from_uid,to_uid,give_card,give_ver,want_card,want_ver,listing)
    values(l.pre,me,l.seller,p_give,p_gv,l.card,l.ver,l.id) returning id into tid;
  return tid;
end $$;

create or replace function public.tp_trade_accept(p_id uuid) returns text
language plpgsql security definer set search_path=public as $$
declare me text:=auth.uid()::text; t tp_trades; l tp_listings; r record;
begin
  select * into t from tp_trades where id=p_id and to_uid=me and status='pending' for update;
  if not found then raise exception 'This offer is no longer open'; end if;
  if tp_has(t.pre,me,t.give_card,t.give_ver) then raise exception 'You already own the card they are offering'; end if;
  if tp_has(t.pre,t.from_uid,t.want_card,t.want_ver) then raise exception 'They already got that card another way'; end if;
  if t.listing is not null then
    select * into l from tp_listings where id=t.listing for update;
    if not found or l.status<>'open' or l.seller<>me then raise exception 'That listing has ended'; end if;
    if l.bidder is not null then perform tp_tok(l.pre,l.bidder,l.bid); end if;   -- refund the top bid
    update tp_listings set status='cancelled',done_at=now() where id=l.id;
    perform tp_card_set(t.pre,me,t.give_card,t.give_ver,1);
    perform tp_card_set(t.pre,t.from_uid,t.want_card,t.want_ver,1);
    update tp_trades set status='accepted',done_at=now() where id=t.id;
    for r in select id from tp_trades where listing=l.id and status='pending' loop perform tp_trade_close(r.id,'declined'); end loop;
    return 'ok';
  end if;
  if not tp_has(t.pre,me,t.want_card,t.want_ver) then raise exception 'You no longer own the card they asked for'; end if;
  perform tp_card_set(t.pre,me,t.want_card,t.want_ver,0);
  perform tp_card_set(t.pre,me,t.give_card,t.give_ver,1);
  perform tp_card_set(t.pre,t.from_uid,t.want_card,t.want_ver,1);
  update tp_trades set status='accepted',done_at=now() where id=t.id;
  return 'ok';
end $$;

create or replace function public.tp_trade_settle() returns void
language plpgsql security definer set search_path=public as $$
declare r record;
begin
  for r in select id from tp_trades where status='pending' and created_at<now()-interval '7 days' limit 200 loop perform tp_trade_close(r.id,'expired'); end loop;
  -- offers on a listing that sold, ended or was taken back go back to their owners
  for r in select t.id from tp_trades t join tp_listings l on l.id=t.listing where t.status='pending' and (l.status<>'open' or l.ends_at<=now()) limit 200 loop perform tp_trade_close(r.id,'expired'); end loop;
  delete from tp_trades where status<>'pending' and done_at<now()-interval '14 days';
end $$;

grant execute on function public.tp_trade_offer_listing(uuid,text,text) to authenticated;
