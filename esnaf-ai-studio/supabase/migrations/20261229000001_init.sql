-- ESNAF AI STUDIO — veritabanı şeması
-- Kişisel (tek kullanıcılı) ajans sistemi. Her satır owner_id ile sahibine bağlıdır; RLS her tabloda açıktır.

create extension if not exists pgcrypto with schema extensions;

-- ───────────────────────── Kullanıcılar
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  created_at timestamptz not null default now()
);

-- ───────────────────────── Sistem ayarları
create table public.settings (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  agency_name text not null default 'Dijital Ajansım',
  contact_name text not null default '',
  contact_phone text not null default '',
  target_city text not null default 'Çerkezköy',
  target_province text not null default 'Tekirdağ',
  target_lat double precision not null default 41.2850,
  target_lng double precision not null default 28.0000,
  target_radius_m integer not null default 9000 check (target_radius_m between 500 and 50000),
  iban text not null default '',
  iban_holder text not null default '',
  bank_name text not null default '',
  demo_expiry_days integer not null default 21 check (demo_expiry_days between 1 and 180),
  google_refresh_days integer not null default 30 check (google_refresh_days between 1 and 30),
  daily_message_limit integer not null default 20 check (daily_message_limit between 1 and 100),
  ai_model text not null default 'claude-opus-5-6',
  message_template text not null default E'Merhaba, {isletme} yetkilisi ile mi görüşüyorum?\n\nBen {ajans} adına yazıyorum. {ilce} bölgesindeki {sektor} işletmelerini incelerken işletmenizin internette daha profesyonel tanıtılabileceğini düşündük.\n\nSize özel bir web sitesi tasarımı hazırladık. Örnek çalışmayı buradan inceleyebilirsiniz:\n\n{demo}\n\nBeğenmeniz durumunda sitenizi işletmenize özel olarak yayına hazırlayabiliriz.\n\nİyi çalışmalar dileriz.\n\nBu tür mesajları almak istemiyorsanız RET yazmanız yeterlidir.',
  updated_at timestamptz not null default now()
);

-- ───────────────────────── Fiyat paketleri
create table public.packages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  key text not null check (key in ('baslangic','kurumsal','premium')),
  name text not null,
  tagline text not null default '',
  price integer not null check (price >= 0),
  max_pages integer not null check (max_pages between 1 and 20),
  features text[] not null default '{}',
  sort integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (owner_id, key)
);

-- ───────────────────────── İşletmeler
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source text not null default 'manuel' check (source in ('google','manuel','ornek')),
  is_sample boolean not null default false,
  google_place_id text,
  google_fetched_at timestamptz,
  name text not null check (length(trim(name)) > 0),
  sector text not null default 'diger',
  phone text,
  address text,
  city text not null default 'Çerkezköy',
  lat double precision,
  lng double precision,
  maps_url text,
  website text,
  instagram text,
  rating numeric(2,1),
  rating_count integer,
  photos jsonb not null default '[]',
  hours jsonb not null default '[]',
  website_status text not null default 'bilinmiyor'
    check (website_status in ('yok','sosyal','eski','mobil_degil','zayif','iyi','erisilemiyor','bilinmiyor')),
  website_check jsonb,
  website_checked_at timestamptz,
  potential_score integer not null default 0 check (potential_score between 0 and 100),
  priority smallint not null default 5 check (priority between 1 and 5),
  notes text not null default '',
  services text not null default '',
  whatsapp_consent boolean not null default false,
  whatsapp_consent_note text not null default '',
  opted_out_at timestamptz,
  hidden boolean not null default false,
  discovered_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  unique (owner_id, google_place_id)
);
create index on public.businesses (owner_id, priority, potential_score desc);
create index on public.businesses (owner_id, sector);

-- ───────────────────────── İşletme araştırmaları
create table public.business_research (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  business_id uuid not null,
  status text not null default 'calisiyor' check (status in ('calisiyor','tamam','hata')),
  report jsonb,
  sources jsonb not null default '[]',
  model text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);
