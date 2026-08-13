"use client";

import { useEffect, useState } from "react";
import {
  abrirCaja,
  cambiarEstadoExcursion,
  cancelarReserva,
  cargarAdministracion,
  cargarCaja,
  cargarInicio,
  cargarReservas,
  cerrarCaja,
  eliminarAdminRecurso,
  guardarAdminRecurso,
  login,
  registrarUsuario,
  registrarVentaEntrada,
  registrarVentaProducto,
  reservar,
  type AdminResource,
} from "./lib/api";
import { GestionAdmin } from "./admin-crud";
import type {
  Caja,
  Dashboard,
  Empleado,
  Espacio,
  Excursion,
  Health,
  Producto,
  Proveedor,
  Reserva,
  Session,
} from "./types";

type View = "agenda" | "reservas" | "operacion";
type Mode = "live" | "demo";

const credenciales = {
  VISITANTE: {
    email: "visitante@mail.test",
    password: "Visitante123!",
    label: "Visitante",
  },
  ADMIN: {
    email: "admin@monumento.test",
    password: "Monumento123!",
    label: "Administración",
  },
  CAJERO: {
    email: "cajero@monumento.test",
    password: "Monumento123!",
    label: "Caja",
  },
} as const;

const formatoFecha = new Intl.DateTimeFormat("es-AR", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const formatoDinero = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

function fecha(valor: string) {
  return formatoFecha.format(new Date(valor)).replace(".", "");
}

function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("");
}

