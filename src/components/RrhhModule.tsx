import React, { useState, useEffect } from 'react';
import { Users, Search, UserPlus, FileText, Calendar, X, Download, Upload, Printer, FileSpreadsheet, Pencil, Trash2, Tag, User, Briefcase, Landmark, AlertCircle } from 'lucide-react';
import { AttendancePanel } from './AttendancePanel';
import { useImplementationStore } from '../store/useImplementationStore';
import { AccountantNovedadesPanel } from './AccountantNovedadesPanel';
import { useEmployees, useCreateEmployee, useUpdateEmployee, useDeleteEmployee, useCategories, useAllCategoriesHistory, useCreateCategory, useUpdateCategoryRate, useDeleteCategory, useProjects, useEmployeeDocuments, useLetterTemplates, useUploadDocument } from '../hooks/useData';
import { useModalStore } from '../store/useModalStore';
import { CartaDocumentoPDF, fillTemplate } from './CartaDocumento';
import { EmployeeCostPanel } from './EmployeeCostPanel';
import { EmployeeNovedadesPanel } from './EmployeeNovedadesPanel';
import { CategoriesPanel } from './CategoriesPanel';
import { PPEDeliveriesPanel } from './PPEDeliveriesPanel';
import { exportEcarExcel } from '../lib/ecarExcelExport';

type Tab = 'roster' | 'add' | 'legajo' | 'attendance' | 'novedades' | 'categorias';

