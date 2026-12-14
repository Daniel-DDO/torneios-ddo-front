import axios, { type AxiosRequestConfig, type AxiosError, type AxiosResponse } from 'axios';

const SERVERS = [
  'https://torneios-ddo-back-osyf.onrender.com',
  'https://torneios-ddo-599q.onrender.com',
  'https://torneios-ddo-back3.onrender.com'
  //'http://localhost:8080', 'http://192.168.0.105:8080'
];

const MICROSERVICE_URL = 'https://backend2torneios.onrender.com';

// --- MICROSSERVIÇO DE ANÁLISE DE TORNEIOS (Python/FastAPI) ---
// Independente do back principal: se estiver fora do ar, NUNCA deve
// impedir o funcionamento da tela (tabela, mata-mata, etc). Timeout maior
// porque o Render free tier "dorme" a instância e pode demorar pra acordar.
const ANALISE_TORNEIOS_URL = 'https://analise-torneios.onrender.com';

const isDev = import.meta.env.DEV;

// Evento disparado quando o backend confirma que a sessão é inválida.
// O AppContext escuta e limpa o usuário SEM recarregar a página.
export const EVENTO_SESSAO_EXPIRADA = 'auth:sessao-expirada';

// ---------------------------------------------------------------------------
// AJUSTES
// ---------------------------------------------------------------------------

// Último servidor que respondeu com sucesso (o site já começa nele na próxima visita).
const CHAVE_SERVIDOR = 'api_servidor_ativo';

// Timeout de CADA tentativa (não da operação inteira). Curto de propósito:
// servidor que não responde em poucos segundos é trocado pelo próximo.
const TIMEOUT_LEITURA = 10000;
const TIMEOUT_ESCRITA = 20000;

// Quantas voltas completas pelos servidores antes de desistir.
const RODADAS_LEITURA = 3;
const RODADAS_ESCRITA = 2;

// Pausa ao completar uma volta inteira sem sucesso (dá tempo de o Render subir).
const PAUSA_ENTRE_RODADAS = 1500;

// ---------------------------------------------------------------------------
// SERVIDOR ATIVO (um só por vez, sem ping e sem requisições duplicadas)
// ---------------------------------------------------------------------------

function lerServidorSalvo(): number | null {
  try {
    const bruto = localStorage.getItem(CHAVE_SERVIDOR);
    if (bruto === null) return null;
    const v = Number(bruto);
    return Number.isInteger(v) && v >= 0 && v < SERVERS.length ? v : null;
  } catch {
    return null;
  }
}

let servidorSalvo: number | null = lerServidorSalvo();
let currentServerIndex: number =
  servidorSalvo ?? Math.floor(Math.random() * SERVERS.length);

// Marca o servidor como bom e persiste para a próxima visita.
function confirmarServidor(idx: number) {
  currentServerIndex = idx;
  if (servidorSalvo === idx) return;
  servidorSalvo = idx;
  try {
    localStorage.setItem(CHAVE_SERVIDOR, String(idx));
  } catch {
    /* storage indisponível: segue sem persistir */
  }
}

// Passa para o próximo servidor, mas só se ninguém já tiver trocado.
// Evita que várias requisições simultâneas falhando no mesmo servidor
// rodem o índice várias vezes e pulem servidores bons.
function avancarServidor(idxQueFalhou: number) {
  if (currentServerIndex !== idxQueFalhou) return;
  currentServerIndex = (idxQueFalhou + 1) % SERVERS.length;
  if (isDev) {
    console.warn(`Servidor falhou (${SERVERS[idxQueFalhou]}). Alternando para: ${SERVERS[currentServerIndex]}`);
  }
}

// ---------------------------------------------------------------------------
// INSTÂNCIAS AXIOS
// ---------------------------------------------------------------------------

const axiosInstance = axios.create({
  baseURL: SERVERS[currentServerIndex],
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: TIMEOUT_LEITURA,
});

const microserviceInstance = axios.create({
  baseURL: MICROSERVICE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

const analiseInstance = axios.create({
  baseURL: ANALISE_TORNEIOS_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 25000,
});

// O baseURL de cada tentativa é definido por executar(); aqui só entra o token.
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

microserviceInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Sem logout aqui de propósito: o microsserviço é auxiliar. Um 401/403 dele
// (ex.: 403 de permissão) nunca deve derrubar a sessão do usuário. Quem
// consome essa instância trata o erro localmente.
microserviceInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => Promise.reject(error)
);

// Idem: serviço auxiliar (probabilidades/análises). Erro ou timeout dele
// nunca deve afetar a sessão nem o restante do app.
analiseInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => Promise.reject(error)
);

function encerrarSessao() {
  if (isDev) {
    console.warn('Sessão inválida confirmada pelo backend. Encerrando sessão...');
  }
  localStorage.removeItem('token');
  localStorage.removeItem('user_data');
  window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
}

function temToken(): boolean {
  try {
    return !!localStorage.getItem('token');
  } catch {
    return false;
  }
}