export function MonumentoApp() {
  const [view, setView] = useState<View>("agenda");
  const [session, setSession] = useState<Session | null>(null);
  const [mode, setMode] = useState<Mode>("demo");
  const [health, setHealth] = useState<Health | null>(null);
  const [excursiones, setExcursiones] = useState<Excursion[]>([]);
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [gestion, setGestion] = useState<Excursion[]>([]);
  const [productosGestion, setProductosGestion] = useState<Producto[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [espacios, setEspacios] = useState<Espacio[]>([]);
  const [caja, setCaja] = useState<Caja | null>(null);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loginOpen, setLoginOpen] = useState(false);
  const [email, setEmail] = useState(credenciales.VISITANTE.email);
  const [password, setPassword] = useState(credenciales.VISITANTE.password);
  const [nombreRegistro, setNombreRegistro] = useState("");
  const [registroOpen, setRegistroOpen] = useState(false);
  const [reservaPendiente, setReservaPendiente] = useState<Excursion | null>(
    null,
  );
  const [cantidadReserva, setCantidadReserva] = useState(1);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let activo = true;

    const restaurarSesion = async () => {
      await Promise.resolve();
      const guardada = window.localStorage.getItem("monumento-session");
      if (!guardada || !activo) return;
      try {
        const almacenada = JSON.parse(guardada) as Session;
        if (activo) setSession(almacenada);
      } catch {
        window.localStorage.removeItem("monumento-session");
      }
    };

    void restaurarSesion();
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    let activo = true;
    void cargarInicio().then((inicio) => {
      if (!activo) return;
      setExcursiones(inicio.excursiones);
      setHealth(inicio.health);
      setMode(inicio.mode);
      setLoading(false);
    });
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    const cargarPanel = async () => {
      if (session.usuario.rol === "VISITANTE") {
        setReservas(await cargarReservas(session.token));
      }
      if (session.usuario.rol === "ADMIN") {
        const datos = await cargarAdministracion(session.token);
        setDashboard(datos.dashboard);
        setGestion(datos.excursiones);
        setProductosGestion(datos.productos);
        setProveedores(datos.proveedores);
        setEmpleados(datos.empleados);
        setEspacios(datos.espacios);
      }
      if (session.usuario.rol === "CAJERO") {
        const datos = await cargarCaja(session.token);
        setCaja(datos.caja);
        setProductos(datos.productos);
      }
    };
    void cargarPanel();
  }, [session]);

  const proxima = excursiones[0];
  const totalCupos = excursiones.reduce(
    (suma, item) => suma + item.cupoMaximo,
    0,
  );
  const ocupados = excursiones.reduce(
    (suma, item) => suma + (item.cuposOcupados ?? 0),
    0,
  );

  async function iniciarSesion(event: React.FormEvent) {
    event.preventDefault();
    setMensaje(null);
    try {
      const resultado = await login(email, password);
      setSession(resultado.session);
      setMode(resultado.mode);
      window.localStorage.setItem(
        "monumento-session",
        JSON.stringify(resultado.session),
      );
      setLoginOpen(false);
      setView(
        resultado.session.usuario.rol === "VISITANTE"
          ? "reservas"
          : "operacion",
      );
    } catch (error) {
      setMensaje(error instanceof Error ? error.message : "No se pudo ingresar");
    }
  }

  async function crearCuenta(event: React.FormEvent) {
    event.preventDefault();
    setMensaje(null);
    try {
      await registrarUsuario(nombreRegistro, email, password);
      const resultado = await login(email, password);
      setSession(resultado.session);
      setMode(resultado.mode);
      window.localStorage.setItem(
        "monumento-session",
        JSON.stringify(resultado.session),
      );
      setRegistroOpen(false);
      setLoginOpen(false);
      setView("reservas");
      setMensaje("Cuenta creada. Ya podés reservar tu visita.");
    } catch (error) {
      setMensaje(
        error instanceof Error ? error.message : "No se pudo crear la cuenta",
      );
    }
  }

  function salir() {
    setSession(null);
    setReservas([]);
    setDashboard(null);
    setProductosGestion([]);
    setProveedores([]);
    setEmpleados([]);
    setEspacios([]);
    setCaja(null);
    window.localStorage.removeItem("monumento-session");
    setView("agenda");
  }

  async function crearReserva(excursion: Excursion) {
    if (!session || session.usuario.rol !== "VISITANTE") {
      setEmail(credenciales.VISITANTE.email);
      setPassword(credenciales.VISITANTE.password);
      setLoginOpen(true);
      return;
    }
    setCantidadReserva(1);
    setReservaPendiente(excursion);
  }

  async function confirmarReserva() {
    if (!session || !reservaPendiente) return;
    try {
      const nueva = await reservar(
        reservaPendiente.id,
        cantidadReserva,
        session.token,
      );
      setReservas((actuales) => [
        nueva,
        ...actuales.filter((item) => item.id !== nueva.id),
      ]);
      setExcursiones((items) =>
        items.map((item) =>
          item.id === reservaPendiente.id
            ? {
                ...item,
                cuposOcupados: (item.cuposOcupados ?? 0) + cantidadReserva,
              }
            : item,
        ),
      );
      setMensaje(`Reserva confirmada para ${reservaPendiente.nombre}`);
      setReservaPendiente(null);
      setView("reservas");
    } catch (error) {
      setMensaje(error instanceof Error ? error.message : "No se pudo reservar");
    }
  }

  async function anularReserva(reserva: Reserva) {
    if (!session) return;
    try {
      const actualizada = await cancelarReserva(reserva.id, session.token);
      setReservas((actuales) =>
        actuales.map((item) =>
          item.id === reserva.id ? { ...item, estado: actualizada.estado } : item,
        ),
      );
      setExcursiones((items) =>
        items.map((item) =>
          item.id === reserva.excursion.id
            ? {
                ...item,
                cuposOcupados: Math.max(
                  (item.cuposOcupados ?? 0) - reserva.cantidadPersonas,
                  0,
                ),
              }
            : item,
        ),
      );
      setMensaje("Reserva cancelada.");
    } catch (error) {
      setMensaje(error instanceof Error ? error.message : "No se pudo cancelar");
    }
  }

  async function iniciarCaja(montoInicial: number) {
    if (!session) return;
    try {
      const nueva = await abrirCaja(montoInicial, session.token);
      setCaja(nueva);
      setMensaje("Caja abierta correctamente.");
    } catch (error) {
      setMensaje(error instanceof Error ? error.message : "No se pudo abrir");
    }
  }

  async function vender(producto: Producto, cantidad: number) {
    if (!session || !caja) return;
    try {
      const venta = await registrarVentaProducto(
        caja.id,
        producto,
        cantidad,
        session.token,
      );
      setProductos((actuales) =>
        actuales.map((item) =>
          item.id === producto.id
            ? { ...item, stock: item.stock - cantidad }
            : item,
        ),
      );
      setCaja((actual) =>
        actual
          ? {
              ...actual,
              ventasProductos: [
                ...(actual.ventasProductos ?? []),
                { ...venta, cantidad },
              ],
            }
          : actual,
      );
      setMensaje(`Venta registrada: ${producto.nombre}`);
    } catch (error) {
      setMensaje(error instanceof Error ? error.message : "No se pudo registrar");
    }
  }

  async function venderEntrada(
    excursionId: number,
    cantidad: number,
    precioUnitario: number,
  ) {
    if (!session || !caja) return;
    try {
      const venta = await registrarVentaEntrada(
        caja.id,
        excursionId,
        cantidad,
        precioUnitario,
        session.token,
      );
      setCaja((actual) =>
        actual
          ? {
              ...actual,
              ventasEntradas: [
                ...(actual.ventasEntradas ?? []),
                { ...venta, cantidad },
              ],
            }
          : actual,
      );
      setExcursiones((items) =>
        items.map((item) =>
          item.id === excursionId
            ? {
                ...item,
                cuposOcupados: (item.cuposOcupados ?? 0) + cantidad,
              }
            : item,
        ),
      );
      setMensaje("Venta de entradas registrada.");
    } catch (error) {
      setMensaje(
        error instanceof Error ? error.message : "No se pudo registrar la venta",
      );
    }
  }

  async function finalizarCaja() {
    if (!session || !caja) return;
    try {
      const cerrada = await cerrarCaja(caja.id, session.token);
      const total = cerrada?.montoFinal;
      setCaja(null);
      setMensaje(
        total
          ? `Caja cerrada con ${formatoDinero.format(Number(total))}.`
          : "Caja cerrada correctamente.",
      );
    } catch (error) {
      setMensaje(error instanceof Error ? error.message : "No se pudo cerrar");
    }
  }

  async function refrescarAdministracion() {
    if (!session || session.usuario.rol !== "ADMIN") return;
    const datos = await cargarAdministracion(session.token);
    setDashboard(datos.dashboard);
    setGestion(datos.excursiones);
    setProductosGestion(datos.productos);
    setProveedores(datos.proveedores);
    setEmpleados(datos.empleados);
    setEspacios(datos.espacios);
    const inicio = await cargarInicio();
    setExcursiones(inicio.excursiones);
  }

  function upsert<T extends { id: number }>(items: T[], item: T) {
    return items.some((actual) => actual.id === item.id)
      ? items.map((actual) => (actual.id === item.id ? item : actual))
      : [item, ...items];
  }

  async function guardarRecursoAdmin(
    resource: AdminResource,
    id: number | null,
    data: Record<string, unknown>,
  ) {
    if (!session) return;
    const guardado = await guardarAdminRecurso<Record<string, unknown>>(
      resource,
      id,
      data,
      session.token,
    );
    if (mode === "live") {
      await refrescarAdministracion();
      setMensaje("Cambios guardados correctamente.");
      return;
    }

    const recordId = Number(guardado.id);
    if (resource === "excursiones") {
      const anterior = gestion.find((item) => item.id === recordId);
      const espacio =
        espacios.find((item) => item.id === Number(data.espacioId)) ??
        anterior?.espacio ??
        espacios[0];
      const guia =
        empleados.find((item) => item.id === Number(data.guiaId)) ?? null;
      const item = {
        ...anterior,
        ...guardado,
        id: recordId,
        espacio,
        guia,
        estado: anterior?.estado ?? "BORRADOR",
      } as Excursion;
      setGestion((items) => upsert(items, item));
    }
    if (resource === "productos") {
      const anterior = productosGestion.find((item) => item.id === recordId);
      const proveedor =
        proveedores.find((item) => item.id === Number(data.proveedorId)) ??
        anterior?.proveedor;
      setProductosGestion((items) =>
        upsert(items, {
          ...anterior,
          ...guardado,
          id: recordId,
          proveedor,
        } as Producto),
      );
    }
    if (resource === "proveedores") {
      setProveedores((items) =>
        upsert(items, guardado as unknown as Proveedor),
      );
    }
    if (resource === "empleados") {
      const anterior = empleados.find((item) => item.id === recordId);
      setEmpleados((items) =>
        upsert(items, {
          fechaIngreso: new Date().toISOString(),
          ...anterior,
          ...guardado,
        } as unknown as Empleado),
      );
    }
    if (resource === "espacios") {
      const anterior = espacios.find((item) => item.id === recordId);
      setEspacios((items) =>
        upsert(items, {
          ...anterior,
          ...guardado,
          id: recordId,
          _count: anterior?._count ?? { excursiones: 0 },
        } as unknown as Espacio),
      );
    }
    setMensaje("Cambio aplicado en el modo demostración.");
  }

  async function eliminarRecursoAdmin(resource: AdminResource, id: number) {
    if (!session) return;
    await eliminarAdminRecurso(resource, id, session.token);
    if (mode === "live") {
      await refrescarAdministracion();
    } else if (resource === "excursiones") {
      setGestion((items) =>
        items.map((item) =>
          item.id === id ? { ...item, estado: "CANCELADA" } : item,
        ),
      );
    } else if (resource === "productos") {
      setProductosGestion((items) =>
        items.map((item) =>
          item.id === id ? { ...item, activo: false } : item,
        ),
      );
    } else if (resource === "proveedores") {
      setProveedores((items) =>
        items.map((item) =>
          item.id === id ? { ...item, activo: false } : item,
        ),
      );
    } else if (resource === "empleados") {
      setEmpleados((items) =>
        items.map((item) =>
          item.id === id ? { ...item, activo: false } : item,
        ),
      );
    } else {
      setEspacios((items) => items.filter((item) => item.id !== id));
    }
    setMensaje("Baja registrada correctamente.");
  }

  async function cambiarEstadoAdmin(
    id: number,
    accion: "publicar" | "cancelar",
  ) {
    if (!session) return;
    await cambiarEstadoExcursion(id, accion, session.token);
    if (mode === "live") {
      await refrescarAdministracion();
    } else {
      setGestion((items) =>
        items.map((item) =>
          item.id === id
            ? {
                ...item,
                estado: accion === "publicar" ? "PUBLICADA" : "CANCELADA",
              }
            : item,
        ),
      );
    }
    setMensaje(
      accion === "publicar" ? "Excursión publicada." : "Excursión cancelada.",
    );
  }

  const rolLabel = session
    ? {
        VISITANTE: "Visitante",
        ADMIN: "Administración",
        CAJERO: "Caja",
        GUIA: "Guía",
      }[session.usuario.rol]
    : null;

  return (
    <main className="site-shell">
      <header className="topbar">
        <button
          className="brand"
          type="button"
          onClick={() => setView("agenda")}
          aria-label="Volver a la agenda"
        >
          <span className="brand-mark" aria-hidden="true">
            M
          </span>
          <span>
            <strong>MONUMENTO</strong>
            <small>gestión viva</small>
          </span>
        </button>

        <nav className="main-nav" aria-label="Navegación principal">
          <button
            className={view === "agenda" ? "active" : ""}
            type="button"
            onClick={() => setView("agenda")}
          >
            Agenda
          </button>
          <button
            className={view === "reservas" ? "active" : ""}
            type="button"
            onClick={() => {
              if (session) setView("reservas");
              else setLoginOpen(true);
            }}
          >
            Mis reservas
          </button>
          <button
            className={view === "operacion" ? "active" : ""}
            type="button"
            onClick={() => {
              if (session) setView("operacion");
              else setLoginOpen(true);
            }}
          >
            Operación
          </button>
        </nav>

        <div className="session-actions">
          <span className={`mode-chip ${mode}`} data-testid="api-mode">
            <i />
            {mode === "live" ? "API en vivo" : "Modo demostración"}
          </span>
          {session ? (
            <button className="profile-button" type="button" onClick={salir}>
              <span>{iniciales(session.usuario.nombre)}</span>
              <span>
                <strong>{session.usuario.nombre}</strong>
                <small>{rolLabel} · salir</small>
              </span>
            </button>
          ) : (
            <button
              className="button button-dark"
              type="button"
              onClick={() => setLoginOpen(true)}
              data-testid="open-login"
            >
              Ingresar
            </button>
          )}
        </div>
      </header>

      {mensaje && (
        <button
          type="button"
          className="toast"
          onClick={() => setMensaje(null)}
          aria-label="Cerrar mensaje"
        >
          <span>✓</span> {mensaje}
        </button>
      )}

      {view === "agenda" && (
        <Agenda
          excursiones={excursiones}
          loading={loading}
          health={health}
          proxima={proxima}
          totalCupos={totalCupos}
          ocupados={ocupados}
          onReservar={crearReserva}
        />
      )}

      {view === "reservas" && session?.usuario.rol === "VISITANTE" && (
        <PanelVisitante
          session={session}
          reservas={reservas}
          excursiones={excursiones}
          onReservar={crearReserva}
          onCancelar={anularReserva}
        />
      )}

      {view === "reservas" && session?.usuario.rol !== "VISITANTE" && (
        <RoleRedirect session={session} onContinue={() => setView("operacion")} />
      )}

      {view === "operacion" && session?.usuario.rol === "ADMIN" && (
        <PanelAdmin
          dashboard={dashboard}
          gestion={gestion}
          productos={productosGestion}
          proveedores={proveedores}
          empleados={empleados}
          espacios={espacios}
          onGuardar={guardarRecursoAdmin}
          onEliminar={eliminarRecursoAdmin}
          onEstadoExcursion={cambiarEstadoAdmin}
        />
      )}

      {view === "operacion" && session?.usuario.rol === "CAJERO" && (
        <PanelCaja
          caja={caja}
          productos={productos}
          excursiones={excursiones}
          onAbrir={iniciarCaja}
          onVender={vender}
          onVenderEntrada={venderEntrada}
          onCerrar={finalizarCaja}
        />
      )}

      {view === "operacion" && session?.usuario.rol === "VISITANTE" && (
        <RoleRedirect session={session} onContinue={() => setView("reservas")} />
      )}

      {loginOpen && (
        <LoginPanel
          email={email}
          password={password}
          mensaje={mensaje}
          onEmail={setEmail}
          onPassword={setPassword}
          onClose={() => setLoginOpen(false)}
          onSubmit={iniciarSesion}
          nombreRegistro={nombreRegistro}
          registroOpen={registroOpen}
          onNombreRegistro={setNombreRegistro}
          onRegistroOpen={setRegistroOpen}
          onRegistroSubmit={crearCuenta}
          onCredential={(key) => {
            setEmail(credenciales[key].email);
            setPassword(credenciales[key].password);
          }}
        />
      )}

      {reservaPendiente && (
        <ReservaModal
          excursion={reservaPendiente}
          cantidad={cantidadReserva}
          onCantidad={setCantidadReserva}
          onClose={() => setReservaPendiente(null)}
          onConfirmar={confirmarReserva}
        />
      )}
    </main>
  );
}

