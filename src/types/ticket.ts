export interface AnalisisRequest {
  texto: string;
}

export interface AnalisisResponse {
  categoria: string;
  urgencia: string;
  resumen: string;
  accionSugerida: string;
  tokensEstimados: number;
}

export interface ApiErrorPayload {
  error?: string;
  message?: string;
  detail?: string;
}