create index on public.business_research (business_id, created_at desc);

-- ───────────────────────── Web sitesi şablonları
create table public.website_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null,
  sector text not null,
  name text not null,
  description text not null default '',
  is_builtin boolean not null default false,
  is_active boolean not null default true,
  design jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, key)
);

-- ───────────────────────── Web sitesi demoları
create table public.website_demos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  business_id uuid not null,
  package_key text not null check (package_key in ('baslangic','kurumsal','premium')),
  package_price integer not null default 0,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  access_token text not null default encode(extensions.gen_random_bytes(12), 'hex'),
  panel_code text not null default upper(encode(extensions.gen_random_bytes(5), 'hex')),
  status text not null default 'uretiliyor'
    check (status in ('uretiliyor','hata','taslak','paylasildi','onaylandi','yayinda')),
  generator text not null default 'motor' check (generator in ('motor','yapay_zeka')),
  spec jsonb,
  previous_spec jsonb,
  version integer not null default 0,
  error text,
  expires_at timestamptz,
  view_count integer not null default 0,
  last_viewed_at timestamptz,
  customer_approved_at timestamptz,
  customer_approval_note text,
  custom_domain text unique check (custom_domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);
create index on public.website_demos (owner_id, created_at desc);
create index on public.website_demos (business_id);

-- Demo sitelerindeki formlardan ve randevu ekranından gelen kayıtlar
create table public.site_submissions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  demo_id uuid not null,
  kind text not null check (kind in ('iletisim','teklif','randevu')),
  name text not null,
  phone text not null default '',
  message text not null default '',
  item text not null default '',
  slot_date date,
  slot_time text check (slot_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  details jsonb not null default '{}',
  status text not null default 'yeni' check (status in ('yeni','onaylandi','iptal','tamamlandi')),
  created_at timestamptz not null default now(),
  foreign key (demo_id, owner_id) references public.website_demos(id, owner_id) on delete cascade
);
create index on public.site_submissions (demo_id, created_at desc);
-- Aynı kaynak + saat için ikinci bir aktif randevu veritabanı seviyesinde engellenir.
create unique index site_submissions_slot on public.site_submissions
  (demo_id, slot_date, slot_time, item) where kind = 'randevu' and status in ('yeni','onaylandi');

-- ───────────────────────── Satış fırsatları (CRM)
create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  business_id uuid not null unique,
  stage text not null default 'yeni' check (stage in
    ('yeni','arastirma','demo','mesaj','iletisim','donus','ilgileniyor','fiyat','kazanildi','kaybedildi')),
  stage_changed_at timestamptz not null default now(),
  package_key text check (package_key in ('baslangic','kurumsal','premium')),
  offer_price integer check (offer_price >= 0),
  offered_at timestamptz,
  follow_up_at date,
  lost_reason text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);
create index on public.opportunities (owner_id, stage);

-- ───────────────────────── İletişim geçmişi ve görüşme notları
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  business_id uuid not null,
  kind text not null check (kind in ('not','gorusme','asama','mesaj','cevap','demo','odeme','sistem')),
  body text not null,
  created_at timestamptz not null default now(),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);
create index on public.activities (business_id, created_at desc);

-- ───────────────────────── WhatsApp iletişim kayıtları
create table public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  business_id uuid not null,
  demo_id uuid references public.website_demos(id) on delete set null,
  direction text not null default 'giden' check (direction in ('giden','gelen')),
  channel text not null default 'wa_me' check (channel in ('wa_me','cloud_api')),
  body text not null,
  status text not null default 'taslak' check (status in ('taslak','gonderildi','iletildi','okundu','basarisiz','alindi')),
  provider_id text unique,
  error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);
create index on public.whatsapp_messages (owner_id, created_at desc);
create index on public.whatsapp_messages (business_id, created_at);

