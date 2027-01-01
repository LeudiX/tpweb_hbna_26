import Modal from "./Modal";
import EventoForm from "../formularios/Evento";

export default function EventoModal({ isOpen, onClose, onGuardar, itemEditando }) {
  const titulo = itemEditando ? "Editar Evento" : "Nuevo Evento";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={titulo}>
      <EventoForm
        key={itemEditando ? itemEditando.id : "nuevo"}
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