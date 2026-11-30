import { useQuery } from '@tanstack/react-query';
import { Users, Trophy, Shield, CalendarClock, Target } from 'lucide-react';
import { API } from '../services/api';
import { useAppContext } from '../context/AppContext';

interface ResultadoContra {
  jogos: number; vitorias: number; empates: number; derrotas: number;
  golsPro: number; golsContra: number; aproveitamento: number;
}
interface AdversarioComum {
  adversarioId: string; nome: string; imagem: string | null;
  jogador1: ResultadoContra; jogador2: ResultadoContra; jogosTotais: number;
}
interface DesempenhoFase {
  jogos: number; vitorias: number; empates: number; derrotas: number;
  golsPro: number; golsContra: number; aproveitamento: number;
}
interface DesempenhoMataMata {
  jogouMataMata: boolean; mataMata: DesempenhoFase; demaisFases: DesempenhoFase;
  decisoesPenaltis: number; vitoriasPenaltis: number;
}
interface ClubeDesempenho {
  clubeId: string; nome: string; imagem: string | null; jogos: number;
  vitorias: number; empates: number; derrotas: number; aproveitamento: number;
}
interface ClubesJogador {
  totalClubesDistintos: number; minimoJogosRendimento: number;
  maisUsados: ClubeDesempenho[]; melhoresRendimentos: ClubeDesempenho[];
}
interface ClubeEmComum {
  clubeId: string; nome: string; imagem: string | null;
  jogador1: ClubeDesempenho; jogador2: ClubeDesempenho;
}
interface JanelaComum { diaSemana: number; inicio: string; fim: string; minutos: number; }
interface ExtrasResponse {
  totalAdversariosComuns: number;
  adversariosComuns: AdversarioComum[];
  mataMataJogador1: DesempenhoMataMata;
  mataMataJogador2: DesempenhoMataMata;
  clubes: { jogador1: ClubesJogador; jogador2: ClubesJogador; emComum: ClubeEmComum[] };
  disponibilidade: {
    jogador1Informou: boolean; jogador2Informou: boolean;
    totalMinutos: number; janelas: JanelaComum[];
  };
}

const COR_J1 = 'var(--primary)';
const COR_J2 = '#ef4444';
const DIAS = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

const fetchExtras = async (id1: string, id2: string): Promise<ExtrasResponse | null> => {
  try {
    const response = await API.get('/jogador/comparar/extras', { params: { id1, id2 } });
    return response.data;
  } catch {
    return null;
  }
};

const tituloStyle: React.CSSProperties = {
  borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '24px',
  display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-dark)', fontSize: '1.1rem',
};
const vazioStyle: React.CSSProperties = {
  textAlign: 'center', padding: '20px 0', color: 'var(--text-gray)', fontSize: '0.95rem',
};
const blocoStyle: React.CSSProperties = {
  background: 'var(--bg-body)', borderRadius: '12px', padding: '14px 16px',
  border: '1px solid var(--border-color)',
};

function formatarDuracao(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}

function Cartao({ titulo, icone, children }: { titulo: string; icone: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="tp-card" style={{ padding: '24px' }}>
      <h3 style={tituloStyle}>{icone}{titulo}</h3>
      {children}
    </div>
  );
}

function Registro({ r, cor, destaque }: { r: ResultadoContra; cor: string; destaque: boolean }) {
  return (
    <div style={{ textAlign: 'center', opacity: destaque ? 1 : 0.75 }}>
      <div style={{ fontWeight: 800, color: destaque ? cor : 'var(--text-dark)', fontSize: '0.95rem' }}>
        {r.vitorias}V {r.empates}E {r.derrotas}D
      </div>
      <div style={{ fontSize: '0.7rem', color: 'var(--text-gray)' }}>
        {r.aproveitamento.toFixed(1)}% · {r.golsPro}x{r.golsContra}
      </div>
    </div>
  );
}