-- ───────────────────────── Satışlar (IBAN ile manuel ödeme takibi)
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  business_id uuid not null,
  demo_id uuid references public.website_demos(id) on delete set null,
  package_key text not null check (package_key in ('baslangic','kurumsal','premium')),
  agreed_price integer not null check (agreed_price > 0),
  paid_amount integer not null default 0 check (paid_amount >= 0),
  payment_status text not null default 'bekleniyor' check (payment_status in ('bekleniyor','kapora','tamamlandi','alinmadi')),
  sold_at date not null default current_date,
  paid_at date,
  delivered_at date,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (paid_amount <= agreed_price),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);
create index on public.sales (owner_id, sold_at desc);

-- ───────────────────────── Entegrasyonlar (anahtarlar sunucuda şifrelenir, istemci şifreli metni bile okuyamaz)
create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('anthropic','google_places','pexels','whatsapp')),
  secret_enc text,
  secret_hint text not null default '',
  config jsonb not null default '{}',
  status text not null default 'kayitli' check (status in ('kayitli','calisiyor','hata')),
  last_error text,
  checked_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (owner_id, provider)
);

-- ═════════════════════════ Fonksiyonlar ve tetikleyiciler
create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

do $$ declare t text; begin
  foreach t in array array['settings','packages','businesses','business_research','website_templates','website_demos','opportunities','whatsapp_messages','sales','integrations'] loop
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- İlk kullanıcı sistemin sahibidir; sonraki kayıt denemeleri reddedilir.
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('esnaf_owner'));
  if exists (select 1 from public.profiles) then
    raise exception 'Bu sistem tek kullanıcılıdır; yeni kayıt kapalı.';
  end if;
  insert into public.profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  insert into public.settings (owner_id, contact_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  insert into public.packages (owner_id, key, name, tagline, price, max_pages, sort, features) values
   (new.id,'baslangic','Başlangıç','Küçük ve orta ölçekli işletmeler için profesyonel dijital vitrin',15000,5,1,
     array['En fazla 5 sayfa','Sektöre özel profesyonel tasarım','Mobil uyumlu tasarım','Standart animasyonlar','WhatsApp butonu','Google Haritalar','Temel SEO','İletişim formu','Görsel galerisi','İlk yıl alan adı ve hosting dahil']),
   (new.id,'kurumsal','Kurumsal','İşletmeye özel görsel kimlik ve yönetim paneli',20000,10,2,
     array['En fazla 10 sayfa','İşletmeye özel görsel kimlik','Özgün sayfa düzenleri ve premium tipografi','Gelişmiş animasyonlar','Filtrelenebilir hizmet / ürün bölümü ve detay sayfaları','Gelişmiş görsel galerisi','SEO optimizasyonu (yapısal veri, site haritası)','Teklif ve iletişim formları','Yönetim paneli','İlk yıl alan adı ve hosting dahil']),
   (new.id,'premium','Premium','Baştan sona özel tasarım ve online randevu altyapısı',27500,14,3,
     array['Baştan sona özel tasarım','Özgün sayfa yapıları','Gelişmiş animasyon ve sayfa geçişleri','Premium görsel sunum','Online randevu / rezervasyon sistemi','Gelişmiş yönetim paneli (ürün, randevu, mesaj)','Sektöre özel etkileşimli araçlar','Gelişmiş SEO altyapısı','Performans optimizasyonu','İlk yıl alan adı ve hosting dahil']);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create function public.owner_exists() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles) $$;

-- Satış aşamasını yalnızca ileri taşır; kazanılan/kaybedilen kayıtları oynatmaz.
create function public.advance_stage(p_business uuid, p_stage text) returns void language plpgsql set search_path = '' as $$
declare ord text[] := array['yeni','arastirma','demo','mesaj','iletisim','donus','ilgileniyor','fiyat','kazanildi'];
begin
  update public.opportunities set stage = p_stage
   where business_id = p_business and stage not in ('kazanildi','kaybedildi')
     and array_position(ord, stage) < array_position(ord, p_stage);
