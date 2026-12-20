export default function FEUTable({ datos, onEditar, onEliminar, cargando, selectedIds, setSelectedIds }) {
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
            <th>Nombre Completo</th>
            <th>Cargo</th>
            <th>Edad/Año</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {cargando ? <tr><td colSpan="5" style={{textAlign:'center'}}>Cargando...</td></tr> : 
           datos.length === 0 ? <tr><td colSpan="5" style={{textAlign:'center'}}>No hay miembros FEU.</td></tr> : 
           datos.map((d) => (
            <tr key={d.id}>
              <td>
                <input 
                  type="checkbox" 
                  checked={selectedIds.includes(d.id)} 
                  onChange={() => handleSelectRow(d.id)}
                />
              </td>
              <td className="fw-semibold">{d.nombre} {d.apellidos}</td>
              <td>{d.cargo}</td>
              <td>{d.edad} años - {d.ano_escolar}º año</td>
              <td>
                <div className="table-actions">
                  <button onClick={() => onEditar(d)} className="btn-sm btn-outline-success">Editar</button>
                  <button onClick={() => onEliminar(d.id)} className="btn-sm btn-outline-danger">Eliminar</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}