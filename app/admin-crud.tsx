"use client";

import { useState } from "react";
import type {
  AdminResource,
} from "./lib/api";
import type {
  Empleado,
  Espacio,
  Excursion,
  Producto,
  Proveedor,
} from "./types";

type Registro = Excursion | Producto | Proveedor | Empleado | Espacio;

type Props = {
  excursiones: Excursion[];
  productos: Producto[];
  proveedores: Proveedor[];
  empleados: Empleado[];
  espacios: Espacio[];
  onGuardar: (
    resource: AdminResource,
    id: number | null,
    data: Record<string, unknown>,
  ) => Promise<void>;
  onEliminar: (resource: AdminResource, id: number) => Promise<void>;
  onEstadoExcursion: (
    id: number,
    accion: "publicar" | "cancelar",
  ) => Promise<void>;
};

const recursos: Array<{ key: AdminResource; label: string; singular: string }> = [
  { key: "excursiones", label: "Excursiones", singular: "excursión" },
  { key: "productos", label: "Productos", singular: "producto" },
  { key: "proveedores", label: "Proveedores", singular: "proveedor" },
  { key: "empleados", label: "Personal", singular: "empleado" },
  { key: "espacios", label: "Espacios", singular: "espacio" },
];

const dinero = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

const fecha = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function fechaInput(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function GestionAdmin({
  excursiones,
  productos,
  proveedores,
  empleados,
  espacios,
  onGuardar,
  onEliminar,
  onEstadoExcursion,
}: Props) {
  const [recurso, setRecurso] = useState<AdminResource>("excursiones");
  const [editor, setEditor] = useState<{
    resource: AdminResource;
    record: Registro | null;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const config = recursos.find((item) => item.key === recurso)!;

  async function ejecutar(tarea: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await tarea();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo completar la operación",
      );
      throw cause;
    } finally {
      setBusy(false);
    }
  }

  async function eliminar(id: number) {
    const accion = recurso === "espacios" ? "eliminar" : "dar de baja";
    if (!window.confirm(`¿Confirmás ${accion} este registro?`)) return;
    try {
      await ejecutar(() => onEliminar(recurso, id));
    } catch {
      // El mensaje queda visible en el panel.
    }
  }

  return (
    <section
      className="admin-management"
      aria-label="Gestión de datos"
      data-testid="admin-management"
    >
      <div className="management-heading">
        <div>
          <p className="eyebrow">GESTIÓN MAESTRA</p>
          <h2>Altas, cambios y bajas</h2>
          <p>
            Los cambios se validan en la API y quedan persistidos en PostgreSQL.
          </p>
        </div>
        <button
          className="button button-accent"
          type="button"
          data-testid={`admin-new-${recurso}`}
          onClick={() => setEditor({ resource: recurso, record: null })}
        >
          + Nuevo {config.singular}
        </button>
      </div>

      <div className="management-tabs" role="tablist" aria-label="Módulos">
        {recursos.map((item) => (
          <button
            key={item.key}
            className={recurso === item.key ? "active" : ""}
            type="button"
            role="tab"
            data-testid={`admin-tab-${item.key}`}
            aria-selected={recurso === item.key}
            onClick={() => {
              setRecurso(item.key);
              setError(null);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && <div className="management-error">{error}</div>}

      <div className="management-table">
        {recurso === "excursiones" && (
          <ExcursionesTable
            items={excursiones}
            busy={busy}
            onEdit={(record) => setEditor({ resource: recurso, record })}
            onDelete={eliminar}
            onEstado={async (id, accion) => {
              try {
                await ejecutar(() => onEstadoExcursion(id, accion));
              } catch {
                // El mensaje queda visible en el panel.
              }
            }}
          />
        )}
        {recurso === "productos" && (
          <ProductosTable
            items={productos}
            busy={busy}
            onEdit={(record) => setEditor({ resource: recurso, record })}
            onDelete={eliminar}
          />
        )}
        {recurso === "proveedores" && (
          <ProveedoresTable
            items={proveedores}
            busy={busy}
            onEdit={(record) => setEditor({ resource: recurso, record })}
            onDelete={eliminar}
          />
        )}
        {recurso === "empleados" && (
          <EmpleadosTable
            items={empleados}
            busy={busy}
            onEdit={(record) => setEditor({ resource: recurso, record })}
            onDelete={eliminar}
          />
        )}
        {recurso === "espacios" && (
          <EspaciosTable
            items={espacios}
            busy={busy}
            onEdit={(record) => setEditor({ resource: recurso, record })}
            onDelete={eliminar}
          />
        )}
      </div>

      {editor && (
        <EditorModal
          resource={editor.resource}
          record={editor.record}
          proveedores={proveedores}
          empleados={empleados.filter((item) => item.puesto === "GUIA")}
          espacios={espacios}
          busy={busy}
          error={error}
          onClose={() => {
            if (!busy) setEditor(null);
          }}
          onSubmit={async (data) => {
            try {
              await ejecutar(() =>
                onGuardar(editor.resource, editor.record?.id ?? null, data),
              );
              setEditor(null);
            } catch {
              // El formulario conserva los datos para corregirlos.
            }
          }}
        />
      )}
    </section>
  );
}

type TableActions<T> = {
  items: T[];
  busy: boolean;
  onEdit: (record: T) => void;
  onDelete: (id: number) => void;
};

function ActionButtons({
  onEdit,
  onDelete,
  busy,
  deleteLabel = "Dar de baja",
  children,
}: {
  onEdit: () => void;
  onDelete: () => void;
  busy: boolean;
  deleteLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <span className="row-actions">
      {children}
      <button type="button" disabled={busy} onClick={onEdit}>
        Editar
      </button>
      <button className="danger" type="button" disabled={busy} onClick={onDelete}>
        {deleteLabel}
      </button>
    </span>
  );
}

function EmptyRows() {
  return <div className="management-empty">No hay registros en este módulo.</div>;
}

function ExcursionesTable({
  items,
  busy,
  onEdit,
  onDelete,
  onEstado,
}: TableActions<Excursion> & {
  onEstado: (id: number, accion: "publicar" | "cancelar") => void;
}) {
  if (!items.length) return <EmptyRows />;
  return (
    <>
      <div className="management-row management-head">
        <span>Experiencia</span>
        <span>Fecha y lugar</span>
        <span>Cupo</span>
        <span>Acciones</span>
      </div>
      {items.map((item) => (
        <div className="management-row" key={item.id}>
          <span>
            <strong>{item.nombre}</strong>
            <small className={`status ${item.estado.toLowerCase()}`}>
              {item.estado}
            </small>
          </span>
          <span>
            <strong>{fecha.format(new Date(item.fechaInicio))}</strong>
            <small>{item.espacio.nombre}</small>
          </span>
          <span>
            <strong>
              {item.cuposOcupados ?? item._count?.reservas ?? 0}/{item.cupoMaximo}
            </strong>
            <small>{item.duracionMinutos} minutos</small>
          </span>
          <ActionButtons
            busy={busy}
            onEdit={() => onEdit(item)}
            onDelete={() => onDelete(item.id)}
            deleteLabel="Cancelar"
          >
            {item.estado === "BORRADOR" && (
              <button
                className="primary"
                type="button"
                disabled={busy}
                onClick={() => onEstado(item.id, "publicar")}
              >
                Publicar
              </button>
            )}
          </ActionButtons>
        </div>
      ))}
    </>
  );
}

function ProductosTable({
  items,
  busy,
  onEdit,
  onDelete,
}: TableActions<Producto>) {
  if (!items.length) return <EmptyRows />;
  return (
    <>
      <div className="management-row management-head">
        <span>Producto</span>
        <span>Proveedor</span>
        <span>Precio y stock</span>
        <span>Acciones</span>
      </div>
      {items.map((item) => (
        <div className="management-row" key={item.id}>
          <span>
            <strong>{item.nombre}</strong>
            <small>{item.activo === false ? "INACTIVO" : "ACTIVO"}</small>
          </span>
          <span>{item.proveedor?.razonSocial ?? "Sin proveedor"}</span>
          <span>
            <strong>{dinero.format(Number(item.precio))}</strong>
            <small>{item.stock} unidades</small>
          </span>
          <ActionButtons
            busy={busy}
            onEdit={() => onEdit(item)}
            onDelete={() => onDelete(item.id)}
          />
        </div>
      ))}
    </>
  );
}

function ProveedoresTable({
  items,
  busy,
  onEdit,
  onDelete,
}: TableActions<Proveedor>) {
  if (!items.length) return <EmptyRows />;
  return (
    <>
      <div className="management-row management-head">
        <span>Razón social</span>
        <span>CUIT</span>
        <span>Rubro</span>
        <span>Acciones</span>
      </div>
      {items.map((item) => (
        <div className="management-row" key={item.id}>
          <span>
            <strong>{item.razonSocial}</strong>
            <small>{item.activo ? "ACTIVO" : "INACTIVO"}</small>
          </span>
          <span>{item.cuit}</span>
          <span>{item.rubro}</span>
          <ActionButtons
            busy={busy}
            onEdit={() => onEdit(item)}
            onDelete={() => onDelete(item.id)}
          />
        </div>
      ))}
    </>
  );
}

function EmpleadosTable({
  items,
  busy,
  onEdit,
  onDelete,
}: TableActions<Empleado>) {
  if (!items.length) return <EmptyRows />;
  return (
    <>
      <div className="management-row management-head">
        <span>Personal</span>
        <span>Legajo</span>
        <span>Puesto</span>
        <span>Acciones</span>
      </div>
      {items.map((item) => (
        <div className="management-row" key={item.id}>
          <span>
            <strong>
              {item.nombre} {item.apellido}
            </strong>
            <small>{item.activo ? "ACTIVO" : "INACTIVO"}</small>
          </span>
          <span>{item.legajo}</span>
          <span>{item.puesto.replace("_", " ")}</span>
          <ActionButtons
            busy={busy}
            onEdit={() => onEdit(item)}
            onDelete={() => onDelete(item.id)}
          />
        </div>
      ))}
    </>
  );
}

function EspaciosTable({
  items,
  busy,
  onEdit,
  onDelete,
}: TableActions<Espacio>) {
  if (!items.length) return <EmptyRows />;
  return (
    <>
      <div className="management-row management-head">
        <span>Espacio</span>
        <span>Capacidad</span>
        <span>Características</span>
        <span>Acciones</span>
      </div>
      {items.map((item) => (
        <div className="management-row" key={item.id}>
          <span>
            <strong>{item.nombre}</strong>
            <small>{item._count?.excursiones ?? 0} excursiones</small>
          </span>
          <span>{item.capacidad} personas</span>
          <span>{item.accesible ? "Accesible" : "Acceso no adaptado"}</span>
          <ActionButtons
            busy={busy}
            onEdit={() => onEdit(item)}
            onDelete={() => onDelete(item.id)}
            deleteLabel="Eliminar"
          />
        </div>
      ))}
    </>
  );
}

function EditorModal({
  resource,
  record,
  proveedores,
  empleados,
  espacios,
  busy,
  error,
  onClose,
  onSubmit,
}: {
  resource: AdminResource;
  record: Registro | null;
  proveedores: Proveedor[];
  empleados: Empleado[];
  espacios: Espacio[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (data: Record<string, unknown>) => Promise<void>;
}) {
  const config = recursos.find((item) => item.key === resource)!;

  function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();
    let data: Record<string, unknown>;

    switch (resource) {
      case "excursiones": {
        const guiaId = value("guiaId");
        data = {
          nombre: value("nombre"),
          descripcion: value("descripcion"),
          fechaInicio: new Date(value("fechaInicio")).toISOString(),
          duracionMinutos: Number(value("duracionMinutos")),
          cupoMaximo: Number(value("cupoMaximo")),
          espacioId: Number(value("espacioId")),
          ...(guiaId
            ? { guiaId: Number(guiaId) }
            : record
              ? { guiaId: null }
              : {}),
        };
        break;
      }
      case "productos": {
        const descripcion = value("descripcion");
        data = {
          nombre: value("nombre"),
          ...(descripcion
            ? { descripcion }
            : record
              ? { descripcion: null }
              : {}),
          precio: Number(value("precio")),
          stock: Number(value("stock")),
          proveedorId: Number(value("proveedorId")),
          ...(record ? { activo: form.get("activo") === "on" } : {}),
        };
        break;
      }
      case "proveedores": {
        const telefono = value("telefono");
        const email = value("email");
        data = {
          razonSocial: value("razonSocial"),
          cuit: value("cuit"),
          rubro: value("rubro"),
          ...(telefono
            ? { telefono }
            : record
              ? { telefono: null }
              : {}),
          ...(email ? { email } : record ? { email: null } : {}),
          ...(record ? { activo: form.get("activo") === "on" } : {}),
        };
        break;
      }
      case "empleados":
        data = {
          legajo: value("legajo"),
          nombre: value("nombre"),
          apellido: value("apellido"),
          puesto: value("puesto"),
          ...(record ? { activo: form.get("activo") === "on" } : {}),
        };
        break;
      case "espacios":
        data = {
          nombre: value("nombre"),
          capacidad: Number(value("capacidad")),
          accesible: form.get("accesible") === "on",
        };
        break;
    }
    void onSubmit(data);
  }

  return (
    <div className="editor-backdrop" role="presentation">
      <section
        className="editor-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-title"
        data-testid="admin-editor"
      >
        <div className="editor-heading">
          <div>
            <p className="eyebrow">{record ? "EDITAR REGISTRO" : "NUEVO REGISTRO"}</p>
            <h2 id="editor-title">
              {record ? `Editar ${config.singular}` : `Crear ${config.singular}`}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar formulario">
            ×
          </button>
        </div>

        <form className="admin-form" onSubmit={enviar}>
          {resource === "excursiones" && (
            <ExcursionFields
              record={record as Excursion | null}
              espacios={espacios}
              empleados={empleados}
            />
          )}
          {resource === "productos" && (
            <ProductoFields
              record={record as Producto | null}
              proveedores={proveedores}
            />
          )}
          {resource === "proveedores" && (
            <ProveedorFields record={record as Proveedor | null} />
          )}
          {resource === "empleados" && (
            <EmpleadoFields record={record as Empleado | null} />
          )}
          {resource === "espacios" && (
            <EspacioFields record={record as Espacio | null} />
          )}

          {error && <div className="form-error">{error}</div>}
          <div className="form-actions">
            <button
              className="button button-outline"
              type="button"
              disabled={busy}
              onClick={onClose}
            >
              Cancelar
            </button>
            <button className="button button-accent" type="submit" disabled={busy}>
              {busy ? "Guardando…" : record ? "Guardar cambios" : "Crear registro"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  required = true,
  min,
  step,
  children,
  wide,
}: {
  label: string;
  name: string;
  defaultValue?: string | number;
  type?: string;
  required?: boolean;
  min?: number;
  step?: string;
  children?: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={wide ? "wide" : ""}>
      <span>{label}</span>
      {children ?? (
        <input
          name={name}
          type={type}
          defaultValue={defaultValue}
          required={required}
          min={min}
          step={step}
        />
      )}
    </label>
  );
}

function ActiveField({ active = true }: { active?: boolean }) {
  return (
    <label className="check-field wide">
      <input name="activo" type="checkbox" defaultChecked={active} />
      <span>Registro activo y disponible</span>
    </label>
  );
}

function ExcursionFields({
  record,
  espacios,
  empleados,
}: {
  record: Excursion | null;
  espacios: Espacio[];
  empleados: Empleado[];
}) {
  return (
    <>
      <Field label="Nombre" name="nombre" defaultValue={record?.nombre} wide />
      <Field label="Descripción" name="descripcion" wide>
        <textarea
          name="descripcion"
          defaultValue={record?.descripcion}
          required
          rows={4}
        />
      </Field>
      <Field
        label="Fecha y hora"
        name="fechaInicio"
        type="datetime-local"
        defaultValue={fechaInput(record?.fechaInicio)}
      />
      <Field
        label="Duración (minutos)"
        name="duracionMinutos"
        type="number"
        min={1}
        defaultValue={record?.duracionMinutos ?? 60}
      />
      <Field
        label="Cupo máximo"
        name="cupoMaximo"
        type="number"
        min={1}
        defaultValue={record?.cupoMaximo ?? 20}
      />
      <Field label="Espacio" name="espacioId">
        <select
          name="espacioId"
          defaultValue={record?.espacio.id ?? espacios[0]?.id}
          required
        >
          {espacios.map((item) => (
            <option key={item.id} value={item.id}>
              {item.nombre} · {item.capacidad} personas
            </option>
          ))}
        </select>
      </Field>
      <Field label="Guía" name="guiaId" required={false} wide>
        <select name="guiaId" defaultValue={record?.guia?.id ?? ""}>
          <option value="">A confirmar</option>
          {empleados.map((item) => (
            <option
              key={item.id}
              value={item.id}
              disabled={!item.activo && item.id !== record?.guia?.id}
            >
              {item.nombre} {item.apellido}
              {!item.activo ? " · inactivo" : ""}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}

function ProductoFields({
  record,
  proveedores,
}: {
  record: Producto | null;
  proveedores: Proveedor[];
}) {
  return (
    <>
      <Field label="Nombre" name="nombre" defaultValue={record?.nombre} wide />
      <Field label="Descripción" name="descripcion" required={false} wide>
        <textarea
          name="descripcion"
          defaultValue={record?.descripcion ?? ""}
          rows={3}
        />
      </Field>
      <Field
        label="Precio"
        name="precio"
        type="number"
        min={1}
        step="0.01"
        defaultValue={Number(record?.precio ?? 0)}
      />
      <Field
        label="Stock"
        name="stock"
        type="number"
        min={0}
        defaultValue={record?.stock ?? 0}
      />
      <Field label="Proveedor" name="proveedorId" wide>
        <select
          name="proveedorId"
          defaultValue={record?.proveedor?.id ?? proveedores[0]?.id}
          required
        >
          {proveedores.map((item) => (
            <option
              key={item.id}
              value={item.id}
              disabled={!item.activo && item.id !== record?.proveedor?.id}
            >
              {item.razonSocial}
              {!item.activo ? " · inactivo" : ""}
            </option>
          ))}
        </select>
      </Field>
      {record && <ActiveField active={record.activo !== false} />}
    </>
  );
}

function ProveedorFields({ record }: { record: Proveedor | null }) {
  return (
    <>
      <Field
        label="Razón social"
        name="razonSocial"
        defaultValue={record?.razonSocial}
        wide
      />
      <Field
        label="CUIT"
        name="cuit"
        defaultValue={record?.cuit}
      />
      <Field label="Rubro" name="rubro" defaultValue={record?.rubro} />
      <Field
        label="Teléfono"
        name="telefono"
        defaultValue={record?.telefono ?? ""}
        required={false}
      />
      <Field
        label="Email"
        name="email"
        type="email"
        defaultValue={record?.email ?? ""}
        required={false}
      />
      {record && <ActiveField active={record.activo} />}
    </>
  );
}

function EmpleadoFields({ record }: { record: Empleado | null }) {
  return (
    <>
      <Field label="Legajo" name="legajo" defaultValue={record?.legajo} />
      <Field label="Nombre" name="nombre" defaultValue={record?.nombre} />
      <Field label="Apellido" name="apellido" defaultValue={record?.apellido} />
      <Field label="Puesto" name="puesto">
        <select name="puesto" defaultValue={record?.puesto ?? "GUIA"} required>
          <option value="GUIA">Guía</option>
          <option value="CAJERO">Cajero</option>
          <option value="ADMINISTRATIVO">Administrativo</option>
          <option value="MANTENIMIENTO">Mantenimiento</option>
        </select>
      </Field>
      {record && <ActiveField active={record.activo} />}
    </>
  );
}

function EspacioFields({ record }: { record: Espacio | null }) {
  return (
    <>
      <Field label="Nombre" name="nombre" defaultValue={record?.nombre} wide />
      <Field
        label="Capacidad"
        name="capacidad"
        type="number"
        min={1}
        defaultValue={record?.capacidad ?? 20}
      />
      <label className="check-field">
        <input
          name="accesible"
          type="checkbox"
          defaultChecked={record?.accesible ?? false}
        />
        <span>Espacio accesible</span>
      </label>
    </>
  );
}
