import Modal from "./Modal";
import NoticiaForm from "../formularios/NoticiForm";

export default function NoticiaModal({ isOpen, onClose, onGuardar, itemEditando }) {
  const titulo = itemEditando ? "Editar Noticia" : "Publicar Noticia";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={titulo}>
      <NoticiaForm
        key={itemEditando ? itemEditando.id : "nueva"}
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