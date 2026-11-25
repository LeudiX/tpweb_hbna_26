import Modal from "./Modal";
import NoticiaForm from "../formularios/NoticiForm";

export default function NoticiaModal({ isOpen, onClose, onGuardar, itemEditando }) {
  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title={itemEditando ? "Editar Noticia" : "Publicar Nueva Noticia"}
    >
        
    <NoticiaForm 
      onGuardar={onGuardar} 
      itemEditando={itemEditando} 
    />
      
      {/* El botón de cancelar lo ponemos aquí, fiera del form, para que no dispare el submit */}
      <button onClick={onClose} className="btn-outline" style={{ marginTop: '1.5rem', width: '100%' }}>
        Cancelar
      </button>
    </Modal>
  );
}