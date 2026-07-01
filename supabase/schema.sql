-- products（商品マスタ）
CREATE TABLE products (
  id                  int PRIMARY KEY,
  name                text NOT NULL,
  size_mm             text,
  unit_price          numeric,
  alias               text,
  count_per_strand    numeric,
  cost_per_bead       numeric,
  retail_per_bead     numeric,
  single_bead_price   numeric,
  ten_bead_price      numeric,
  created_at          timestamptz DEFAULT now(),
  updated_at          timestamptz DEFAULT now()
);

-- purchases（仕入れ履歴）
CREATE TABLE purchases (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    int REFERENCES products(id),
  quantity      int NOT NULL,
  unit_cost     numeric NOT NULL,
  purchased_at  date NOT NULL,
  memo          text,
  created_at    timestamptz DEFAULT now()
);

-- bracelet_designs（ブレスデザイン）
CREATE TABLE bracelet_designs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name            text NOT NULL,
  memo            text,
  version         int DEFAULT 1,
  cost_total      numeric,
  markup_rate     numeric,
  rounding_note   text,
  price           numeric,
  price_reasoning text,
  priced_by       text,
  priced_at       timestamptz DEFAULT now(),
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

-- design_items（使用玉の明細・スナップショット）
CREATE TABLE design_items (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  design_id     uuid REFERENCES bracelet_designs(id) ON DELETE CASCADE,
  product_id    int REFERENCES products(id),
  product_name  text NOT NULL,
  size_mm       text,
  quantity      int NOT NULL,
  unit_cost     numeric NOT NULL,
  subtotal      numeric GENERATED ALWAYS AS (unit_cost * quantity) STORED
);

-- price_history（価格変更履歴）
CREATE TABLE price_history (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  design_id       uuid REFERENCES bracelet_designs(id) ON DELETE CASCADE,
  old_price       numeric,
  new_price       numeric,
  old_markup_rate numeric,
  new_markup_rate numeric,
  reason          text,
  changed_by      text,
  changed_at      timestamptz DEFAULT now()
);

-- インデックス
CREATE INDEX ON products(name);
CREATE INDEX ON products(alias);
CREATE INDEX ON bracelet_designs(name);
CREATE INDEX ON design_items(design_id);
CREATE INDEX ON price_history(design_id);