function esperar(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// EXECUTOR: chama UM servidor; se falhar, alterna para o próximo
// ---------------------------------------------------------------------------
//
// - Sempre uma requisição por vez (nada de disparar nos 3 ao mesmo tempo).
// - Começa no servidor que funcionou por último.
// - Falha de rede / timeout / 5xx => alterna para o próximo e tenta de novo.
// - ESCRITAS (POST/PUT/PATCH/DELETE) só alternam se a falha for "segura"
//   (provavelmente não foi processada): sem resposta de rede ou 502/503/504.
//   Timeout NÃO é retentado em escrita, porque o servidor pode ter processado.
// - 401 com token: confirma em outro servidor antes de encerrar a sessão.
// - 4xx (400, 403, 404, 409, 422...): resposta definitiva, rejeita na hora.

function metodoIdempotente(metodo?: string): boolean {
  const m = (metodo || 'get').toLowerCase();
  return m === 'get' || m === 'head' || m === 'options';
}

// true => vale a pena tentar em outro servidor
function falhaRetentavel(err: AxiosError, idempotente: boolean): boolean {
  if (!err.response) {
    if (idempotente) return true;
    return err.code !== 'ECONNABORTED' && err.code !== 'ETIMEDOUT';
  }
  const status = err.response.status;
  if (idempotente) return status >= 500 && status < 600;
  return status === 502 || status === 503 || status === 504;
}

async function executar<T = any>(config: AxiosRequestConfig): Promise<AxiosResponse<T>> {
  const n = SERVERS.length;
  const idempotente = metodoIdempotente(config.method);
  const maxTentativas = n * (idempotente ? RODADAS_LEITURA : RODADAS_ESCRITA);
  const timeout = config.timeout ?? (idempotente ? TIMEOUT_LEITURA : TIMEOUT_ESCRITA);
  const enviouToken = temToken();
  const confirmacoes401 = new Set<number>();

  let ultimoErro: unknown;

  for (let tentativa = 0; tentativa < maxTentativas; tentativa++) {
    const idx = currentServerIndex;

    try {
      const res = await axiosInstance.request<T>({
        ...config,
        baseURL: SERVERS[idx],
        timeout,
      });
      confirmarServidor(idx);
      return res;
    } catch (e) {
      const err = e as AxiosError;

      // Cancelado por quem chamou: sai sem alternar servidor.
      if (axios.isCancel(err)) throw err;

      ultimoErro = err;

      // 401 com token: confirma em outro servidor antes de derrubar a sessão.
      if (err.response?.status === 401 && enviouToken) {
        confirmacoes401.add(idx);
        if (confirmacoes401.size >= Math.min(2, n)) {
          encerrarSessao();
          throw err;
        }
        avancarServidor(idx);
        continue;
      }

      // Resposta definitiva (4xx) ou falha que não pode ser repetida: rejeita já.
      if (!falhaRetentavel(err, idempotente)) {
        if (err.response) confirmarServidor(idx);
        throw err;
      }

      // Falha de rede / 5xx / timeout: alterna para o próximo servidor.
      avancarServidor(idx);

      // Completou uma volta inteira sem sucesso: dá um respiro para o Render subir.
      if ((tentativa + 1) % n === 0 && tentativa + 1 < maxTentativas) {
        await esperar(PAUSA_ENTRE_RODADAS);
      }
    }
  }

  throw ultimoErro;
}

// ---------------------------------------------------------------------------
// API PÚBLICA
// ---------------------------------------------------------------------------

export const API = {
  get<T = any>(endpoint: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return executar<T>({ ...config, url: endpoint, method: 'get' });
  },
  post<T = any>(endpoint: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return executar<T>({ ...config, url: endpoint, method: 'post', data });
  },
  put<T = any>(endpoint: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return executar<T>({ ...config, url: endpoint, method: 'put', data });
  },
  delete<T = any>(endpoint: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return executar<T>({ ...config, url: endpoint, method: 'delete' });
  },
  patch<T = any>(endpoint: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return executar<T>({ ...config, url: endpoint, method: 'patch', data });
  }
};

export const API_SECUNDARIA = {
  get<T = any>(endpoint: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return microserviceInstance.get<T>(endpoint, config);
  },
  post<T = any>(endpoint: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return microserviceInstance.post<T>(endpoint, data, config);
  },
  put<T = any>(endpoint: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return microserviceInstance.put<T>(endpoint, data, config);
  },
  delete<T = any>(endpoint: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return microserviceInstance.delete<T>(endpoint, config);
  }
};

export const API_ANALISE = {
  get<T = any>(endpoint: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return analiseInstance.get<T>(endpoint, config);
  },
  post<T = any>(endpoint: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return analiseInstance.post<T>(endpoint, data, config);
  }
};

// Usado pelo useLeilaoSocket para abrir o WS no mesmo servidor que o axios
// está usando agora, e para poder rotacionar entre os servidores em caso de queda.
export function getActiveHttpBaseURL(): string {
  return SERVERS[currentServerIndex];
}

export function getAllHttpBaseURLs(): string[] {
  return SERVERS;
}