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
    getValues,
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
    const { password, rol, ...resto } = data;
    const datosLimpios = { ...resto };

    // La confirmación no se envía al backend
    delete datosLimpios.confirmPassword;

    // Solo enviamos password si el usuario escribió una nueva
    if (password && password.trim() !== "") {
      datosLimpios.password = password;
    }

    // En edición no se envía el rol; en alta sí se envía.
    if (esEdicion) {
      delete datosLimpios.rol;
    } else if (rol) {
      datosLimpios.rol = rol;
    }

    const exito = await onGuardar(datosLimpios);
    if (exito) {
      reset();
    }
  };

  const onInvalid = () => {
    // Si el formulario no pasa la validación, mostramos un mensaje general.
    // Primero verificamos si faltan campos obligatorios; si no, son datos inválidos.
    const valores = getValues();
    const camposObligatorios = esEdicion
      ? [
          { campo: "username", etiqueta: "Nombre de usuario" },
          { campo: "email", etiqueta: "Correo electrónico" },
          { campo: "ci", etiqueta: "Carnet de Identidad (CI)" },
        ]
      : [
          { campo: "username", etiqueta: "Nombre de usuario" },
          { campo: "email", etiqueta: "Correo electrónico" },
          { campo: "ci", etiqueta: "Carnet de Identidad (CI)" },
          { campo: "password", etiqueta: "Contraseña" },
          { campo: "confirmPassword", etiqueta: "Confirmar contraseña" },
          { campo: "rol", etiqueta: "Rol" },
        ];

    const faltantes = camposObligatorios
      .filter(({ campo }) => String(valores[campo] ?? "").trim() === "")
      .map(({ etiqueta }) => etiqueta);

    if (onValidacion) {
      onValidacion(
        faltantes.length > 0
          ? `Faltan campos: ${faltantes.join(", ")}.`
          : "Datos Incorrectos."
      );
    }
  };

  const rolLabel = itemEditando?.rol === "admin" ? "Administrador" : "Editor";

  return (
    <section className="dashboard-card">
      <h2>{esEdicion ? "Editar" : "Registrar Nuevo"} Usuario</h2>

      <form onSubmit={handleSubmit(onValid, onInvalid)}>
        <div className="form-group">
          <label>Nombre de Usuario</label>
          <input type="text" {...register("username")} className="form-control" />
          {errors.username && (
            <span className="error-text">{errors.username.message}</span>
          )}
        </div>

        <div className="form-group">
          <label>Correo Electrónico</label>
          <input type="email" {...register("email")} className="form-control" />
          {errors.email && (
            <span className="error-text">{errors.email.message}</span>
          )}
        </div>

        <div className="form-group">
          <label>Carnet de Identidad (CI)</label>
          <input type="text" {...register("ci")} className="form-control" />
          {errors.ci && (
            <span className="error-text">{errors.ci.message}</span>
          )}
        </div>

        <div className="form-group">
          <label>Rol</label>
          {esEdicion ? (
            <input
              type="text"
              className="form-control"
              value={rolLabel}
              readOnly
            />
          ) : (
            <>
              <select {...register("rol")} className="form-control">
                <option value="admin">Administrador</option>
                <option value="editor">Editor</option>
              </select>
              {errors.rol && (
                <span className="error-text">{errors.rol.message}</span>
              )}
            </>
          )}
        </div>

        <div className="form-group">
          <label>
            Contraseña {itemEditando && <small>(dejar vacío para no cambiar)</small>}
          </label>
          <PasswordInput register={register} name="password" error={errors.password} />
        </div>

        <div className="form-group">
          <label>Confirmar Contraseña</label>
          <PasswordInput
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