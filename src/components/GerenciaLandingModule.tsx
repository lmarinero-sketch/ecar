import React, { useState, useMemo } from 'react';
import {
  ShoppingCart, Warehouse, Building2, Landmark, Users, HardHat,
  FileText, Target, CheckCircle2, ArrowRight, ShieldAlert, Truck,
  Wrench, HelpCircle, Layers, DollarSign, FileSignature,
  ClipboardCheck, ChevronDown, ChevronUp, Package, Clock, ShieldCheck,
  AlertTriangle, BookOpen, Banknote, Rocket, CheckSquare, Wallet, PackageCheck, Fuel, ClipboardList, Inbox
} from 'lucide-react';
import { useAppStore } from '../store/useStore';
import {
  useProjects,
  useEmployees,
  useInventoryItems,
  usePurchaseRequests,
  usePurchaseOrders,
  useWeeklyPayments,
  useFuelVehicles,
} from '../hooks/useData';
import type { ModuleId } from '../lib/types';

export type GerenciaKey = 'compras' | 'logistics' | 'obra' | 'finanzas' | 'rrhh';

interface GerenciaConfig {
  title: string;
  subtitle: string;
  gerenciaLabel: string;
  emoji: string;
  gradient: string;
  bgBadge: string;
  textBadge: string;
  borderBadge: string;
  icon: React.ElementType;
  overview: string;
  flowSteps: { step: string; title: string; desc: string; role: string; icon: React.ElementType; color: string }[];
  tools: { id: ModuleId; title: string; desc: string; icon: React.ElementType; gradient: string }[];
  deliverables: { area: string; icon: React.ElementType; color: string; items: string[] }[];
  faq: { question: string; answer: string }[];
}

