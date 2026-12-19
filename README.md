# GestionAiAnalyzer Web

Interfaz web ligera en **Vue 3 + TypeScript + Vite** para consumir la API REST [GestionAiAnalyzer](https://github.com/yaninaerivera/gestion-ai-analyzer-dotnet) (**.NET 10 + Google Gemini**). Permite enviar tickets de gestión empresarial, verificar el estado del backend y visualizar el análisis estructurado (categoría, urgencia, resumen, acción sugerida y tokens estimados).

## Demo en línea

- **Interfaz web (GitHub Pages):** `https://yaninaerivera.github.io/gestion-ai-analyzer-web/`
- **Backend API (Render):** `https://gestion-ai-analyzer-dotnet.onrender.com`
- **Health check:** `GET https://gestion-ai-analyzer-dotnet.onrender.com/health`

> **Nota del plan Free:** tras períodos de inactividad, el servidor en Render puede suspenderse y tardar unos segundos en responder en frío (*cold start*).

## Funcionalidades

- Verificación automática de estado contra `GET /health` con botón de reintento.
- Envío de tickets mediante `POST /api/tickets/analizar` con validación básica y ejemplos rápidos.
- Aviso visible ante demoras por arranque en frío (*cold start*) y manejo claro de errores (`400`, `429`, `5xx`, timeout o red).
- Visualización estructurada de `categoria`, `urgencia`, `resumen`, `accionSugerida` y `tokensEstimados`.

## Estructura principal

- `src/App.vue`: vista principal con chequeo de salud, formulario, estados de carga/error y tarjeta de resultado.
- `src/types/ticket.ts`: interfaces TypeScript para el contrato de request y response.
- `src/style.css`: estilos limpios sin dependencias de UI externas.

## Ejecución local

1. Instalar dependencias:

```powershell
npm install
```

2. Crear un archivo `.env.local` en la raíz del proyecto (ignorado por Git) con la URL de la API:

```env
VITE_API_BASE_URL=[https://gestion-ai-analyzer-dotnet.onrender.com](https://gestion-ai-analyzer-dotnet.onrender.com)
```

*(La clave de API de Gemini **no** va en el frontend; se gestiona únicamente en el backend.)*

3. Iniciar el servidor de desarrollo:

```powershell
npm run dev
```

4. Abrir la URL local indicada por Vite (por defecto `http://localhost:5173`).

## Build de producción

```powershell
npm run build
```

Genera los archivos estáticos en `dist/`.

## Demo en línea

- **Interfaz web (GitHub Pages):** https://yaninaerivera.github.io/gestion-ai-analyzer-web/
- **Backend API (Render):** https://gestion-ai-analyzer-dotnet.onrender.com
- **Health check:** https://gestion-ai-analyzer-dotnet.onrender.com/health