function ReservaModal({
  excursion,
  cantidad,
  onCantidad,
  onClose,
  onConfirmar,
}: {
  excursion: Excursion;
  cantidad: number;
  onCantidad: (cantidad: number) => void;
  onClose: () => void;
  onConfirmar: () => void;
}) {
  const disponibles = Math.max(
    excursion.cupoMaximo - (excursion.cuposOcupados ?? 0),
    0,
  );
  return (
    <div className="editor-backdrop" role="presentation">
      <section
        className="reservation-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reservation-title"
      >
        <button type="button" onClick={onClose} aria-label="Cerrar">
          ×
        </button>
        <p className="eyebrow">CONFIRMAR RESERVA</p>
        <h2 id="reservation-title">{excursion.nombre}</h2>
        <p>
          {fecha(excursion.fechaInicio)} · {excursion.espacio.nombre}
        </p>
        <label>
          Personas
          <input
            type="number"
            min={1}
            max={Math.min(disponibles, 50)}
            value={cantidad}
            onChange={(event) =>
              onCantidad(Math.max(1, Number(event.target.value)))
            }
          />
        </label>
        <small>{disponibles} lugares disponibles al iniciar la reserva</small>
        <div>
          <button className="button button-outline" type="button" onClick={onClose}>
            Volver
          </button>
          <button
            className="button button-accent"
            type="button"
            disabled={disponibles === 0 || cantidad > disponibles}
            onClick={onConfirmar}
          >
            Confirmar reserva
          </button>
        </div>
      </section>
    </div>
  );
}

