import type {
  Caja,
  Dashboard,
  Empleado,
  Excursion,
  Health,
  Producto,
  Proveedor,
  Reserva,
  Rol,
  Session,
} from "../types";

export const demoExcursiones: Excursion[] = [
  {
    id: 1,
    nombre: "Recorrido histórico",
    descripcion:
      "Una lectura guiada del Propileo y el Salón de las Banderas, desde la historia hasta el presente.",
    fechaInicio: "2027-03-20T13:00:00.000Z",
    duracionMinutos: 60,
    cupoMaximo: 120,
    cuposOcupados: 74,
    estado: "PUBLICADA",
    espacio: { id: 1, nombre: "Propileo", capacidad: 150, accesible: true },
    guia: { id: 1, nombre: "Laura", apellido: "Ruiz" },
  },
  {
    id: 2,
    nombre: "Torre Mirador al atardecer",
    descripcion:
      "Una subida en grupo reducido para mirar el río Paraná y reconocer la trama de Rosario desde lo alto.",
    fechaInicio: "2027-03-21T21:00:00.000Z",
    duracionMinutos: 45,
    cupoMaximo: 30,
    cuposOcupados: 24,
    estado: "PUBLICADA",
    espacio: {
      id: 3,
      nombre: "Torre Mirador",
      capacidad: 30,
      accesible: false,
    },
    guia: { id: 1, nombre: "Laura", apellido: "Ruiz" },
  },
  {
    id: 3,
    nombre: "Banderas de América",
    descripcion:
      "Recorrido accesible por símbolos, relatos y vínculos latinoamericanos para toda la familia.",
    fechaInicio: "2027-03-23T15:30:00.000Z",
    duracionMinutos: 75,
    cupoMaximo: 80,
    cuposOcupados: 31,
    estado: "PUBLICADA",
    espacio: {
      id: 2,
      nombre: "Salón de las Banderas",
      capacidad: 80,
      accesible: true,
    },
    guia: { id: 1, nombre: "Laura", apellido: "Ruiz" },
  },
];

export const demoProductos: Producto[] = [
  {
    id: 1,
    nombre: "Bandera de bolsillo",
    precio: 3500,
    stock: 197,
    proveedor: { id: 1, razonSocial: "Textiles del Litoral S.A." },
  },
  {
    id: 2,
    nombre: "Postal del monumento",
    precio: 1200,
    stock: 500,
    proveedor: { id: 1, razonSocial: "Textiles del Litoral S.A." },
  },
  {
    id: 3,
    nombre: "Cuaderno celeste",
    precio: 5400,
    stock: 8,
    proveedor: { id: 1, razonSocial: "Textiles del Litoral S.A." },
  },
];

export const demoProveedores: Proveedor[] = [
  {
    id: 1,
    razonSocial: "Textiles del Litoral S.A.",
    cuit: "30-71234567-9",
    rubro: "souvenirs",
    telefono: "341-555-0101",
    email: "ventas@textiles.test",
    activo: true,
  },
];

export const demoEmpleados: Empleado[] = [
  {
    id: 1,
    legajo: "GUI-001",
    nombre: "Laura",
    apellido: "Ruiz",
    puesto: "GUIA",
    fechaIngreso: "2023-03-01T00:00:00.000Z",
    activo: true,
  },
  {
    id: 3,
    legajo: "CAJ-001",
    nombre: "Martín",
    apellido: "Gómez",
    puesto: "CAJERO",
    fechaIngreso: "2024-02-12T00:00:00.000Z",
    activo: true,
  },
];

export const demoDashboard: Dashboard = {
  indicadores: {
    usuarios: 428,
    excursionesPublicadas: 6,
    reservasConfirmadas: 237,
    cajasAbiertas: 1,
    stockCritico: 1,
    ingresos: 486500,
  },
  proximasExcursiones: demoExcursiones,
  productos: demoProductos,
  empleados: demoEmpleados,
  espacios: demoExcursiones.map((excursion) => excursion.espacio),
};

export const demoReserva: Reserva = {
  id: 18,
  cantidadPersonas: 2,
  estado: "CONFIRMADA",
  creadaEn: "2026-07-28T18:30:00.000Z",
  excursion: demoExcursiones[0],
};

export const demoCaja: Caja = {
  id: 7,
  fechaApertura: "2026-07-28T12:00:00.000Z",
  montoInicial: 5000,
  estado: "ABIERTA",
  empleado: { id: 3, nombre: "Martín", apellido: "Gómez" },
  ventasEntradas: [{ id: 1, total: 5000 }],
  ventasProductos: [{ id: 1, total: 10500 }],
};

export const demoHealth: Health = {
  servicio: "monumento-api",
  estado: "ok",
  dependencias: { postgresql: "ok", redis: "ok" },
};

const usuariosDemo: Record<string, { nombre: string; rol: Rol; id: number }> = {
  "visitante@mail.test": { nombre: "Ana Pérez", rol: "VISITANTE", id: 4 },
  "admin@monumento.test": {
    nombre: "Equipo Administrativo",
    rol: "ADMIN",
    id: 1,
  },
  "cajero@monumento.test": {
    nombre: "Martín Gómez",
    rol: "CAJERO",
    id: 3,
  },
};

export function crearSesionDemo(email: string): Session {
  const usuario = usuariosDemo[email] ?? usuariosDemo["visitante@mail.test"];
  return {
    token: "demo-token",
    usuario: { ...usuario, email },
  };
}
