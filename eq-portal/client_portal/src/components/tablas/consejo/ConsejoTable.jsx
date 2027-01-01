export default function ConsejoTable({ datos, onEditar, onEliminar, cargando, selectedIds, setSelectedIds }) {
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(datos.map(d => d.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(item => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const allSelected = datos.length > 0 && datos.every((d) => selectedIds.includes(d.id));

  return (
    <div className="table-responsive">
      <table>
        <thead>
          <tr>
            <th style={{ width: '40px' }}>
              <input 
                type="checkbox" 
                onChange={handleSelectAll} 
                checked={allSelected}
                disabled={datos.length === 0}
              />
            </th>
            <th>Foto</th>
            <th>Nombre</th>
            <th>Cargo</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {cargando ? (
            <tr><td colSpan="5" style={{ textAlign: 'center' }}>Cargando...</td></tr>
          ) : datos.length === 0 ? (
            <tr><td colSpan="5" style={{ textAlign: 'center' }}>No hay miembros del consejo.</td></tr>
          ) : (
            datos.map((m) => (
              <tr key={m.id}>
                <td>
                  <input 
                    type="checkbox" 
                    checked={selectedIds.includes(m.id)} 
                    onChange={() => handleSelectRow(m.id)}
                  />
                </td>
                <td>
                  <img src={m.foto} alt={m.nombre} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                </td>
                <td className="fw-semibold">{m.nombre}</td>
                <td>{m.cargo}</td>
                <td>
                  <div className="table-actions">
                    <button onClick={() => onEditar(m)} className="btn-sm btn-outline-success">Editar</button>
                    <button onClick={() => onEliminar(m.id)} className="btn-sm btn-outline-danger">Eliminar</button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}