function AdversariosComuns({ data, nome1, nome2 }: { data: ExtrasResponse; nome1: string; nome2: string }) {
  const { getAvatarUrl } = useAppContext();
  return (
    <Cartao titulo="Adversários em comum" icone={<Users size={20} color="#8b5cf6" />}>
      {data.adversariosComuns.length === 0 ? (
        <div style={vazioStyle}>Estes jogadores ainda não enfrentaram nenhum adversário em comum.</div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '10px', padding: '0 12px 8px',
            fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-gray)' }}>
            <span>Adversário</span>
            <span style={{ textAlign: 'center', color: COR_J1 }}>{nome1}</span>
            <span style={{ textAlign: 'center', color: COR_J2 }}>{nome2}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {data.adversariosComuns.map((a) => {
              const avatar = getAvatarUrl(a.imagem);
              const melhor1 = a.jogador1.aproveitamento > a.jogador2.aproveitamento;
              const melhor2 = a.jogador2.aproveitamento > a.jogador1.aproveitamento;
              return (
                <div key={a.adversarioId} style={{ ...blocoStyle, display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '10px', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    {avatar ? (
                      <img src={avatar} alt="" style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
                    ) : (
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flexShrink: 0 }}>
                        {a.nome.charAt(0)}
                      </div>
                    )}
                    <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-dark)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {a.nome}
                    </span>
                  </div>
                  <Registro r={a.jogador1} cor={COR_J1} destaque={melhor1} />
                  <Registro r={a.jogador2} cor={COR_J2} destaque={melhor2} />
                </div>
              );
            })}
          </div>
          {data.totalAdversariosComuns > data.adversariosComuns.length && (
            <div style={{ ...vazioStyle, paddingBottom: 0, fontSize: '0.8rem' }}>
              Mostrando {data.adversariosComuns.length} de {data.totalAdversariosComuns} adversários em comum (os mais enfrentados).
            </div>
          )}
        </>
      )}
    </Cartao>
  );
}

function CartaoMataMata({ nome, cor, d }: { nome: string; cor: string; d: DesempenhoMataMata }) {
  const diff = d.mataMata.aproveitamento - d.demaisFases.aproveitamento;
  const temOutras = d.demaisFases.jogos > 0;
  return (
    <div style={blocoStyle}>
      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: cor, marginBottom: '10px' }}>{nome}</div>
      {!d.jogouMataMata ? (
        <div style={{ fontSize: '0.9rem', color: 'var(--text-gray)' }}>Ainda não disputou partidas de mata-mata.</div>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-dark)' }}>
              {d.mataMata.aproveitamento.toFixed(1)}%
            </span>
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>
              <span style={{ color: '#10b981' }}>{d.mataMata.vitorias}V</span>{' '}
              <span style={{ color: 'var(--text-gray)' }}>{d.mataMata.empates}E</span>{' '}
              <span style={{ color: '#ef4444' }}>{d.mataMata.derrotas}D</span>
            </span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-gray)', marginTop: '4px' }}>
            {d.mataMata.jogos} {d.mataMata.jogos === 1 ? 'jogo' : 'jogos'} · gols {d.mataMata.golsPro} x {d.mataMata.golsContra}
          </div>
          {temOutras && (
            <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed var(--border-color)', fontSize: '0.8rem', color: 'var(--text-dark)' }}>
              Nas demais fases: <strong>{d.demaisFases.aproveitamento.toFixed(1)}%</strong>{' '}
              <span style={{ color: diff >= 0 ? '#10b981' : '#ef4444', fontWeight: 700 }}>
                ({diff > 0 ? '+' : ''}{diff.toFixed(1)} pp no mata-mata)
              </span>
            </div>
          )}
          <div style={{ marginTop: '8px', fontSize: '0.8rem', color: 'var(--text-gray)' }}>
            {d.decisoesPenaltis === 0
              ? 'Nenhuma decisão por pênaltis.'
              : `Pênaltis: venceu ${d.vitoriasPenaltis} de ${d.decisoesPenaltis} decisões.`}
          </div>
        </>
      )}
    </div>
  );
}