end $$;

create function public.on_business_created() returns trigger language plpgsql set search_path = '' as $$
begin insert into public.opportunities (owner_id, business_id) values (new.owner_id, new.id); return new; end $$;
create trigger business_created after insert on public.businesses for each row execute function public.on_business_created();

create function public.on_stage_change() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.stage is distinct from old.stage then
    new.stage_changed_at := now();
    insert into public.activities (owner_id, business_id, kind, body) values (new.owner_id, new.business_id, 'asama', old.stage || ' → ' || new.stage);
  end if;
  if new.offer_price is not null and new.offer_price is distinct from old.offer_price then new.offered_at := now(); end if;
  return new;
end $$;
create trigger stage_change before update on public.opportunities for each row execute function public.on_stage_change();

create function public.on_research_done() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'tamam' then perform public.advance_stage(new.business_id, 'arastirma'); end if;
  return new;
end $$;
create trigger research_done after insert or update of status on public.business_research for each row execute function public.on_research_done();

create function public.guard_demo() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status in ('onaylandi','yayinda') and new.customer_approved_at is null then
    raise exception 'Müşteri onayı kaydedilmeden site yayına alınamaz.';
  end if;
  return new;
end $$;
create trigger guard_demo before insert or update on public.website_demos for each row execute function public.guard_demo();

create function public.on_demo_ready() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'taslak' and (tg_op = 'INSERT' or old.status = 'uretiliyor') then
    perform public.advance_stage(new.business_id, 'demo');
    insert into public.activities (owner_id, business_id, kind, body)
      values (new.owner_id, new.business_id, 'demo', 'Web sitesi demosu oluşturuldu: ' || new.package_key || ' (sürüm ' || new.version || ')');
  end if;
  return new;
end $$;
create trigger demo_ready after insert or update of status on public.website_demos for each row execute function public.on_demo_ready();

-- WhatsApp kuralları: ret veren işletmeye ve örnek kayıtlara gönderim yok, günlük sınır var, Cloud API açık izin ister.
create function public.guard_message() returns trigger language plpgsql set search_path = '' as $$
declare b public.businesses; lim int; cnt int;
begin
  if new.direction = 'giden' and new.status = 'gonderildi' and (tg_op = 'INSERT' or old.status = 'taslak') then
    select * into b from public.businesses where id = new.business_id;
    if b.opted_out_at is not null then raise exception 'Bu işletme mesaj almak istemediğini bildirdi (RET). Gönderim engellendi.'; end if;
    if b.is_sample then raise exception 'Örnek kayıtlara mesaj gönderilemez.'; end if;
    if new.channel = 'cloud_api' and not b.whatsapp_consent then
      raise exception 'WhatsApp Business Platform üzerinden göndermek için işletmenin izni kayıtlı olmalı.';
    end if;
    perform pg_advisory_xact_lock(hashtext(new.owner_id::text || 'wa'));
    select daily_message_limit into lim from public.settings where owner_id = new.owner_id;
    select count(*) into cnt from public.whatsapp_messages
      where owner_id = new.owner_id and direction = 'giden' and id <> new.id
        and sent_at >= date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
    if cnt >= coalesce(lim, 20) then raise exception 'Günlük mesaj sınırına ulaşıldı (%).', lim; end if;
    new.sent_at := coalesce(new.sent_at, now());
  end if;
  return new;
end $$;
create trigger guard_message before insert or update on public.whatsapp_messages for each row execute function public.guard_message();

