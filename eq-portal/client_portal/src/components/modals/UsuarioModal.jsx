import Modal from "../modals/Modal";
import UsuarioForm from "../formularios/UsuarioForm";

export default function UsuarioModal({ isOpen, onClose, onGuardar, itemEditando, tipo }) {
  const esEditor = tipo === "editores";

  const titulo = itemEditando
    ? `Editar ${esEditor ? "Editor" : "Administrador"}`
    : `Nuevo ${esEditor ? "Editor" : "Administrador"}`;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={titulo}>
      <UsuarioForm
        key={itemEditando ? itemEditando.id : "nuevo"}
        tipo={tipo}
        onGuardar={onGuardar}
        itemEditando={itemEditando}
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