function MataMata({ data, nome1, nome2 }: { data: ExtrasResponse; nome1: string; nome2: string }) {
  return (
    <Cartao titulo="Desempenho em mata-mata" icone={<Trophy size={20} color="#f59e0b" />}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
        <CartaoMataMata nome={nome1} cor={COR_J1} d={data.mataMataJogador1} />
        <CartaoMataMata nome={nome2} cor={COR_J2} d={data.mataMataJogador2} />
      </div>
      <div style={{ ...vazioStyle, paddingBottom: 0, fontSize: '0.75rem' }}>
        V/E/D consideram o placar do tempo normal. Decisões por pênaltis são contadas à parte.
      </div>
    </Cartao>
  );
}

function ClubeLinha({ c, mostrar }: { c: ClubeDesempenho; mostrar: 'jogos' | 'aproveitamento' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: '1px dashed var(--border-color)' }}>
      {c.imagem ? (
        <img src={c.imagem} alt={c.nome} style={{ width: 26, height: 26, objectFit: 'contain', flexShrink: 0 }} />
      ) : (
        <Shield size={22} style={{ color: 'var(--text-gray)', flexShrink: 0 }} />
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-dark)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.nome}</div>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-gray)' }}>
          {c.jogos} {c.jogos === 1 ? 'jogo' : 'jogos'} · {c.vitorias}V {c.empates}E {c.derrotas}D
        </div>
      </div>
      <span style={{ fontWeight: 800, color: 'var(--text-dark)' }}>
        {mostrar === 'jogos' ? c.jogos : `${c.aproveitamento.toFixed(1)}%`}
      </span>
    </div>
  );
}

