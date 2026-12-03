import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  Activity,
  Building2,
  Check,
  Download,
  Layers,
  MapPin,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";

import {
  actualizarUsuario,
  crearUsuario,
  fetchAdminResumen,
  fetchUsuarios,
  type AdminResumen,
} from "@/entities/admin";
import { useMapa } from "@/entities/map";
import type { Capa } from "@/entities/map";
import { useSession, type SessionUser } from "@/entities/session";
import { Badge } from "@/shared/ui/Badge";
import { Button, buttonClass } from "@/shared/ui/Button";
import { LoadingBlock, Spinner } from "@/shared/ui/Feedback";
import { Modal } from "@/shared/ui/Modal";
import { cn } from "@/shared/lib/cn";
import { formatDate, formatNumber, initials } from "@/shared/lib/format";

type Tab = "usuarios" | "capas";

const ROL_LABEL: Record<string, string> = {
  administrador: "Administrador",
  editor: "Editor de capa",
  consulta: "Consulta",
};

const EMPTY_FORM = {
  first_name: "",
  last_name: "",
  email: "",
  password: "",
  rol: "editor" as "administrador" | "editor" | "consulta",
  capa_id: null as number | null,
  telefono: "",
};

export function AdminPage() {
  const { user, loading: sessionLoading, isAdmin } = useSession();
  const { data: mapa } = useMapa();

  const [tab, setTab] = useState<Tab>("usuarios");
  const [resumen, setResumen] = useState<AdminResumen | null>(null);
  const [usuarios, setUsuarios] = useState<SessionUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [rolFilter, setRolFilter] = useState("todos");
  const [estadoFilter, setEstadoFilter] = useState("todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SessionUser | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nuevoResumen, nuevaLista] = await Promise.all([
        fetchAdminResumen(),
        fetchUsuarios(),
      ]);
      setResumen(nuevoResumen);
      setUsuarios(nuevaLista);
    } catch {
      setError("No se pudo cargar el panel. Revisa tu sesión o la API.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      void cargar();
    }
  }, [isAdmin, cargar]);

  const filtrados = useMemo(() => {
    const term = query.trim().toLowerCase();
    return usuarios.filter((item) => {
      if (rolFilter !== "todos" && item.rol !== rolFilter) {
        return false;
      }
      if (estadoFilter === "activos" && !item.is_active) {
        return false;
      }
      if (estadoFilter === "inactivos" && item.is_active) {
        return false;
      }
      if (!term) {
        return true;
      }
      return `${item.nombre} ${item.email} ${item.username}`
        .toLowerCase()
        .includes(term);
    });
  }, [usuarios, query, rolFilter, estadoFilter]);

  if (sessionLoading) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 lg:px-7">
        <LoadingBlock label="Comprobando sesión…" />
      </main>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/login?next=/admin" replace />;
  }

  const abrirCrear = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const abrirEditar = (item: SessionUser) => {
    setEditing(item);
    setForm({
      first_name: item.first_name,
      last_name: item.last_name,
      email: item.email,
      password: "",
      rol: item.rol,
      capa_id: item.capa?.id ?? null,
      telefono: item.telefono,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const guardar = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        const actualizado = await actualizarUsuario(editing.id, {
          first_name: form.first_name,
          last_name: form.last_name,
          rol: form.rol,
          capa_id: form.capa_id,
          telefono: form.telefono,
        });
        setUsuarios((items) =>
          items.map((item) => (item.id === actualizado.id ? actualizado : item)),
        );
      } else {
        const creado = await crearUsuario({
          email: form.email,
          password: form.password,
          first_name: form.first_name,
          last_name: form.last_name,
          rol: form.rol,
          capa_id: form.capa_id,
          telefono: form.telefono,
        });
        setUsuarios((items) => [...items, creado]);
      }
      setModalOpen(false);
      const nuevoResumen = await fetchAdminResumen();
      setResumen(nuevoResumen);
    } catch {
      setFormError("No se pudo guardar el usuario. Revisa los datos.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActivo = async (item: SessionUser) => {
    setBusyId(item.id);
    try {
      const actualizado = await actualizarUsuario(item.id, {
        activo: !item.is_active,
      });
      setUsuarios((items) =>
        items.map((usuario) => (usuario.id === actualizado.id ? actualizado : usuario)),
      );
      const nuevoResumen = await fetchAdminResumen();
      setResumen(nuevoResumen);
    } catch {
      setError("No se pudo cambiar el estado del usuario.");
    } finally {
      setBusyId(null);
    }
  };

  const exportar = () => {
    const rows = [
      ["Nombre", "Correo", "Rol", "Capa", "Estado", "Registro"],
      ...usuarios.map((item) => [
        item.nombre,
        item.email,
        ROL_LABEL[item.rol] ?? item.rol,
        item.capa?.nombre ?? "Todas",
        item.is_active ? "Activo" : "Inactivo",
        formatDate(item.fecha_registro),
      ]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "usuarios-sig-uagrm.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const capas: Capa[] = mapa?.capas ?? [];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-7 lg:py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-blue-600 uppercase">
            <ShieldCheck className="h-3.5 w-3.5" />
            Plataforma SIG DTIC · v1.0
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Panel de Administración
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Gestión centralizada de usuarios, privilegios y catálogo de capas del
            Sistema de Información Geográfica UAGRM.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={exportar}>
            <Download className="h-4 w-4" />
            Exportar reporte
          </Button>
          <Button size="sm" onClick={abrirCrear}>
            <Plus className="h-4 w-4" />
            Nuevo usuario
          </Button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          icon={<Users className="h-5 w-5" />}
          label="Usuarios activos"
          value={formatNumber(resumen?.usuarios.activos ?? usuarios.filter((u) => u.is_active).length)}
          detail={`${resumen?.usuarios.administradores ?? 0} administradores · ${resumen?.usuarios.editores ?? 0} editores`}
          tone="blue"
        />
        <AdminStat
          icon={<Layers className="h-5 w-5" />}
          label="Capas SIG registradas"
          value={formatNumber(resumen?.mapa.capas ?? capas.length)}
          detail="Catálogo completo del campus"
          tone="teal"
        />
        <AdminStat
          icon={<MapPin className="h-5 w-5" />}
          label="Elementos georreferenciados"
          value={formatNumber(resumen?.mapa.elementos ?? mapa?.estadisticas.elementos ?? 0)}
          detail={`${formatNumber(resumen?.mapa.posiciones ?? 0)} posiciones y POI`}
          tone="violet"
        />
        <AdminStat
          icon={<Activity className="h-5 w-5" />}
          label="Última sincronización"
          value="Hoy"
          detail="PostGIS operativo · WGS84"
          tone="emerald"
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
        <div className="flex gap-1">
          <TabButton
            active={tab === "usuarios"}
            onClick={() => setTab("usuarios")}
            icon={<Users className="h-4 w-4" />}
          >
            Usuarios
            <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] text-blue-700">
              {usuarios.length}
            </span>
          </TabButton>
          <TabButton
            active={tab === "capas"}
            onClick={() => setTab("capas")}
            icon={<Layers className="h-4 w-4" />}
          >
            Capas del mapa
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
              {capas.length}
            </span>
          </TabButton>
        </div>
        <span className="hidden items-center gap-1.5 pb-2 text-[10px] text-slate-400 sm:flex">
          <ShieldCheck className="h-3.5 w-3.5" />
          Autenticación por token DRF · acceso restringido a staff
        </span>
      </div>

      {tab === "usuarios" ? (
        <section className="mt-4">
          <div className="flex flex-wrap gap-2">
            <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar usuario por nombre, correo o capa…"
                className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
              />
            </label>
            <select
              value={rolFilter}
              onChange={(event) => setRolFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none"
              aria-label="Filtrar por rol"
            >
              <option value="todos">Todos los roles</option>
              <option value="administrador">Administrador</option>
              <option value="editor">Editor de capa</option>
              <option value="consulta">Consulta</option>
            </select>
            <select
              value={estadoFilter}
              onChange={(event) => setEstadoFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none"
              aria-label="Filtrar por estado"
            >
              <option value="todos">Todos los estados</option>
              <option value="activos">Activos</option>
              <option value="inactivos">Inactivos</option>
            </select>
            <button
              type="button"
              onClick={() => void cargar()}
              className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-blue-700"
              title="Actualizar"
              aria-label="Actualizar"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </button>
          </div>

          {error ? (
            <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          ) : null}

          <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
                  <tr>
                    <th className="px-4 py-3">Usuario</th>
                    <th className="px-4 py-3">Correo institucional</th>
                    <th className="px-4 py-3">Rol</th>
                    <th className="px-4 py-3">Capa asignada</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading && !usuarios.length ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center">
                        <Spinner className="mx-auto" />
                      </td>
                    </tr>
                  ) : filtrados.length ? (
                    filtrados.map((item) => (
                      <tr key={item.id} className="transition hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-100 text-[10px] font-bold text-blue-700">
                              {initials(item.nombre)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-800">
                                {item.nombre}
                              </p>
                              <p className="truncate text-[10px] text-slate-400">
                                {item.username}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-500">{item.email}</td>
                        <td className="px-4 py-3">
                          <Badge
                            tone={
                              item.rol === "administrador"
                                ? "purple"
                                : item.rol === "editor"
                                  ? "blue"
                                  : "slate"
                            }
                          >
                            {ROL_LABEL[item.rol] ?? item.rol}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {item.capa ? (
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: item.capa.color }}
                              />
                              {item.capa.codigo} · {item.capa.nombre}
                            </span>
                          ) : (
                            "Todas las capas"
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={item.is_active ? "emerald" : "rose"} dot>
                            {item.is_active ? "Activo" : "Inactivo"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => abrirEditar(item)}
                              className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                              title="Editar usuario"
                              aria-label="Editar usuario"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void toggleActivo(item)}
                              disabled={busyId === item.id || item.id === user.id}
                              className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                              title={item.is_active ? "Desactivar" : "Activar"}
                              aria-label={item.is_active ? "Desactivar" : "Activar"}
                            >
                              {busyId === item.id ? (
                                <Spinner className="h-3.5 w-3.5" />
                              ) : item.is_active ? (
                                <PowerOff className="h-3.5 w-3.5" />
                              ) : (
                                <Power className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-400">
                        No hay usuarios que coincidan con los filtros.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-[10px] text-slate-400">
              <span>
                Mostrando {filtrados.length} de {usuarios.length} usuarios registrados
              </span>
              <span className="flex items-center gap-1">
                <Building2 className="h-3 w-3" />
                Datos del campus central UAGRM
              </span>
            </div>
          </div>
        </section>
      ) : (
        <section className="mt-4">
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {capas.map((capa) => (
              <article
                key={capa.id}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="grid h-9 w-9 place-items-center rounded-xl"
                    style={{
                      backgroundColor: `${capa.color}14`,
                      color: capa.color,
                    }}
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                  </span>
                  <Badge tone="slate">{capa.grupo || "base"}</Badge>
                </div>
                <p className="mt-2 text-xs font-bold text-slate-800">
                  {capa.codigo}. {capa.nombre}
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  {formatNumber(capa.total)} elementos · {capa.tipo_geometria}
                </p>
                <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-[10px]">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: capa.color }}
                    />
                    {capa.estilo.patron}
                  </span>
                  <Badge tone="emerald">Activa</Badge>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-500 shadow-sm">
            <span className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" />
              Catálogo de capas sincronizado con PostGIS 3.5.
            </span>
            <Link to="/mapa" className={buttonClass("secondary", "sm")}>
              <Layers className="h-4 w-4" />
              Abrir visor SIG
            </Link>
          </div>
        </section>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Editar usuario" : "Nuevo usuario"}
        subtitle="Los permisos se aplican de inmediato en la API del SIG."
        size="md"
      >
        <form onSubmit={guardar} className="space-y-3 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre">
              <input
                required
                value={form.first_name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, first_name: event.target.value }))
                }
                className="input-sig"
              />
            </Field>
            <Field label="Apellido">
              <input
                value={form.last_name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, last_name: event.target.value }))
                }
                className="input-sig"
              />
            </Field>
          </div>

          <Field label="Correo institucional">
            <input
              required
              type="email"
              disabled={Boolean(editing)}
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({ ...current, email: event.target.value }))
              }
              className="input-sig disabled:bg-slate-50 disabled:text-slate-400"
            />
          </Field>

          {!editing ? (
            <Field label="Contraseña inicial">
              <input
                required
                minLength={8}
                type="password"
                value={form.password}
                onChange={(event) =>
                  setForm((current) => ({ ...current, password: event.target.value }))
                }
                className="input-sig"
              />
            </Field>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Rol">
              <select
                value={form.rol}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    rol: event.target.value as typeof current.rol,
                  }))
                }
                className="input-sig"
              >
                <option value="administrador">Administrador</option>
                <option value="editor">Editor de capa</option>
                <option value="consulta">Consulta</option>
              </select>
            </Field>
            <Field label="Capa asignada">
              <select
                value={form.capa_id ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    capa_id: event.target.value ? Number(event.target.value) : null,
                  }))
                }
                className="input-sig"
              >
                <option value="">Todas las capas</option>
                {capas.map((capa) => (
                  <option key={capa.id} value={capa.id}>
                    {capa.codigo}. {capa.nombre}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Teléfono">
            <input
              value={form.telefono}
              onChange={(event) =>
                setForm((current) => ({ ...current, telefono: event.target.value }))
              }
              className="input-sig"
            />
          </Field>

          {formError ? (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Spinner className="h-4 w-4 text-white" /> : null}
              {editing ? "Guardar cambios" : "Crear usuario"}
            </Button>
          </div>
        </form>
      </Modal>
    </main>
  );
}

function AdminStat({
  icon,
  label,
  value,
  detail,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
  tone: "blue" | "teal" | "violet" | "emerald";
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-700",
    teal: "bg-teal-50 text-teal-700",
    violet: "bg-violet-50 text-violet-700",
    emerald: "bg-emerald-50 text-emerald-700",
  };
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-medium text-slate-400">{label}</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{value}</p>
        </div>
        <span className={cn("grid h-10 w-10 place-items-center rounded-xl", tones[tone])}>
          {icon}
        </span>
      </div>
      <p className="mt-2 border-t border-slate-100 pt-2 text-[10px] text-slate-400">
        {detail}
      </p>
    </article>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold transition",
        active
          ? "border-blue-700 text-blue-800"
          : "border-transparent text-slate-400 hover:text-slate-700",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}
