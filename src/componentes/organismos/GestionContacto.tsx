import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { Modal } from "react-bootstrap"

interface MensajeContacto {
  id: number
  nombre: string
  correo: string
  telefono?: string
  asunto: string
  mensaje: string
  fechaEnvio?: string
  leido?: boolean
}

const API_CONTACTOS = "http://localhost:8080/api/v1/mensajes-contacto"

function GestionContacto() {
  const [mensajes, setMensajes] = useState<MensajeContacto[]>(() => {
    try {
      const guardados = localStorage.getItem("mensajesContactoSanMarcos")
      return guardados ? JSON.parse(guardados) : []
    } catch {
      return []
    }
  })
  const [mensajeAResponder, setMensajeAResponder] = useState<MensajeContacto | null>(null)
  const [textoRespuesta, setTextoRespuesta] = useState("")

  useEffect(() => {
    const cargarMensajes = async () => {
      const token = localStorage.getItem("tokenSanMarcos")
      try {
        const respuesta = await fetch(API_CONTACTOS, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        })
        if (respuesta.ok) {
          const data: MensajeContacto[] = await respuesta.json()
          setMensajes(data)
          localStorage.setItem("mensajesContactoSanMarcos", JSON.stringify(data))
        }
      } catch {
        const locales = localStorage.getItem("mensajesContactoSanMarcos")
        if (locales) {
          setMensajes(JSON.parse(locales))
        }
      }
    }

    cargarMensajes()
  }, [])

  const marcarLeido = async (item: MensajeContacto): Promise<boolean> => {
    const token = localStorage.getItem("tokenSanMarcos")
    let actualizado: MensajeContacto = { ...item, leido: true }

    try {
      const respuesta = await fetch(`${API_CONTACTOS}/${item.id}/marcar-leido`, {
        method: "PUT",
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })

      if (!respuesta.ok) {
        const errorData = await respuesta.json().catch(() => null)
        alert(errorData?.mensaje || "No se pudo actualizar el estado del mensaje.")
        return false
      }

      const data = await respuesta.json().catch(() => null)
      if (data && data.id) {
        actualizado = data
      }
    } catch {
      void 0
    }

    const nuevaLista = mensajes.map((m) => (m.id === item.id ? actualizado : m))
    setMensajes(nuevaLista)
    localStorage.setItem("mensajesContactoSanMarcos", JSON.stringify(nuevaLista))
    return true
  }

  const eliminarMensaje = async (item: MensajeContacto) => {
    if (!window.confirm(`Estas seguro de eliminar el mensaje de ${item.nombre}?`)) {
      return
    }

    const token = localStorage.getItem("tokenSanMarcos")
    try {
      const respuesta = await fetch(`${API_CONTACTOS}/${item.id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })

      if (!respuesta.ok) {
        const errorData = await respuesta.json().catch(() => null)
        alert(errorData?.mensaje || "No se pudo eliminar el mensaje.")
        return
      }
    } catch {
      void 0
    }

    const filtrados = mensajes.filter((m) => m.id !== item.id)
    setMensajes(filtrados)
    localStorage.setItem("mensajesContactoSanMarcos", JSON.stringify(filtrados))
  }

  const abrirModalRespuesta = (item: MensajeContacto) => {
    setMensajeAResponder(item)
    setTextoRespuesta("")
  }

  const cerrarModalRespuesta = () => {
    setMensajeAResponder(null)
    setTextoRespuesta("")
  }

  const enviarRespuesta = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!mensajeAResponder) return

    if (!textoRespuesta.trim()) {
      alert("Debes escribir un mensaje de respuesta antes de enviar.")
      return
    }

    if (!mensajeAResponder.leido) {
      const actualizado = await marcarLeido(mensajeAResponder)
      if (!actualizado) return
    }

    alert("Mensaje enviado")
    cerrarModalRespuesta()
  }

  const formatearFecha = (fecha?: string) => {
    if (!fecha) return "Sin fecha"
    const parsed = new Date(fecha)
    if (isNaN(parsed.getTime())) return fecha
    return parsed.toLocaleString("es-CL")
  }

  if (mensajes.length === 0) {
    return (
      <div className="card shadow-sm border-0 rounded-4 p-5 text-center">
        <p className="fs-5 text-muted mb-0">
          No hay solicitudes de contacto registradas todavia.
        </p>
      </div>
    )
  }

  return (
    <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light">
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Fecha</th>
              <th scope="col">Remitente</th>
              <th scope="col">Asunto</th>
              <th scope="col">Mensaje</th>
              <th scope="col">Estado</th>
              <th scope="col" className="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {mensajes.map((m) => (
              <tr key={m.id}>
                <td className="fw-bold text-muted">{m.id}</td>
                <td>
                  <small className="text-muted">{formatearFecha(m.fechaEnvio)}</small>
                </td>
                <td>
                  <div className="fw-semibold">{m.nombre}</div>
                  <small className="text-muted d-block">{m.correo}</small>
                  {m.telefono && <small className="text-muted">{m.telefono}</small>}
                </td>
                <td className="fw-semibold">{m.asunto}</td>
                <td style={{ maxWidth: "280px" }}>{m.mensaje}</td>
                <td>
                  <span
                    className="badge text-white"
                    style={{ backgroundColor: m.leido ? "#198754" : "#f59f00" }}
                  >
                    {m.leido ? "RESPONDIDO" : "PENDIENTE"}
                  </span>
                </td>
                <td className="text-center">
                  <div className="d-flex justify-content-center gap-1 flex-wrap">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => abrirModalRespuesta(m)}
                    >
                      Responder
                    </button>
                    {!m.leido && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-success"
                        onClick={() => marcarLeido(m)}
                      >
                        Marcar Leído
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => eliminarMensaje(m)}
                    >
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal show={mensajeAResponder !== null} onHide={cerrarModalRespuesta} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold" style={{ color: "#2D3161" }}>
            Responder Mensaje de Contacto
          </Modal.Title>
        </Modal.Header>
        <form onSubmit={enviarRespuesta}>
          <Modal.Body>
            {mensajeAResponder && (
              <>
                <div className="bg-light rounded-3 p-3 mb-3">
                  <div className="small text-muted mb-1">
                    <strong>Para:</strong> {mensajeAResponder.nombre} ({mensajeAResponder.correo})
                  </div>
                  <div className="small text-muted mb-2">
                    <strong>Asunto:</strong> {mensajeAResponder.asunto}
                  </div>
                  <div className="small border-top pt-2">
                    <strong>Mensaje recibido:</strong> {mensajeAResponder.mensaje}
                  </div>
                </div>
                <div className="mb-2">
                  <label htmlFor="respuestaContacto" className="form-label fw-semibold">
                    Tu respuesta <span className="text-danger">(*)</span>
                  </label>
                  <textarea
                    id="respuestaContacto"
                    className="form-control"
                    rows={4}
                    placeholder="Escribe aquí la respuesta para el cliente..."
                    value={textoRespuesta}
                    onChange={(e) => setTextoRespuesta(e.target.value)}
                    required
                  />
                </div>
              </>
            )}
          </Modal.Body>
          <Modal.Footer>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={cerrarModalRespuesta}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn text-white fw-bold px-4"
              style={{ backgroundColor: "#2ec4b6" }}
            >
              Enviar
            </button>
          </Modal.Footer>
        </form>
      </Modal>
    </div>
  )
}

export default GestionContacto