function ColunaClubes({ nome, cor, c }: { nome: string; cor: string; c: ClubesJogador }) {
  return (
    <div style={blocoStyle}>
      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: cor, marginBottom: '10px' }}>{nome}</div>
      {c.totalClubesDistintos === 0 ? (
        <div style={{ fontSize: '0.9rem', color: 'var(--text-gray)' }}>Ainda sem partidas registradas.</div>
      ) : (
        <>
          <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-gray)' }}>Mais usados</div>
          {c.maisUsados.map((x) => <ClubeLinha key={x.clubeId} c={x} mostrar="jogos" />)}

          {c.totalClubesDistintos > 1 && (
            <>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-gray)', marginTop: '14px' }}>Melhor rendimento</div>
              {c.melhoresRendimentos.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-gray)', padding: '8px 0' }}>
                  Nenhum clube com {c.minimoJogosRendimento}+ jogos ainda.
                </div>
              ) : (
                c.melhoresRendimentos.map((x) => <ClubeLinha key={x.clubeId} c={x} mostrar="aproveitamento" />)
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

function Clubes({ data, nome1, nome2 }: { data: ExtrasResponse; nome1: string; nome2: string }) {
  const { clubes } = data;
  return (
    <Cartao titulo="Clubes lado a lado" icone={<Shield size={20} color="#3b82f6" />}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <ColunaClubes nome={nome1} cor={COR_J1} c={clubes.jogador1} />
        <ColunaClubes nome={nome2} cor={COR_J2} c={clubes.jogador2} />
      </div>

      <div style={{ marginTop: '22px' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-gray)', marginBottom: '10px' }}>
          Clubes em comum
        </div>
        {clubes.emComum.length === 0 ? (
          <div style={{ ...vazioStyle, padding: '8px 0' }}>Nenhum clube em comum até agora.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {clubes.emComum.map((c) => (
              <div key={c.clubeId} style={{ ...blocoStyle, display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '10px', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  {c.imagem && <img src={c.imagem} alt="" style={{ width: 26, height: 26, objectFit: 'contain' }} />}
                  <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-dark)' }}>{c.nome}</span>
                </div>
                {[{ x: c.jogador1, cor: COR_J1, melhor: c.jogador1.aproveitamento > c.jogador2.aproveitamento },
                  { x: c.jogador2, cor: COR_J2, melhor: c.jogador2.aproveitamento > c.jogador1.aproveitamento }].map(({ x, cor, melhor }, i) => (
                  <div key={i} style={{ textAlign: 'center', opacity: melhor ? 1 : 0.75 }}>
                    <div style={{ fontWeight: 800, color: melhor ? cor : 'var(--text-dark)' }}>{x.aproveitamento.toFixed(1)}%</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-gray)' }}>{x.jogos} {x.jogos === 1 ? 'jogo' : 'jogos'} · {x.vitorias}V {x.empates}E {x.derrotas}D</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </Cartao>
  );
}

function HorarioEmComum({ data, nome1, nome2 }: { data: ExtrasResponse; nome1: string; nome2: string }) {
  const d = data.disponibilidade;

  let conteudo: React.ReactNode;
  if (!d.jogador1Informou && !d.jogador2Informou) {
    conteudo = <div style={vazioStyle}>Nenhum dos dois informou disponibilidade ainda.</div>;
  } else if (!d.jogador1Informou || !d.jogador2Informou) {
    conteudo = (
      <div style={vazioStyle}>
        {d.jogador1Informou ? nome2 : nome1} ainda não informou os horários disponíveis.
      </div>
    );
  } else if (d.janelas.length === 0) {
    conteudo = <div style={vazioStyle}>Não há janelas de pelo menos 30 minutos em que os dois estejam livres.</div>;
  } else {
    const porDia = new Map<number, JanelaComum[]>();
    d.janelas.forEach((j) => porDia.set(j.diaSemana, [...(porDia.get(j.diaSemana) || []), j]));

    conteudo = (
      <>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-gray)', marginBottom: '14px' }}>
          Total de <strong style={{ color: 'var(--text-dark)' }}>{formatarDuracao(d.totalMinutos)}</strong> por semana com os dois livres.
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {Array.from(porDia.entries()).sort((a, b) => a[0] - b[0]).map(([dia, janelas]) => (
            <div key={dia} style={{ ...blocoStyle, display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <span style={{ width: '80px', fontWeight: 800, fontSize: '0.85rem', color: 'var(--text-dark)' }}>{DIAS[dia]}</span>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {janelas.map((j, i) => (
                  <span key={i} style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981', fontWeight: 700, fontSize: '0.8rem', padding: '4px 12px', borderRadius: '20px' }}>
                    {j.inicio} – {j.fim} <span style={{ opacity: 0.7 }}>({formatarDuracao(j.minutos)})</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <Cartao titulo="Horários em comum" icone={<CalendarClock size={20} color="#10b981" />}>
      {conteudo}
    </Cartao>
  );
}

export function ComparacaoExtras({ id1, id2, nome1, nome2 }: { id1: string; id2: string; nome1: string; nome2: string }) {
  const { data, isLoading } = useQuery<ExtrasResponse | null>({
    queryKey: ['comparacaoExtras', id1, id2],
    queryFn: () => fetchExtras(id1, id2),
    enabled: !!id1 && !!id2,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });

  if (isLoading) {
    return (
      <div className="tp-card" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-gray)' }}>
        <Target size={20} style={{ verticalAlign: 'middle', marginRight: 8 }} />
        Carregando análises extras...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="tp-card" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-gray)' }}>
        Não foi possível carregar as análises extras agora.
      </div>
    );
  }

  return (
    <>
      <AdversariosComuns data={data} nome1={nome1} nome2={nome2} />
      <MataMata data={data} nome1={nome1} nome2={nome2} />
      <Clubes data={data} nome1={nome1} nome2={nome2} />
      <HorarioEmComum data={data} nome1={nome1} nome2={nome2} />
    </>
  );
}