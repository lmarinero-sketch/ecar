-- Migration: Nota de Pedido Semanal (Logística -> Compras) y Bandeja Unificada de Pedidos
-- Date: 2026-12-03

-- 1. Cabecera de Notas de Pedido Semanales / Pedidos a Compras
CREATE TABLE IF NOT EXISTS public.weekly_order_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT 'a0000000-0000-0000-0000-000000000001',
  code TEXT NOT NULL UNIQUE,
  origin_type TEXT NOT NULL DEFAULT 'nota_semanal' CHECK (origin_type IN ('nota_semanal', 'pedido_obra')),
  source_request_id UUID NULL REFERENCES public.purchase_requests(id) ON DELETE SET NULL,
  project_id UUID NULL REFERENCES public.projects(id) ON DELETE SET NULL,
  sector_label TEXT NOT NULL DEFAULT 'LOGÍSTICA / PAÑOL',
  week_from DATE NULL,
  week_to DATE NULL,
  order_date DATE NOT NULL DEFAULT CURRENT_DATE,
  requester_name TEXT NOT NULL DEFAULT '',
  foreman_name TEXT NULL,
  destination TEXT NOT NULL DEFAULT 'Pañol Central',
  status TEXT NOT NULL DEFAULT 'borrador' CHECK (status IN ('borrador', 'por_revisar', 'en_revision', 'aprobada', 'parcial', 'devuelta')),
  notes TEXT NULL,
  sent_at TIMESTAMPTZ NULL,
  reviewed_by TEXT NULL,
  reviewed_at TIMESTAMPTZ NULL,
  closed_at TIMESTAMPTZ NULL,
  generated_po_id UUID NULL REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  created_by TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_weekly_order_notes_status ON public.weekly_order_notes(status);
CREATE INDEX IF NOT EXISTS idx_weekly_order_notes_origin ON public.weekly_order_notes(origin_type);
CREATE INDEX IF NOT EXISTS idx_weekly_order_notes_created_at ON public.weekly_order_notes(created_at DESC);

-- 2. Ítems de la Nota de Pedido (conserva valor original solicitado + decisión de Compras)
CREATE TABLE IF NOT EXISTS public.weekly_order_note_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES public.weekly_order_notes(id) ON DELETE CASCADE,
  line_number INTEGER NOT NULL DEFAULT 1,
  inventory_item_id UUID NULL REFERENCES public.inventory_items(id) ON DELETE SET NULL,

  -- Valores originales cargados por Logística (inmutables tras envío)
  description TEXT NOT NULL,
  measure TEXT NULL,
  item_type TEXT NOT NULL DEFAULT 'insumo' CHECK (item_type IN ('insumo', 'material', 'herramienta', 'servicio')),
  requested_qty NUMERIC NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'u',
  requested_unit_price NUMERIC NOT NULL DEFAULT 0,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'alta', 'urgente')),
  reason TEXT NULL,
  logistics_notes TEXT NULL,

  -- Decisión de Compras (ítem por ítem)
  decision TEXT NOT NULL DEFAULT 'pendiente' CHECK (decision IN ('pendiente', 'aprobado', 'rechazado')),
  approved_qty NUMERIC NULL,
  approved_unit_price NUMERIC NULL,
  has_changes BOOLEAN NOT NULL DEFAULT false,
  purchase_notes TEXT NULL,
  decided_by TEXT NULL,
  decided_at TIMESTAMPTZ NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_weekly_order_note_items_note_id ON public.weekly_order_note_items(note_id, line_number);

-- 3. Presupuestos adjuntos por ítem (múltiples PDF / imagen / Excel por ítem)
CREATE TABLE IF NOT EXISTS public.weekly_order_note_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES public.weekly_order_notes(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.weekly_order_note_items(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NULL,
  file_size BIGINT NULL,
  supplier_name TEXT NULL,
  quoted_amount NUMERIC NULL,
  uploaded_by TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_weekly_order_note_quotes_item_id ON public.weekly_order_note_quotes(item_id);
CREATE INDEX IF NOT EXISTS idx_weekly_order_note_quotes_note_id ON public.weekly_order_note_quotes(note_id);

-- 4. RLS Policies
ALTER TABLE public.weekly_order_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_order_note_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_order_note_quotes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all for weekly_order_notes" ON public.weekly_order_notes;
CREATE POLICY "Allow all for weekly_order_notes"
ON public.weekly_order_notes FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all for weekly_order_note_items" ON public.weekly_order_note_items;
CREATE POLICY "Allow all for weekly_order_note_items"
ON public.weekly_order_note_items FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all for weekly_order_note_quotes" ON public.weekly_order_note_quotes;
CREATE POLICY "Allow all for weekly_order_note_quotes"
ON public.weekly_order_note_quotes FOR ALL USING (true) WITH CHECK (true);

-- 5. Storage Bucket para presupuestos adjuntos (PDF, imágenes, Excel)
INSERT INTO storage.buckets (id, name, public)
VALUES ('order-note-quotes', 'order-note-quotes', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read order-note-quotes" ON storage.objects;
CREATE POLICY "Public read order-note-quotes"
ON storage.objects FOR SELECT USING (bucket_id = 'order-note-quotes');

DROP POLICY IF EXISTS "Authenticated upload order-note-quotes" ON storage.objects;
CREATE POLICY "Authenticated upload order-note-quotes"
ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'order-note-quotes');

DROP POLICY IF EXISTS "Authenticated delete order-note-quotes" ON storage.objects;
CREATE POLICY "Authenticated delete order-note-quotes"
ON storage.objects FOR DELETE USING (bucket_id = 'order-note-quotes');
