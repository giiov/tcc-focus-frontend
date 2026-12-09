import AdaMascote from "../componentes/AdaMascote";
import { useAuth } from "../contexto/AuthContext";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Check,
  Paperclip,
  Pencil,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { chamarApi } from "../lib/api";

// perguntas prontas para quem abre a página
const SUGESTOES = [
  "O que é o padrão FOCUS?",
  "Qual a diferença entre BilledCost e EffectiveCost?",
  "Como mapear as colunas de um provedor novo para o FOCUS?",
];

// perguntas prontas para uma conversa criada a partir de um arquivo do histórico
const SUGESTOES_ARQUIVO = [
  "Faça um resumo do meu arquivo.",
  "Quais serviços são os mais caros?",
  "Há créditos ou descontos neste arquivo?",
];

// Usa sempre a voz feminina pt-BR preferida do projeto quando o navegador a
// disponibilizar. A lista de vozes depende do sistema operacional e do navegador.
function escolherVozAda() {
  const vozes = window.speechSynthesis.getVoices();
  const vozesPtBr = vozes.filter((voz) => voz.lang?.toLowerCase() === "pt-br");
  const preferidas = ["francisca", "maria", "thalita", "luciana", "camila", "fernanda"];

  for (const nome of preferidas) {
    const voz = vozesPtBr.find((item) => item.name.toLowerCase().includes(nome));
    if (voz) return voz;
  }

  // Se o sistema não tiver uma das vozes conhecidas acima, usa uma voz brasileira.
  return vozesPtBr[0] || vozes.find((voz) => voz.lang?.toLowerCase().startsWith("pt")) || null;
}