const GERENCIA_DATA: Record<GerenciaKey, GerenciaConfig> = {
  compras: {
    title: 'Gerencia de Compras & Abastecimiento',
    subtitle: 'Aseguramos la provisión oportuna de insumos, materiales y contrataciones al mejor costo y calidad esperada.',
    gerenciaLabel: 'Gerencia de Compras',
    emoji: '🛒',
    gradient: 'from-slate-900 via-ecar-blueDark to-ecar-blue',
    bgBadge: 'bg-blue-500/20',
    textBadge: 'text-blue-300',
    borderBadge: 'border-blue-400/30',
    icon: ShoppingCart,
    overview: 'La Gerencia de Compras centraliza las solicitudes de pedidos provenientes de Obra y Logística. Cotiza con proveedores homologados, emite Órdenes de Compra (OC) u Órdenes de Trabajo (OT) y evalúa el desempeño de los proveedores para garantizar la trazabilidad técnico-económica.',
    flowSteps: [
      { step: '1', title: 'Solicitud de Pedido', desc: 'Ingreso del pedido desde Obra o derivación por falta de stock desde Logística.', role: 'Obra / Pañol', icon: Package, color: 'bg-blue-100 text-ecar-blue' },
      { step: '2', title: 'Cotización & Comparativa', desc: 'Solicitud de presupuestos a 3+ proveedores y armado de cuadro comparativo.', role: 'Analista de Compras', icon: FileText, color: 'bg-indigo-100 text-indigo-700' },
      { step: '3', title: 'Orden de Compra (OC/OT)', desc: 'Aprobación de montos según límites de jerarquía y emisión formal de OC.', role: 'Gerente de Compras', icon: FileSignature, color: 'bg-purple-100 text-purple-700' },
      { step: '4', title: 'Entrega & Conformidad', desc: 'Recepción del material en Pañol u Obra con remito y factura cotejada.', role: 'Receptor / Finanzas', icon: CheckCircle2, color: 'bg-emerald-100 text-emerald-700' },
      { step: '5', title: 'Evaluación de Proveedor', desc: 'Calificación trimestral en calidad, plazos, precio y cumplimiento fiscal.', role: 'Comité de Calidad', icon: ClipboardCheck, color: 'bg-amber-100 text-amber-700' },
    ],
    tools: [
      { id: 'purchases_inbox', title: 'Pedidos (Bandeja Unificada)', desc: 'Revisión ítem por ítem de Notas Semanales de Logística y faltantes de Obra con presupuestos adjuntos.', icon: Inbox, gradient: 'from-slate-800 to-ecar-blue' },
      { id: 'purchases', title: 'Compras & Registro de Facturas', desc: 'Carga de comprobantes, Libro IVA compras y vinculación con remitos.', icon: ShoppingCart, gradient: 'from-ecar-blue to-ecar-blue' },
      { id: 'purchase_orders', title: 'Órdenes de Compra (OC / OT)', desc: 'Emisión formal, firmas de aprobación por montos y trazabilidad de ítems.', icon: FileSignature, gradient: 'from-indigo-600 to-purple-600' },
      { id: 'supplier_eval', title: 'Evaluación de Proveedores', desc: 'Ranking de proveedores, incidencias, tiempos de entrega y nómina autorizada.', icon: ClipboardCheck, gradient: 'from-emerald-600 to-teal-600' },
    ],
    deliverables: [
      { area: 'A Gerencia de Obra', icon: Building2, color: 'bg-amber-50 border-amber-200 text-amber-900', items: ['Materiales e insumos según especificaciones en fecha', 'Subcontratos formalizados con OT aprobada', 'Seguimiento de entregas críticas en frentes'] },
      { area: 'A Gerencia de Logística', icon: Warehouse, color: 'bg-blue-50 border-blue-200 text-blue-900', items: ['Programación de arribos a Pañol central', 'Remitos de proveedores para cotejar con OC', 'Devoluciones o reclamos por insumos defectuosos'] },
      { area: 'A Adm. y Finanzas', icon: Landmark, color: 'bg-emerald-50 border-emerald-200 text-emerald-900', items: ['Facturas conformadas con OC y remito adjunto', 'Condiciones de pago acordadas con proveedores', 'Proyección de vencimientos comerciales'] },
    ],
    faq: [
      { question: '¿Cómo se solicita una compra urgente?', answer: 'Se debe cargar en el módulo de Pedidos marcando la prioridad "Urgente" e indicando el motivo fundado. Notificará automáticamente a Compras.' },
      { question: '¿Quién autoriza una Orden de Compra?', answer: 'Montos menores son aprobados por el Jefe de Compras; montos superiores a la escala fijada requieren la firma de Gerencia General o Administración.' },
      { question: '¿Qué pasa si el proveedor entrega menos de lo pedido?', answer: 'El receptor registra una "Entrega Parcial" en el remito. Compras mantendrá la OC abierta únicamente por el saldo pendiente.' },
    ]
  },

  logistics: {
    title: 'Gerencia de Logística, Pañol y Flota',
    subtitle: 'Administramos los recursos físicos, inventarios, maquinaria y transporte garantizando la operatividad de cada obra.',
    gerenciaLabel: 'Gerencia de Logística',
    emoji: '📦',
    gradient: 'from-slate-900 via-slate-800 to-slate-700',
    bgBadge: 'bg-sky-500/20',
    textBadge: 'text-sky-300',
    borderBadge: 'border-sky-400/30',
    icon: Warehouse,
    overview: 'La Gerencia de Logística custodia el stock en Pañol central y depósitos de obra, gestiona la trazabilidad tripartita de pedidos (Obra ➔ Pañol ➔ Recepción) con descuento automático de stock, auditoría completa en Kardex (quién, cuándo y a qué obra), emisión de PDFs oficiales ECAR (Solicitud, Remito y Acta de Recepción), y la administración de flota vehicular con GPS y partes diarios por QR.',
    flowSteps: [
      { step: '1', title: 'Solicitud de Pedido (Obra)', desc: 'Requisición de materiales desde la obra o vía WhatsApp con Rombo. Genera PDF Solicitud.', role: 'Obra / Capataz', icon: PackageCheck, color: 'bg-sky-100 text-sky-700' },
      { step: '2', title: 'Despacho & Descuento Stock', desc: 'Pañol declara las cantidades enviadas. El sistema descuenta stock automáticamente.', role: 'Pañolero Central', icon: Layers, color: 'bg-blue-100 text-blue-700' },
      { step: '3', title: 'Auditoría Kardex & Derivación', desc: 'Registra egreso con fecha, hora, responsable y pedido. Saldos faltantes pasan a Compras.', role: 'Logística', icon: Truck, color: 'bg-indigo-100 text-indigo-700' },
      { step: '4', title: 'Recepción & Conformidad Obra', desc: 'Recepción en campo con verificación física, observaciones y firma de Acta PDF.', role: 'Receptor de Obra', icon: CheckCircle2, color: 'bg-emerald-100 text-emerald-700' },
      { step: '5', title: 'Flota, Mantenimiento & QR', desc: 'Escaneo de QR vehicular, carga de Km, validez VTV, combustible y talleres.', role: 'Chofer / Taller', icon: Wrench, color: 'bg-purple-100 text-purple-700' },
    ],
    tools: [
      { id: 'weekly_order_notes', title: 'Notas de Pedido Semanales', desc: 'Carga semanal de materiales, insumos y servicios con presupuestos adjuntos hacia Compras.', icon: ClipboardList, gradient: 'from-slate-800 to-ecar-blue' },
      { id: 'fleet', title: 'Flota y Maquinaria', desc: 'Unidades operativas, alertas de mantenimiento, seguro/VTV y partes QR.', icon: Truck, gradient: 'from-blue-600 to-indigo-600' },
      { id: 'fuel', title: 'Combustible y Lubricantes', desc: 'Registro de cargas, batanes, tickets térmicos 58mm y validación.', icon: Fuel, gradient: 'from-sky-600 to-blue-700' },
      { id: 'inventory', title: 'Inventario y Pañol (Kardex)', desc: 'Stock físico, descuento automático, estanterías A–E y herramientas.', icon: Package, gradient: 'from-slate-700 to-slate-900' },
      { id: 'purchase_requests', title: 'Pedidos de Obra', desc: 'Trazabilidad tripartita (Solicitado vs Enviado vs Recibido) y PDFs ECAR.', icon: PackageCheck, gradient: 'from-amber-600 to-orange-600' },
      { id: 'logistics', title: 'Logística de Envíos', desc: 'Creación de remitos, asignación de chofer, estado en tránsito y recepción.', icon: Warehouse, gradient: 'from-teal-600 to-emerald-700' },
    ],
    deliverables: [
      { area: 'A Gerencia de Obra', icon: Building2, color: 'bg-amber-50 border-amber-200 text-amber-900', items: ['Materiales despachados a tiempo con remito firmado', 'Remitos PDF y Actas de Recepción con conformidad', 'Maquinaria asignada con parte diario al día'] },
      { area: 'A Gerencia de Compras', icon: ShoppingCart, color: 'bg-blue-50 border-blue-200 text-blue-900', items: ['Saldos faltantes de pedidos derivados automáticamente', 'Alertas de stock mínimo para reposición preventiva', 'Reporte de calidad de herramientas recibidas'] },
      { area: 'A Adm. y Finanzas', icon: Landmark, color: 'bg-emerald-50 border-emerald-200 text-emerald-900', items: ['Kardex auditado de movimientos con responsable, fecha y hora', 'Rendición de cargas de combustible y peajes', 'Inventario valorizado anual/mensual'] },
    ],
    faq: [
      { question: '¿Cómo funciona la trazabilidad tripartita de pedidos?', answer: 'Obra solicita materiales, Pañol declara lo despachado y Obra confirma la recepción. El sistema compara automáticamente las 3 cantidades para detectar faltantes.' },
      { question: '¿Cómo se descuenta el stock del Pañol?', answer: 'El descuento de stock es 100% automático al momento en que Pañol confirma el despacho en la pantalla de Pedidos. Se actualiza el inventario y se audita la salida en el Kardex.' },
      { question: '¿Quién queda registrado en los movimientos de Kardex?', answer: 'Cada movimiento guarda la fecha, hora exacta, nombre del pañolero responsable, obra de destino y código de pedido (PED-XXXX).' },
      { question: '¿Cómo se descargan los PDFs oficiales ECAR?', answer: 'Desde cada tarjeta de pedido podés hacer clic en "PDF Solicitud", "PDF Remito" o "PDF Acta Recepción". Todos vienen con estética institucional ECAR y firmas.' },
    ]
  },

  obra: {
    title: 'Gerencia de Obras & Ejecución Técnica',
    subtitle: 'Planificamos, coordinamos y supervisamos la construcción en campo garantizando productividad, rendimientos, seguridad laboral y calidad certificada.',
    gerenciaLabel: 'Gerencia de Obras',
    emoji: '🏗️',
    gradient: 'from-slate-900 via-amber-950 to-amber-900',
    bgBadge: 'bg-amber-500/20',
    textBadge: 'text-amber-300',
    borderBadge: 'border-amber-400/30',
    icon: Building2,
    overview: 'La Gerencia de Obras es el núcleo operativo de ECAR. Conduce la ejecución de infraestructura urbana, redes de gas, saneamiento, agua potable, tendidos subterráneos y obras viales. Integra en un circuito continuo el control de estado de obra (Activa, Pausada, Finalizada), la estructura WBS y cronograma Gantt, el reporte diario de campo con precarga inteligente de tareas y clonación de cuadrilla diaria, el control de rendimientos reales (método Roque), el cumplimiento de Seguridad & Higiene (Decreto 911/96 con emisión de informes semanales formales), el aseguramiento de la Calidad (protocolos técnicos, checklists con score % y Punch List), y la gestión de RFI y adicionales de obra para una certificación fluida con el comitente.',
    flowSteps: [
      { step: '1', title: 'Planificación WBS & Cronograma', desc: 'Estructuración analítica del proyecto en fases, tareas, fechas límite e hitos críticos de avance físico.', role: 'Jefe de Obra / Of. Técnica', icon: Target, color: 'bg-amber-100 text-amber-800' },
      { step: '2', title: 'Parte Diario & Rendimientos', desc: 'Carga de cuadrillas, clima, fotos de avance, maquinaria y metros lineales reales ejecutados (Rendimientos Roque).', role: 'Capataz / Jefe de Frente', icon: Clock, color: 'bg-blue-100 text-blue-700' },
      { step: '3', title: 'Seguridad & Higiene en Frente', desc: 'Auditoría Dec. 911/96, retiro de material a >0.60m en zanja, control de EPP y reporte semanal con grilla fotográfica.', role: 'Prevencionista HyS / Inspector', icon: ShieldAlert, color: 'bg-red-100 text-red-700' },
      { step: '4', title: 'Calidad, Ensayos & Punch List', desc: 'Protocolos de prueba (PEAD, hormigón), checklists de liberación con score % y resolución de observaciones de campo.', role: 'Responsable de Calidad', icon: CheckSquare, color: 'bg-emerald-100 text-emerald-700' },
      { step: '5', title: 'Adicionales, RFI & Certificación', desc: 'Aclaración de dudas técnicas (RFI), valorización de adicionales de obra y emisión de medición mensual para cobro.', role: 'Oficina Técnica / Dirección', icon: Layers, color: 'bg-purple-100 text-purple-700' },
    ],
    tools: [
      { id: 'wbs', title: 'Planificación WBS & Cronograma', desc: 'Diagrama de Gantt interactivo, desglose de tareas, fechas e hitos de avance físico ponderado %.', icon: Target, gradient: 'from-amber-600 to-orange-600' },
      { id: 'field', title: 'Parte Diario & Rendimientos', desc: 'Carga diaria de cuadrillas, clima, fotos georreferenciadas y planilla de Rendimientos Reales (Roque).', icon: Clock, gradient: 'from-blue-600 to-cyan-600' },
      { id: 'scope_changes', title: 'Adicionales & Cambios de Alcance', desc: 'Registro de trabajos adicionales no previstos, cómputos métricos, valorización y solicitud de adenda.', icon: Layers, gradient: 'from-purple-600 to-indigo-600' },
      { id: 'safety', title: 'Seguridad & Higiene (Dec. 911/96)', desc: 'Auditoría en zanjas, entrega de EPP, incidentes e informes semanales oficiales listos para presentar.', icon: ShieldAlert, gradient: 'from-red-600 to-rose-700' },
      { id: 'quality', title: 'Calidad e Inspecciones', desc: 'Checklists de cierre de etapa con score %, inspecciones por especialidad y seguimiento de Punch List.', icon: CheckSquare, gradient: 'from-emerald-600 to-teal-600' },
      { id: 'rfi', title: 'Consultas de Obra (RFI)', desc: 'Canal formal con el proyectista y comitente, midiendo impacto en costos ($) y días de atraso.', icon: BookOpen, gradient: 'from-indigo-600 to-blue-700' },
      { id: 'nonconformities', title: 'No Conformidades (CNC)', desc: 'Registro formal de desvíos graves, plan de acción correctiva, costo de no calidad y cierre auditado.', icon: AlertTriangle, gradient: 'from-rose-600 to-pink-600' },
      { id: 'documents', title: 'Documentación & Planos', desc: 'Repositorio central de planos as-built, pliegos técnicos, actas de inicio/recepción y libros de obra.', icon: FileText, gradient: 'from-slate-700 to-slate-900' },
    ],
    deliverables: [
      { area: 'A Adm., Finanzas & Certificaciones', icon: Landmark, color: 'bg-emerald-50 border-emerald-200 text-emerald-900', items: ['Medición mensual de avance aprobada para emitir Certificado y factura', 'Horas efectivas de personal propio y subcontratos para liquidar quincenas (RRHH)', 'Expedientes de adicionales valorizados (Scope Changes) para facturación extraordinaria'] },
      { area: 'A Gerencia de Presupuestos (GPP)', icon: HardHat, color: 'bg-blue-50 border-blue-200 text-blue-900', items: ['Rendimientos reales de campo (m/día zanja, PEAD, hormigón) para calibrar futuras licitaciones', 'Consumo real de horas de maquinaria pesada e insumos vs supuestos teóricos', 'Registro de interferencias subterráneas no previstas y lecciones aprendidas'] },
      { area: 'A Gerencia de Compras & Logística', icon: Warehouse, color: 'bg-sky-50 border-sky-200 text-sky-900', items: ['Requerimientos anticipados de materiales críticos según avance del WBS', 'Conformidad y firmas de remitos de entrega de materiales en frente de obra', 'Reporte de novedades, estado de herramientas y aviso de desmovilización de equipos'] },
    ],
    faq: [
      { question: '¿Cómo marco una obra como finalizada o cambio su estado?', answer: 'En Planificación WBS, seleccioná la obra en el portfolio. En la barra superior verás el selector interactivo de Estado: 🟢 Obra Activa, 🟡 Obra Pausada o 🏁 Obra Finalizada. Al cambiarlo a Finalizada, el sistema la archiva de la operativa diaria automáticamente.' },
      { question: '¿Cómo agilizo la carga del Parte Diario para no repetir lo mismo cada día?', answer: 'Tenés dos aceleradores: 1) El botón "⚡ Precargar Tareas de Hoy" en el formulario del parte vuelca en 1 clic todas las tareas e incidentes del día sin que tengas que tipear; 2) En la pestaña "Personal", el botón verde "⚡ Copiar Cuadrilla Anterior" replica la nómina de operarios del día previo con sus 8 hs estándar en un solo clic.' },
      { question: '¿Quién debe completar el Parte Diario y en qué momento?', answer: 'El Capataz o el Jefe de Obra debe cargarlo al finalizar cada jornada desde su celular o computadora. Es indispensable cargar el personal presente (base para liquidación de quincenas), las novedades de maquinaria, el clima, fotos de avance y los metros producidos en la pestaña de Rendimientos (Roque).' },
      { question: '¿Cómo funciona el control de Rendimientos de Obra (método Roque)?', answer: 'En la pestaña "Rendimientos de Obra" del Parte Diario se registran los metros lineales de zanjeo, tendido de cañería PEAD, tapada y electrofusión por tramo o progresiva. El sistema calcula los metros por operario, compara lo producido con la meta programada y alerta tempranamente sobre desvíos o cuellos de botella.' },
      { question: '¿Cómo asignar múltiples maquinarias o corregir errores en tareas?', answer: 'En Rendimientos & Tareas, podés seleccionar varios vehículos o equipos de la flota que se muestran como badges. Además, cada tarea cuenta con un botón ✏️ para editar cualquier texto, cuadrilla o cantidad planificada/real sin tener que rehacerla.' },
      { question: '¿Cómo está estructurado el nuevo módulo unificado de Calidad e Inspecciones?', answer: 'Unifica tres herramientas clave: 1) Checklists de Etapa (auditorías técnicas por tarea WBS con score % de cumplimiento), 2) Inspecciones de Campo por especialidad (Estructura, Eléctrica, PEAD, Gas, etc.), y 3) Punch List para gestionar y verificar la reparación de observaciones antes de liberar cada frente.' },
      { question: '¿Cómo se elaboran y presentan los Informes Semanales de Higiene y Seguridad?', answer: 'Desde el módulo de Seguridad se accede al panel de informes semanales (Dec. 911/96 y Res. SRT 905/15). Se registran las charlas operativas, control de EPP, retiro de material a >0.60m del borde de zanja y se adjunta la grilla fotográfica cuádruple con epígrafes técnicos, generando un PDF formal con firmas para OSSE, comitentes o ART.' },
      { question: '¿Cómo se tramita un trabajo adicional no previsto (Scope Change)?', answer: 'Ingresá al módulo "Adicionales", cargá la descripción técnica, cómputo métrico de materiales y mano de obra, y documentación de respaldo (fotos, croquis). Una vez valorizado, se remite a la comitente para firma de orden de servicio o adenda contractual antes de ejecutar tareas que impliquen mayor costo.' },
      { question: '¿Qué diferencia hay entre una Consulta RFI y una No Conformidad (NC)?', answer: 'Una RFI (Request for Information) es una aclaración preventiva ante interferencias, dudas de planos o especificaciones con impacto en plazo/costo. Una No Conformidad (NC) se abre ante una falla técnica real detectada que requiere acción correctiva documentada y cuantificación del Costo de la No Calidad (CNC).' },
      { question: '¿Cómo se coordina el abastecimiento entre Obra, Pañol y Compras?', answer: 'Obra solicita insumos desde Pedidos o el Parte Diario. Logística verifica stock en Pañol Central: si hay disponibilidad, despacha con remito; si no hay stock, Compras cotiza y emite la Orden de Compra (OC). Obra confirma la recepción final en el sistema completando la trazabilidad tripartita.' },
    ]
  },

  finanzas: {
    title: 'Gerencia de Administración, Finanzas & Tesorería',
    subtitle: 'Resguardamos la liquidez, administramos los cobros, ejecutamos pagos y garantizamos la salud contable-fiscal.',
    gerenciaLabel: 'Gerencia Adm. y Finanzas',
    emoji: '💼',
    gradient: 'from-emerald-950 via-emerald-900 to-teal-900',
    bgBadge: 'bg-emerald-500/20',
    textBadge: 'text-emerald-300',
    borderBadge: 'border-emerald-400/30',
    icon: Landmark,
    overview: 'La Gerencia de Administración y Finanzas administra la tesorería, el flujo de fondos (Cashflow), la emisión de Certificados de Obra ante el comitente, la liquidación semanal de jornales de obreros, las alertas impositivas/bancarias y el registro de pagos a proveedores.',
    flowSteps: [
      { step: '1', title: 'Certificación comitente', desc: 'Generación del Certificado de avance de obra e ingreso de la factura de cobro.', role: 'Oficina Técnica / Finanzas', icon: FileSignature, color: 'bg-emerald-100 text-emerald-800' },
      { step: '2', title: 'Comprobantes & ARCA', desc: 'Validación de facturas de proveedores y carga en Libro IVA compras.', role: 'Analista Contable', icon: Landmark, color: 'bg-blue-100 text-blue-700' },
      { step: '3', title: 'Alertas & Obligaciones', desc: 'Programación de vencimientos impositivos, seguros, eCheqs y servicios.', role: 'Tesorería', icon: Clock, color: 'bg-amber-100 text-amber-700' },
      { step: '4', title: 'Liquidación de Obreros', desc: 'Procesamiento semanal de recibos de sueldo UOCRA y quincenas.', role: 'Liquidación / RRHH', icon: Banknote, color: 'bg-purple-100 text-purple-700' },
      { step: '5', title: 'Ejecución de Pagos', desc: 'Pago a proveedores vía transferencia, eCheq o efectivo con recibo.', role: 'Tesorería / Gerencia', icon: DollarSign, color: 'bg-teal-100 text-teal-800' },
    ],
    tools: [
      { id: 'finances', title: 'Finanzas & Cashflow', desc: 'Posición de caja, cuentas bancarias, ingresos, egresos y proyecciones.', icon: Landmark, gradient: 'from-emerald-600 to-teal-600' },
      { id: 'obligations', title: 'Alertas & Obligaciones', desc: 'Calendario de vencimientos impositivos (ARCA), eCheqs, alquileres y servicios.', icon: Clock, gradient: 'from-amber-600 to-orange-600' },
      { id: 'certifications', title: 'Certificaciones de Obra', desc: 'Seguimiento de certificados emitidos, retenciones de garantía y cobros.', icon: FileSignature, gradient: 'from-blue-600 to-indigo-600' },
      { id: 'expenses', title: 'Gastos Operativos', desc: 'Rendiciones de caja chica, viáticos de obra y fondos a rendir.', icon: Wallet, gradient: 'from-slate-700 to-slate-900' },
      { id: 'payments', title: 'Registro de Pagos', desc: 'Ejecución de pagos a proveedores y emisión de comprobantes de retención.', icon: Banknote, gradient: 'from-teal-600 to-emerald-700' },
      { id: 'worker_payments', title: 'Pagos a Trabajadores', desc: 'Control de pagos de jornales, quincenas y recibos conformados.', icon: Users, gradient: 'from-indigo-600 to-purple-600' },
    ],
    deliverables: [
      { area: 'A Gerencia General', icon: Building2, color: 'bg-emerald-50 border-emerald-200 text-emerald-900', items: ['Tablero de Liquidez y disponibilidad de caja diaria', 'Reporte de margen neto por proyecto', 'Auditoría de pasivos comerciales y fiscales'] },
      { area: 'A Gerencia de Obra', icon: HardHat, color: 'bg-amber-50 border-amber-200 text-amber-900', items: ['Cobro de adicionales aprobado por comitente', 'Pago de quincenas de personal operativo en término', 'Fondos para caja chica de obra'] },
      { area: 'A Gerencia de Compras', icon: ShoppingCart, color: 'bg-blue-50 border-blue-200 text-blue-900', items: ['Fechas probables de pago a proveedores según cashflow', 'Retenciones impositivas calculadas', 'Pagos aplicados a Órdenes de Compra'] },
    ],
    faq: [
      { question: '¿Cómo se ingresa un eCheq para pago futuro?', answer: 'En el módulo "Alertas & Obligaciones" o en "Pagos", se registra como instrumento eCheq con su fecha de vencimiento.' },
      { question: '¿Cómo se concilia el pago de quincenas de UOCRA?', answer: 'En "Pagos a Trabajadores", se importa la nómina validada por el Parte Diario y se registran las transferencias enviadas.' },
      { question: '¿Cuándo se libera el fondo de garantía retenido?', answer: 'Se gestiona tras la Recepción Provisoria de la obra cargando el hito en el módulo "Certificaciones".' },
    ]
  },

  rrhh: {
    title: 'Gerencia de Recursos Humanos & Talento',
    subtitle: 'Desarrollamos, cuidamos y gestionamos al equipo humano de la empresa en oficina y en cada obra.',
    gerenciaLabel: 'Gerencia de RRHH',
    emoji: '👥',
    gradient: 'from-indigo-950 via-indigo-900 to-blue-900',
    bgBadge: 'bg-indigo-500/20',
    textBadge: 'text-indigo-300',
    borderBadge: 'border-indigo-400/30',
    icon: Users,
    overview: 'La Gerencia de RRHH administra el ciclo de vida del colaborador: alta de legajo, encuadramiento según convenio UOCRA o fuera de convenio, entrega documentada de indumentaria y EPP, control de ausentismo y licencias, y la liquidación periódica de haberes.',
    flowSteps: [
      { step: '1', title: 'Alta de Legajo', desc: 'Registro de datos personales, CUIL, CBU, apto médico y alta en ARCA (Mi Trabajo).', role: 'Analista de RRHH', icon: Users, color: 'bg-indigo-100 text-indigo-700' },
      { step: '2', title: 'Entrega de EPP & Ropa', desc: 'Entrega física de calzado, casco y ropa de trabajo con planilla firmada.', role: 'Pañol / RRHH', icon: ShieldCheck, color: 'bg-emerald-100 text-emerald-700' },
      { step: '3', title: 'Control Asistencia & Clima', desc: 'Seguimiento de presentismo diario, ausentismo justificado y novedades.', role: 'Oficina Técnica / RRHH', icon: Clock, color: 'bg-blue-100 text-blue-700' },
      { step: '4', title: 'Novedades de Sueldos', desc: 'Consolidación de horas extras, viáticos, presentismo y descuentos.', role: 'Liquidación de Haberes', icon: FileText, color: 'bg-purple-100 text-purple-700' },
      { step: '5', title: 'Liquidación & Recibos', desc: 'Generación de recibos digitales, depósito de sueldos y cargas sociales.', role: 'Finanzas / RRHH', icon: Banknote, color: 'bg-teal-100 text-teal-800' },
    ],
    tools: [
      { id: 'rrhh', title: 'Legajos & Personal', desc: 'Base unificada de empleados, vencimiento de documentación y asignaciones.', icon: Users, gradient: 'from-indigo-600 to-blue-600' },
      { id: 'field', title: 'Parte Diario (Presentismo)', desc: 'Asistencia diaria informada por el Capataz en el frente de obra.', icon: Clock, gradient: 'from-blue-600 to-sky-600' },
      { id: 'worker_payments', title: 'Liquidación & Recibos', desc: 'Control de importes liquidados por convenio UOCRA u oficiales.', icon: Banknote, gradient: 'from-teal-600 to-emerald-600' },
    ],
    deliverables: [
      { area: 'A Gerencia de Obra', icon: Building2, color: 'bg-amber-50 border-amber-200 text-amber-900', items: ['Trabajadores habilitados con alta médica y ART activa', 'Entrega de EPP reglamentario previo al ingreso', 'Resolución de ausentismos o relevos de cuadrilla'] },
      { area: 'A Adm. y Finanzas', icon: Landmark, color: 'bg-emerald-50 border-emerald-200 text-emerald-900', items: ['Nómina consolidada para depósito de haberes', 'Declaración de Cargas Sociales (F.931 ARCA)', 'Aportes a gremios e institutos (UOCRA / IERIC)'] },
      { area: 'A Gerencia General', icon: HardHat, color: 'bg-blue-50 border-blue-200 text-blue-900', items: ['Índices de rotación y ausentismo laboral', 'Presupuesto de masa salarial por proyecto', 'Auditoría de cumplimiento legal laboral'] },
    ],
    faq: [
      { question: '¿Cómo se registra la entrega de indumentaria?', answer: 'Ingresá al perfil del empleado en RRHH, seleccioná "Entrega de EPP" y cargá los ítems recibidos con fecha.' },
      { question: '¿Qué hacer ante una baja o renuncia?', answer: 'Actualizá el estado en el legajo a "Baja", cargá la fecha de egreso y notificá a Finanzas para la liquidación final.' },
      { question: '¿Dónde se suben los certificados médicos?', answer: 'Dentro de la pestaña "Novedades / Licencias" del empleado adjuntando el documento escaneado.' },
    ]
  }
};

