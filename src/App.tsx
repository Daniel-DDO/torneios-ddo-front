import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppProvider } from './context/AppContext';
import { TorneiosPage } from './pages/TorneiosPage';
import { TelaJogadores } from './pages/TelaJogadores';
import { TelaClubes } from './pages/TelaClubes';
import { TelaCompeticoes } from './pages/TelaCompeticoes';
import { TelaMinhaConta } from './pages/TelaMinhaConta';
import { TelaAdmin } from './pages/TelaAdmin';
import { TelaPerfilJogador } from './pages/TelaPerfilJogador';
import { TelaTemporadas } from './pages/TelaTemporadas';
import { TelaTorneios } from './pages/TelaTorneios';
import { TelaTorneiosJogadores } from './pages/TelaTorneiosJogadores';
import { TelaTorneiosFases } from './pages/TelaTorneiosFases';
import { TelaFase } from './pages/TelaFase';
import { TelaPartidas } from './pages/TelaPartidas';
import { TelaRodadas } from './pages/TelaRodadas';
import { TelaPartidaSelecionada } from './pages/TelaPartidaSelecionada';
import { TelaSuporte } from './pages/TelaSuporte';
import { TelaInsignia } from './pages/TelaInsignia';
import { TelaTitulos } from './pages/TelaTitulos';
import { TelaTituloSelecionado } from './pages/TelaTituloSelecionado';
import TelaBracket from './pages/TelaBracket';
import { TelaBracketJogos } from './pages/TelaBracketJogos';
import { TelaMercado } from './pages/TelaMercado';
import { TelaMercadoAdmin } from './pages/TelaMercadoAdmin';
import { TelaClubeSelecionado } from './pages/TelaClubeSelecionado';
import { TelaTransparencia } from './pages/TelaTransparencia';
import { TelaLeilao } from './pages/TelaLeilao';
import { TelaLeilaoClube } from './pages/TelaLeilaoClube';
import { TelaLanceLeilao } from './pages/TelaLanceLeilao';
import { TelaLeilaoParciais } from './pages/TelaLeilaoParciais';
import { TelaLeilaoFinal } from './pages/TelaLeilaoFinal';
import { TelaNoticiaSelecionada } from './pages/TelaNoticiaSelecionada';
import { TelaAnuncios } from './pages/TelaAnuncios';
import { TelaAnuncioSelecionado } from './pages/TelaAnuncioSelecionado';
import { TelaMinhasTransacoes } from './pages/TelaMinhasTransacoes';
import { TelaRankingFinanceiro } from './pages/TelaRankingFinanceiro';
import { TelaComparandoJogador } from './pages/TelaComparandoJogador';
import { TelaCompeticaoSelecionada } from './pages/TelaCompeticaoSelecionada';
import { TelaHallDaFama } from './pages/TelaHallDaFama';
import { TelaTabelaRanking } from './pages/TelaTabelaRanking';
import { TelaPartidasJogador } from './pages/TelaPartidasJogador';
import { TelaConquistasAdm } from './pages/TelaConquistasAdm';
import { TelaPremiosJogadorSelecionado } from './pages/TelaPremiosJogadorSelecionado';
import { TelaEmprestimos } from './pages/TelaEmprestimos';
import { TelaBancoPublico } from './pages/TelaBancoPublico';
import { TelaSituacaoJogador } from './pages/TelaSituacaoJogador';
import { TelaInflacaoClubes } from './pages/TelaInflacaoClubes';
import { TelaDisponibilidade } from './pages/TelaDisponibilidade';
import { TelaAdvertenciasAdmin } from './pages/TelaAdvertenciasAdmin';
import { TelaAdvertenciasJogador } from './pages/TelaAdvertenciasJogador';
import { TelaRankingTitulos } from './pages/TelaRankingTitulos';
import { TelaTransacoesPublicas } from './pages/TelaTransacoesPublicas';
import { TelaAmistosos } from './pages/TelaAmistosos';
import { TelaAmistososAdmin } from './pages/TelaAmistososAdmin';


