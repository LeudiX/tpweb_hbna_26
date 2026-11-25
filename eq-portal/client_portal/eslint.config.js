import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

export default [
  // 1. Archivos que ESLint debe ignorar
  { ignores: ['dist', 'node_modules', 'vite.config.js'] },
  
  // 2. Configuración para archivos JS y JSX
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.browser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    settings: { react: { version: '19.3' } }, 
    plugins: {
      react,
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      // Reglas recomendadas oficiales
      ...js.configs.recommended.rules,
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
      'react-hooks/set-state-in-effect': 'off', // Desactivado para permitir fetch estándar en useEffect
      'no-unused-vars': ['warn', {
        caughtErrors: 'none',
        ignoreRestSiblings: true,
      }],
      
      // Reglas personalizadas (puedes ajustarlas a tu gusto)
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'react/prop-types': 'off', // Desactivado porque no usamos la librería prop-types
      'react/react-in-jsx-scope': 'off', // Desactivado porque React 17+ ya no lo necesita
    },
  },
];