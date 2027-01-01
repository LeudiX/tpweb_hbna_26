import { useState } from "react";

export default function EventoTable({
  eventos = [], 
  onEliminar,
  onEditar,
  cargando,
  selectedIds,
  setSelectedIds,
}) {
  const [search, setSearch] = useState("");

  const listaEventos = Array.isArray(eventos) ? eventos : [];

  const filtered = listaEventos.filter((e) => {
    const text = `${e.titulo || ""} ${e.lugar || ""} ${e.fecha_evento || ""} ${e.id}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });

  const handleSelectAll = (e) => {
    if (e.target.checked) setSelectedIds(filtered.map((ev) => ev.id));
    else setSelectedIds([]);
  };

  const handleSelectRow = (id) => {
    if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter((x) => x !== id));
    else setSelectedIds([...selectedIds, id]);
  };

  const allSelected =
    filtered.length > 0 && filtered.every((ev) => selectedIds.includes(ev.id));

  return (
    <section className="dashboard-card">
      <div className="table-header">
        <div>
          <h2>Lista de Eventos</h2>
          <p className="dashboard-subtitle" style={{ fontSize: "0.85rem" }}>
            {cargando ? "Cargando..." : `Mostrando ${filtered.length} registros`}
          </p>
        </div>
        <div className="search-input">
          <input
            type="search"
            placeholder="Buscar por título, lugar o fecha..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-control"
          />
        </div>
      </div>

      <div className="table-responsive">
        <table>
          <thead>
            <tr>
              <th style={{ width: "40px" }}>
                <input
                  type="checkbox"
                  onChange={handleSelectAll}
                  checked={allSelected}
                  disabled={filtered.length === 0}
                />
              </th>
              <th>Título</th>
              <th>Fecha</th>
              <th>Lugar</th>
              <th>Objetivo</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando ? (
              <tr><td colSpan="6" style={{ textAlign: "center" }}>Cargando datos...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="6" style={{ textAlign: "center" }}>No hay registros.</td></tr>
            ) : (
              filtered.map((ev) => (
                <tr key={ev.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(ev.id)}
                      onChange={() => handleSelectRow(ev.id)}
                    />
                  </td>
                  <td className="fw-semibold">{ev.titulo}</td>
                  <td>{ev.fecha_evento}</td>
                  <td>{ev.lugar}</td>
                  <td>{ev.objetivo}</td>
                  <td>
                    <div className="table-actions">
                      <button onClick={() => onEditar(ev)} className="btn-sm btn-outline-success">
                        Editar
                      </button>
                      <button onClick={() => onEliminar(ev.id)} className="btn-sm btn-outline-danger">
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}