export type Rol = "ADMIN" | "GUIA" | "CAJERO" | "VISITANTE";

export type Usuario = {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
};

export type Espacio = {
  id: number;
  nombre: string;
  capacidad: number;
  accesible: boolean;
  _count?: { excursiones: number };
};

export type Guia = {
  id: number;
  nombre: string;
  apellido: string;
};

export type Excursion = {
  id: number;
  nombre: string;
  descripcion: string;
  fechaInicio: string;
  duracionMinutos: number;
  cupoMaximo: number;
  cuposOcupados?: number;
  estado: "BORRADOR" | "PUBLICADA" | "FINALIZADA" | "CANCELADA";
  espacio: Espacio;
  guia?: Guia | null;
  _count?: { reservas: number };
};

export type Reserva = {
  id: number;
  cantidadPersonas: number;
  estado: "CONFIRMADA" | "CANCELADA" | "ASISTIO" | "AUSENTE";
  creadaEn: string;
  excursion: Excursion;
};

export type Producto = {
  id: number;
  nombre: string;
  descripcion?: string | null;
  precio: string | number;
  stock: number;
  activo?: boolean;
  proveedor?: { id: number; razonSocial: string };
};

export type Proveedor = {
  id: number;
  razonSocial: string;
  cuit: string;
  rubro: string;
  telefono?: string | null;
  email?: string | null;
  activo: boolean;
};

export type PuestoEmpleado =
  | "GUIA"
  | "CAJERO"
  | "ADMINISTRATIVO"
  | "MANTENIMIENTO";

export type Empleado = Guia & {
  legajo: string;
  puesto: PuestoEmpleado;
  fechaIngreso: string;
  activo: boolean;
  usuario?: { id: number; email: string; rol: Rol } | null;
};

export type Caja = {
  id: number;
  fechaApertura: string;
  fechaCierre?: string | null;
  montoInicial: string | number;
  montoFinal?: string | number | null;
  estado: "ABIERTA" | "CERRADA";
  empleado?: Guia;
  ventasEntradas?: Array<{
    id: number;
    total: string | number;
    cantidad?: number;
  }>;
  ventasProductos?: Array<{
    id: number;
    total: string | number;
    cantidad?: number;
  }>;
};

export type Dashboard = {
  indicadores: {
    usuarios: number;
    excursionesPublicadas: number;
    reservasConfirmadas: number;
    cajasAbiertas: number;
    stockCritico: number;
    ingresos: number;
  };
  proximasExcursiones: Excursion[];
  productos: Producto[];
  empleados: Empleado[];
  espacios: Espacio[];
};

export type AdminData = {
  dashboard: Dashboard;
  excursiones: Excursion[];
  productos: Producto[];
  proveedores: Proveedor[];
  empleados: Empleado[];
  espacios: Espacio[];
};

export type Health = {
  servicio: string;
  estado: "ok";
  dependencias: {
    postgresql: "ok";
    redis: "ok" | "degradado" | "desactivado";
  };
};

export type Session = {
  token: string;
  usuario: Usuario;
};
