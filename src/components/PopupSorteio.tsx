import React, { useState, useEffect } from 'react';
import { API } from '../services/api';
import { Dices, CheckCircle2, X, Info, Trophy, Users, AlertCircle, Shuffle, Scissors, RotateCcw, ArrowLeft } from 'lucide-react';
import './PopupSorteio.css';

interface FaseDetalhes {
  id: string;
  nome: string;
  tipoTorneio: string;
  faseInicialMataMata?: string;
  algoritmoMataMata?: string | null;
}

interface Classificado {
  posicao: number;
  idJogadorClube: string;
  nomeJogador: string;
  nomeClube: string;
  fotoUrl?: string;
}

interface PreviaData {
  idFaseAnterior: string;
  nomeFaseAnterior: string;
  quantidadeClassificados: number;
  classificados: Classificado[];
}

type Pote = 'A' | 'B' | null;
type Etapa = 'LISTA' | 'POTES';

interface PopupSorteioProps {
  faseId: string;
  onClose: () => void;
  onSuccess: () => void;
}

const PopupSorteio: React.FC<PopupSorteioProps> = ({ faseId, onClose, onSuccess }) => {
  const [fadeout, setFadeout] = useState(false);
  
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingGeracao, setLoadingGeracao] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [faseDetalhes, setFaseDetalhes] = useState<FaseDetalhes | null>(null);
  const [previa, setPrevia] = useState<PreviaData | null>(null);

  const [etapa, setEtapa] = useState<Etapa>('LISTA');
  const [potes, setPotes] = useState<Record<string, Pote>>({});

  useEffect(() => {
    carregarDadosIniciais();
  }, [faseId]);

  const carregarDadosIniciais = async () => {
    try {
      setLoadingInitial(true);
      setError('');

      const respFase = await API.get(`/fase-torneio/${faseId}`);
      const dadosFase: FaseDetalhes = respFase.data;
      setFaseDetalhes(dadosFase);

      if (dadosFase.tipoTorneio === 'MATA_MATA') {
        try {
            const respPrevia = await API.get(`/fase-torneio/${faseId}/previa-classificados`);
            setPrevia(respPrevia.data);
        } catch (err) {
            console.warn("Não foi possível carregar a prévia, seguindo sem ela.");
        }
      }

    } catch (err: any) {
      console.error(err);
      setError("Erro ao carregar dados da fase. Verifique sua conexão.");
    } finally {
      setLoadingInitial(false);
    }
  };

  const handleClose = () => {
    setFadeout(true);
    setTimeout(() => onClose(), 300);
  };

  const getLimitByPhase = (phase?: string) => {
    switch (phase) {
        case 'FINAL': return 2;
        case 'SEMIFINAL': return 4;
        case 'QUARTAS': return 8;
        case 'OITAVAS': return 16;
        case 'DEZESSEIS_AVOS': return 32;
        case 'TRINTA_E_DOIS_AVOS': return 64;
        case 'SESSENTA_E_QUATRO_AVOS': return 128;
        default: return 999;
    }
  };

  const isMataMata = faseDetalhes?.tipoTorneio === 'MATA_MATA';
  const isPotesManuais = isMataMata && faseDetalhes?.algoritmoMataMata === 'POTES_MANUAIS';
  const displayLimit = isMataMata ? getLimitByPhase(faseDetalhes?.faseInicialMataMata) : 999;

  const classificadosVisiveis: Classificado[] = previa
    ? previa.classificados.slice(0, displayLimit)
    : [];

  // ---------- Lógica de potes ----------

  const dividirAoMeio = (lista: Classificado[]): Record<string, Pote> => {
    const metade = Math.floor(lista.length / 2);
    const resultado: Record<string, Pote> = {};
    lista.forEach((c, idx) => {
      resultado[c.idJogadorClube] = idx < metade ? 'A' : 'B';
    });
    return resultado;
  };

  const sortearPotes = (lista: Classificado[]): Record<string, Pote> => {
    const embaralhados = [...lista];
    for (let i = embaralhados.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [embaralhados[i], embaralhados[j]] = [embaralhados[j], embaralhados[i]];
    }
    const metade = Math.floor(embaralhados.length / 2);
    const resultado: Record<string, Pote> = {};
    embaralhados.forEach((c, idx) => {
      resultado[c.idJogadorClube] = idx < metade ? 'A' : 'B';
    });
    return resultado;
  };

  const limparPotes = (lista: Classificado[]): Record<string, Pote> => {
    const resultado: Record<string, Pote> = {};
    lista.forEach((c) => {
      resultado[c.idJogadorClube] = null;
    });
    return resultado;
  };

  const handleAbrirDefinicaoPotes = () => {
    setError('');
    setPotes(dividirAoMeio(classificadosVisiveis));
    setEtapa('POTES');
  };

  const handleVoltarParaLista = () => {
    setError('');
    setEtapa('LISTA');
  };

  const handleAtribuirPote = (id: string, pote: Pote) => {
    setPotes((prev) => ({
      ...prev,
      [id]: prev[id] === pote ? null : pote,
    }));
  };

  const listaPoteA = classificadosVisiveis.filter((c) => potes[c.idJogadorClube] === 'A');
  const listaPoteB = classificadosVisiveis.filter((c) => potes[c.idJogadorClube] === 'B');
  const listaSemPote = classificadosVisiveis.filter((c) => !potes[c.idJogadorClube]);

  const potesValidos =
    classificadosVisiveis.length > 0 &&
    listaSemPote.length === 0 &&
    listaPoteA.length === listaPoteB.length &&
    listaPoteA.length > 0;

  const mensagemValidacaoPotes = (): string | null => {
    if (potesValidos) return null;
    if (listaSemPote.length > 0) {
      return `Ainda há ${listaSemPote.length} participante(s) sem pote.`;
    }
    if (listaPoteA.length !== listaPoteB.length) {
      return `Potes desbalanceados: Pote A tem ${listaPoteA.length} e Pote B tem ${listaPoteB.length}. Eles devem ter o mesmo tamanho.`;
    }
    return 'Defina os potes para continuar.';
  };

  // ---------- Geração ----------

  const handleConfirmPotesManuais = async () => {
    if (!potesValidos) return;

    setError('');
    setLoadingGeracao(true);

    try {
      await API.post(`/fase-torneio/${faseId}/definir-potes-e-gerar`, {
        poteA: listaPoteA.map((c) => c.idJogadorClube),
        poteB: listaPoteB.map((c) => c.idJogadorClube),
      });

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        handleClose();
      }, 2000);

    } catch (err: any) {
      const msg = err.response?.data?.error || err.response?.data || "Erro ao gerar fase.";
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setLoadingGeracao(false);
    }
  };

  const handleConfirmSorteio = async () => {
    setError('');
    setLoadingGeracao(true);

    try {
      let url = `/api/fases/${faseId}/gerar`;
      let bodyData: any = {};

      if (isMataMata) {
        url = `/fase-torneio/${faseId}/gerar-mata-mata`;
        
        if (previa && previa.classificados?.length > 0) {
           const idsOrdenados = previa.classificados.map(c => c.idJogadorClube);
           bodyData = { idJogadoresOrdenados: idsOrdenados };
        }
      }

      await API.post(url, bodyData);
      
      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        handleClose();
      }, 2000);

    } catch (err: any) {
      const msg = err.response?.data?.error || err.response?.data || "Erro ao gerar fase.";
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setLoadingGeracao(false);
    }
  };

  // ---------- Render helpers ----------

  const renderAvatar = (item: Classificado) =>
    item.fotoUrl ? (
      <img
        src={item.fotoUrl}
        alt=""
        className="classificado-img"
        onError={(e) => (e.currentTarget.style.display = 'none')}
      />
    ) : (
      <div className="classificado-placeholder"><Users size={14} /></div>
    );

  const renderItemPote = (item: Classificado) => {
    const poteAtual = potes[item.idJogadorClube];
    return (
      <li key={item.idJogadorClube} className="classificado-item pote-item">
        <span className="posicao-badge">{item.posicao}º</span>
        {renderAvatar(item)}
        <div className="classificado-info pote-item-info">
          <span className="c-nome">{item.nomeJogador}</span>
          <span className="c-clube">{item.nomeClube}</span>
        </div>
        <div className="pote-item-actions">
          <button
            type="button"
            className={`pote-btn ${poteAtual === 'A' ? 'ativo-a' : ''}`}
            onClick={() => handleAtribuirPote(item.idJogadorClube, 'A')}
            disabled={loadingGeracao}
            title="Mover para o Pote A"
          >
            A
          </button>
          <button
            type="button"
            className={`pote-btn ${poteAtual === 'B' ? 'ativo-b' : ''}`}
            onClick={() => handleAtribuirPote(item.idJogadorClube, 'B')}
            disabled={loadingGeracao}
            title="Mover para o Pote B"
          >
            B
          </button>
        </div>
      </li>
    );
  };

  const getSubtitle = () => {
    if (success) return 'Estrutura gerada com sucesso.';
    if (loadingInitial) return 'Obtendo informações...';
    if (isPotesManuais && etapa === 'POTES') return 'Separe os participantes entre o Pote A e o Pote B';
    if (isMataMata && previa) return `Classificados vindos de: ${previa.nomeFaseAnterior}`;
    return 'Gere os confrontos desta fase';
  };

  const mostrarListaSimples = !loadingInitial && !success && isMataMata && previa && !(isPotesManuais && etapa === 'POTES');
  const mostrarEditorPotes = !loadingInitial && !success && isPotesManuais && etapa === 'POTES' && previa;
  const msgValidacao = mensagemValidacaoPotes();

  return (
    <div className={`popup-overlay ${fadeout ? 'fade-out' : ''}`}>
      <div className={`popup-content ${isMataMata ? 'sorteio-popup-large' : 'sorteio-popup-width'}`}>
        
        <button className="popup-close-btn" onClick={handleClose}>
          <X size={20} />
        </button>

        <div className="popup-header-fixed">
            <div className={`icon-badge-wrapper ${success ? 'success-badge-bg' : 'season-badge'}`}>
               {success ? <CheckCircle2 size={32} /> : (isMataMata ? <Trophy size={32} /> : <Dices size={32} />)}
            </div>
            
            <h2 className="popup-title">
                {success ? 'Sucesso!' : (faseDetalhes ? faseDetalhes.nome : 'Carregando...')}
            </h2>
            
            <p className="popup-subtitle">
                {getSubtitle()}
            </p>
        </div>

        <div className="popup-body-scroll custom-scrollbar">
            
            {loadingInitial && (
                <div className="sorteio-status-container">
                    <div className="popup-spinner-blue"></div>
                    <span>Analisando estrutura...</span>
                </div>
            )}

            {error && !loadingInitial && (
                <div className="temporada-error-msg">
                    <AlertCircle size={16} style={{display:'inline', marginBottom:-3, marginRight:5}} />
                    {error}
                </div>
            )}

            {mostrarListaSimples && previa && (
                <div className="classificados-wrapper">
                    <div className="info-box mb-3">
                        <div className="info-icon"><Info size={20} /></div>
                        {isPotesManuais ? (
                            <p>Esta fase usa <strong>Potes Manuais</strong>. Clique em "Definir Potes" para separar os participantes entre o Pote A e o Pote B antes de gerar o mata-mata.</p>
                        ) : (
                            <p>O chaveamento (1º x {displayLimit}º, 2º x {displayLimit-1}º...) será baseado na ordem abaixo:</p>
                        )}
                    </div>

                    <ul className="classificados-list">
                        {classificadosVisiveis.map((item) => (
                            <li key={item.idJogadorClube} className="classificado-item">
                                <span className="posicao-badge">{item.posicao}º</span>
                                
                                {renderAvatar(item)}
                                
                                <div className="classificado-info">
                                    <span className="c-nome">{item.nomeJogador}</span>
                                    <span className="c-clube">{item.nomeClube}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {mostrarEditorPotes && (
                <div className="classificados-wrapper">
                    <div className="info-box mb-3">
                        <div className="info-icon"><Info size={20} /></div>
                        <p>Use os botões <strong>A</strong> e <strong>B</strong> em cada participante para escolher o pote. Os potes precisam ter o mesmo tamanho. Os confrontos serão sorteados entre um time do Pote A e um do Pote B.</p>
                    </div>

                    <div className="potes-toolbar">
                        <button
                            type="button"
                            className="potes-tool-btn"
                            onClick={() => setPotes(dividirAoMeio(classificadosVisiveis))}
                            disabled={loadingGeracao}
                            title="Metade melhor ranqueada no Pote A, outra metade no Pote B"
                        >
                            <Scissors size={14} /> Dividir ao meio
                        </button>
                        <button
                            type="button"
                            className="potes-tool-btn"
                            onClick={() => setPotes(sortearPotes(classificadosVisiveis))}
                            disabled={loadingGeracao}
                            title="Distribui aleatoriamente metade em cada pote"
                        >
                            <Shuffle size={14} /> Aleatório
                        </button>
                        <button
                            type="button"
                            className="potes-tool-btn"
                            onClick={() => setPotes(limparPotes(classificadosVisiveis))}
                            disabled={loadingGeracao}
                            title="Remove todos os participantes dos potes"
                        >
                            <RotateCcw size={14} /> Limpar
                        </button>
                    </div>

                    <div className="potes-counter">
                        <span className="potes-counter-a">Pote A: {listaPoteA.length}</span>
                        <span className="potes-counter-b">Pote B: {listaPoteB.length}</span>
                        {listaSemPote.length > 0 && (
                            <span className="potes-counter-none">Sem pote: {listaSemPote.length}</span>
                        )}
                    </div>

                    {listaSemPote.length > 0 && (
                        <div className="pote-section">
                            <h4 className="pote-section-title pote-title-none">Sem pote</h4>
                            <ul className="classificados-list">
                                {listaSemPote.map(renderItemPote)}
                            </ul>
                        </div>
                    )}

                    <div className="pote-section">
                        <h4 className="pote-section-title pote-title-a">Pote A ({listaPoteA.length})</h4>
                        {listaPoteA.length === 0 ? (
                            <p className="pote-empty">Nenhum participante neste pote.</p>
                        ) : (
                            <ul className="classificados-list">
                                {listaPoteA.map(renderItemPote)}
                            </ul>
                        )}
                    </div>

                    <div className="pote-section">
                        <h4 className="pote-section-title pote-title-b">Pote B ({listaPoteB.length})</h4>
                        {listaPoteB.length === 0 ? (
                            <p className="pote-empty">Nenhum participante neste pote.</p>
                        ) : (
                            <ul className="classificados-list">
                                {listaPoteB.map(renderItemPote)}
                            </ul>
                        )}
                    </div>

                    {msgValidacao && (
                        <div className="potes-validacao">
                            <AlertCircle size={14} style={{display:'inline', marginBottom:-2, marginRight:5}} />
                            {msgValidacao}
                        </div>
                    )}
                </div>
            )}

            {!loadingInitial && !success && (!isMataMata || !previa) && !error && (
                <div className="info-box">
                    <div className="info-icon"><Info size={20} /></div>
                    <p>Esta ação irá sortear os jogos e configurar as rodadas automaticamente. Dados anteriores não salvos podem ser perdidos.</p>
                </div>
            )}

            {loadingGeracao && (
                <div className="sorteio-status-container overlay-loading">
                    <div className="popup-spinner-blue"></div>
                    <span>Processando algoritmos...</span>
                </div>
            )}

        </div>

        <div className="popup-footer-fixed">
            {/* Fluxo padrão (todos os algoritmos, exceto Potes Manuais) */}
            {!success && !loadingInitial && !loadingGeracao && !isPotesManuais && (
                <button 
                    type="button" 
                    onClick={handleConfirmSorteio} 
                    className="submit-season-btn"
                >
                    {isMataMata ? 'Gerar Mata-Mata' : 'Gerar Jogos'}
                </button>
            )}

            {/* Potes Manuais: etapa 1 - lista */}
            {!success && !loadingInitial && !loadingGeracao && isPotesManuais && etapa === 'LISTA' && (
                <button
                    type="button"
                    onClick={handleAbrirDefinicaoPotes}
                    className="submit-season-btn"
                    disabled={!previa || classificadosVisiveis.length === 0}
                >
                    Definir Potes
                </button>
            )}

            {/* Potes Manuais: etapa 2 - editor */}
            {!success && !loadingInitial && !loadingGeracao && isPotesManuais && etapa === 'POTES' && (
                <div className="footer-potes-actions">
                    <button
                        type="button"
                        onClick={handleVoltarParaLista}
                        className="submit-season-btn btn-voltar-potes"
                    >
                        <ArrowLeft size={16} style={{ marginRight: 6 }} /> Voltar
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirmPotesManuais}
                        className="submit-season-btn"
                        disabled={!potesValidos}
                    >
                        Confirmar Potes e Gerar
                    </button>
                </div>
            )}
            
            {success && (
                <button type="button" className="submit-season-btn success-btn" onClick={handleClose}>
                    Concluído
                </button>
            )}

            {loadingInitial && (
                 <button className="submit-season-btn" disabled style={{opacity: 0.6}}>Aguarde...</button>
            )}
        </div>

      </div>
    </div>
  );
};

export default PopupSorteio;