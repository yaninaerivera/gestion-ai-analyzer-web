<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { AnalisisResponse, ApiErrorPayload } from './types/ticket';

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
const apiBaseUrl = rawBaseUrl.replace(/\/+$/, '');

type HealthState = 'checking' | 'online' | 'offline';

const healthStatus = ref<HealthState>('checking');
const healthMessage = ref('Verificando estado de la API...');

const texto = ref('');
const loading = ref(false);
const slowWarning = ref(false);
const errorMessage = ref<string | null>(null);
const resultado = ref<AnalisisResponse | null>(null);

const canSubmit = computed(() => !loading.value && texto.value.trim().length > 0);

const ejemplos = [
  'No puedo emitir factura en el sistema, necesito ayuda urgente con AFIP.',
  'El reporte de stock tarda mucho en abrir los lunes por la mañana.',
  'Quiero actualizar el correo de contacto de un proveedor.'
];

async function checkHealth(): Promise<void> {
  if (!apiBaseUrl) {
    healthStatus.value = 'offline';
    healthMessage.value = 'Falta configurar VITE_API_BASE_URL en .env.local';
    return;
  }

  healthStatus.value = 'checking';
  healthMessage.value = 'Comprobando /health...';

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(`${apiBaseUrl}/health`, {
      method: 'GET',
      signal: controller.signal
    });

    if (!res.ok) {
      healthStatus.value = 'offline';
      healthMessage.value = `API respondió con estado ${res.status}`;
      return;
    }

    healthStatus.value = 'online';
    healthMessage.value = 'API activa';
  } catch {
    healthStatus.value = 'offline';
    healthMessage.value = 'Sin respuesta (puede estar en cold start o bloqueado por CORS)';
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function analizarTicket(): Promise<void> {
  errorMessage.value = null;
  resultado.value = null;
  slowWarning.value = false;

  const limpio = texto.value.trim();
  if (!limpio) {
    errorMessage.value = 'Escribí el texto del ticket antes de analizar.';
    return;
  }

  if (!apiBaseUrl) {
    errorMessage.value = 'Falta VITE_API_BASE_URL en .env.local.';
    return;
  }

  loading.value = true;

  const slowTimer = window.setTimeout(() => {
    slowWarning.value = true;
  }, 4000);

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(`${apiBaseUrl}/api/tickets/analizar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ texto: limpio }),
      signal: controller.signal
    });

    const contentType = res.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');

    if (!res.ok) {
      let detalle = '';
      if (isJson) {
        const data = (await res.json()) as ApiErrorPayload;
        detalle = data.error ?? data.message ?? data.detail ?? '';
      }

      if (res.status === 400) {
        errorMessage.value = detalle || 'Solicitud inválida (400). Revisá el texto enviado.';
      } else if (res.status === 429) {
        errorMessage.value = detalle || 'Se alcanzó el límite de peticiones (429). Probá de nuevo en unos segundos.';
      } else if (res.status >= 500) {
        errorMessage.value = detalle || `Error del servidor (${res.status}). Intentá nuevamente.`;
      } else {
        errorMessage.value = detalle || `Error HTTP ${res.status}.`;
      }
      return;
    }

    const data = (await res.json()) as AnalisisResponse;
    resultado.value = data;
    healthStatus.value = 'online';
    healthMessage.value = 'API activa';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      errorMessage.value = 'La petición tardó demasiado (timeout). Si Render estaba dormido, reintentá.';
    } else {
      errorMessage.value =
        'No se pudo conectar con la API. Verificá CORS en Program.cs y que el backend esté en línea.';
    }
  } finally {
    window.clearTimeout(slowTimer);
    window.clearTimeout(timeoutId);
    loading.value = false;
    slowWarning.value = false;
  }
}

function usarEjemplo(ejemplo: string): void {
  texto.value = ejemplo;
  errorMessage.value = null;
}

onMounted(() => {
  void checkHealth();
});
</script>

<template>
  <main class="page">
    <header class="header">
      <div>
        <h1>GestionAiAnalyzer</h1>
        <p class="subtitle">Clasificación y priorización de tickets con .NET 10 + Gemini</p>
      </div>

      <div class="health-box">
        <span class="dot" :class="healthStatus" />
        <span>{{ healthMessage }}</span>
        <button type="button" class="btn-secondary" :disabled="healthStatus === 'checking'" @click="checkHealth">
          Reintentar
        </button>
      </div>
    </header>

    <section class="card">
      <label for="ticket-text" class="label">Texto del ticket</label>
      <textarea
        id="ticket-text"
        v-model="texto"
        rows="5"
        maxlength="2000"
        placeholder="Ej.: No puedo emitir factura en el sistema, necesito ayuda urgente con AFIP."
        :disabled="loading"
      />

      <div class="meta-row">
        <span class="counter">{{ texto.length }} / 2000</span>
        <div class="examples">
          <button
            v-for="(ej, idx) in ejemplos"
            :key="idx"
            type="button"
            class="chip"
            :disabled="loading"
            @click="usarEjemplo(ej)"
          >
            Ejemplo {{ idx + 1 }}
          </button>
        </div>
      </div>

      <div class="actions">
        <button type="button" class="btn-primary" :disabled="!canSubmit" @click="analizarTicket">
          {{ loading ? 'Analizando...' : 'Analizar ticket' }}
        </button>
      </div>

      <p v-if="slowWarning" class="notice">
        El servidor gratuito puede tardar unos segundos en despertar (cold start)...
      </p>

      <p v-if="errorMessage" class="error" role="alert">
        {{ errorMessage }}
      </p>
    </section>

    <section v-if="resultado" class="card result">
      <div class="result-header">
        <h2>Resultado</h2>
        <span class="tokens">Tokens estimados: {{ resultado.tokensEstimados }}</span>
      </div>

      <dl class="grid">
        <div>
          <dt>Categoría</dt>
          <dd>{{ resultado.categoria }}</dd>
        </div>
        <div>
          <dt>Urgencia</dt>
          <dd>{{ resultado.urgencia }}</dd>
        </div>
        <div class="full">
          <dt>Resumen</dt>
          <dd>{{ resultado.resumen }}</dd>
        </div>
        <div class="full">
          <dt>Acción sugerida</dt>
          <dd>{{ resultado.accionSugerida }}</dd>
        </div>
      </dl>
    </section>
  </main>
</template>