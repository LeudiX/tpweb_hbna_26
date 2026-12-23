import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { schemaRegistro } from "../../schemas/authSchemas";
import { schemaEditarUsuario } from "../../schemas/authSchemas";

import { useEffect } from "react";

import PasswordInput from "../../pages/auth/PasswordInput";

export default function UsuarioForm({ tipo, onGuardar, itemEditando }) {
  const esEditor = tipo === "editores";

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset, 
  } = useForm({
    resolver: zodResolver(itemEditando ? schemaEditarUsuario : schemaRegistro),
    defaultValues: {
      username: "",
      email: "",
      ci: "",
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (itemEditando) {
      reset({
        username: itemEditando.username,
        email: itemEditando.email,
        ci: itemEditando.ci,
        password: "",
        confirmPassword: "",
      });
    } else {
      reset({
        username: "",
        email: "",
        ci: "",
        password: "",
        confirmPassword: "",
      });
    }
  }, [itemEditando, reset]);

  const onSubmit = async (data) => {
    const { confirmPassword, password, ...resto } = data;
    const datosLimpios = { ...resto };

    // Solo enviamos password si el usuario escribió una nueva
    if (password && password.trim() !== "") {
      datosLimpios.password = password;
    }

    const exito = await onGuardar(datosLimpios);
    if (exito) {
      reset();
    }
  };

  return (
    <section className="dashboard-card">
      <h2>
        {itemEditando ? "Editar" : "Registrar Nuevo"}{" "}
        {esEditor ? "Editor" : "Administrador"}
      </h2>

      <form onSubmit={handleSubmit(onSubmit)}>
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
            {itemEditando
              ? "Guardar Cambios"
              : `Registrar ${esEditor ? "Editor" : "Administrador"}`}
          </button>
        </div>
      </form>
    </section>
  );
}