function Assistente() {
  const [modoConversacao, setModoConversacao] = useState(false);
  const [estadoVoz, setEstadoVoz] = useState("parado");

  const reconhecimentoRef = useRef(null);
  const audioAdaRef = useRef(null);
  // O reconhecimento de voz conserva callbacks antigos entre uma fala e outra.
  // Esta ref mantém o ID atual acessível mesmo para esses callbacks.
  const conversaIdRef = useRef(null);
  const modoConversacaoRef = useRef(false);
  const processandoVozRef = useRef(false);
  const temporizadorVozRef = useRef(null);


  // mensagens exibidas na conversa atual
  const [mensagens, setMensagens] = useState([]);
  // Mantém as mensagens atuais acessíveis aos callbacks antigos do microfone.
  const mensagensRef = useRef([]);

  function atualizarMensagens(novasMensagens) {
    mensagensRef.current = novasMensagens;
    setMensagens(novasMensagens);
  }

  // id da conversa selecionada
  const [conversaId, setConversaId] = useState(null);

  // lista de conversas do usuário
  const [conversas, setConversas] = useState([]);

  // texto digitado pelo usuário
  const [texto, setTexto] = useState("");

  const { usuario } = useAuth();

  // vindo do Histórico, a navegação traz o id da conversa recém-criada
  const location = useLocation();
  const navigate = useNavigate();
  const conversaInicial = location.state?.conversaId;

  // estados de carregamento
  const [carregando, setCarregando] = useState(false);
  const [carregandoConversas, setCarregandoConversas] = useState(true);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);

  // controle das operações de criar, renomear e excluir
  const [criando, setCriando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [tituloEdicao, setTituloEdicao] = useState("");
  const [operacaoId, setOperacaoId] = useState(null);

  // mensagens de erro
  const [erro, setErro] = useState("");
  const [erroLista, setErroLista] = useState("");

  // referências às áreas da interface
  const conversaRef = useRef(null);
  const tituloRef = useRef(null);

  // identifica a última solicitação de histórico
  const historicoRequisicaoRef = useRef(0);

  // busca as conversas salvas no banco
  const carregarConversas = useCallback(async () => {
    setCarregandoConversas(true);
    setErroLista("");

    try {
      const dados = await chamarApi("/conversas");
      setConversas(dados);
    } catch (error) {
      console.error("Erro ao listar conversas:", error);
      setErroLista(error.message || "Não foi possível carregar as conversas.");
    } finally {
      setCarregandoConversas(false);
    }
  }, []);

  useEffect(() => () => {
    modoConversacaoRef.current = false;
    window.clearTimeout(temporizadorVozRef.current);
    reconhecimentoRef.current?.stop();
    // Para a fala do navegador quando a pessoa sai da tela.
    audioAdaRef.current?.onend?.();
    window.speechSynthesis?.cancel();
    audioAdaRef.current = null;
  }, []);

  // carrega a lista quando a página é aberta
  useEffect(() => {
    const temporizador = window.setTimeout(carregarConversas, 0);
    return () => window.clearTimeout(temporizador);
  }, [carregarConversas]);

  // abre a conversa criada pelo Histórico e limpa o state, para um F5 não reabri-la
  useEffect(() => {
    if (!conversaInicial) return;

    selecionarConversa({ id: conversaInicial });
    navigate(location.pathname, { replace: true, state: null });
    // roda só quando chega um id novo; selecionarConversa não precisa estar na lista
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversaInicial]);

  // rola até a última mensagem
  useEffect(() => {
    const area = conversaRef.current;

    if (area) {
      area.scrollTop = area.scrollHeight;
    }
  }, [mensagens, carregando]);

  // coloca o cursor no campo de renomeação
  useEffect(() => {
    if (editandoId) {
      tituloRef.current?.focus();
      tituloRef.current?.select();
    }
  }, [editandoId]);

  // cria uma conversa no banco
  async function criarConversa() {
    if (criando || carregando) return;

    setCriando(true);
    setErro("");
    setErroLista("");

    try {
      const criada = await chamarApi("/conversas", {
        method: "POST",
      });

      // coloca a nova conversa no início da lista
      setConversas((anteriores) => [criada, ...anteriores]);

      // cancela qualquer carregamento de histórico anterior
      historicoRequisicaoRef.current += 1;
      setCarregandoHistorico(false);

      // seleciona a conversa recém-criada
      conversaIdRef.current = criada.id;
      setConversaId(criada.id);
      atualizarMensagens([]);
      setTexto("");
      setEditandoId(null);
    } catch (error) {
      console.error("Erro ao criar conversa:", error);
      setErroLista(error.message || "Não foi possível criar uma conversa.");
    } finally {
      setCriando(false);
    }
  }

  // seleciona uma conversa e recupera seu histórico
  async function selecionarConversa(conversa) {
    if (carregando) return;

    // identifica esta requisição
    const requisicao = ++historicoRequisicaoRef.current;

    conversaIdRef.current = conversa.id;
    setConversaId(conversa.id);
    atualizarMensagens([]);
    setTexto("");
    setErro("");
    setEditandoId(null);
    setCarregandoHistorico(true);

    try {
      const resposta = await chamarApi(
        `/conversas/${conversa.id}/mensagens`
      );

      // ignora respostas de conversas que não estão mais selecionadas
      if (requisicao !== historicoRequisicaoRef.current) return;

      const historico = Array.isArray(resposta)
        ? resposta
        : resposta.mensagens;

      if (!Array.isArray(historico)) {
        throw new Error("Formato de histórico inválido.");
      }

      // organiza as mensagens para exibição
      atualizarMensagens(
        historico.map((mensagem) => ({
          role: mensagem.role,
          content: mensagem.content,
        }))
      );
    } catch (error) {
      if (requisicao !== historicoRequisicaoRef.current) return;

      console.error("Erro ao carregar histórico:", error);
      setErro(error.message || "Não foi possível carregar o histórico.");
    } finally {
      if (requisicao === historicoRequisicaoRef.current) {
        setCarregandoHistorico(false);
      }
    }
  }

  // inicia a edição do título
  function iniciarEdicao(conversa) {
    setEditandoId(conversa.id);
    setTituloEdicao(conversa.titulo);
    setErroLista("");
  }

  // salva o novo título no banco
  async function salvarTitulo(id) {
    const titulo = tituloEdicao.trim();

    if (!titulo || titulo.length > 100 || operacaoId) return;

    setOperacaoId(id);
    setErroLista("");

    try {
      const atualizada = await chamarApi(`/conversas/${id}`, {
        method: "PATCH",
        json: { titulo },
      });

      setConversas((anteriores) =>
        anteriores.map((conversa) =>
          conversa.id === id
            ? { ...conversa, titulo: atualizada.titulo }
            : conversa
        )
      );

      setEditandoId(null);
    } catch (error) {
      console.error("Erro ao renomear conversa:", error);
      setErroLista(error.message || "Não foi possível renomear a conversa.");
    } finally {
      setOperacaoId(null);
    }
  }

  // cancela a edição sem salvar
  function cancelarEdicao() {
    setEditandoId(null);
    setTituloEdicao("");
  }

  // exclui uma conversa e suas mensagens
  async function apagarConversa(conversa) {
    if (operacaoId || carregando) return;

    const confirmou = window.confirm(
      `Deseja realmente excluir "${conversa.titulo}"? Esta ação não pode ser desfeita.`
    );

    if (!confirmou) return;

    setOperacaoId(conversa.id);
    setErroLista("");

    try {
      await chamarApi(`/conversas/${conversa.id}`, {
        method: "DELETE",
      });

      // remove a conversa da lista
      setConversas((anteriores) =>
        anteriores.filter((item) => item.id !== conversa.id)
      );

      // limpa a área principal se a conversa excluída estava selecionada
      if (conversaId === conversa.id) {
        // invalida qualquer carregamento pendente
        historicoRequisicaoRef.current += 1;
        setCarregandoHistorico(false);

        conversaIdRef.current = null;
        setConversaId(null);
        atualizarMensagens([]);
        setTexto("");
        setErro("");
      }

      if (editandoId === conversa.id) {
        setEditandoId(null);
      }
    } catch (error) {
      console.error("Erro ao excluir conversa:", error);
      setErroLista(error.message || "Não foi possível excluir a conversa.");
    } finally {
      setOperacaoId(null);
    }
  }

  // apaga todas as conversas da conta e limpa a conversa que está aberta
  async function apagarHistoricoConversas() {
    if (operacaoId || carregando || carregandoHistorico || criando || !conversas.length) return;

    const confirmou = window.confirm(
      `Deseja apagar todo o histórico de conversas (${conversas.length})? Esta ação não pode ser desfeita.`
    );

    if (!confirmou) return;

    setOperacaoId("todas");
    setErroLista("");
    encerrarConversacao();

    try {
      await chamarApi("/conversas", { method: "DELETE" });

      historicoRequisicaoRef.current += 1;
      setCarregandoHistorico(false);
      conversaIdRef.current = null;
      setConversaId(null);
      atualizarMensagens([]);
      setConversas([]);
      setTexto("");
      setErro("");
      setEditandoId(null);
    } catch (error) {
      console.error("Erro ao apagar o histórico de conversas:", error);
      setErroLista(error.message || "Não foi possível apagar o histórico de conversas.");
    } finally {
      setOperacaoId(null);
    }
  }

  // envia uma mensagem para a conversa atual
  async function perguntar(pergunta, { porVoz = false } = {}) {
    const conteudo = pergunta.trim();

    if (!conteudo || carregando || carregandoHistorico) return;

    // Os callbacks de voz podem ter sido criados antes da última resposta.
    // Leia sempre o histórico mais recente pela ref para não apagar mensagens.
    const anteriores = mensagensRef.current;

    atualizarMensagens([
      ...anteriores,
      { role: "user", content: conteudo },
    ]);

    setTexto("");
    setErro("");
    setCarregando(true);

    function falhar(mensagemErro) {
      atualizarMensagens(anteriores);
      if (!porVoz) setTexto(conteudo);
      setErro(mensagemErro);
    }

    try {
      // Use a ref para evitar que callbacks antigos do microfone leiam um ID
      // vazio e criem uma conversa nova a cada fala.
      let idAtual = conversaIdRef.current;

      // cria uma conversa se nenhuma estiver selecionada
      if (!idAtual) {
        const criada = await chamarApi("/conversas", {
          method: "POST",
        });

        idAtual = criada.id;
        conversaIdRef.current = idAtual;
        setConversaId(idAtual);
        setConversas((lista) => [criada, ...lista]);
      }

      const resposta = await chamarApi(
        `/conversas/${idAtual}/mensagens`,
        {
          method: "POST",
          json: {
            content: conteudo,
            //envia o perfil salvo no Supabase Auth para o backend personalizar o prompt da Ada
            cargo: usuario?.user_metadata?.cargo ?? null,
            provedores: usuario?.user_metadata?.provedores ?? null,
          },
        }
      );

      const mensagensRecebidas = resposta.mensagens.map((mensagem) => ({
        role: mensagem.role,
        content: mensagem.content,
      }));

      atualizarMensagens([...anteriores, ...mensagensRecebidas]);
      const respostaAda =
        mensagensRecebidas.find((mensagem) => mensagem.role === "assistant")?.content ?? "";

      // atualiza os títulos e a ordem da lista após a mensagem
      await carregarConversas();
      return respostaAda;
    } catch (error) {
      console.error("Erro ao conversar com a Ada:", error);
      falhar(error.message || "A Ada não conseguiu responder agora.");
      return null;
    } finally {
      setCarregando(false);
    }
  }

  async function falarResposta(texto) {
    try {
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
        throw new Error("Este navegador não oferece leitura de voz.");
      }

      // Alguns navegadores só carregam as vozes logo após abrir a página.
      let voz = escolherVozAda();
      if (!voz) {
        await new Promise((resolver) => {
          const temporizador = window.setTimeout(resolver, 800);
          window.speechSynthesis.addEventListener("voiceschanged", () => {
            window.clearTimeout(temporizador);
            resolver();
          }, { once: true });
        });
        voz = escolherVozAda();
      }

      if (!modoConversacaoRef.current) return;

      const fala = new SpeechSynthesisUtterance(texto);
      fala.lang = "pt-BR";
      fala.rate = 0.95;
      if (voz) fala.voice = voz;
      audioAdaRef.current = fala;
      setEstadoVoz("Ada falando");

      // Quando o navegador termina de falar, o modo de conversação volta a ouvir.
      await new Promise((resolver, rejeitar) => {
        fala.onend = resolver;
        fala.onerror = () => rejeitar(new Error("O navegador não conseguiu falar a resposta."));
        window.speechSynthesis.speak(fala);
      });
    } catch (error) {
      setErro(error.message || "Não foi possível reproduzir a resposta da Ada.");
    } finally {
      audioAdaRef.current = null;
    }
  }

  async function processarFalaReconhecida(textoFalado) {
    const conteudo = textoFalado.trim();

    if (!conteudo || !modoConversacaoRef.current) {
      processandoVozRef.current = false;
      return;
    }

    setEstadoVoz("Enviando pergunta");

    try {
      const resposta = await perguntar(conteudo, { porVoz: true });

      if (resposta && modoConversacaoRef.current) {
        await falarResposta(resposta);
      }
    } finally {
      processandoVozRef.current = false;

      if (modoConversacaoRef.current) {
        setEstadoVoz("Ouvindo");
        temporizadorVozRef.current = window.setTimeout(iniciarReconhecimento, 400);
      }
    }
  }

  function iniciarReconhecimento() {
    if (!modoConversacaoRef.current || processandoVozRef.current) return;

    const Reconhecimento = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!Reconhecimento) {
      setErro("Este navegador não oferece reconhecimento de voz. Você ainda pode conversar por texto.");
      encerrarConversacao();
      return;
    }

    const reconhecimento = new Reconhecimento();
    reconhecimento.lang = "pt-BR";
    reconhecimento.continuous = false;
    reconhecimento.interimResults = false;
    reconhecimentoRef.current = reconhecimento;

    reconhecimento.onstart = () => setEstadoVoz("Ouvindo");

    reconhecimento.onresult = (evento) => {
      const resultado = evento.results[evento.resultIndex];
      if (!resultado?.isFinal || processandoVozRef.current) return;

      const textoFalado = resultado[0]?.transcript?.trim();
      if (!textoFalado) return;

      processandoVozRef.current = true;
      setEstadoVoz("Processando");
      reconhecimento.stop();
      void processarFalaReconhecida(textoFalado);
    };

    reconhecimento.onerror = (evento) => {
      if (!modoConversacaoRef.current || evento.error === "aborted") return;
      if (evento.error === "no-speech") return;

      setErro(`Erro no reconhecimento de voz: ${evento.error}. Você pode continuar pelo chat por texto.`);
      encerrarConversacao();
    };

    reconhecimento.onend = () => {
      reconhecimentoRef.current = null;
      if (modoConversacaoRef.current && !processandoVozRef.current) {
        temporizadorVozRef.current = window.setTimeout(iniciarReconhecimento, 400);
      }
    };

    try {
      reconhecimento.start();
    } catch {
      if (modoConversacaoRef.current && !processandoVozRef.current) {
        temporizadorVozRef.current = window.setTimeout(iniciarReconhecimento, 600);
      }
    }
  }

  function iniciarConversacao() {
    const Reconhecimento = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!Reconhecimento) {
      setErro("Este navegador não oferece reconhecimento de voz. Você ainda pode conversar por texto.");
      return;
    }

    setErro("");
    modoConversacaoRef.current = true;
    setModoConversacao(true);
    setEstadoVoz("Ouvindo");
    iniciarReconhecimento();
  }

  function encerrarConversacao() {
    modoConversacaoRef.current = false;
    processandoVozRef.current = false;
    setModoConversacao(false);
    setEstadoVoz("parado");

    window.clearTimeout(temporizadorVozRef.current);
    reconhecimentoRef.current?.stop();
    reconhecimentoRef.current = null;
    // Interrompe a fala da Ada e libera a espera pela síntese do navegador.
    audioAdaRef.current?.onend?.();
    window.speechSynthesis?.cancel();
    audioAdaRef.current = null;
  }

  // a conversa aberta tem um arquivo vinculado?
  const conversaAtual = conversas.find((conversa) => conversa.id === conversaId);
  const comArquivo = Boolean(conversaAtual?.conversao_id);
  const sugestoes = comArquivo ? SUGESTOES_ARQUIVO : SUGESTOES;

  function aoEnviar(evento) {
    evento.preventDefault();
    perguntar(texto);
  }

  function aoPressionarTecla(evento) {
    // Enter envia; Shift + Enter pula linha
    if (
      evento.key === "Enter" &&
      !evento.shiftKey &&
      !evento.nativeEvent.isComposing
    ) {
      evento.preventDefault();
      perguntar(texto);
    }
  }

  return (
    <section className="ada">
      <div className="ada__layout">

        {/* lista lateral de conversas */}
        <aside className="ada__historico">
          <div className="ada__historico-topo">
            <div>
              <h2>Conversas</h2>
              <p>Seu histórico com a Ada</p>
            </div>

            <button
              type="button"
              className="ada__nova"
              onClick={criarConversa}
              disabled={criando || carregando}
              aria-label="Nova conversa"
              title="Nova conversa"
            >
              <Plus size={19} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            className="ada__nova-larga"
            onClick={criarConversa}
            disabled={criando || carregando}
          >
            <Plus size={17} aria-hidden="true" />
            Nova conversa
          </button>

          <button
            type="button"
            className="ada__nova-larga ada__limpar-historico"
            onClick={apagarHistoricoConversas}
            disabled={!conversas.length || Boolean(operacaoId) || carregando || carregandoHistorico || criando}
          >
            <Trash2 size={16} aria-hidden="true" />
            Limpar histórico
          </button>

          {erroLista && (
            <p className="ada__erro-lista" role="alert">
              {erroLista}
            </p>
          )}

          <div className="ada__lista">
            {carregandoConversas && conversas.length === 0 && (
              <p className="ada__lista-vazia">Carregando conversas...</p>
            )}

            {!carregandoConversas && conversas.length === 0 && (
              <p className="ada__lista-vazia">
                Nenhuma conversa por aqui. Comece uma nova!
              </p>
            )}

            {conversas.map((conversa) => (
              <div
                key={conversa.id}
                className={
                  conversaId === conversa.id
                    ? "ada__item ada__item--ativo"
                    : "ada__item"
                }
              >
                {editandoId === conversa.id ? (
                  <form
                    className="ada__edicao"
                    onSubmit={(evento) => {
                      evento.preventDefault();
                      salvarTitulo(conversa.id);
                    }}
                  >
                    <input
                      ref={tituloRef}
                      value={tituloEdicao}
                      onChange={(evento) =>
                        setTituloEdicao(evento.target.value)
                      }
                      maxLength={100}
                      aria-label="Novo título da conversa"
                    />

                    <button
                      type="submit"
                      disabled={!tituloEdicao.trim() || operacaoId === conversa.id}
                      aria-label="Salvar título"
                      title="Salvar"
                    >
                      <Check size={16} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={cancelarEdicao}
                      aria-label="Cancelar edição"
                      title="Cancelar"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </form>
                ) : (
                  <>
                    <button
                      type="button"
                      className="ada__item-titulo"
                      onClick={() => selecionarConversa(conversa)}
                      title={conversa.titulo}
                      aria-current={conversaId === conversa.id ? "true" : undefined}
                      disabled={carregando}
                    >
                      <span>
                        {conversa.conversao_id && (
                          <>
                            <Paperclip
                              size={13}
                              className="ada__clipe"
                              aria-hidden="true"
                            />
                            <span className="sr-only">Conversa com arquivo: </span>
                          </>
                        )}
                        {conversa.titulo}
                      </span>
                    </button>

                    <div className="ada__item-acoes">
                      <button
                        type="button"
                        onClick={() => iniciarEdicao(conversa)}
                        aria-label={`Renomear ${conversa.titulo}`}
                        title="Renomear"
                        disabled={Boolean(operacaoId)}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => apagarConversa(conversa)}
                        aria-label={`Excluir ${conversa.titulo}`}
                        title="Excluir"
                        disabled={Boolean(operacaoId) || carregando}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </aside>

        {/* área principal da Ada */}
        <div className="ada__principal">
          <header className="cartao-vidro ada__cabecalho">
            {/* no cabeçalho a Ada fica sempre na versão padrão (sem a prop "pensando") */}
            <AdaMascote tamanho="cabecalho" />

            <div>
              <h1 className="pagina__titulo">Ada</h1>
              <p className="dica ada__subtitulo">
                Assistente de FinOps e do padrão FOCUS
              </p>
            </div>
          </header>

          <div
            className="cartao-vidro ada__conversa"
            ref={conversaRef}
            aria-live={modoConversacao ? "off" : "polite"}
            aria-busy={carregando || carregandoHistorico}
          >
            {carregandoHistorico && (
              <div className="ada__vazio">
                <AdaMascote tamanho="grande" pensando />

                <p>Carregando histórico...</p>
              </div>
            )}

            {mensagens.length === 0 && !carregandoHistorico && (
              <div className="ada__vazio">
                <AdaMascote tamanho="grande" />

                <p>
                  {comArquivo
                    ? "Pergunte sobre o arquivo que você converteu."
                    : "Pergunte sobre FinOps, o padrão FOCUS ou as colunas de custo."}
                </p>

                <div className="ada__sugestoes">
                  {sugestoes.map((sugestao) => (
                    <button
                      key={sugestao}
                      type="button"
                      className="ada__sugestao"
                      onClick={() => perguntar(sugestao)}
                    >
                      {sugestao}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mensagens.map((mensagem, i) =>
              mensagem.role === "user" ? (
                <div key={i} className="ada__msg ada__msg--usuario">
                  <div className="ada__balao">
                    <span className="sr-only">Você disse: </span>
                    {mensagem.content}
                  </div>
                </div>
              ) : (
                <div key={i} className="ada__msg ada__msg--ada">
                  <AdaMascote />

                  <div className="ada__balao">
                    <span className="sr-only">Ada respondeu: </span>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {mensagem.content}
                    </ReactMarkdown>
                  </div>
                </div>
              )
            )}

            {carregando && (
              <div className="ada__msg ada__msg--ada">
                <AdaMascote pensando />

                <div className="ada__balao dica">
                  Ada está pensando...
                </div>
              </div>
            )}
          </div>

          {erro && (
            <p
              className="erro"
              role={modoConversacao ? undefined : "alert"}
            >
              {erro}
            </p>
          )}

          <div className="ada__controles-voz">
            <button
              type="button"
              className="botao"
              aria-pressed={modoConversacao}
              disabled={!modoConversacao && carregandoHistorico}
              onClick={modoConversacao ? encerrarConversacao : iniciarConversacao}
            >
              {modoConversacao ? "Encerrar conversação" : "Iniciar conversação"}
            </button>

            {modoConversacao && <p className="dica">{estadoVoz}</p>}
          </div>

          <form className="ada__form" onSubmit={aoEnviar}>
            <textarea
              disabled={carregando || carregandoHistorico}
              className="ada__entrada"
              rows={2}
              value={texto}
              onChange={(evento) => setTexto(evento.target.value)}
              onKeyDown={aoPressionarTecla}
              placeholder="Escreva sua pergunta..."
              aria-label="Mensagem para a Ada"
              maxLength={2000}
            />

            <button
              className="ada__enviar"
              type="submit"
              disabled={!texto.trim() || carregando || carregandoHistorico}
              aria-label="Enviar mensagem"
            >
              <Send size={18} aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default Assistente;
