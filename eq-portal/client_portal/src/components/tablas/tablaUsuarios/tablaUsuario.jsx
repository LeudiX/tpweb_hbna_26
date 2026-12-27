import { useState } from "react";

export default function UsuariosTable({
  usuarios,
  onEliminar,
  cargando,
  onEditar,
  selectedIds,
  setSelectedIds,
}) {
  const [search, setSearch] = useState("");

  const filteredUsers = Array.isArray(usuarios) ? usuarios.filter((u) => {
    const text = `${u.username} ${u.email} ${u.id} ${u.ci} ${u.rol}`.toLowerCase();
    return text.includes(search.toLowerCase());
  }) : [];

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(filteredUsers.map((u) => u.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const allSelected =
    filteredUsers.length > 0 &&
    filteredUsers.every((u) => selectedIds.includes(u.id));

  return (
    <section className="dashboard-card">
      <div className="table-header">
        <div>
          <h2>
            Lista de Usuarios
          </h2>
          <p className="dashboard-subtitle" style={{ fontSize: "0.85rem" }}>
            {cargando
              ? "Cargando..."
              : `Mostrando ${filteredUsers.length} registros`}
          </p>
        </div>

        <div className="search-input">
          <input
            type="search"
            placeholder="Buscar por nombre, correo o CI..."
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
                  disabled={filteredUsers.length === 0}
                />
              </th>
              <th>Usuario</th>
              <th>Correo</th>
              <th>CI</th>
              <th>Rol</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            {cargando ? (
              <tr>
                <td colSpan="6" style={{ textAlign: "center" }}>
                  Cargando datos...
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: "center" }}>
                  No hay registros.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(u.id)}
                      onChange={() => handleSelectRow(u.id)}
                    />
                  </td>

                  <td className="fw-semibold">{u.username}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className="badge badge-success">{u.ci}</span>
                  </td>

                  <td>
                    <span
                      className={`badge ${
                        u.rol === "admin" ? "badge-success" : "badge-warning"
                      }`}
                    >
                      {u.rol === "admin" ? "Administrador" : "Editor"}
                    </span>
                  </td>

                  <td>
                    <div className="table-actions">
                      <button
                        onClick={() => onEditar(u)}
                        className="btn-sm btn-outline-success"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => onEliminar(u.id)}
                        className="btn-sm btn-outline-danger"
                      >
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