function Agenda({
  excursiones,
  loading,
  health,
  proxima,
  totalCupos,
  ocupados,
  onReservar,
}: {
  excursiones: Excursion[];
  loading: boolean;
  health: Health | null;
  proxima?: Excursion;
  totalCupos: number;
  ocupados: number;
  onReservar: (excursion: Excursion) => void;
}) {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">VISITAS · ROSARIO · 2027</p>
          <h1>
            La historia se
            <br />
            <em>recorre.</em>
          </h1>
          <p className="hero-lead">
            Elegí una experiencia, reservá tu lugar y preparate para mirar el
            Monumento desde otra perspectiva.
          </p>
          <div className="hero-actions">
            <a className="button button-accent" href="#agenda">
              Ver agenda <span>↓</span>
            </a>
            <span className="microcopy">Confirmación inmediata · cupos reales</span>
          </div>
        </div>

        <div className="hero-visual" aria-label="Próxima excursión">
          <div className="sun-orbit" />
          <div className="monument-shape">
            <span className="tower-line" />
            <span className="base-line" />
          </div>
          {proxima && (
            <article className="next-card">
              <span className="card-kicker">PRÓXIMA SALIDA</span>
              <strong>{proxima.nombre}</strong>
              <div>
                <span>{fecha(proxima.fechaInicio)}</span>
                <span>{proxima.duracionMinutos} min</span>
              </div>
              <button type="button" onClick={() => onReservar(proxima)}>
                Reservar lugar <span>↗</span>
              </button>
            </article>
          )}
          <div className="coordinate">32°56′55″S · 60°37′50″O</div>
        </div>

        <div className="hero-stats">
          <div>
            <strong>{excursiones.length}</strong>
            <span>experiencias activas</span>
          </div>
          <div>
            <strong>{Math.max(totalCupos - ocupados, 0)}</strong>
            <span>lugares disponibles</span>
          </div>
          <div>
            <strong>{health?.dependencias.postgresql === "ok" ? "100%" : "—"}</strong>
            <span>datos desde PostgreSQL</span>
          </div>
        </div>
      </section>

      <section className="agenda-section" id="agenda" data-testid="agenda">
        <div className="section-heading">
          <div>
            <p className="eyebrow">AGENDA ABIERTA</p>
            <h2>Próximos recorridos</h2>
          </div>
          <p>
            La disponibilidad se calcula con reservas confirmadas. Lo que ves
            acá es el mismo dato que protege la transacción del backend.
          </p>
        </div>
        <div className="excursion-grid">
          {loading
            ? Array.from({ length: 3 }).map((_, index) => (
                <div className="excursion-card skeleton" key={index} />
              ))
            : excursiones.map((excursion, index) => (
                <ExcursionCard
                  key={excursion.id}
                  excursion={excursion}
                  index={index}
                  onReservar={onReservar}
                />
              ))}
        </div>
      </section>

      <section className="integration-strip">
        <div>
          <span>01</span>
          <strong>React</strong>
          <small>interfaz tipada</small>
        </div>
        <i>→</i>
        <div>
          <span>02</span>
          <strong>Express</strong>
          <small>contrato HTTP</small>
        </div>
        <i>→</i>
        <div>
          <span>03</span>
          <strong>Prisma</strong>
          <small>reglas y consultas</small>
        </div>
        <i>→</i>
        <div>
          <span>04</span>
          <strong>PostgreSQL</strong>
          <small>fuente de verdad</small>
        </div>
      </section>
    </>
  );
}

