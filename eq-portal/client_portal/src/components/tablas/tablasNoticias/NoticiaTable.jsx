import { useState } from "react";

export default function NoticiaTable({
  noticias,
  onEliminar,
  onEditar,
  cargando,
  selectedIds,
  setSelectedIds,
}) {
  const [search, setSearch] = useState("");

  const filtered = noticias.filter((n) => {
    const text = `${n.titulo || ""} ${n.fecha || ""} ${n.id}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });

  const handleSelectAll = (e) => {
    if (e.target.checked) setSelectedIds(filtered.map((n) => n.id));
    else setSelectedIds([]);
  };

  const handleSelectRow = (id) => {
    if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter((x) => x !== id));
    else setSelectedIds([...selectedIds, id]);
  };

  const allSelected =
    filtered.length > 0 && filtered.every((n) => selectedIds.includes(n.id));

  return (
    <section className="dashboard-card">
      <div className="table-header">
        <div>
          <h2>Lista de Noticias</h2>
          <p className="dashboard-subtitle" style={{ fontSize: "0.85rem" }}>
            {cargando ? "Cargando..." : `Mostrando ${filtered.length} registros`}
          </p>
        </div>
        <div className="search-input">
          <input
            type="search"
            placeholder="Buscar por título o fecha..."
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
              <th>Imagen</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando ? (
              <tr><td colSpan="5" style={{ textAlign: "center" }}>Cargando datos...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: "center" }}>No hay registros.</td></tr>
            ) : (
              filtered.map((n) => (
                <tr key={n.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(n.id)}
                      onChange={() => handleSelectRow(n.id)}
                    />
                  </td>
                  <td className="fw-semibold">{n.titulo}</td>
                  <td>{n.fecha}</td>
                  <td>
                    {n.imagen && (
                      <img
                        src={n.imagen}
                        alt={n.titulo}
                        style={{ width: "80px", height: "50px", objectFit: "cover" }}
                      />
                    )}
                  </td>
                  <td>
                    <div className="table-actions">
                      <button onClick={() => onEditar(n)} className="btn-sm btn-outline-success">
                        Editar
                      </button>
                      <button onClick={() => onEliminar(n.id)} className="btn-sm btn-outline-danger">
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