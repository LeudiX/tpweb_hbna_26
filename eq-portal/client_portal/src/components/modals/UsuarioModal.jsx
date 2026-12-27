import Modal from "../modals/Modal";
import UsuarioForm from "../formularios/UsuarioForm";

export default function UsuarioModal({ isOpen, onClose, onGuardar, onValidacion, itemEditando, rolInicial, erroresBackend }) {
  const titulo = itemEditando ? "Editar Usuario" : "Nuevo Usuario";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={titulo}>
      <UsuarioForm
        key={itemEditando ? itemEditando.id : "nuevo"}
        rolInicial={rolInicial}
        onGuardar={onGuardar}
        onValidacion={onValidacion}
        itemEditando={itemEditando}
        erroresBackend={erroresBackend}
      />

      <button
        onClick={onClose}
        className="btn-outline"
        style={{ marginTop: "1rem", width: "100%" }}
      >
        Cancelar
      </button>
    </Modal>
  );
}