function ExcursionCard({
  excursion,
  index,
  onReservar,
}: {
  excursion: Excursion;
  index: number;
  onReservar: (excursion: Excursion) => void;
}) {
  const ocupados = excursion.cuposOcupados ?? 0;
  const porcentaje = Math.min((ocupados / excursion.cupoMaximo) * 100, 100);
  const lugares = Math.max(excursion.cupoMaximo - ocupados, 0);

  return (
    <article className={`excursion-card tone-${index % 3}`}>
      <div className="card-number">0{index + 1}</div>
      <div className="card-date">
        <span>{fecha(excursion.fechaInicio).split(",")[0]}</span>
        <strong>{new Date(excursion.fechaInicio).getDate()}</strong>
      </div>
      <div className="card-body">
        <span className="space-label">{excursion.espacio.nombre}</span>
        <h3>{excursion.nombre}</h3>
        <p>{excursion.descripcion}</p>
        <div className="card-meta">
          <span>{excursion.duracionMinutos} min</span>
          <span>
            {excursion.espacio.accesible ? "Accesible" : "Acceso por escaleras"}
          </span>
          <span>
            {excursion.guia
              ? `${excursion.guia.nombre} ${excursion.guia.apellido}`
              : "Guía a confirmar"}
          </span>
        </div>
      </div>
      <div className="availability">
        <div>
          <span>Disponibilidad</span>
          <strong>{lugares} lugares</strong>
        </div>
        <div className="progress">
          <i style={{ width: `${porcentaje}%` }} />
        </div>
        <button
          className="button button-outline"
          type="button"
          onClick={() => onReservar(excursion)}
        >
          Reservar
        </button>
      </div>
    </article>
  );
}