create function public.on_message() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.direction = 'gelen' then
    if tg_op = 'INSERT' then
      perform public.advance_stage(new.business_id, 'donus');
      insert into public.activities (owner_id, business_id, kind, body) values (new.owner_id, new.business_id, 'cevap', new.body);
      if upper(trim(new.body)) in ('RET','RED','İPTAL','IPTAL','DUR','STOP') then
        update public.businesses set opted_out_at = now(), whatsapp_consent = false where id = new.business_id and opted_out_at is null;
      end if;
    end if;
  elsif new.status = 'taslak' then
    perform public.advance_stage(new.business_id, 'mesaj');
  elsif new.status = 'gonderildi' and (tg_op = 'INSERT' or old.status = 'taslak') then
    perform public.advance_stage(new.business_id, 'iletisim');
    insert into public.activities (owner_id, business_id, kind, body) values (new.owner_id, new.business_id, 'mesaj', new.body);
  end if;
  return new;
end $$;
create trigger message_flow after insert or update on public.whatsapp_messages for each row execute function public.on_message();

create function public.normalize_sale() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.payment_status = 'tamamlandi' then
    new.paid_amount := new.agreed_price; new.paid_at := coalesce(new.paid_at, current_date);
  else
    new.paid_at := null;
    if new.payment_status in ('bekleniyor','alinmadi') then new.paid_amount := 0;
    elsif new.payment_status = 'kapora' and new.paid_amount <= 0 then raise exception 'Kapora tutarını girin.';
    end if;
  end if;
  return new;
end $$;
create trigger normalize_sale before insert or update on public.sales for each row execute function public.normalize_sale();

create function public.on_sale() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.opportunities set stage = 'kazanildi', package_key = new.package_key where business_id = new.business_id;
  end if;
  if tg_op = 'INSERT' or new.payment_status is distinct from old.payment_status then
    insert into public.activities (owner_id, business_id, kind, body)
      values (new.owner_id, new.business_id, 'odeme', 'Ödeme durumu: ' || new.payment_status || ' (' || new.paid_amount || ' / ' || new.agreed_price || ' TL)');
  end if;
  return new;
end $$;
create trigger sale_flow after insert or update on public.sales for each row execute function public.on_sale();

create function public.count_demo_view(p_demo uuid) returns void language sql security definer set search_path = '' as
$$ update public.website_demos set view_count = view_count + 1, last_viewed_at = now() where id = p_demo $$;

-- ═════════════════════════ Row Level Security
alter table public.profiles enable row level security;
create policy "kendi profili" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "kendi profilini günceller" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

do $$ declare t text; begin
  foreach t in array array['settings','packages','businesses','business_research','website_templates','website_demos','site_submissions','opportunities','activities','whatsapp_messages','sales'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "yalnızca sahibi" on public.%I for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', t);
  end loop;
end $$;

alter table public.integrations enable row level security;
create policy "yalnızca sahibi okur" on public.integrations for select to authenticated using (owner_id = (select auth.uid()));

-- Tablo yetkileri: anonim erişim yok; entegrasyonlarda şifreli alan istemciye kapalı ve yalnızca sunucu yazar.
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on public.settings, public.packages, public.businesses, public.business_research,
  public.website_templates, public.website_demos, public.site_submissions, public.opportunities, public.activities,
  public.whatsapp_messages, public.sales to authenticated;
grant select, update on public.profiles to authenticated;
grant select (id, owner_id, provider, secret_hint, config, status, last_error, checked_at, updated_at) on public.integrations to authenticated;
grant all on all tables in schema public to service_role;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.advance_stage(uuid, text) to authenticated, service_role;
grant execute on function public.owner_exists(), public.count_demo_view(uuid) to service_role;

-- ═════════════════════════ Storage: demo görselleri (site ziyaretçileri görebilsin diye herkese açık okuma)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('demo-gorselleri', 'demo-gorselleri', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;
create policy "sahibi görsel listeler" on storage.objects for select to authenticated
  using (bucket_id = 'demo-gorselleri' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "sahibi görsel yükler" on storage.objects for insert to authenticated
  with check (bucket_id = 'demo-gorselleri' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "sahibi görsel siler" on storage.objects for delete to authenticated
  using (bucket_id = 'demo-gorselleri' and (storage.foldername(name))[1] = (select auth.uid())::text);
