import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

// Importamos el esquema de Login 
import { schemaLogin } from "../../schemas/authSchemas"; 

// Importamos el contexto creado para la autenticación
import { useAuth } from "../../context/AuthContext";

// Componentes
import Logo from "../../components/logo/Logo";
import "./login.css";

import PasswordInput from "../../pages/auth/PasswordInput";

export default function Login() {
  // Para errores de API (credenciales incorrectas)
  const [errorGlobal, setErrorGlobal] = useState(""); 
  const [cargando, setCargando] = useState(false);
  
  // Para la función login del contexto
  const { login } = useAuth();

  // Incluimos el formulario con hook form
  const {
    register, // Para registrar los inputs
    handleSubmit, // Manejador del submit
    formState: { errors }, // Para tomar los errores
  } = useForm({
    resolver: zodResolver(schemaLogin),
  });

  // Función asincrona para iniciar sesión
  const onSubmit = async (data) => {
    setErrorGlobal("");
    setCargando(true);

    try {
      const exito = await login(data.username, data.password);
      if (!exito) {
        setErrorGlobal("Credenciales incorrectas. Verifica tu usuario y contraseña.");
      }
    } catch {
      setErrorGlobal("Error de conexión. Revisa tu red.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
            <Logo size={65} />
          <h2>Portal FTI</h2>
          <p>Accede a tu cuenta</p>
        </div>

        {/* Error global Credenciales incorrectas) */}
        {errorGlobal && <div className="login-error">{errorGlobal}</div>}

        {/* Conectamos el form con hook form */}
        <form onSubmit={handleSubmit(onSubmit)} className="login-form">
          
          <div className="form-grupo">
            <label>Usuario</label>
            <input type="text" 
              {...register("username")} 
              placeholder="Ej. jmugarte"
              className={`form-control ${errors.username ? 'input-error' : ''}`}
            />
            {/* Mostramos el error si Zod detecta algo */}
            {errors.username && <span className="error-text">{errors.username.message}</span>}
          </div>

          {/* Para la input del password */}
          <div className="form-grupo">
            <label>Contraseña</label>
            <PasswordInput 
              register={register} 
              name="password" 
              error={errors.password} 
              placeholder="Mín. 8 caract., 1 Mayús., 1 Núm., 1 Símbolo"
            />
          </div>

          <button type="submit" className="btn-login" disabled={cargando}>
            {cargando ? "Procesando..." : "Iniciar Sesión"}
          </button>
        </form>
      </div>
    </div>
  );
}