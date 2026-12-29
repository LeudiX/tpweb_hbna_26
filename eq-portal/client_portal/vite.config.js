import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    // jest-dom (toBeInTheDocument, etc.) disponible en todas las pruebas
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.js',

    // Cobertura para consola, HTML y LCOV (SonarQube lee lcov.info)
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      reportsDirectory: './coverage',
      // Medimos los archivos del módulo de usuarios del frontend
      include: [
        'src/components/formularios/UsuarioForm.jsx',
        'src/pages/auth/PasswordInput.jsx',
        'src/schemas/authSchemas.js',
        'src/services/usuarioService.js',
      ],
      exclude: ['src/**/*.test.{js,jsx}', 'src/setupTests.js'],
    },
  },
})
