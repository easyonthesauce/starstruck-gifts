-- Products
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  price integer not null, -- stored in pence/cents
  stock_quantity integer not null default 0,
  images text[] not null default '{}',
  category text not null default 'general',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Orders
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  stripe_session_id text unique,
  customer_email text not null,
  customer_name text not null default '',
  status text not null default 'pending' check (status in ('pending','paid','fulfilled','refunded','cancelled')),
  items jsonb not null default '[]',
  total integer not null,
  shipping_address jsonb,
  created_at timestamptz not null default now()
);

-- Contact messages
create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(),
  customer_email text not null,
  customer_name text not null default '',
  order_id uuid references orders(id),
  subject text not null,
  body text not null,
  status text not null default 'open' check (status in ('open','replied','closed')),
  reply text,
  created_at timestamptz not null default now()
);

-- Blog posts
create table if not exists blog_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  content text not null default '',
  excerpt text not null default '',
  published boolean not null default false,
  created_at timestamptz not null default now()
);

-- Agent audit log
create table if not exists agent_logs (
  id uuid primary key default gen_random_uuid(),
  agent text not null check (agent in ('product','customer_service','marketing','ops')),
  action text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Auto-update updated_at on products
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_updated_at
  before update on products
  for each row execute function set_updated_at();

-- Row-level security (public read on active products and published posts)
alter table products enable row level security;
alter table orders enable row level security;
alter table contact_messages enable row level security;
alter table blog_posts enable row level security;
alter table agent_logs enable row level security;

create policy "public can read active products"
  on products for select using (is_active = true);

create policy "public can read published posts"
  on blog_posts for select using (published = true);

-- Service role bypasses RLS for agent writes