import './App.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 6,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <Router>
          <Routes>
            <Route path="/" element={<TorneiosPage />} />
            <Route path="/jogadores" element={<TelaJogadores />} />
            <Route path="/jogadores/comparando/:id1/:id2" element={<TelaComparandoJogador />} />
            <Route path="/jogadores/ranking-financeiro" element={<TelaRankingFinanceiro />} />
            <Route path="/clubes" element={<TelaClubes />} />
            <Route path="/competicoes" element={<TelaCompeticoes />} />
            <Route path="/competicao/:competicaoId" element={<TelaCompeticaoSelecionada />} />
            <Route path="/minha-conta" element={<TelaMinhaConta />} />
            <Route path="/minha-conta/financeiro" element={<TelaMinhasTransacoes />} />
            <Route path="/admin" element={<TelaAdmin />} />
            <Route path="/admin/mercado" element={<TelaMercadoAdmin />} />
            <Route path="/anuncios" element={<TelaAnuncios />} />
            <Route path="/anuncios/:anuncioId" element={<TelaAnuncioSelecionado />} />
            <Route path="/jogador/:id" element={<TelaPerfilJogador />} />
            <Route path="/jogador/:id/premios" element={<TelaPremiosJogadorSelecionado />} />
            <Route path="/jogador/:id/partidas" element={<TelaPartidasJogador />} />
            <Route path="/jogador/:id/amistosos" element={<TelaAmistosos />} />
            <Route path="/temporadas" element={<TelaTemporadas />} />
            <Route path="/noticias/:noticiaId" element={<TelaNoticiaSelecionada />} />
            <Route path="/:temporadaId/torneios" element={<TelaTorneios />} />
            <Route path="/:temporadaId/torneios/leilao" element={<TelaLeilao />} />
            <Route path="/:temporadaId/torneios/leilao/:clubeId" element={<TelaLeilaoClube />} />
            <Route path="/:temporadaId/torneios/leilao/lance" element={<TelaLanceLeilao />} />
            <Route path="/:temporadaId/torneios/leilao/parciais" element={<TelaLeilaoParciais />} />
            <Route path="/:temporadaId/torneios/leilao/final" element={<TelaLeilaoFinal />} />
            <Route path="/:temporadaId/torneios/jogadores" element={<TelaTorneiosJogadores />} />
            <Route path="/:temporadaId/:torneioId/fases" element={<TelaTorneiosFases />} />
            <Route path="/:temporadaId/torneio/:torneioId/fase/:faseId" element={<TelaFase />} />
            <Route path="/:temporadaId/torneio/:torneioId/fase/:faseId/bracket" element={<TelaBracket />} />
            <Route path="/:temporadaId/torneio/:torneioId/fase/:faseId/bracket/:etapa/:chaveIndex" element={<TelaBracketJogos />} />
            <Route path="/:temporadaId/torneio/:torneioId/fase/:faseId/bracket/:etapa/:chaveIndex/partida/:partidaId" element={<TelaPartidaSelecionada />} />
            <Route path="/partidas" element={<TelaPartidas />} />
            <Route path="/:temporadaId/torneio/:torneioId/fase/:faseId/rodadas" element={<TelaRodadas />} />
            <Route path="/:temporadaId/torneio/:torneioId/fase/:faseId/rodadas/:partidaId" element={<TelaPartidaSelecionada />} />
            <Route path="/partida/:partidaId" element={<TelaPartidaSelecionada />} />
            <Route path="/suporte" element={<TelaSuporte />} />
            <Route path="/titulos" element={<TelaTitulos />} />
            <Route path="/titulo/:tituloId" element={<TelaTituloSelecionado />} />
            <Route path="/insignias" element={<TelaInsignia />} />
            <Route path="/mercado" element={<TelaMercado />} />
            <Route path="/clube/:clubeId" element={<TelaClubeSelecionado />} />
            <Route path="/transparencia" element={<TelaTransparencia />} />
            <Route path="/hall-da-fama" element={<TelaHallDaFama />} />
            <Route path="/ranking" element={<TelaTabelaRanking />} />
            <Route path="/admin/conquistas" element={<TelaConquistasAdm />} />
            <Route path="/emprestimos" element={<TelaEmprestimos />} />
            <Route path="/banco" element={<TelaBancoPublico />} />
            <Route path="/banco/jogador/:jogadorId" element={<TelaSituacaoJogador />} />
            <Route path="/admin/inflacao" element={<TelaInflacaoClubes />} />
            <Route path="/jogador/:id/disponibilidade" element={<TelaDisponibilidade />} />
            <Route path="/jogador/:id/advertencias" element={<TelaAdvertenciasJogador />} />
            <Route path="/admin/advertencias" element={<TelaAdvertenciasAdmin />} />
            <Route path="/admin/amistosos" element={<TelaAmistososAdmin />} />
            <Route path="/ranking-titulos" element={<TelaRankingTitulos />} />
            <Route path="/transacoes" element={<TelaTransacoesPublicas />} />
          </Routes>
        </Router>
      </AppProvider>
    </QueryClientProvider>
  );
}

export default App;