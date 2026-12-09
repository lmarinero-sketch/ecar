-- Migration: Multi-OC Emission from Weekly Order Notes (Paso 04 & Paso 05)
-- Date: 2026-12-09

-- 1. Link purchase_orders back to weekly_order_notes (1 nota -> N OCs, una por proveedor)
ALTER TABLE public.purchase_orders
  ADD COLUMN IF NOT EXISTS weekly_order_note_id UUID NULL REFERENCES public.weekly_order_notes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_purchase_orders_weekly_order_note_id
  ON public.purchase_orders(weekly_order_note_id);

-- Backfill existing generated_po_id links so notes already closed (e.g. NP-2026-001) stay linked
UPDATE public.purchase_orders po
SET weekly_order_note_id = n.id
FROM public.weekly_order_notes n
WHERE n.generated_po_id = po.id
  AND po.weekly_order_note_id IS NULL;

-- 2. Draft delivery/payment fields on weekly_order_notes (for Paso 04 "Guardar borrador")
ALTER TABLE public.weekly_order_notes
  ADD COLUMN IF NOT EXISTS delivery_date DATE NULL,
  ADD COLUMN IF NOT EXISTS delivery_location TEXT NULL,
  ADD COLUMN IF NOT EXISTS payment_condition TEXT NULL,
  ADD COLUMN IF NOT EXISTS supplier_notes TEXT NULL;

-- 3. Per-item supplier assignment + emitted OC traceability on weekly_order_note_items
ALTER TABLE public.weekly_order_note_items
  ADD COLUMN IF NOT EXISTS assigned_supplier_id UUID NULL REFERENCES public.suppliers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_supplier_name TEXT NULL,
  ADD COLUMN IF NOT EXISTS purchase_order_id UUID NULL REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS purchase_order_number TEXT NULL;

CREATE INDEX IF NOT EXISTS idx_weekly_order_note_items_po_id
  ON public.weekly_order_note_items(purchase_order_id);