export const GerenciaLandingModule: React.FC<{ gerenciaKey: GerenciaKey }> = ({ gerenciaKey }) => {
  const { setActiveModule } = useAppStore();
  const config = GERENCIA_DATA[gerenciaKey] || GERENCIA_DATA.compras;
  const IconComp = config.icon;
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  const { data: projects = [] } = useProjects();
  const { data: employees = [] } = useEmployees();
  const { data: inventoryItems = [] } = useInventoryItems();
  const { data: purchaseRequests = [] } = usePurchaseRequests();
  const { data: purchaseOrders = [] } = usePurchaseOrders();
  const { data: weeklyPayments = [] } = useWeeklyPayments();
  const { data: vehicles = [] } = useFuelVehicles();

  const liveKpis = useMemo(() => {
    if (gerenciaKey === 'finanzas') {
      const openSheets = weeklyPayments.filter((p: any) => p.status !== 'cerrado' && p.status !== 'closed').length;
      const latestDate = weeklyPayments[0]?.payment_date
        ? new Date(weeklyPayments[0].payment_date + 'T12:00:00').toLocaleDateString('es-AR')
        : 'Sin registros';
      const activeProjects = projects.filter(p => p.status === 'active').length;
      return [
        { label: 'Planillas de Pago Registradas', value: String(weeklyPayments.length), sub: `${openSheets} activas / en curso`, border: 'border-l-emerald-600', target: 'payments' as ModuleId },
        { label: 'Última Fecha de Liquidación', value: latestDate, sub: 'Pagos semanales y jornales', border: 'border-l-blue-600', target: 'worker_payments' as ModuleId },
        { label: 'Obras Activas en Certificación', value: String(activeProjects), sub: `${projects.length} proyectos totales`, border: 'border-l-indigo-600', target: 'certifications' as ModuleId },
      ];
    }
    if (gerenciaKey === 'logistics') {
      const lowStock = inventoryItems.filter(i => Number(i.min_stock) > 0 && Number(i.current_stock) <= Number(i.min_stock)).length;
      const pendingReqs = purchaseRequests.filter((r: any) => r.status === 'pendiente' || r.status === 'solicitado' || r.status === 'en_proceso').length;
      return [
        { label: 'Unidades en Flota', value: String(vehicles.length), sub: 'Vehículos, maquinaria y batanes', border: 'border-l-blue-600', target: 'fleet' as ModuleId },
        { label: 'Artículos en Pañol', value: String(inventoryItems.length), sub: lowStock > 0 ? `${lowStock} bajo stock mínimo` : 'Stock en niveles óptimos', border: lowStock > 0 ? 'border-l-amber-500' : 'border-l-emerald-600', target: 'inventory' as ModuleId },
        { label: 'Pedidos de Obra Activos', value: String(pendingReqs), sub: `${purchaseRequests.length} pedidos históricos`, border: 'border-l-indigo-600', target: 'purchase_requests' as ModuleId },
      ];
    }
    if (gerenciaKey === 'compras') {
      const pendingReqs = purchaseRequests.filter((r: any) => r.status === 'pendiente' || r.status === 'solicitado').length;
      const pendingPOs = purchaseOrders.filter((po: any) => po.status === 'pendiente' || po.status === 'borrador' || po.status === 'emitida').length;
      const lowStock = inventoryItems.filter(i => Number(i.min_stock) > 0 && Number(i.current_stock) <= Number(i.min_stock)).length;
      return [
        { label: 'Solicitudes por Cotizar', value: String(pendingReqs), sub: 'Requerimientos desde Obra/Pañol', border: 'border-l-blue-600', target: 'purchase_requests' as ModuleId },
        { label: 'Órdenes de Compra (OC/OT)', value: String(purchaseOrders.length), sub: `${pendingPOs} en seguimiento`, border: 'border-l-indigo-600', target: 'purchase_orders' as ModuleId },
        { label: 'Alertas de Reposición Pañol', value: String(lowStock), sub: 'Ítems en punto de pedido', border: lowStock > 0 ? 'border-l-red-500' : 'border-l-emerald-600', target: 'inventory' as ModuleId },
      ];
    }
    if (gerenciaKey === 'obra') {
      const activeProjects = projects.filter(p => p.status === 'active').length;
      const completedProjects = projects.filter(p => p.status === 'completed').length;
      const activeWorkers = employees.filter(e => e.employment_status === 'active').length;
      return [
        { label: 'Obras en Ejecución', value: String(activeProjects), sub: `${completedProjects} finalizadas`, border: 'border-l-amber-500', target: 'wbs' as ModuleId },
        { label: 'Personal Operativo Activo', value: String(activeWorkers), sub: 'Asignable en Parte Diario', border: 'border-l-blue-600', target: 'field' as ModuleId },
        { label: 'Pedidos de Materiales', value: String(purchaseRequests.length), sub: 'Trazabilidad Obra – Pañol', border: 'border-l-emerald-600', target: 'purchase_requests' as ModuleId },
      ];
    }
    // rrhh
    const activeEmp = employees.filter(e => e.employment_status === 'active').length;
    const drivers = employees.filter(e => e.employment_status === 'active' && e.is_driver).length;
    return [
      { label: 'Legajos Activos', value: String(activeEmp), sub: `${employees.length} registrados en total`, border: 'border-l-indigo-600', target: 'rrhh' as ModuleId },
      { label: 'Conductores Habilitados', value: String(drivers), sub: 'Con licencia registrada', border: 'border-l-blue-600', target: 'rrhh' as ModuleId },
      { label: 'Liquidaciones Emitidas', value: String(weeklyPayments.length), sub: 'Control de jornales y recibos', border: 'border-l-emerald-600', target: 'worker_payments' as ModuleId },
    ];
  }, [gerenciaKey, weeklyPayments, projects, inventoryItems, purchaseRequests, purchaseOrders, vehicles, employees]);

  return (
    <div className="space-y-5 pb-10">
      {/* Compact Clinical Hub Header */}
      <div className="clinical-module-header">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-ecar-blue border border-blue-100 flex items-center justify-center shrink-0">
            <IconComp size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-tight">
                {config.title}
              </h1>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                {config.gerenciaLabel}
              </span>
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {config.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowGuide(v => !v)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
              showGuide
                ? 'bg-blue-50 text-ecar-blue border-blue-200'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <BookOpen size={14} />
            <span>{showGuide ? 'Ocultar Guía Operativa' : 'Guía y Circuito del Área'}</span>
            {showGuide ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Live Executive KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {liveKpis.map((kpi, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setActiveModule(kpi.target)}
            className={`kpi-card p-4 border-l-4 ${kpi.border} text-left hover:border-slate-300 transition-all group`}
          >
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1">
              <span>{kpi.label}</span>
              <ArrowRight size={14} className="text-slate-300 group-hover:text-ecar-blue group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">{kpi.value}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{kpi.sub}</p>
          </button>
        ))}
      </div>

      {/* Submódulos y Accesos Directos (Above the Fold) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
            <Rocket className="text-ecar-blue" size={16} /> Módulos Operativos Directos
          </h3>
          <span className="text-xs text-slate-400">{config.tools.length} herramientas disponibles</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {config.tools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => setActiveModule(tool.id)}
              className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs hover:shadow-md hover:border-ecar-blue/40 transition-all duration-150 cursor-pointer group flex flex-col justify-between text-left"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-ecar-blue border border-blue-100 flex items-center justify-center shrink-0 group-hover:bg-ecar-blue group-hover:text-white transition-colors">
                  <tool.icon size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-bold text-slate-900 text-sm group-hover:text-ecar-blue transition-colors flex items-center justify-between gap-2">
                    <span className="truncate">{tool.title}</span>
                    <ArrowRight size={15} className="text-slate-300 group-hover:text-ecar-blue group-hover:translate-x-0.5 transition-all shrink-0" />
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">
                    {tool.desc}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Collapsible Process Flow, Deliverables & FAQ */}
      {showGuide && (
        <div className="space-y-5 pt-2 animate-in fade-in duration-150">
          <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-4 text-xs text-slate-700 leading-relaxed">
            <span className="font-bold text-slate-900 block mb-1">Alcance Operativo de la Gerencia:</span>
            {config.overview}
          </div>

          {/* Grid: Workflow Paso a Paso */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Layers className="text-ecar-blue" size={17} /> Circuito de Trabajo Paso a Paso
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Secuencia estándar de control y trazabilidad dentro de esta Gerencia.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5">
              {config.flowSteps.map((step, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className={`w-7 h-7 rounded-lg ${step.color} font-bold flex items-center justify-center text-xs tabular-nums`}>
                        {step.step}
                      </div>
                      <step.icon size={15} className="text-slate-400" />
                    </div>
                    <h4 className="font-bold text-slate-800 text-xs leading-snug">{step.title}</h4>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{step.desc}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-200/70 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {step.role}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interacción con otras Gerencias */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Users className="text-ecar-blue" size={17} /> Entregables e Interacción Inter-Gerencias
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Información auditada que esta gerencia provee al resto de la organización.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {config.deliverables.map((del, idx) => (
                <div key={idx} className={`p-4 rounded-xl border ${del.color} space-y-2.5`}>
                  <h4 className="font-bold text-xs flex items-center gap-2">
                    <del.icon size={16} /> {del.area}
                  </h4>
                  <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                    {del.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Preguntas Frecuentes FAQ (Clean Light Clinical Card) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-ecar-blue border border-blue-100 flex items-center justify-center">
                <HelpCircle size={17} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Preguntas Frecuentes y Criterios Operativos</h3>
                <p className="text-xs text-slate-500">Consultas rápidas sobre procedimientos del área.</p>
              </div>
            </div>

            <div className="space-y-2">
              {config.faq.map((item, idx) => {
                const isOpen = activeFaqIndex === idx;
                return (
                  <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden transition-colors">
                    <button
                      type="button"
                      onClick={() => setActiveFaqIndex(isOpen ? null : idx)}
                      className="w-full px-4 py-3 text-left flex items-center justify-between font-semibold text-xs text-slate-800 hover:bg-slate-100/80"
                    >
                      <span>{item.question}</span>
                      {isOpen ? <ChevronUp size={16} className="text-slate-400 shrink-0" /> : <ChevronDown size={16} className="text-slate-400 shrink-0" />}
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-3 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-200/70 bg-white">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
