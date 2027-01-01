import { useState } from "react";
import { Link } from "react-router-dom";

// Font Awesome
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRightToBracket } from "@fortawesome/free-solid-svg-icons";

// Estilos
import "./navbar.css";

// Componentes
import Logo from "../logo/Logo";

// Contexto
import { useAuth } from "../../context/AuthContext";

const navLinks = [
  { label: "Facultad", href: "#facultad" },
  { label: "Noticias", href: "#noticias" },
  { label: "Investigación", href: "#investigacion" },
  { label: "Extensión Universitaria", href: "#extension" },
  { label: "Consejo de Dirección", href: "#consejo-direccion" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  const { user } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-contenedor">
        
        {/* Logo */}
        <Link to="/" className="navbar-brand">
          <Logo size={65} />
        </Link>

        {/* Botón de Hamburguesa (Móvil) */}
        <button 
          className="boton-menu" 
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Abrir menú"
        >
          ☰
        </button>

        {/* Enlaces del Menú */}
        <nav className={`menu-navegacion ${menuOpen ? "abierto" : ""}`}>
          {navLinks.map((link) => (
            <a key={link.href} href={link.href} className="enlace" onClick={closeMenu}>
              {link.label}
            </a>
          ))}

          {/* Botón único: Panel si está logueado, Iniciar sesión si no */}
          {user ? (
            <Link to="/dashboard" className="enlace enlace-login" onClick={closeMenu}>
              Panel
            </Link>
          ) : (
            <Link to="/login" className="enlace enlace-login" onClick={closeMenu}>
              <FontAwesomeIcon icon={faRightToBracket} />
              Iniciar sesión
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}