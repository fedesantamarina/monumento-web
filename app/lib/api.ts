import {
  crearSesionDemo,
  demoCaja,
  demoDashboard,
  demoEmpleados,
  demoExcursiones,
  demoHealth,
  demoProductos,
  demoProveedores,
  demoReserva,
} from "./demo-data";
import type {
  AdminData,
  Caja,
  Dashboard,
  Empleado,
  Excursion,
  Health,
  Producto,
  Proveedor,
  Reserva,
  Session,
  Usuario,
} from "../types";

type ApiEnvelope<T> = {
  data: T;
  meta?: Record<string, unknown>;
};

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

function apiUrl() {
  if (configuredApiUrl) return configuredApiUrl;
  if (typeof window !== "undefined" && window.location.hostname === "localhost") {
    return "http://localhost:3000/api";
  }
  return null;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const baseUrl = apiUrl();
  if (!baseUrl) throw new Error("DEMO_MODE");

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const payload = (await response.json()) as
    | ApiEnvelope<T>
    | T
    | { error?: { message?: string } };
  if (!response.ok) {
    throw new Error(
      typeof payload === "object" && payload !== null && "error" in payload
        ? payload.error?.message ?? "La operación no pudo completarse"
        : "La operación no pudo completarse",
    );
  }
  if (
    typeof payload === "object" &&
    payload !== null &&
    "data" in payload
  ) {
    return (payload as ApiEnvelope<T>).data;
  }
  return payload as T;
}

export async function cargarInicio() {
  try {
    const [health, excursiones] = await Promise.all([
      request<Health>("/health"),
      request<Excursion[]>("/excursiones"),
    ]);
    return { health, excursiones, mode: "live" as const };
  } catch {
    return {
      health: demoHealth,
      excursiones: demoExcursiones,
      mode: "demo" as const,
    };
  }
}

export async function login(email: string, password: string) {
  try {
    const session = await request<Session>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    return { session, mode: "live" as const };
  } catch (error) {
    if (!apiUrl() || (error instanceof Error && error.message === "DEMO_MODE")) {
      return { session: crearSesionDemo(email), mode: "demo" as const };
    }
    throw error;
  }
}

export async function registrarUsuario(
  nombre: string,
  email: string,
  password: string,
) {
  try {
    return await request<Usuario>("/auth/registro", {
      method: "POST",
      body: JSON.stringify({ nombre, email, password }),
    });
  } catch (error) {
    if (!apiUrl() || (error instanceof Error && error.message === "DEMO_MODE")) {
      return { id: Date.now(), nombre, email, rol: "VISITANTE" as const };
    }
    throw error;
  }
}

export async function cargarReservas(token: string) {
  try {
    return await request<Reserva[]>("/reservas/mias", {}, token);
  } catch {
    return [demoReserva];
  }
}

export async function reservar(
  excursionId: number,
  cantidadPersonas: number,
  token: string,
) {
  try {
    return await request<Reserva>(
      `/excursiones/${excursionId}/reservas`,
      {
        method: "POST",
        body: JSON.stringify({ cantidadPersonas }),
      },
      token,
    );
  } catch (error) {
    if (!apiUrl()) return { ...demoReserva, excursion: demoExcursiones[0] };
    throw error;
  }
}

export async function cancelarReserva(reservaId: number, token: string) {
  if (!apiUrl()) {
    return { ...demoReserva, id: reservaId, estado: "CANCELADA" as const };
  }
  return request<Reserva>(
    `/reservas/${reservaId}`,
    { method: "DELETE" },
    token,
  );
}

export async function cargarAdministracion(token: string) {
  try {
    const [dashboard, excursiones, productos, proveedores, empleados, espacios] =
      await Promise.all([
      request<Dashboard>("/dashboard/resumen", {}, token),
      request<Excursion[]>("/excursiones/gestion", {}, token),
      request<Producto[]>("/productos/gestion", {}, token),
      request<Proveedor[]>("/proveedores", {}, token),
      request<Empleado[]>("/empleados", {}, token),
      request<AdminData["espacios"]>("/espacios", {}, token),
    ]);
    return { dashboard, excursiones, productos, proveedores, empleados, espacios };
  } catch {
    return {
      dashboard: demoDashboard,
      excursiones: [
        ...demoExcursiones,
        {
          ...demoExcursiones[2],
          id: 4,
          nombre: "Visita escolar guiada",
          estado: "BORRADOR" as const,
          cuposOcupados: 0,
        },
      ],
      productos: demoProductos,
      proveedores: demoProveedores,
      empleados: demoEmpleados,
      espacios: demoDashboard.espacios,
    };
  }
}

