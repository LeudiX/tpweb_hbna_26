import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { schemaRegistro, schemaEditarUsuario } from "../../schemas/authSchemas";

import { useEffect } from "react";

import PasswordInput from "../../pages/auth/PasswordInput";

export default function UsuarioForm({ rolInicial, onGuardar, onValidacion, itemEditando, erroresBackend }) {
  const esEdicion = Boolean(itemEditando);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setError,
    clearErrors,
  } = useForm({
    resolver: zodResolver(esEdicion ? schemaEditarUsuario : schemaRegistro),
    defaultValues: {
      username: "",
      email: "",
      ci: "",
      password: "",
      confirmPassword: "",
      rol: esEdicion ? (itemEditando?.rol || "") : (rolInicial || "editor"),
    },
  });

  useEffect(() => {
    reset({
      username: itemEditando?.username || "",
      email: itemEditando?.email || "",
      ci: itemEditando?.ci || "",
      password: "",
      confirmPassword: "",
      rol: esEdicion ? (itemEditando?.rol || "") : (rolInicial || "editor"),
    });
  }, [itemEditando, rolInicial, reset, esEdicion]);

  // Aplica los errores específicos devueltos por el backend (400)
  // para que se muestren debajo de cada campo correspondiente.
  useEffect(() => {
    // Limpiamos primero cualquier error manual anterior
    clearErrors();
    if (!erroresBackend || Object.keys(erroresBackend).length === 0) return;
    for (const [campo, mensaje] of Object.entries(erroresBackend)) {
      setError(campo, { type: "manual", message: mensaje });
    }
  }, [erroresBackend, setError, clearErrors]);

  const onValid = async (data) => {
    const { ...datosLimpios } = data;

    // La confirmación no se envía al backend
    delete datosLimpios.confirmPassword;

    // En edición la contraseña es opcional: solo se envía si se escribió una nueva
    if (esEdicion && (!datosLimpios.password || datosLimpios.password.trim() === "")) {
      delete datosLimpios.password;
    }

    const exito = await onGuardar(datosLimpios);
    if (exito) {
      reset();
    }
  };

  const onInvalid = () => {
    // Según la historia de usuario, cualquier dato inválido o vacío
    // muestra el mensaje "Datos Incorrectos" y no permite guardar.
    if (onValidacion) {
      onValidacion("Datos Incorrectos");
    }
  };

  return (
    <section className="dashboard-card">
      <h2>{esEdicion ? "Editar" : "Registrar Nuevo"} Usuario</h2>

      <form onSubmit={handleSubmit(onValid, onInvalid)} noValidate>
        <div className="form-group">
          <label htmlFor="username">Nombre de Usuario</label>
          <input
            id="username"
            type="text"
            {...register("username")}
            className="form-control"
          />
          {errors.username && (
            <span className="error-text">{errors.username.message}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="email">Correo Electrónico</label>
          <input
            id="email"
            type="email"
            {...register("email")}
            className="form-control"
          />
          {errors.email && (
            <span className="error-text">{errors.email.message}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="ci">Carnet de Identidad (CI)</label>
          <input
            id="ci"
            type="text"
            {...register("ci")}
            className="form-control"
          />
          {errors.ci && (
            <span className="error-text">{errors.ci.message}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="rol">Rol</label>
          <select id="rol" {...register("rol")} className="form-control">
            <option value="admin">Administrador</option>
            <option value="editor">Editor</option>
          </select>
          {errors.rol && (
            <span className="error-text">{errors.rol.message}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="password">
            Contraseña {esEdicion && <small>(dejar vacío para no cambiar)</small>}
          </label>
          <PasswordInput
            id="password"
            register={register}
            name="password"
            error={errors.password}
          />
        </div>

        <div className="form-group">
          <label htmlFor="confirmPassword">Confirmar Contraseña</label>
          <PasswordInput
            id="confirmPassword"
            register={register}
            name="confirmPassword"
            error={errors.confirmPassword}
          />
        </div>

        <div className="form-buttons">
          <button
            type="submit"
            className="btn-success"
            style={{ marginTop: "1rem", width: "100%" }}
          >
            {esEdicion ? "Guardar Cambios" : "Registrar Usuario"}
          </button>
        </div>
      </form>
    </section>
  );
}