import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Search, ArrowRight, Truck, Package, Layers, X, Fuel, Banknote, Users, Building2, ClipboardList } from 'lucide-react';
import { useFuelVehicles, useInventoryItems, useEmployees, useSuppliers, useWeeklyOrderNotes } from '../../hooks/useData';
import type { ModuleId } from '../../lib/types';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectModule: (id: ModuleId) => void;
  availableModules: Array<{ id: ModuleId; label: string; section: string }>;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onSelectModule,
  availableModules,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: vehicles = [] } = useFuelVehicles();
  const { data: items = [] } = useInventoryItems();
  const { data: employees = [] } = useEmployees();
  const { data: suppliers = [] } = useSuppliers();
  const { data: orderNotes = [] } = useWeeklyOrderNotes();

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();

    const quickShortcuts: Array<{
      key: string;
      title: string;
      subtitle: string;
      category: 'Acceso Rápido' | 'Módulos' | 'Flota' | 'Pañol' | 'RRHH' | 'Proveedores' | 'Notas / OC';
      action: () => void;
      icon: React.ElementType;
    }> = [];

    if (!q) {
      // Mostrar los módulos más usados por defecto según telemetría real
      const topIds: Array<{ id: ModuleId; title: string; subtitle: string; icon: React.ElementType }> = [
        { id: 'fuel', title: 'Control de Combustible', subtitle: 'Cargas, autorizaciones y tickets 58mm', icon: Fuel },
        { id: 'fleet', title: 'Flota y Maquinaria', subtitle: 'Unidades, mantenimiento y parte diario QR', icon: Truck },
        { id: 'payments', title: 'Control de Pagos Semanales', subtitle: 'Planillas semanales, CBU/Alias y saldos', icon: Banknote },
        { id: 'inventory', title: 'Pañol e Inventario', subtitle: 'Stock general, movimientos y remitos', icon: Package },
        { id: 'worker_payments', title: 'Pago a Trabajadores', subtitle: 'Liquidación de cuadrillas y nómina', icon: Layers },
      ];
      topIds.forEach((shortcut) => {
        if (availableModules.some((m) => m.id === shortcut.id)) {
          quickShortcuts.push({
            key: `top-${shortcut.id}`,
            title: shortcut.title,
            subtitle: shortcut.subtitle,
            category: 'Acceso Rápido',
            icon: shortcut.icon,
            action: () => {
              onSelectModule(shortcut.id);
              onClose();
            },
          });
        }
      });
    }

    const matchedModules = availableModules
      .filter((m) => !q || m.label.toLowerCase().includes(q) || m.section.toLowerCase().includes(q))
      .slice(0, q ? 8 : 6)
      .map((m) => ({
        key: `mod-${m.id}`,
        title: m.label,
        subtitle: m.section || 'Módulo del sistema',
        category: 'Módulos' as const,
        icon: Layers,
        action: () => {
          onSelectModule(m.id);
          onClose();
        },
      }));

    const matchedVehicles = q.length >= 2
      ? vehicles
          .filter(
            (v) =>
              (v.code || '').toLowerCase().includes(q) ||
              (v.description || '').toLowerCase().includes(q) ||
              (v.plate || '').toLowerCase().includes(q)
          )
          .slice(0, 4)
          .map((v) => ({
            key: `veh-${v.id}`,
            title: `${v.code} — ${v.description}`,
            subtitle: v.plate ? `Patente: ${v.plate} · Abrir en Flota` : 'Unidad de Flota · Abrir listado',
            category: 'Flota' as const,
            icon: Truck,
            action: () => {
              try {
                const url = new URL(window.location.href);
                url.searchParams.set('filtro', 'all');
                window.history.replaceState({}, '', url.toString());
              } catch {
                // ignore
              }
              onSelectModule('fleet');
              onClose();
            },
          }))
      : [];

    const matchedItems = q.length >= 2
      ? (items || [])
          .filter(
            (i) =>
              (i.name || '').toLowerCase().includes(q) ||
              (i.item_code || '').toLowerCase().includes(q) ||
              (i.barcode || '').toLowerCase().includes(q)
          )
          .slice(0, 4)
          .map((i) => ({
            key: `itm-${i.id}`,
            title: i.name,
            subtitle: `Stock: ${i.current_stock} ${i.unit} · Depósito: ${i.deposit || 'ROQUE'}`,
            category: 'Pañol' as const,
            icon: Package,
            action: () => {
              onSelectModule(i.is_tool ? 'tools' : 'inventory');
              onClose();
            },
          }))
      : [];

    const matchedEmployees = q.length >= 2
      ? (employees || [])
          .filter(
            (e) =>
              (e.full_name || '').toLowerCase().includes(q) ||
              (e.cuil || '').toLowerCase().includes(q) ||
              (e.dni || '').toLowerCase().includes(q) ||
              (e.legajo || '').toLowerCase().includes(q)
          )
          .slice(0, 4)
          .map((e) => ({
            key: `emp-${e.id}`,
            title: e.full_name,
            subtitle: `Legajo: ${e.legajo || '—'} · CUIL: ${e.cuil || '—'} · Abrir en RRHH`,
            category: 'RRHH' as const,
            icon: Users,
            action: () => {
              onSelectModule('rrhh');
              onClose();
            },
          }))
      : [];

    const matchedSuppliers = q.length >= 2
      ? (suppliers || [])
          .filter(
            (s) =>
              (s.name || '').toLowerCase().includes(q) ||
              (s.commercial_name || '').toLowerCase().includes(q) ||
              (s.cuit || '').toLowerCase().includes(q)
          )
          .slice(0, 4)
          .map((s) => ({
            key: `sup-${s.id}`,
            title: s.name,
            subtitle: `CUIT: ${s.cuit || '—'} · Abrir en Compras`,
            category: 'Proveedores' as const,
            icon: Building2,
            action: () => {
              onSelectModule('purchases');
              onClose();
            },
          }))
      : [];

    const matchedNotes = q.length >= 2
      ? (orderNotes || [])
          .filter((n) => {
            const poMatch = (n.purchase_orders || []).some(po =>
              (po.po_number || '').toLowerCase().includes(q) ||
              (po.supplier_name || '').toLowerCase().includes(q)
            );
            return (
              n.code.toLowerCase().includes(q) ||
              (n.sector_label || '').toLowerCase().includes(q) ||
              (n.requester_name || '').toLowerCase().includes(q) ||
              poMatch
            );
          })
          .slice(0, 4)
          .map((n) => ({
            key: `note-${n.id}`,
            title: `${n.code} — ${n.sector_label}`,
            subtitle: `Solicitante: ${n.requester_name || '—'} · Estado: ${n.status}`,
            category: 'Notas / OC' as const,
            icon: ClipboardList,
            action: () => {
              onSelectModule(availableModules.some(m => m.id === 'weekly_order_notes') ? 'weekly_order_notes' : 'purchases_inbox');
              onClose();
            },
          }))
      : [];

    return [
      ...quickShortcuts,
      ...matchedModules,
      ...matchedNotes,
      ...matchedVehicles,
      ...matchedItems,
      ...matchedEmployees,
      ...matchedSuppliers,
    ];
  }, [query, availableModules, vehicles, items, employees, suppliers, orderNotes, onSelectModule, onClose]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        results[selectedIndex].action();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, results, selectedIndex, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[99995] bg-slate-900/50 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search size={18} className="text-ecar-blue shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ir a módulo, buscar patente/vehículo o artículo de pañol..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[56vh] overflow-y-auto py-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No se encontraron módulos, vehículos ni artículos para "{query}".
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.key}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={item.action}
                  className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-slate-100 dark:bg-slate-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-ecar-blue text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                      {item.category}
                    </span>
                    <ArrowRight size={13} className={isSelected ? 'text-ecar-blue' : 'text-slate-300'} />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>↑↓ para navegar · Enter para abrir · Esc para cerrar</span>
          <span className="font-mono">Ctrl + K</span>
        </div>
      </div>
    </div>,
    document.body
  );
};
