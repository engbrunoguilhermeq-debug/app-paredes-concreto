-- =====================================================================
-- App Parede de Concreto - Modelo de dados (Etapa 1)
-- Banco: PostgreSQL (Supabase)
-- Códigos de obra seguem o HCS (ex.: '107' Santa Chiara)
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- Usuários e perfis ----------------------------------------
create type perfil_usuario as enum ('admin', 'analista', 'engenheiro', 'estagiario');

create table usuarios (
  id               uuid primary key default gen_random_uuid(),
  auth_id          uuid unique,                -- id do login Microsoft (Supabase Auth)
  nome             text not null,
  email            text not null unique,
  telefone         text,
  perfil           perfil_usuario not null,
  aprova_manutencao boolean not null default false,  -- só 1 admin marcado
  recebe_relatorio  boolean not null default false,
  ativo            boolean not null default true,
  criado_em        timestamptz not null default now()
);
create unique index um_aprovador on usuarios (aprova_manutencao) where aprova_manutencao;

-- ---------- Empreiteiros e funcionários ------------------------------
create table empreiteiros (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  telefone    text not null,
  razao_social text, cnpj text, email text,
  servicos    text[] not null default '{parede}',  -- parede | eletrica | hidraulica
  criado_em   timestamptz not null default now()
);

create type funcao_func as enum ('oficial', 'ajudante');

create table funcionarios (
  id             uuid primary key default gen_random_uuid(),
  empreiteiro_id uuid not null references empreiteiros(id),
  nome           text not null,
  funcao         funcao_func not null,
  ativo          boolean not null default true
);

-- ---------- Jogos de forma -------------------------------------------
create table jogos_forma (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null unique,     -- 'Jogo 1'
  tipologia   text not null,            -- 'Tipologia 01'
  fornecedor  text not null default 'SH',
  material    text not null default 'Alumínio'
);

-- ---------- Obras ----------------------------------------------------
create type modo_execucao as enum ('pavimento_completo', 'meia_torre');

create table obras (
  id                 uuid primary key default gen_random_uuid(),
  codigo_hcs         text not null unique,
  nome               text not null,
  endereco           text,
  cidade             text not null default 'Curitiba',
  uf                 char(2) not null default 'PR',
  tipologia          text,
  data_inicio_obra   date,
  data_inicio_forma  date,              -- 1º ciclo previsto (plano)
  jogo_id            uuid references jogos_forma(id),
  ordem_no_jogo      int,               -- posição na sequência do jogo
  modo               modo_execucao not null default 'pavimento_completo',
  empreiteiro_parede_id     uuid references empreiteiros(id),
  empreiteiro_eletrica_id   uuid references empreiteiros(id),
  empreiteiro_hidraulica_id uuid references empreiteiros(id),
  curva_inicial      text not null default 'novo',  -- novo | transicao
  engenheiro_id      uuid references usuarios(id),
  estagiario_id      uuid references usuarios(id),
  status             text not null default 'planejada', -- planejada | execucao | concluida
  criado_em          timestamptz not null default now()
);

create table blocos (
  id             uuid primary key default gen_random_uuid(),
  obra_id        uuid not null references obras(id) on delete cascade,
  nome           text not null,           -- 'A', 'B', 'C'
  pavimentos     int not null,            -- inclui térreo
  aptos_por_pav  int not null,
  platibandas    int not null default 0,  -- concretagens de platibanda do bloco
  ordem          int not null,            -- ordem de ataque
  unique (obra_id, nome)
);

-- Tipo de ciclo por bloco (ex.: B1 = 101/102 + corredor + hall)
create table ciclos_tipo (
  id         uuid primary key default gen_random_uuid(),
  bloco_id   uuid not null references blocos(id) on delete cascade,
  codigo     text not null,               -- 'B1'
  ordem      int not null,                -- ordem dentro do pavimento
  finais     int[] not null,              -- finais dos aptos: {1,2} -> 101/102, 201/202...
  extras     text[] not null default '{}',-- escada | corredor | hall_elevador
  fase       int not null default 1,      -- 1 ou 2 (meia torre)
  volume_m3  numeric,                     -- quantitativo (Bloco 12)
  unique (bloco_id, codigo)
);

-- ---------- Concreto (especificações por intervalo de pavimentos) ----
create table concretos_spec (
  id            uuid primary key default gen_random_uuid(),
  obra_id       uuid not null references obras(id) on delete cascade,
  nome          text not null,
  fck_mpa       numeric, desforma_mpa numeric,
  tipo          text, slump_cm numeric, espalhamento_cm numeric,
  fibra_aditivos text, classe_agressividade text,
  pav_inicio    int not null, pav_fim int not null,
  bloco_id      uuid references blocos(id)   -- null = todos os blocos
);

-- ---------- Calendário -----------------------------------------------
create table feriados (
  id      uuid primary key default gen_random_uuid(),
  data    date not null,
  nome    text not null,
  escopo  text not null,          -- nacional | estadual | municipal
  uf      char(2), cidade text,
  unique (data, escopo, uf, cidade)
);

-- ---------- Registro diário ------------------------------------------
create table concretagens (
  id                uuid primary key default gen_random_uuid(),
  obra_id           uuid not null references obras(id),
  data              date not null,
  bloco_id          uuid not null references blocos(id),
  pavimento         int,                    -- null quando for só platibanda
  ciclo_tipo_id     uuid references ciclos_tipo(id),
  platibanda        boolean not null default false,
  volume_previsto_m3 numeric, volume_real_m3 numeric,
  hora_inicio time, hora_fim time,
  vazamento         boolean not null default false,
  vazamento_m3      numeric,
  nivel_laser       boolean,
  observacoes       text,
  fotos             text[] not null default '{}',
  registrado_por    uuid references usuarios(id),
  criado_em         timestamptz not null default now()
);

create table dias_sem_concretagem (
  id        uuid primary key default gen_random_uuid(),
  obra_id   uuid not null references obras(id),
  data      date not null,
  motivo    text not null,  -- chuva | concreto | checklist | equipe | forma | outro
  observacao text,
  registrado_por uuid references usuarios(id),
  unique (obra_id, data)
);

create type grupo_equipe as enum ('montagem', 'armacao', 'eletrica', 'hidraulica', 'andaime');

create table chamada (
  id             uuid primary key default gen_random_uuid(),
  obra_id        uuid not null references obras(id),
  data           date not null,
  grupo          grupo_equipe not null,
  funcionario_id uuid not null references funcionarios(id),
  presente       boolean not null default true,
  unique (obra_id, data, grupo, funcionario_id)
);

-- ---------- Histórico de alterações (30 dias / admin) ----------------
create table historico (
  id         bigserial primary key,
  tabela     text not null, registro_id uuid not null,
  usuario_id uuid references usuarios(id),
  antes      jsonb, depois jsonb,
  em         timestamptz not null default now()
);

-- Regra: usuários não-admin só alteram registros com até 30 dias
create or replace function pode_editar(p_data date) returns boolean
language sql stable as $$
  select (current_date - p_data) <= 30
      or exists (select 1 from usuarios u where u.auth_id = auth.uid() and u.perfil = 'admin');
$$;
