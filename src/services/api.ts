import axios, { type AxiosRequestConfig, type AxiosError, type AxiosResponse } from 'axios';

const SERVERS = [
  /*'https://torneios-ddo-back-osyf.onrender.com',
  'https://torneios-ddo-599q.onrender.com',
  'https://torneios-ddo-back3.onrender.com'
  */'http://localhost:8080', 'http://192.168.0.105:8080'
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

let currentServerIndex = Math.floor(Math.random() * SERVERS.length);

const axiosInstance = axios.create({
  baseURL: SERVERS[currentServerIndex],
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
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

interface CustomAxiosRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;      // já tentou outro servidor após erro 5xx/rede
  _retryAuth?: boolean;  // já tentou outro servidor após 401
}

axiosInstance.interceptors.request.use(
  (config) => {
    config.baseURL = SERVERS[currentServerIndex];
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

function proximoServidor(): string {
  currentServerIndex = (currentServerIndex + 1) % SERVERS.length;
  return SERVERS[currentServerIndex];
}

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as CustomAxiosRequestConfig | undefined;

    // --- 401 ---
    // Só vale como "sessão expirada" se a requisição foi enviada COM token
    // (um 401 de login com senha errada não pode derrubar nada).
    if (error.response?.status === 401) {
      const enviouToken = !!(originalRequest?.headers as Record<string, unknown> | undefined)?.Authorization;

      if (enviouToken && originalRequest) {
        // Com vários servidores, um deles pode estar mal configurado.
        // Confirma em outro servidor antes de considerar a sessão inválida.
        if (!originalRequest._retryAuth && SERVERS.length > 1) {
          originalRequest._retryAuth = true;
          const newUrl = proximoServidor();
          if (isDev) {
            console.warn(`401 recebido. Confirmando token em: ${newUrl}`);
          }
          originalRequest.baseURL = newUrl;
          return axiosInstance(originalRequest);
        }

        // Dois servidores recusaram o token: sessão inválida de verdade.
        encerrarSessao();
      }

      return Promise.reject(error);
    }

    // --- Falha de rede / 5xx: tenta outro servidor uma vez ---
    if (originalRequest && !originalRequest._retry && shouldSwitchServer(error)) {
      originalRequest._retry = true;
      const newUrl = proximoServidor();
      if (isDev) {
        console.warn(`Erro no servidor principal. Trocando rota para: ${newUrl}`);
      }
      originalRequest.baseURL = newUrl;
      await new Promise(resolve => setTimeout(resolve, 1000));
      return axiosInstance(originalRequest);
    }

    return Promise.reject(error);
  }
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

function shouldSwitchServer(error: AxiosError) {
  if (!error.response) return true;
  const status = error.response.status;
  return status >= 500 && status < 600;
}

export const API = {
  get<T = any>(endpoint: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return axiosInstance.get<T>(endpoint, config);
  },
  post<T = any>(endpoint: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return axiosInstance.post<T>(endpoint, data, config);
  },
  put<T = any>(endpoint: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return axiosInstance.put<T>(endpoint, data, config);
  },
  delete<T = any>(endpoint: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return axiosInstance.delete<T>(endpoint, config);
  },
  patch<T = any>(endpoint: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return axiosInstance.patch<T>(endpoint, data, config);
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
// está usando agora, e para poder rotacionar entre os 2 em caso de queda.
export function getActiveHttpBaseURL(): string {
  return SERVERS[currentServerIndex];
}

export function getAllHttpBaseURLs(): string[] {
  return SERVERS;
}