export async function cargarCaja(token: string) {
  try {
    const [caja, productos, excursiones] = await Promise.all([
      request<Caja | null>("/cajas/actual", {}, token),
      request<Producto[]>("/productos", {}, token),
      request<Excursion[]>("/excursiones", {}, token),
    ]);
    return { caja, productos, excursiones };
  } catch {
    return {
      caja: demoCaja,
      productos: demoProductos,
      excursiones: demoExcursiones,
    };
  }
}

export async function abrirCaja(montoInicial: number, token: string) {
  if (!apiUrl()) {
    return {
      ...demoCaja,
      id: Date.now(),
      montoInicial,
      fechaApertura: new Date().toISOString(),
      ventasEntradas: [],
      ventasProductos: [],
    };
  }
  return request<Caja>(
    "/cajas",
    { method: "POST", body: JSON.stringify({ montoInicial }) },
    token,
  );
}

export async function registrarVentaProducto(
  cajaId: number,
  producto: Producto,
  cantidad: number,
  token: string,
) {
  if (!apiUrl()) {
    return {
      id: Date.now(),
      productoId: producto.id,
      cantidad,
      precioUnitario: Number(producto.precio),
      total: Number(producto.precio) * cantidad,
    };
  }
  return request<{ id: number; total: string | number }>(
    `/cajas/${cajaId}/ventas-productos`,
    {
      method: "POST",
      body: JSON.stringify({
        productoId: producto.id,
        cantidad,
        precioUnitario: Number(producto.precio),
      }),
    },
    token,
  );
}

export async function registrarVentaEntrada(
  cajaId: number,
  excursionId: number,
  cantidad: number,
  precioUnitario: number,
  token: string,
) {
  if (!apiUrl()) {
    return {
      id: Date.now(),
      excursionId,
      cantidad,
      precioUnitario,
      total: cantidad * precioUnitario,
    };
  }
  return request<{ id: number; total: string | number }>(
    `/cajas/${cajaId}/ventas-entradas`,
    {
      method: "POST",
      body: JSON.stringify({ excursionId, cantidad, precioUnitario }),
    },
    token,
  );
}

export async function cerrarCaja(cajaId: number, token: string) {
  if (!apiUrl()) return null;
  return request<Caja>(
    `/cajas/${cajaId}/cerrar`,
    { method: "PATCH" },
    token,
  );
}

export type AdminResource =
  | "excursiones"
  | "productos"
  | "proveedores"
  | "empleados"
  | "espacios";

function demoAdminRecord<T>(
  resource: AdminResource,
  id: number | null,
  data: Record<string, unknown>,
): T {
  const base = { id: id ?? Date.now(), ...data };
  if (resource === "excursiones") {
    return {
      ...base,
      estado: "BORRADOR",
      cuposOcupados: 0,
      espacio:
        demoDashboard.espacios.find((item) => item.id === data.espacioId) ??
        demoDashboard.espacios[0],
      guia:
        demoEmpleados.find((item) => item.id === data.guiaId) ?? null,
    } as T;
  }
  if (resource === "productos") {
    return {
      ...base,
      activo: data.activo ?? true,
      proveedor: demoProveedores.find(
        (item) => item.id === data.proveedorId,
      ),
    } as T;
  }
  if (resource === "proveedores" || resource === "empleados") {
    return { ...base, activo: data.activo ?? true } as T;
  }
  return base as T;
}

export async function guardarAdminRecurso<T>(
  resource: AdminResource,
  id: number | null,
  data: Record<string, unknown>,
  token: string,
) {
  if (!apiUrl()) return demoAdminRecord<T>(resource, id, data);
  return request<T>(
    `/${resource}${id ? `/${id}` : ""}`,
    {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(data),
    },
    token,
  );
}

export async function eliminarAdminRecurso<T>(
  resource: AdminResource,
  id: number,
  token: string,
) {
  if (!apiUrl()) return null;
  return request<T>(`/${resource}/${id}`, { method: "DELETE" }, token);
}

export async function cambiarEstadoExcursion(
  id: number,
  accion: "publicar" | "cancelar",
  token: string,
) {
  if (!apiUrl()) return null;
  return request<Excursion>(
    `/excursiones/${id}/${accion}`,
    { method: "PATCH" },
    token,
  );
}