function PanelVisitante({
  session,
  reservas,
  excursiones,
  onReservar,
  onCancelar,
}: {
  session: Session;
  reservas: Reserva[];
  excursiones: Excursion[];
  onReservar: (excursion: Excursion) => void;
  onCancelar: (reserva: Reserva) => void;
}) {
  const activas = reservas.filter((item) => item.estado === "CONFIRMADA");
  return (
    <section className="workspace" data-testid="visitor-panel">
      <WorkspaceHeader
        eyebrow="MI VISITA"
        title={`Hola, ${session.usuario.nombre.split(" ")[0]}`}
        description="Tus reservas están vinculadas con tu usuario autenticado; el frontend nunca envía usuarioId."
      />
      <div className="metric-row">
        <Metric value={activas.length} label="reservas activas" tone="blue" />
        <Metric
          value={activas.reduce(
            (suma, reserva) => suma + reserva.cantidadPersonas,
            0,
          )}
          label="personas incluidas"
          tone="gold"
        />
        <Metric value="JWT" label="identidad verificada" tone="dark" />
      </div>
      <div className="workspace-grid visitor-grid">
        <div className="panel large">
          <PanelTitle
            title="Próximas reservas"
            caption="GET /api/reservas/mias"
          />
          {reservas.length === 0 ? (
            <EmptyState text="Todavía no tenés reservas confirmadas." />
          ) : (
            <div className="reservation-list">
              {reservas.map((reserva) => (
                <article key={reserva.id}>
                  <div className="reservation-date">
                    <strong>
                      {new Date(reserva.excursion.fechaInicio).getDate()}
                    </strong>
                    <span>
                      {new Date(reserva.excursion.fechaInicio)
                        .toLocaleDateString("es-AR", { month: "short" })
                        .replace(".", "")}
                    </span>
                  </div>
                  <div>
                    <span className={`status ${reserva.estado.toLowerCase()}`}>
                      {reserva.estado}
                    </span>
                    <h3>{reserva.excursion.nombre}</h3>
                    <p>
                      {reserva.excursion.espacio.nombre} ·{" "}
                      {reserva.cantidadPersonas} personas
                    </p>
                  </div>
                  {reserva.estado === "CONFIRMADA" && (
                    <button type="button" onClick={() => onCancelar(reserva)}>
                      Cancelar
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
        <div className="panel">
          <PanelTitle title="Otra experiencia" caption="Cupos en tiempo real" />
          {excursiones.slice(1, 3).map((excursion) => (
            <button
              className="mini-excursion"
              key={excursion.id}
              type="button"
              onClick={() => onReservar(excursion)}
            >
              <span>{fecha(excursion.fechaInicio)}</span>
              <strong>{excursion.nombre}</strong>
              <i>↗</i>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function PanelAdmin({
  dashboard,
  gestion,
  productos,
  proveedores,
  empleados,
  espacios,
  onGuardar,
  onEliminar,
  onEstadoExcursion,
}: {
  dashboard: Dashboard | null;
  gestion: Excursion[];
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
}) {
  if (!dashboard) return <WorkspaceLoading />;
  return (
    <section className="workspace" data-testid="admin-panel">
      <WorkspaceHeader
        eyebrow="CENTRO DE OPERACIONES"
        title="El Monumento, hoy"
        description="Una lectura operacional construida con agregaciones reales de Prisma sobre PostgreSQL."
      />
      <div className="metric-row">
        <Metric
          value={dashboard.indicadores.reservasConfirmadas}
          label="reservas confirmadas"
          tone="blue"
          trend="+12% esta semana"
        />
        <Metric
          value={dashboard.indicadores.excursionesPublicadas}
          label="excursiones publicadas"
          tone="gold"
          trend={`${dashboard.indicadores.usuarios} usuarios activos`}
        />
        <Metric
          value={formatoDinero.format(dashboard.indicadores.ingresos)}
          label="ingresos registrados"
          tone="dark"
          trend={`${dashboard.indicadores.cajasAbiertas} caja abierta`}
        />
        <Metric
          value={dashboard.indicadores.stockCritico}
          label="productos con stock crítico"
          tone="rose"
          trend="requiere atención"
        />
      </div>
      <div className="workspace-grid admin-grid">
        <div className="panel large">
          <PanelTitle
            title="Agenda operativa"
            caption="Excursiones + espacios + reservas"
          />
          <div className="data-table">
            <div className="data-row data-head">
              <span>Experiencia</span>
              <span>Estado</span>
              <span>Fecha</span>
              <span>Reservas</span>
            </div>
            {gestion.slice(0, 6).map((item) => (
              <div className="data-row" key={item.id}>
                <span>
                  <strong>{item.nombre}</strong>
                  <small>{item.espacio.nombre}</small>
                </span>
                <span>
                  <i className={`status ${item.estado.toLowerCase()}`}>
                    {item.estado}
                  </i>
                </span>
                <span>{fecha(item.fechaInicio)}</span>
                <span>{item._count?.reservas ?? item.cuposOcupados ?? 0}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel stock-panel">
          <PanelTitle title="Tienda" caption="Stock actual" />
          {dashboard.productos.map((producto) => (
            <div className="stock-item" key={producto.id}>
              <span className={producto.stock <= 10 ? "critical" : ""}>
                {producto.stock}
              </span>
              <div>
                <strong>{producto.nombre}</strong>
                <small>{formatoDinero.format(Number(producto.precio))}</small>
              </div>
            </div>
          ))}
        </div>
        <div className="panel trace-panel">
          <PanelTitle title="Trazabilidad" caption="Una unidad de punta a punta" />
          {["React", "Express", "Service", "Prisma", "PostgreSQL"].map(
            (step, index) => (
              <div className="trace-step" key={step}>
                <span>0{index + 1}</span>
                <strong>{step}</strong>
                <small>
                  {
                    [
                      "presenta y captura intención",
                      "valida el contrato HTTP",
                      "aplica reglas de negocio",
                      "genera consultas tipadas",
                      "preserva integridad",
                    ][index]
                  }
                </small>
              </div>
            ),
          )}
        </div>
      </div>
      <GestionAdmin
        excursiones={gestion}
        productos={productos}
        proveedores={proveedores}
        empleados={empleados}
        espacios={espacios}
        onGuardar={onGuardar}
        onEliminar={onEliminar}
        onEstadoExcursion={onEstadoExcursion}
      />
    </section>
  );
}

function PanelCaja({
  caja,
  productos,
  excursiones,
  onAbrir,
  onVender,
  onVenderEntrada,
  onCerrar,
}: {
  caja: Caja | null;
  productos: Producto[];
  excursiones: Excursion[];
  onAbrir: (montoInicial: number) => void;
  onVender: (producto: Producto, cantidad: number) => void;
  onVenderEntrada: (
    excursionId: number,
    cantidad: number,
    precioUnitario: number,
  ) => void;
  onCerrar: () => void;
}) {
  const [montoInicial, setMontoInicial] = useState(5000);
  const [cantidades, setCantidades] = useState<Record<number, number>>({});
  const [excursionId, setExcursionId] = useState(excursiones[0]?.id ?? 0);
  const [cantidadEntradas, setCantidadEntradas] = useState(1);
  const [precioEntrada, setPrecioEntrada] = useState(2500);
  const excursionSeleccionada = excursionId || excursiones[0]?.id || 0;
  const ventas =
    (caja?.ventasEntradas?.reduce(
      (suma, item) => suma + Number(item.total),
      0,
    ) ?? 0) +
    (caja?.ventasProductos?.reduce(
      (suma, item) => suma + Number(item.total),
      0,
    ) ?? 0);
  return (
    <section className="workspace cashier" data-testid="cashier-panel">
      <WorkspaceHeader
        eyebrow="PUNTO DE VENTA"
        title="Caja y tienda"
        description="Cada venta de producto se registra y descuenta stock dentro de una transacción serializable."
      />
      <div className="cash-banner">
        <div>
          <span>ESTADO DE CAJA</span>
          <strong>{caja ? `Caja #${caja.id} abierta` : "Sin caja abierta"}</strong>
          <small>
            {caja
              ? `Desde ${new Date(caja.fechaApertura).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}`
              : "Abrí una caja para comenzar a registrar ventas"}
          </small>
        </div>
        <div>
          <span>MONTO INICIAL</span>
          <strong>{formatoDinero.format(Number(caja?.montoInicial ?? 0))}</strong>
        </div>
        <div>
          <span>VENTAS DEL TURNO</span>
          <strong>{formatoDinero.format(ventas)}</strong>
        </div>
        {!caja ? (
          <div className="cash-open-controls">
            <label>
              Fondo inicial
              <input
                type="number"
                min={0}
                value={montoInicial}
                onChange={(event) => setMontoInicial(Number(event.target.value))}
              />
            </label>
            <button
              className="button button-accent"
              type="button"
              onClick={() => onAbrir(montoInicial)}
            >
              Abrir caja
            </button>
          </div>
        ) : (
          <button
            className="button close-cash-button"
            type="button"
            data-testid="close-cash"
            onClick={onCerrar}
          >
            Cerrar y arquear
          </button>
        )}
      </div>
      <div className="workspace-grid cashier-grid">
        <div className="panel large">
          <PanelTitle
            title="Productos disponibles"
            caption="POST /cajas/:id/ventas-productos"
          />
          <div className="product-grid">
            {productos.map((producto, index) => (
              <article key={producto.id}>
                <div className={`product-art art-${index % 3}`}>
                  <span>{iniciales(producto.nombre)}</span>
                </div>
                <div>
                  <small>{producto.proveedor?.razonSocial ?? "Tienda"}</small>
                  <h3>{producto.nombre}</h3>
                  <strong>{formatoDinero.format(Number(producto.precio))}</strong>
                  <span className={producto.stock <= 10 ? "low" : ""}>
                    {producto.stock} unidades
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!caja || producto.stock === 0}
                  onClick={() =>
                    onVender(producto, cantidades[producto.id] ?? 1)
                  }
                >
                  Registrar venta
                </button>
                <label className="product-quantity">
                  Cant.
                  <input
                    type="number"
                    min={1}
                    max={producto.stock}
                    value={cantidades[producto.id] ?? 1}
                    onChange={(event) =>
                      setCantidades((actuales) => ({
                        ...actuales,
                        [producto.id]: Math.max(1, Number(event.target.value)),
                      }))
                    }
                  />
                </label>
              </article>
            ))}
          </div>
        </div>
        <div className="cashier-side">
          <div className="panel entry-sale-panel" data-testid="entry-sale-panel">
            <PanelTitle title="Venta de entradas" caption="Cupo protegido" />
            <form
              onSubmit={(event) => {
                event.preventDefault();
                onVenderEntrada(
                  excursionSeleccionada,
                  cantidadEntradas,
                  precioEntrada,
                );
              }}
            >
              <label>
                Excursión
                <select
                  value={excursionSeleccionada}
                  onChange={(event) => setExcursionId(Number(event.target.value))}
                  required
                >
                  {excursiones.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nombre}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <label>
                  Cantidad
                  <input
                    type="number"
                    min={1}
                    value={cantidadEntradas}
                    onChange={(event) =>
                      setCantidadEntradas(Number(event.target.value))
                    }
                  />
                </label>
                <label>
                  Precio unitario
                  <input
                    type="number"
                    min={1}
                    value={precioEntrada}
                    onChange={(event) =>
                      setPrecioEntrada(Number(event.target.value))
                    }
                  />
                </label>
              </div>
              <button
                className="button button-accent"
                type="submit"
                disabled={!caja || !excursionSeleccionada}
              >
                Registrar entradas
              </button>
            </form>
          </div>
          <div className="panel transaction-panel">
            <PanelTitle title="Qué sucede al vender" caption="Transacción ACID" />
            {[
              ["01", "Validar", "caja, cupo o stock"],
              ["02", "Insertar", "movimiento de venta"],
              ["03", "Actualizar", "disponibilidad real"],
              ["04", "Confirmar", "commit atómico"],
            ].map(([number, title, copy]) => (
              <div className="transaction-step" key={number}>
                <span>{number}</span>
                <div>
                  <strong>{title}</strong>
                  <small>{copy}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function LoginPanel({
  email,
  password,
  nombreRegistro,
  registroOpen,
  mensaje,
  onEmail,
  onPassword,
  onNombreRegistro,
  onRegistroOpen,
  onClose,
  onSubmit,
  onRegistroSubmit,
  onCredential,
}: {
  email: string;
  password: string;
  nombreRegistro: string;
  registroOpen: boolean;
  mensaje: string | null;
  onEmail: (value: string) => void;
  onPassword: (value: string) => void;
  onNombreRegistro: (value: string) => void;
  onRegistroOpen: (value: boolean) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent) => void;
  onRegistroSubmit: (event: React.FormEvent) => void;
  onCredential: (key: keyof typeof credenciales) => void;
}) {
  return (
    <div className="login-backdrop" role="presentation">
      <section className="login-panel" role="dialog" aria-modal="true">
        <button
          className="close-button"
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
        >
          ×
        </button>
        <p className="eyebrow">ACCESO AL SISTEMA</p>
        <h2>
          {registroOpen
            ? "Creá tu cuenta de visitante."
            : "Una identidad, distintas responsabilidades."}
        </h2>
        <p>
          {registroOpen
            ? "El alta queda guardada en la API y te permite reservar con tu propia identidad."
            : "Elegí un perfil de demostración o ingresá credenciales. Express valida, bcrypt compara y JWT devuelve el rol."}
        </p>
        <div className="auth-mode-tabs">
          <button
            type="button"
            className={!registroOpen ? "active" : ""}
            onClick={() => onRegistroOpen(false)}
          >
            Ingresar
          </button>
          <button
            type="button"
            className={registroOpen ? "active" : ""}
            onClick={() => {
              onRegistroOpen(true);
              onEmail("");
              onPassword("");
            }}
          >
            Crear cuenta
          </button>
        </div>
        {!registroOpen && (
          <div className="credential-tabs">
            {(Object.keys(credenciales) as Array<keyof typeof credenciales>).map(
              (key) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => onCredential(key)}
                  className={email === credenciales[key].email ? "active" : ""}
                >
                  {credenciales[key].label}
                </button>
              ),
            )}
          </div>
        )}
        <form onSubmit={registroOpen ? onRegistroSubmit : onSubmit}>
          {registroOpen && (
            <label>
              Nombre completo
              <input
                type="text"
                value={nombreRegistro}
                minLength={2}
                required
                onChange={(event) => onNombreRegistro(event.target.value)}
              />
            </label>
          )}
          <label>
            Correo
            <input
              type="email"
              value={email}
              required
              onChange={(event) => onEmail(event.target.value)}
              data-testid="login-email"
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              value={password}
              minLength={registroOpen ? 8 : 1}
              required
              onChange={(event) => onPassword(event.target.value)}
              data-testid="login-password"
            />
          </label>
          {mensaje && <span className="form-error">{mensaje}</span>}
          <button
            className="button button-accent submit"
            type="submit"
            data-testid="login-submit"
          >
            {registroOpen ? "Crear cuenta y continuar" : "Ingresar al panel"}{" "}
            <span>→</span>
          </button>
        </form>
        <div className="security-note">
          <strong>El frontend no decide permisos.</strong>
          <span>
            Cada endpoint protegido vuelve a verificar token y rol en Express.
          </span>
        </div>
      </section>
    </div>
  );
}

function WorkspaceHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="workspace-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </div>
      <p>{description}</p>
    </div>
  );
}

function Metric({
  value,
  label,
  tone,
  trend,
}: {
  value: string | number;
  label: string;
  tone: string;
  trend?: string;
}) {
  return (
    <article className={`metric ${tone}`}>
      <strong>{value}</strong>
      <span>{label}</span>
      {trend && <small>{trend}</small>}
    </article>
  );
}

function PanelTitle({ title, caption }: { title: string; caption: string }) {
  return (
    <div className="panel-title">
      <h2>{title}</h2>
      <span>{caption}</span>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="empty-state">
      <span>○</span>
      <p>{text}</p>
    </div>
  );
}

function RoleRedirect({
  session,
  onContinue,
}: {
  session: Session | null;
  onContinue: () => void;
}) {
  return (
    <section className="workspace role-redirect">
      <p className="eyebrow">PERFIL ACTIVO</p>
      <h1>{session?.usuario.nombre}</h1>
      <p>
        Este perfil trabaja desde el panel de operación correspondiente a su rol.
      </p>
      <button className="button button-dark" type="button" onClick={onContinue}>
        Ir a operación
      </button>
    </section>
  );
}

function WorkspaceLoading() {
  return (
    <section className="workspace">
      <div className="workspace-loading">Construyendo lectura operacional…</div>
    </section>
  );
}