export const RrhhModule: React.FC = () => {
  const { data: employees = [], isLoading } = useEmployees();
  const { data: categories = [] } = useCategories();
  const { data: allCatHistory = [] } = useAllCategoriesHistory();
  const { data: projects = [] } = useProjects();
  const { data: templates = [] } = useLetterTemplates();
  const createEmployee = useCreateEmployee();
  const updateEmployee = useUpdateEmployee();
  const deleteEmployee = useDeleteEmployee();
  const createCategory = useCreateCategory();
  const updateCategoryRate = useUpdateCategoryRate();
  const deleteCategory = useDeleteCategory();

  const [tab, setTab] = useState<Tab>('roster');

  useEffect(() => {
    useImplementationStore.getState().completeItem('e2-20');
  }, []);

  useEffect(() => {
    if (tab === 'attendance') {
      useImplementationStore.getState().completeItem('e2-27');
    }
  }, [tab]);

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<any>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [showInactive, setShowInactive] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  const handleDeleteEmployee = async (emp: any) => {
    const confirmed = await useModalStore.getState().showConfirm(
      'Dar de Baja Empleado',
      `¿Dás de baja a "${emp.full_name}"? El empleado pasará a estado "Desvinculado" y no se eliminará del sistema.`
    );
    if (!confirmed) return;
    try {
      await deleteEmployee.mutateAsync(emp.id);
    } catch (err: any) {
      useModalStore.getState().showAlert('Error', err.message);
    }
  };
  const [form, setForm] = useState({
    legajo: '', full_name: '', cuil: '', dni: '', birth_date: '', address: '', phone: '',
    emergency_contact: '', category_id: '', current_project_id: '', hire_date: '',
    bank_name: '', bank_alias_cbu: '', trial_start_date: '', obra_social: '', art_provider: '',
    modo_liquidacion: 'mensual', retribucion_pactada: '', employer_entity: 'ECAR SAS',
    gender: '', marital_status: '', children_info: '[]', education_level: '', union_name: 'UOCRA',
    observations: '', debt_to_employee: '', debt_notes: '',
    does_overtime: false, overtime_rate: '50',
    shirt_size: '', pants_size: '', shoe_size: '',
    is_driver: false, driver_license_category: '', driver_license_expiry: ''
  });

  const activeEmployees = employees.filter(e => e.employment_status === 'active');
  const inactiveEmployees = employees.filter(e => e.employment_status !== 'active');
  const displayEmployees = showInactive ? employees : activeEmployees;
  const filtered = displayEmployees.filter(e =>
    e.full_name.toLowerCase().includes(search.toLowerCase()) ||
    (e.cuil || '').includes(search) ||
    (e.dni || '').includes(search)
  );

  const calcAntiguedad = (hireDate: string | null) => {
    if (!hireDate) return '—';
    const diff = Date.now() - new Date(hireDate).getTime();
    const years = Math.floor(diff / (365.25 * 86400000));
    const months = Math.floor((diff % (365.25 * 86400000)) / (30.44 * 86400000));
    if (years > 0) return `${years}a ${months}m`;
    return `${months} meses`;
  };

  const handleCreate = async () => {
    await createEmployee.mutateAsync({
      ...form,
      employer_entity: form.employer_entity || 'ECAR SAS',
      category_id: form.category_id || null,
      current_project_id: form.current_project_id || null,
      retribucion_pactada: form.retribucion_pactada ? parseFloat(form.retribucion_pactada) : null,
      gender: (form.gender || null) as any,
      marital_status: (form.marital_status || null) as any,
      children_info: form.children_info ? JSON.parse(form.children_info) : [],
      education_level: form.education_level || null,
      union_name: form.union_name || null,
      observations: form.observations || null,
      debt_to_employee: form.debt_to_employee ? parseFloat(form.debt_to_employee) : 0,
      debt_notes: form.debt_notes || null,
      does_overtime: form.does_overtime,
      overtime_rate: (form.does_overtime ? form.overtime_rate : null) as any,
      shirt_size: form.shirt_size || null,
      pants_size: form.pants_size || null,
      shoe_size: form.shoe_size || null,
      is_driver: form.is_driver,
      driver_license_category: form.is_driver ? (form.driver_license_category || null) : null,
      driver_license_expiry: form.is_driver ? (form.driver_license_expiry || null) : null,
    });
    useImplementationStore.getState().completeItem('e2-21');
    setForm({ legajo: '', full_name: '', cuil: '', dni: '', birth_date: '', address: '', phone: '', emergency_contact: '', category_id: '', current_project_id: '', hire_date: '', bank_name: '', bank_alias_cbu: '', trial_start_date: '', obra_social: '', art_provider: '', modo_liquidacion: 'mensual', retribucion_pactada: '', employer_entity: 'ECAR SAS', gender: '', marital_status: '', children_info: '[]', education_level: '', union_name: 'UOCRA', observations: '', debt_to_employee: '', debt_notes: '', does_overtime: false, overtime_rate: '50', shirt_size: '', pants_size: '', shoe_size: '', is_driver: false, driver_license_category: '', driver_license_expiry: '' });
    setTab('roster');
  };

  const selectedEmployee = employees.find(e => e.id === selectedId);

  if (isLoading) return <div className="text-center py-12 text-gray-400">Cargando personal...</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="clinical-module-header">
        <div className="absolute top-0 right-0 p-6 opacity-5 text-ecar-blue"><Users size={120} /></div>
        <div className="relative z-10">
          <h3 className="font-bold text-2xl flex items-center gap-2 text-gray-900"><Users size={24} className="text-ecar-blue" /> Gerencia de RRHH</h3>
          <p className="text-gray-500 text-sm mt-1">
            {activeEmployees.length} empleados activos · Categorías UOCRA · Parte diario de asistencia
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 light-card p-1 shadow-sm">
        {([
          { id: 'roster', label: 'Nómina', icon: Users },
          { id: 'add', label: 'Nuevo Empleado', icon: UserPlus },
          { id: 'legajo', label: 'Legajo Digital', icon: FileText },
          { id: 'categorias', label: 'Categorías UOCRA', icon: Tag },
          { id: 'attendance', label: 'Asistencia', icon: Calendar },
          { id: 'novedades', label: 'Novedades', icon: FileSpreadsheet },
        ] as const).map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${tab === t.id ? 'bg-ecar-blue text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
            <t.icon size={16} /> {t.label}
          </button>
        ))}
      </div>

      {/* TAB: Roster */}
      {tab === 'roster' && (
        <div className="space-y-4">
          <div className="flex gap-3 items-center">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por nombre, CUIL o DNI..." className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ecar-blue/30" />
            </div>
            <button
              onClick={() => setShowInactive(!showInactive)}
              className={`px-4 py-3 rounded-xl text-xs font-bold border transition-all whitespace-nowrap ${showInactive ? 'bg-red-50 border-red-200 text-red-700' : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'}`}
            >
              {showInactive ? `✕ Ocultar bajas (${inactiveEmployees.length})` : `👤 Ver bajas (${inactiveEmployees.length})`}
            </button>
            <button
              type="button"
              disabled={exportingExcel || filtered.length === 0}
              onClick={async () => {
                setExportingExcel(true);
                try {
                  const rows = filtered.map(emp => ({
                    legajo: emp.legajo || '—',
                    full_name: emp.full_name || '',
                    employer_entity: emp.employer_entity || 'ECAR SAS',
                    cuil: emp.cuil || '—',
                    dni: emp.dni || '—',
                    category: emp.category?.name || '—',
                    project: emp.project?.name || '—',
                    hire_date: emp.hire_date ? emp.hire_date.split('-').reverse().join('/') : '—',
                    antiguedad: calcAntiguedad(emp.hire_date),
                    status: emp.employment_status === 'active' ? 'Activo' : emp.employment_status === 'suspended' ? 'Suspendido' : 'Baja',
                    bank_name: emp.bank_name || '—',
                    bank_alias_cbu: emp.bank_alias_cbu || '—',
                    phone: emp.phone || '—',
                    modo_liquidacion: emp.modo_liquidacion || '—',
                    obra_social: emp.obra_social || '—',
                    art_provider: emp.art_provider || '—',
                  }));
                  await exportEcarExcel({
                    fileName: `Nomina_RRHH_ECAR_${new Date().toISOString().split('T')[0]}.xlsx`,
                    sheetName: 'Nómina Personal',
                    title: 'Nómina de Personal — Gerencia de RRHH',
                    subtitle: showInactive
                      ? `Listado completo (incluye bajas) · ${rows.length} empleados`
                      : `Personal activo · ${rows.length} empleados`,
                    columns: [
                      { header: 'Legajo', key: 'legajo', width: 14, align: 'center' },
                      { header: 'Nombre Completo', key: 'full_name', width: 32 },
                      { header: 'Empresa', key: 'employer_entity', width: 24 },
                      { header: 'CUIL', key: 'cuil', width: 17, align: 'center' },
                      { header: 'DNI', key: 'dni', width: 13, align: 'center' },
                      { header: 'Categoría', key: 'category', width: 22 },
                      { header: 'Obra', key: 'project', width: 28 },
                      { header: 'Fecha Ingreso', key: 'hire_date', width: 15, align: 'center' },
                      { header: 'Antigüedad', key: 'antiguedad', width: 14, align: 'center' },
                      { header: 'Estado', key: 'status', width: 12, align: 'center' },
                      { header: 'Banco', key: 'bank_name', width: 18 },
                      { header: 'Alias / CBU', key: 'bank_alias_cbu', width: 26 },
                      { header: 'Teléfono', key: 'phone', width: 15, align: 'center' },
                      { header: 'Liquidación', key: 'modo_liquidacion', width: 14, align: 'center' },
                      { header: 'Obra Social', key: 'obra_social', width: 18 },
                      { header: 'ART', key: 'art_provider', width: 18 },
                    ],
                    rows,
                  });
                } finally {
                  setExportingExcel(false);
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 shadow-xs transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet size={15} />
              {exportingExcel ? 'Generando...' : 'Exportar Excel'}
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <Users size={48} className="mx-auto mb-3 opacity-30" />
              <p className="font-medium">Sin empleados registrados</p>
              <button onClick={() => setTab('add')} className="mt-3 text-ecar-blue font-bold text-sm">+ Agregar primer empleado</button>
            </div>
          ) : (
            <div className="light-card overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-100/50 border-b text-xs font-bold text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Nombre</th>
                    <th className="px-4 py-3">Legajo</th>
                    <th className="px-4 py-3">CUIL</th>
                    <th className="px-4 py-3">Categoría</th>
                    <th className="px-4 py-3">Obra</th>
                    <th className="px-4 py-3">Antigüedad</th>
                    <th className="px-4 py-3">Banco / Alias</th>
                    <th className="px-4 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map(emp => (
                    <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${emp.employment_status === 'active' ? 'bg-ecar-blueLight text-ecar-blue' : 'bg-red-100 text-red-600'}`}>
                            {emp.full_name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-gray-900">{emp.full_name}</span>
                            {emp.employment_status !== 'active' && (
                              <span className="ml-2 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-600">BAJA</span>
                            )}
                            <div className="text-[10px] font-medium text-gray-500 mt-0.5">
                              {emp.employer_entity || 'ECAR SAS'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-gray-700">{emp.legajo || '—'}</td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-600">{emp.cuil || '—'}</td>
                      <td className="px-4 py-3 text-gray-700">{emp.category?.name || '—'}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{emp.project?.name || '—'}</td>
                      <td className="px-4 py-3 text-xs font-bold text-ecar-blue">{calcAntiguedad(emp.hire_date)}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">{emp.bank_alias_cbu || emp.bank_name || '—'}</td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => { setSelectedId(emp.id); setTab('legajo'); }} className="text-ecar-blue hover:underline text-xs font-bold">Ver legajo</button>
                          <button onClick={() => { setEditingEmployee(emp); setEditForm({ legajo: emp.legajo || '', full_name: emp.full_name, cuil: emp.cuil || '', dni: emp.dni || '', birth_date: emp.birth_date || '', address: emp.address || '', phone: emp.phone || '', emergency_contact: emp.emergency_contact || '', category_id: emp.category_id || '', current_project_id: emp.current_project_id || '', hire_date: emp.hire_date || '', bank_name: emp.bank_name || '', bank_alias_cbu: emp.bank_alias_cbu || '', trial_start_date: emp.trial_start_date || '', obra_social: emp.obra_social || '', art_provider: emp.art_provider || '', modo_liquidacion: emp.modo_liquidacion || 'mensual', retribucion_pactada: emp.retribucion_pactada || '', employer_entity: emp.employer_entity || 'ECAR SAS', gender: emp.gender || '', marital_status: emp.marital_status || '', children_info: JSON.stringify(emp.children_info || []), education_level: emp.education_level || '', union_name: emp.union_name || 'UOCRA', observations: emp.observations || '', debt_to_employee: emp.debt_to_employee || '', debt_notes: emp.debt_notes || '', does_overtime: emp.does_overtime || false, overtime_rate: emp.overtime_rate || '50', shirt_size: emp.shirt_size || '', pants_size: emp.pants_size || '', shoe_size: emp.shoe_size || '' }); }} className="p-1.5 rounded-lg hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors" title="Editar"><Pencil size={14} /></button>
                          <button onClick={() => handleDeleteEmployee(emp)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors" title="Dar de baja"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: Add Employee */}
      {tab === 'add' && (
        <div className="light-card p-6 max-w-4xl">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><UserPlus size={20} /> Nuevo Empleado</h3>
          
          {/* Datos personales */}
          <p className="text-xs font-bold uppercase tracking-wider bg-slate-50 text-ecar-blue px-3 py-2 rounded-lg border border-ecar-blueLight flex items-center gap-2 shadow-sm mb-4"><User size={14} /> Datos Personales</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="md:col-span-3">
              <label className="text-xs font-bold text-gray-500 block mb-1">Nombre Completo *</label>
              <input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Nro. Legajo</label>
              <input value={form.legajo} onChange={e => setForm({ ...form, legajo: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">CUIL</label>
              <input value={form.cuil} onChange={e => setForm({ ...form, cuil: e.target.value })} placeholder="20-12345678-9" className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">DNI</label>
              <input value={form.dni} onChange={e => setForm({ ...form, dni: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <DniCuilWarning dni={form.dni} cuil={form.cuil} />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Fecha Nacimiento</label>
              <input type="date" value={form.birth_date} onChange={e => setForm({ ...form, birth_date: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Sexo</label>
              <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="">Seleccionar</option>
                <option value="masculino">Masculino</option>
                <option value="femenino">Femenino</option>
                <option value="otro">Otro</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Estado Civil</label>
              <select value={form.marital_status} onChange={e => setForm({ ...form, marital_status: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="">Seleccionar</option>
                <option value="soltero">Soltero/a</option>
                <option value="casado">Casado/a</option>
                <option value="divorciado">Divorciado/a</option>
                <option value="viudo">Viudo/a</option>
                <option value="conviviente">Conviviente</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Nivel de Estudios</label>
              <select value={form.education_level} onChange={e => setForm({ ...form, education_level: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="">Seleccionar</option>
                <option value="primario_incompleto">Primario Incompleto</option>
                <option value="primario">Primario Completo</option>
                <option value="secundario_incompleto">Secundario Incompleto</option>
                <option value="secundario">Secundario Completo</option>
                <option value="terciario">Terciario</option>
                <option value="universitario">Universitario</option>
                <option value="posgrado">Posgrado</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Teléfono</label>
              <input value={form.phone} onChange={e => { const raw = e.target.value.replace(/\D/g, ''); if (raw.length <= 10) setForm({ ...form, phone: raw }); }} placeholder="2645438114" maxLength={10} inputMode="numeric" className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-gray-500 block mb-1">Dirección</label>
              <input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Contacto Emergencia</label>
              <input value={form.emergency_contact} onChange={e => setForm({ ...form, emergency_contact: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div className="md:col-span-3">
              <ChildrenInput value={form.children_info} onChange={(v) => setForm({ ...form, children_info: v })} />
            </div>
          </div>

          {/* Talles de Indumentaria */}
          <p className="text-xs font-bold uppercase tracking-wider bg-gray-50 text-gray-700 px-3 py-2 rounded-lg border border-gray-100 flex items-center gap-2 shadow-sm mt-8 mb-4"><Tag size={14} /> Talles de Indumentaria</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Camisa / Remera</label>
              <input value={form.shirt_size} onChange={e => setForm({ ...form, shirt_size: e.target.value })} placeholder="Ej: L, XL, 42" className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Pantalón</label>
              <input value={form.pants_size} onChange={e => setForm({ ...form, pants_size: e.target.value })} placeholder="Ej: 42, 44, M" className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Calzado</label>
              <input value={form.shoe_size} onChange={e => setForm({ ...form, shoe_size: e.target.value })} placeholder="Ej: 41, 42" className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
          </div>

          {/* Datos Laborales */}
          <p className="text-xs font-bold uppercase tracking-wider bg-amber-50 text-amber-700 px-3 py-2 rounded-lg border border-amber-100 flex items-center gap-2 shadow-sm mt-8 mb-4"><Briefcase size={14} /> Datos Laborales</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Fecha Ingreso (Alta ARCA)</label>
              <input type="date" value={form.hire_date} onChange={e => setForm({ ...form, hire_date: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Inicio Período de Prueba</label>
              <input type="date" value={form.trial_start_date} onChange={e => setForm({ ...form, trial_start_date: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Categoría UOCRA</label>
              <select value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="">Seleccionar</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name} ($ {c.hourly_rate_ars}/h)</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Obra Actual</label>
              <select value={form.current_project_id} onChange={e => setForm({ ...form, current_project_id: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="">Sin asignar</option>
                {projects.filter(p => p.status === 'active').map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Convenio / Sindicato</label>
              <input value={form.union_name} onChange={e => setForm({ ...form, union_name: e.target.value })} placeholder="UOCRA" className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Empresa Registrada</label>
              <select value={form.employer_entity} onChange={e => setForm({ ...form, employer_entity: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="ECAR SAS">ECAR SAS</option>
                <option value="CARLOS ADOLFO REGALADO">CARLOS ADOLFO REGALADO</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Modo Liquidación</label>
              <select value={form.modo_liquidacion} onChange={e => setForm({ ...form, modo_liquidacion: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="mensual">Mensual</option>
                <option value="quincenal">Quincenal</option>
                <option value="jornalizado">Jornalizado</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Retribución Pactada ($)</label>
              <input type="number" value={form.retribucion_pactada} onChange={e => setForm({ ...form, retribucion_pactada: e.target.value })} placeholder="0.00" className="w-full px-3 py-2 border rounded-lg text-sm font-mono" />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-gray-500 block mb-1">Horas Extras</label>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.does_overtime} onChange={e => setForm({ ...form, does_overtime: e.target.checked })} className="accent-ecar-blue w-4 h-4" />
                  <span className="text-sm text-gray-700 font-medium">Realiza horas extras</span>
                </label>
                {form.does_overtime && (
                  <select value={form.overtime_rate} onChange={e => setForm({ ...form, overtime_rate: e.target.value })} className="px-3 py-1.5 border rounded-lg text-sm">
                    <option value="50">Al 50%</option>
                    <option value="100">Al 100%</option>
                  </select>
                )}
              </div>
            </div>
          </div>

          {/* Banco y Cobertura */}
          <p className="text-xs font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 px-3 py-2 rounded-lg border border-emerald-100 flex items-center gap-2 shadow-sm mt-8 mb-4"><Landmark size={14} /> Banco y Cobertura</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Banco</label>
              <input value={form.bank_name} onChange={e => setForm({ ...form, bank_name: e.target.value })} placeholder="Ej: Banco Nación" className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Alias / CBU</label>
              <input value={form.bank_alias_cbu} onChange={e => setForm({ ...form, bank_alias_cbu: e.target.value })} placeholder="Ej: JUAN.PEREZ.MP o CBU" className="w-full px-3 py-2 border rounded-lg text-sm font-mono" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Obra Social</label>
              <input value={form.obra_social} onChange={e => setForm({ ...form, obra_social: e.target.value })} placeholder="Ej: UOCRA" className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">ART</label>
              <input value={form.art_provider} onChange={e => setForm({ ...form, art_provider: e.target.value })} placeholder="Ej: Experta ART" className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
          </div>

          {/* Deuda y Observaciones */}
          <p className="text-xs font-bold uppercase tracking-wider bg-rose-50 text-rose-700 px-3 py-2 rounded-lg border border-rose-100 flex items-center gap-2 shadow-sm mt-8 mb-4"><AlertCircle size={14} /> Deuda y Observaciones</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Se le debe ($)</label>
              <input type="number" value={form.debt_to_employee} onChange={e => setForm({ ...form, debt_to_employee: e.target.value })} placeholder="0" className="w-full px-3 py-2 border rounded-lg text-sm font-mono" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Detalle de deuda</label>
              <input value={form.debt_notes} onChange={e => setForm({ ...form, debt_notes: e.target.value })} placeholder="Motivo de la deuda..." className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div className="md:col-span-3">
              <label className="text-xs font-bold text-gray-500 block mb-1">Observaciones Generales</label>
              <textarea value={form.observations} onChange={e => setForm({ ...form, observations: e.target.value })} placeholder="Notas importantes del empleado..." rows={2} className="w-full px-3 py-2 border rounded-lg text-sm resize-none" />
            </div>
          </div>

          {/* Choferes */}
          <p className="text-xs font-bold uppercase tracking-wider bg-blue-50 text-blue-700 px-3 py-2 rounded-lg border border-blue-100 flex items-center gap-2 shadow-sm mt-8 mb-4"><AlertCircle size={14} /> Rol de Chofer</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="md:col-span-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.is_driver} onChange={e => setForm({ ...form, is_driver: e.target.checked })} className="accent-ecar-blue w-4 h-4" />
                <span className="text-sm font-bold text-gray-700">Este empleado es chofer oficial de la flota</span>
              </label>
            </div>
            {form.is_driver && (
              <>
                <div>
                  <label className="text-xs font-bold text-gray-500 block mb-1">Categoría Licencia</label>
                  <input value={form.driver_license_category} onChange={e => setForm({ ...form, driver_license_category: e.target.value })} placeholder="Ej: B1, C1, E1" className="w-full px-3 py-2 border rounded-lg text-sm font-bold" />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500 block mb-1">Vencimiento Licencia</label>
                  <input type="date" value={form.driver_license_expiry} onChange={e => setForm({ ...form, driver_license_expiry: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
              </>
            )}
          </div>

          <div className="mt-2">
            <button onClick={handleCreate} disabled={!form.full_name || createEmployee.isPending} className="btn-primary px-6 disabled:opacity-50">
              {createEmployee.isPending ? 'Guardando...' : 'Registrar Empleado'}
            </button>
          </div>
        </div>
      )}

      {/* TAB: Legajo Digital */}
      {tab === 'legajo' && (
        <LegajoView
          employee={selectedEmployee}
          employees={employees}
          templates={templates}
          onSelect={setSelectedId}
          onBack={() => setTab('roster')}
          onEdit={(emp: any) => { setEditingEmployee(emp); setEditForm({ legajo: emp.legajo || '', full_name: emp.full_name, cuil: emp.cuil || '', dni: emp.dni || '', birth_date: emp.birth_date || '', address: emp.address || '', phone: emp.phone || '', emergency_contact: emp.emergency_contact || '', category_id: emp.category_id || '', current_project_id: emp.current_project_id || '', hire_date: emp.hire_date || '', bank_name: emp.bank_name || '', bank_alias_cbu: emp.bank_alias_cbu || '', trial_start_date: emp.trial_start_date || '', obra_social: emp.obra_social || '', art_provider: emp.art_provider || '', modo_liquidacion: emp.modo_liquidacion || 'mensual', retribucion_pactada: emp.retribucion_pactada || '', employer_entity: emp.employer_entity || 'ECAR SAS', gender: emp.gender || '', marital_status: emp.marital_status || '', children_info: JSON.stringify(emp.children_info || []), education_level: emp.education_level || '', union_name: emp.union_name || 'UOCRA', observations: emp.observations || '', debt_to_employee: emp.debt_to_employee || '', debt_notes: emp.debt_notes || '', does_overtime: emp.does_overtime || false, overtime_rate: emp.overtime_rate || '50', shirt_size: emp.shirt_size || '', pants_size: emp.pants_size || '', shoe_size: emp.shoe_size || '', is_driver: emp.is_driver || false, driver_license_category: emp.driver_license_category || '', driver_license_expiry: emp.driver_license_expiry || '' }); }}
          calcAntiguedad={calcAntiguedad}
        />
      )}

      {/* TAB: Categorías UOCRA */}
      {tab === 'categorias' && (
        <CategoriesPanel
          categories={categories}
          allHistory={allCatHistory}
          createCategory={createCategory}
          updateCategoryRate={updateCategoryRate}
          deleteCategory={deleteCategory}
        />
      )}

      {/* TAB: Attendance — QR Dynamic System */}
      {tab === 'attendance' && (
        <AttendancePanel />
      )}

      {/* TAB: Novedades al Contador */}
      {tab === 'novedades' && (
        <AccountantNovedadesPanel />
      )}

      {/* Edit Employee Modal */}
      {editingEmployee && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-lg">Editar Empleado</h3>
              <button onClick={() => setEditingEmployee(null)}><X size={20} className="text-gray-400" /></button>
            </div>

            <p className="text-xs font-bold uppercase tracking-wider bg-slate-50 text-ecar-blue px-3 py-2 rounded-lg border border-ecar-blueLight flex items-center gap-2 shadow-sm mb-2"><User size={14} /> Datos Personales</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-3">
                <label className="text-xs font-bold text-gray-500 block mb-1">Nombre Completo *</label>
                <input value={editForm.full_name} onChange={e => setEditForm({ ...editForm, full_name: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Nro. Legajo</label>
                <input value={editForm.legajo} onChange={e => setEditForm({ ...editForm, legajo: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm font-mono" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">CUIL</label>
                <input value={editForm.cuil} onChange={e => setEditForm({ ...editForm, cuil: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm font-mono" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">DNI</label>
                <input value={editForm.dni} onChange={e => setEditForm({ ...editForm, dni: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm font-mono" />
                <DniCuilWarning dni={editForm.dni} cuil={editForm.cuil} />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Fecha Nacimiento</label>
                <input type="date" value={editForm.birth_date} onChange={e => setEditForm({ ...editForm, birth_date: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Sexo</label>
                <select value={editForm.gender} onChange={e => setEditForm({ ...editForm, gender: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm">
                  <option value="">Seleccionar</option>
                  <option value="masculino">Masculino</option>
                  <option value="femenino">Femenino</option>
                  <option value="otro">Otro</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Estado Civil</label>
                <select value={editForm.marital_status} onChange={e => setEditForm({ ...editForm, marital_status: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm">
                  <option value="">Seleccionar</option>
                  <option value="soltero">Soltero/a</option>
                  <option value="casado">Casado/a</option>
                  <option value="divorciado">Divorciado/a</option>
                  <option value="viudo">Viudo/a</option>
                  <option value="conviviente">Conviviente</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Nivel de Estudios</label>
                <select value={editForm.education_level} onChange={e => setEditForm({ ...editForm, education_level: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm">
                  <option value="">Seleccionar</option>
                  <option value="primario_incompleto">Primario Incompleto</option>
                  <option value="primario">Primario Completo</option>
                  <option value="secundario_incompleto">Secundario Incompleto</option>
                  <option value="secundario">Secundario Completo</option>
                  <option value="terciario">Terciario</option>
                  <option value="universitario">Universitario</option>
                  <option value="posgrado">Posgrado</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Teléfono</label>
                <input value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-500 block mb-1">Dirección</label>
                <input value={editForm.address} onChange={e => setEditForm({ ...editForm, address: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Contacto Emergencia</label>
                <input value={editForm.emergency_contact} onChange={e => setEditForm({ ...editForm, emergency_contact: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div className="md:col-span-3">
                <ChildrenInput value={editForm.children_info} onChange={(v) => setEditForm({ ...editForm, children_info: v })} />
              </div>
            </div>

            <p className="text-xs font-bold uppercase tracking-wider bg-gray-50 text-gray-700 px-3 py-2 rounded-lg border border-gray-100 flex items-center gap-2 shadow-sm mt-6 mb-2"><Tag size={14} /> Talles de Indumentaria</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Camisa / Remera</label>
                <input value={editForm.shirt_size} onChange={e => setEditForm({ ...editForm, shirt_size: e.target.value })} placeholder="Ej: L, XL, 42" className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Pantalón</label>
                <input value={editForm.pants_size} onChange={e => setEditForm({ ...editForm, pants_size: e.target.value })} placeholder="Ej: 42, 44, M" className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Calzado</label>
                <input value={editForm.shoe_size} onChange={e => setEditForm({ ...editForm, shoe_size: e.target.value })} placeholder="Ej: 41, 42" className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
            </div>

            <p className="text-xs font-bold uppercase tracking-wider bg-amber-50 text-amber-700 px-3 py-2 rounded-lg border border-amber-100 flex items-center gap-2 shadow-sm mt-6 mb-2"><Briefcase size={14} /> Datos Laborales</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Fecha Ingreso</label>
                <input type="date" value={editForm.hire_date} onChange={e => setEditForm({ ...editForm, hire_date: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Inicio Período Prueba</label>
                <input type="date" value={editForm.trial_start_date} onChange={e => setEditForm({ ...editForm, trial_start_date: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Categoría UOCRA</label>
                <select value={editForm.category_id} onChange={e => setEditForm({ ...editForm, category_id: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm">
                  <option value="">Seleccionar</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name} ($ {c.hourly_rate_ars}/h)</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Obra Actual</label>
                <select value={editForm.current_project_id} onChange={e => setEditForm({ ...editForm, current_project_id: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm">
                  <option value="">Sin asignar</option>
                  {projects.filter((p: any) => p.status === 'active').map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Convenio / Sindicato</label>
                <input value={editForm.union_name} onChange={e => setEditForm({ ...editForm, union_name: e.target.value })} placeholder="UOCRA" className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Empresa Registrada</label>
                <select value={editForm.employer_entity} onChange={e => setEditForm({ ...editForm, employer_entity: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm">
                  <option value="ECAR SAS">ECAR SAS</option>
                  <option value="CARLOS ADOLFO REGALADO">CARLOS ADOLFO REGALADO</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Modo Liquidación</label>
                <select value={editForm.modo_liquidacion} onChange={e => setEditForm({ ...editForm, modo_liquidacion: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm">
                  <option value="mensual">Mensual</option>
                  <option value="quincenal">Quincenal</option>
                  <option value="jornalizado">Jornalizado</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Retribución Pactada ($)</label>
                <input type="number" value={editForm.retribucion_pactada} onChange={e => setEditForm({ ...editForm, retribucion_pactada: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm font-mono" />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-500 block mb-1">Horas Extras</label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={editForm.does_overtime || false} onChange={e => setEditForm({ ...editForm, does_overtime: e.target.checked })} className="accent-ecar-blue w-4 h-4" />
                    <span className="text-sm text-gray-700 font-medium">Realiza horas extras</span>
                  </label>
                  {editForm.does_overtime && (
                    <select value={editForm.overtime_rate} onChange={e => setEditForm({ ...editForm, overtime_rate: e.target.value })} className="px-3 py-1.5 border rounded-lg text-sm">
                      <option value="50">Al 50%</option>
                      <option value="100">Al 100%</option>
                    </select>
                  )}
                </div>
              </div>
            </div>

            <p className="text-xs font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 px-3 py-2 rounded-lg border border-emerald-100 flex items-center gap-2 shadow-sm mt-6 mb-2"><Landmark size={14} /> Banco y Cobertura</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Banco</label>
                <input value={editForm.bank_name} onChange={e => setEditForm({ ...editForm, bank_name: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Alias / CBU</label>
                <input value={editForm.bank_alias_cbu} onChange={e => setEditForm({ ...editForm, bank_alias_cbu: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm font-mono" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Obra Social</label>
                <input value={editForm.obra_social} onChange={e => setEditForm({ ...editForm, obra_social: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">ART</label>
                <input value={editForm.art_provider} onChange={e => setEditForm({ ...editForm, art_provider: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
            </div>

            <p className="text-xs font-bold uppercase tracking-wider bg-rose-50 text-rose-700 px-3 py-2 rounded-lg border border-rose-100 flex items-center gap-2 shadow-sm mt-6 mb-2"><AlertCircle size={14} /> Deuda y Observaciones</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Se le debe ($)</label>
                <input type="number" value={editForm.debt_to_employee} onChange={e => setEditForm({ ...editForm, debt_to_employee: e.target.value })} placeholder="0" className="w-full px-3 py-2 border rounded-xl text-sm font-mono" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Detalle de deuda</label>
                <input value={editForm.debt_notes} onChange={e => setEditForm({ ...editForm, debt_notes: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div className="md:col-span-3">
                <label className="text-xs font-bold text-gray-500 block mb-1">Observaciones Generales</label>
                <textarea value={editForm.observations} onChange={e => setEditForm({ ...editForm, observations: e.target.value })} rows={2} className="w-full px-3 py-2 border rounded-xl text-sm resize-none" />
              </div>
            </div>

            {/* Choferes Edit */}
            <p className="text-xs font-bold uppercase tracking-wider bg-blue-50 text-blue-700 px-3 py-2 rounded-lg border border-blue-100 flex items-center gap-2 shadow-sm mt-6 mb-2"><AlertCircle size={14} /> Rol de Chofer</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={editForm.is_driver} onChange={e => setEditForm({ ...editForm, is_driver: e.target.checked })} className="accent-ecar-blue w-4 h-4" />
                  <span className="text-sm font-bold text-gray-700">Este empleado es chofer oficial de la flota</span>
                </label>
              </div>
              {editForm.is_driver && (
                <>
                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Categoría Licencia</label>
                    <input value={editForm.driver_license_category} onChange={e => setEditForm({ ...editForm, driver_license_category: e.target.value })} placeholder="Ej: B1, C1, E1" className="w-full px-3 py-2 border rounded-xl text-sm font-bold" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Vencimiento Licencia</label>
                    <input type="date" value={editForm.driver_license_expiry} onChange={e => setEditForm({ ...editForm, driver_license_expiry: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
                  </div>
                </>
              )}
            </div>

            <button
              onClick={async () => {
                try {
                  await updateEmployee.mutateAsync({
                    id: editingEmployee.id, ...editForm,
                    employer_entity: editForm.employer_entity || 'ECAR SAS',
                    category_id: editForm.category_id || null,
                    current_project_id: editForm.current_project_id || null,
                    retribucion_pactada: editForm.retribucion_pactada ? parseFloat(editForm.retribucion_pactada) : null,
                    gender: editForm.gender || null,
                    marital_status: editForm.marital_status || null,
                    children_info: editForm.children_info ? JSON.parse(editForm.children_info) : [],
                    education_level: editForm.education_level || null,
                    union_name: editForm.union_name || null,
                    observations: editForm.observations || null,
                    debt_to_employee: editForm.debt_to_employee ? parseFloat(editForm.debt_to_employee) : 0,
                    debt_notes: editForm.debt_notes || null,
                    does_overtime: editForm.does_overtime,
                    overtime_rate: editForm.does_overtime ? editForm.overtime_rate : null,
                    shirt_size: editForm.shirt_size || null,
                    pants_size: editForm.pants_size || null,
                    shoe_size: editForm.shoe_size || null,
                    is_driver: editForm.is_driver,
                    driver_license_category: editForm.is_driver ? (editForm.driver_license_category || null) : null,
                    driver_license_expiry: editForm.is_driver ? (editForm.driver_license_expiry || null) : null,
                  });
                  useImplementationStore.getState().completeItem('e2-24');
                  setEditingEmployee(null);
                } catch (err: any) { useModalStore.getState().showAlert('Error', err.message); }
              }}
              disabled={updateEmployee.isPending || !editForm.full_name}
              className="w-full bg-ecar-blue text-white py-3 rounded-lg font-bold text-sm disabled:opacity-50 hover:bg-ecar-blueDark transition-colors"
            >
              {updateEmployee.isPending ? 'Guardando...' : '✓ Guardar Cambios'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Sub-component: Legajo Digital
const DOC_TYPES = [
  { value: 'dni', label: 'DNI' },
  { value: 'cuil', label: 'CUIL' },
  { value: 'art', label: 'ART' },
  { value: 'contrato', label: 'Contrato' },
  { value: 'recibo_sueldo', label: 'Recibo de Sueldo' },
  { value: 'certificado', label: 'Certificado' },
  { value: 'licencia', label: 'Licencia' },
  { value: 'otro', label: 'Otro' },
];

const FILE_ACCEPT = [
  'image/jpeg','image/png','image/webp','image/gif',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
].join(',');

const getFileIcon = (url: string | null | undefined) => {
  if (!url) return '📎';
  const lower = url.toLowerCase();
  if (lower.includes('.pdf')) return '📄';
  if (lower.includes('.doc') || lower.includes('.docx')) return '📝';
  if (lower.includes('.xls') || lower.includes('.xlsx') || lower.includes('.csv')) return '📊';
  if (lower.match(/\.(jpg|jpeg|png|webp|gif)/)) return '🖼️';
  return '📎';
};

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
};

const LegajoView: React.FC<{
  employee: any;
  employees: any[];
  templates: any[];
  onSelect: (id: string) => void;
  onBack: () => void;
  onEdit: (emp: any) => void;
  calcAntiguedad: (d: string | null) => string;
}> = ({ employee, employees, templates, onSelect, onBack, onEdit, calcAntiguedad }) => {
  const { data: docs = [] } = useEmployeeDocuments(employee?.id || '');
  const uploadDoc = useUploadDocument();
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docType, setDocType] = useState('otro');
  const [docTitle, setDocTitle] = useState('');
  const [uploadError, setUploadError] = useState('');
  // Carta Documento state
  const [cartaData, setCartaData] = useState<any>(null);
  const [showMotivoInput, setShowMotivoInput] = useState<{template: any} | null>(null);
  const [motivoText, setMotivoText] = useState('');

  if (!employee) {
    const activeEmps = employees.filter(e => e.employment_status === 'active');
    const inactiveEmps = employees.filter(e => e.employment_status !== 'active');
    return (
      <div className="light-card p-6">
        <h3 className="font-bold text-lg mb-4">Seleccionar Empleado</h3>
        {activeEmps.length > 0 && (
          <>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Activos ({activeEmps.length})</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-4">
              {activeEmps.map(e => (
                <button key={e.id} onClick={() => onSelect(e.id)} className="text-left p-3 border rounded-lg hover:bg-slate-50 hover:border-ecar-blueLight transition-all">
                  <p className="font-bold text-sm text-gray-900">{e.full_name}</p>
                  <p className="text-xs text-gray-400 font-mono">{e.cuil || 'Sin CUIL'}</p>
                </button>
              ))}
            </div>
          </>
        )}
        {inactiveEmps.length > 0 && (
          <>
            <p className="text-xs font-bold text-red-400 uppercase tracking-wider mb-2">Dados de Baja ({inactiveEmps.length})</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {inactiveEmps.map(e => (
                <button key={e.id} onClick={() => onSelect(e.id)} className="text-left p-3 border border-red-100 rounded-lg hover:bg-red-50 hover:border-red-200 transition-all bg-red-50/30">
                  <p className="font-bold text-sm text-gray-700 flex items-center gap-1">{e.full_name} <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-red-100 text-red-600">BAJA</span></p>
                  <p className="text-xs text-gray-400 font-mono">{e.cuil || 'Sin CUIL'}</p>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 52428800) {
      setUploadError('El archivo supera los 50MB permitidos.');
      return;
    }
    setSelectedFile(file);
    setUploadError('');
    // Auto-fill title with file name (without extension)
    if (!docTitle) {
      setDocTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !docTitle.trim()) return;
    setUploadError('');
    try {
      await uploadDoc.mutateAsync({
        employeeId: employee.id,
        file: selectedFile,
        docType,
        title: docTitle.trim(),
      });
      useImplementationStore.getState().completeItem('e2-22');
      // Reset form
      setSelectedFile(null);
      setDocTitle('');
      setDocType('otro');
      setShowUpload(false);
    } catch (err: any) {
      setUploadError(err?.message || 'Error al subir el archivo. Intentá de nuevo.');
    }
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-ecar-blue text-sm font-bold hover:underline">← Volver a nómina</button>
      <div className="light-card overflow-hidden">
        <div className="bg-slate-50 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-ecar-blueLight flex items-center justify-center text-ecar-blue font-bold text-xl">
                {employee.full_name.charAt(0)}
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">{employee.full_name}</h3>
                <p className="text-sm text-gray-500">CUIL: {employee.cuil || '—'} · DNI: {employee.dni || '—'}</p>
                <p className="text-xs text-ecar-blue font-bold mt-1">{employee.category?.name || 'Sin categoría'} · {employee.project?.name || 'Sin obra asignada'}</p>
              </div>
            </div>
            <button
              onClick={() => onEdit(employee)}
              className="flex items-center gap-2 bg-ecar-blue text-white px-4 py-2 rounded-lg text-sm font-bold hover:opacity-90 transition-opacity shadow-sm"
            >
              <Pencil size={14} /> Editar Empleado
            </button>
          </div>
        </div>
        <div className="p-6 space-y-4">
          {/* Datos para Alta */}
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Datos para Alta</p>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
            <div><span className="text-xs font-bold text-gray-400 block">Edad</span><span className="font-bold">{employee.birth_date ? `${Math.floor((Date.now() - new Date(employee.birth_date).getTime()) / (365.25 * 86400000))} años` : '—'}</span></div>
            <div><span className="text-xs font-bold text-gray-400 block">Sexo</span>{employee.gender ? employee.gender.charAt(0).toUpperCase() + employee.gender.slice(1) : '—'}</div>
            <div><span className="text-xs font-bold text-gray-400 block">Estado Civil</span>{employee.marital_status ? employee.marital_status.charAt(0).toUpperCase() + employee.marital_status.slice(1) : '—'}</div>
            <div><span className="text-xs font-bold text-gray-400 block">Hijos</span>{employee.children_info && (employee.children_info as any[]).length > 0 ? `${(employee.children_info as any[]).length} (${(employee.children_info as any[]).map((c: any) => `${c.edad}a`).join(', ')})` : 'Sin hijos'}</div>
            <div><span className="text-xs font-bold text-gray-400 block">Nivel Estudios</span>{employee.education_level ? employee.education_level.replace(/_/g, ' ').replace(/^\w/, (c: string) => c.toUpperCase()) : '—'}</div>
          </div>

          {/* Datos laborales */}
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest pt-2">Datos Laborales</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div><span className="text-xs font-bold text-gray-400 block">Teléfono</span>{employee.phone || '—'}</div>
            <div><span className="text-xs font-bold text-gray-400 block">Dirección</span>{employee.address || '—'}</div>
            <div><span className="text-xs font-bold text-gray-400 block">Alta ARCA</span>{employee.hire_date || '—'}</div>
            <div><span className="text-xs font-bold text-gray-400 block">Período Prueba</span>{employee.trial_start_date || '—'}</div>
            <div><span className="text-xs font-bold text-gray-400 block">Emergencia</span>{employee.emergency_contact || '—'}</div>
            <div><span className="text-xs font-bold text-gray-400 block">Antigüedad</span><span className="text-ecar-blue font-bold">{calcAntiguedad(employee.hire_date)}</span></div>
            <div><span className="text-xs font-bold text-gray-400 block">Convenio / Sindicato</span><span className="font-bold">{employee.union_name || '—'}</span></div>
            <div><span className="text-xs font-bold text-gray-400 block">Modo Liquidación</span>{employee.modo_liquidacion || '—'}</div>
            <div><span className="text-xs font-bold text-gray-400 block">Empresa Registrada</span><span className="font-bold text-gray-800">{employee.employer_entity || 'ECAR SAS'}</span></div>
            <div><span className="text-xs font-bold text-gray-400 block">Retribución</span>{employee.retribucion_pactada ? `$ ${Number(employee.retribucion_pactada).toLocaleString('es-AR')}` : '—'}</div>
            <div><span className="text-xs font-bold text-gray-400 block">Horas Extras</span>{employee.does_overtime ? <span className="font-bold text-ecar-blue">Sí — al {employee.overtime_rate || '50'}%</span> : <span className="text-gray-400">No</span>}</div>
          </div>

          {/* Banco y Cobertura */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm border-t border-gray-100 pt-4">
            <div><span className="text-xs font-bold text-gray-400 block">🏦 Banco</span>{employee.bank_name || '—'}</div>
            <div><span className="text-xs font-bold text-gray-400 block">🔗 Alias/CBU</span><span className="font-mono text-xs">{employee.bank_alias_cbu || '—'}</span></div>
            <div><span className="text-xs font-bold text-gray-400 block">🏥 Obra Social</span>{employee.obra_social || '—'}</div>
            <div><span className="text-xs font-bold text-gray-400 block">🛡️ ART</span>{employee.art_provider || '—'}</div>
          </div>

          {/* Deuda */}
          {Number(employee.debt_to_employee) > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center gap-3">
              <span className="text-lg">💰</span>
              <div>
                <p className="text-sm font-bold text-amber-800">Se le debe: $ {Number(employee.debt_to_employee).toLocaleString('es-AR')}</p>
                {employee.debt_notes && <p className="text-xs text-amber-600">{employee.debt_notes}</p>}
              </div>
            </div>
          )}

          {/* Observaciones */}
          {employee.observations && (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Observaciones</p>
              <p className="text-sm text-gray-700">{employee.observations}</p>
            </div>
          )}
        </div>
      </div>

      {/* Documents */}
      <div className="light-card p-5">
        <div className="flex justify-between items-center mb-4">
          <h4 className="font-bold text-gray-900 flex items-center gap-2"><FileText size={16} /> Documentos del Legajo</h4>
          <button
            onClick={() => setShowUpload(!showUpload)}
            className="bg-ecar-blue text-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1 hover:opacity-90 transition-opacity"
          >
            {showUpload ? <><X size={14} /> Cancelar</> : <><Upload size={14} /> Subir Documento</>}
          </button>
        </div>

        {/* Upload form */}
        {showUpload && (
          <div className="bg-gray-50 rounded-xl p-4 mb-4 border border-dashed border-gray-300 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Tipo de Documento</label>
                <select
                  value={docType}
                  onChange={e => setDocType(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                >
                  {DOC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Título del Documento *</label>
                <input
                  value={docTitle}
                  onChange={e => setDocTitle(e.target.value)}
                  placeholder="Ej: DNI Frente, Contrato laboral..."
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Archivo *</label>
              <label className="flex items-center justify-center w-full h-24 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-ecar-blue hover:bg-blue-50/30 transition-all">
                <div className="text-center">
                  {selectedFile ? (
                    <>
                      <p className="text-sm font-bold text-gray-700">{selectedFile.name}</p>
                      <p className="text-xs text-gray-400">{formatFileSize(selectedFile.size)}</p>
                    </>
                  ) : (
                    <>
                      <Upload size={20} className="mx-auto text-gray-400 mb-1" />
                      <p className="text-xs text-gray-400">Imágenes, PDF, Word, Excel (máx 50MB)</p>
                    </>
                  )}
                </div>
                <input
                  type="file"
                  accept={FILE_ACCEPT}
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            </div>

            {uploadError && (
              <p className="text-sm text-red-500 font-medium">{uploadError}</p>
            )}

            <button
              onClick={handleUpload}
              disabled={!selectedFile || !docTitle.trim() || uploadDoc.isPending}
              className="bg-ecar-blue text-white px-5 py-2 rounded-lg font-bold text-sm disabled:opacity-50 flex items-center gap-2"
            >
              {uploadDoc.isPending ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  Subiendo...
                </>
              ) : 'Guardar Documento'}
            </button>
          </div>
        )}

        {/* Document list */}
        {docs.length === 0 && !showUpload ? (
          <div className="text-center py-8 text-gray-400">
            <FileText size={36} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">Sin documentos. Subí DNI, ART, contrato, etc.</p>
            <button onClick={() => setShowUpload(true)} className="mt-2 text-ecar-blue font-bold text-sm">+ Subir primer documento</button>
          </div>
        ) : (
          <div className="space-y-2">
            {docs.map(d => (
              <div key={d.id} className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-lg border border-gray-100 transition-colors">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{getFileIcon(d.file_url)}</span>
                  <div>
                    <p className="text-sm font-bold text-gray-800">{d.title}</p>
                    <p className="text-xs text-gray-400">
                      {DOC_TYPES.find(t => t.value === d.doc_type)?.label || d.doc_type}
                      {d.document_date ? ` · ${d.document_date}` : ''}
                    </p>
                  </div>
                </div>
                {d.file_url ? (
                  <a
                    href={d.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-ecar-blue hover:bg-blue-50 p-2 rounded-lg transition-colors flex items-center gap-1 text-xs font-bold"
                  >
                    <Download size={14} /> Descargar
                  </a>
                ) : (
                  <span className="text-gray-300 p-2 text-xs font-bold flex items-center gap-1">
                    Sin archivo
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ropa y EPP */}
      <PPEDeliveriesPanel employeeId={employee.id} />

      {/* Letter Templates */}
      {templates.length > 0 && (
        <div className="light-card p-5">
          <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2"><Printer size={16} /> Cartas Documento Disponibles</h4>
          <p className="text-xs text-gray-400 mb-3">Formato oficial Correo Argentino. Se genera con los datos del empleado ya cargados, listo para imprimir.</p>
          <div className="space-y-2">
            {templates.map(t => (
              <div key={t.id} className="p-3 hover:bg-gray-50 rounded-lg border border-gray-100 transition-colors">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm font-bold text-gray-800">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.category === 'disciplinary' ? 'Disciplinaria' : t.category === 'termination' ? 'Desvinculación' : t.category}</p>
                  </div>
                  <button
                    onClick={() => {
                      if (t.body_template.includes('{{motivo}}')) {
                        setShowMotivoInput({ template: t });
                        setMotivoText('');
                      } else {
                        const body = fillTemplate(t.body_template, employee);
                        setCartaData({
                          remitente: 'ECAR Constructora',
                          remitenteDomicilio: '',
                          remitenteCp: '5400',
                          remitenteLocalidad: 'San Juan',
                          remitenteProvincia: 'San Juan',
                          destinatario: employee.full_name,
                          destinatarioDomicilio: employee.address || '',
                          destinatarioCp: '',
                          destinatarioLocalidad: 'San Juan',
                          destinatarioProvincia: 'San Juan',
                          bodyText: body,
                          fecha: new Date().toLocaleDateString('es-AR'),
                        });
                      }
                    }}
                    className="bg-ecar-blue text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 hover:opacity-90 transition-opacity"
                  >
                    <Printer size={12} /> Generar Carta
                  </button>
                </div>

                {/* Motivo input for apercibimiento */}
                {showMotivoInput?.template.id === t.id && (
                  <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-2">
                    <label className="text-xs font-bold text-amber-700 block">Motivo del apercibimiento *</label>
                    <input
                      value={motivoText}
                      onChange={e => setMotivoText(e.target.value)}
                      placeholder="Ej: inasistencia injustificada del día 03/05/2026"
                      className="w-full px-3 py-2 border border-amber-300 rounded-lg text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          if (!motivoText.trim()) return;
                          const body = fillTemplate(t.body_template, employee, motivoText.trim());
                          setCartaData({
                            remitente: 'ECAR Constructora',
                            remitenteDomicilio: '',
                            remitenteCp: '5400',
                            remitenteLocalidad: 'San Juan',
                            remitenteProvincia: 'San Juan',
                            destinatario: employee.full_name,
                            destinatarioDomicilio: employee.address || '',
                            destinatarioCp: '',
                            destinatarioLocalidad: 'San Juan',
                            destinatarioProvincia: 'San Juan',
                            bodyText: body,
                            fecha: new Date().toLocaleDateString('es-AR'),
                          });
                          setShowMotivoInput(null);
                        }}
                        disabled={!motivoText.trim()}
                        className="bg-amber-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50"
                      >
                        Continuar
                      </button>
                      <button
                        onClick={() => setShowMotivoInput(null)}
                        className="text-gray-500 text-xs font-bold px-3 py-1.5"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Carta Documento PDF Preview */}
      {cartaData && (
        <CartaDocumentoPDF data={cartaData} onClose={() => setCartaData(null)} />
      )}

      {/* Novedades: Ausencias y Adelantos */}
      <EmployeeNovedadesPanel employeeId={employee.id} employeeName={employee.full_name} />

      {/* Costo Salarial & F.931 */}
      <EmployeeCostPanel employee={employee} />
    </div>
  );
};

// ─── DNI/CUIL Validation Warning ───
const DniCuilWarning: React.FC<{ dni: string; cuil: string }> = ({ dni, cuil }) => {
  if (!dni || !cuil) return null;
  const cuilDigits = cuil.replace(/\D/g, '');
  const dniDigits = dni.replace(/\D/g, '');
  if (cuilDigits.length < 10 || dniDigits.length < 7) return null;
  const cuilCenter = cuilDigits.slice(2, 10);
  if (cuilCenter === dniDigits) return null;
  return (
    <p className="text-[11px] text-red-500 font-bold mt-1 flex items-center gap-1">
      ⚠️ El DNI no coincide con los dígitos del CUIL
    </p>
  );
};

// ─── Children Input (dynamic list) ───
const ChildrenInput: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => {
  let children: { edad: number }[] = [];
  try { children = JSON.parse(value || '[]'); } catch { children = []; }

  const addChild = () => {
    const updated = [...children, { edad: 0 }];
    onChange(JSON.stringify(updated));
  };
  const removeChild = (idx: number) => {
    const updated = children.filter((_, i) => i !== idx);
    onChange(JSON.stringify(updated));
  };
  const updateAge = (idx: number, age: number) => {
    const updated = children.map((c, i) => i === idx ? { edad: age } : c);
    onChange(JSON.stringify(updated));
  };

  return (
    <div>
      <label className="text-xs font-bold text-gray-500 block mb-1">Hijos ({children.length})</label>
      <div className="flex flex-wrap items-center gap-2">
        {children.map((child, idx) => (
          <div key={idx} className="flex items-center gap-1 bg-slate-50 border border-ecar-blueLight rounded-lg px-2 py-1">
            <input
              type="number"
              min={0}
              max={99}
              value={child.edad}
              onChange={e => updateAge(idx, parseInt(e.target.value) || 0)}
              className="w-12 px-1 py-0.5 text-sm text-center border rounded bg-white"
            />
            <span className="text-xs text-gray-500">años</span>
            <button onClick={() => removeChild(idx)} className="text-red-400 hover:text-red-600 ml-1" type="button">×</button>
          </div>
        ))}
        <button onClick={addChild} className="text-xs font-bold text-ecar-blue hover:text-ecar-blueDark px-2 py-1 border border-dashed border-ecar-blueLight rounded-lg hover:bg-slate-50 transition-colors" type="button">
          + Agregar hijo
        </button>
      </div>
    </div>
  );
};
