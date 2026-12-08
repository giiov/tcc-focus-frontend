import { useEffect, useState } from "react";
import { Check, Moon, Sun } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexto/AuthContext";
import { usePreferencias } from "../contexto/PreferenciasContext";

const OPCOES_TEMA = [
  { valor: "escuro", rotulo: "Escuro", Icone: Moon },
  { valor: "claro", rotulo: "Claro", Icone: Sun },
];

const OPCOES_FONTE = [
  { valor: "pequeno", rotulo: "Pequeno" },
  { valor: "padrao", rotulo: "Padrão" },
  { valor: "grande", rotulo: "Grande" },
  { valor: "muito-grande", rotulo: "Muito grande" },
];

const OPCOES_ESPACAMENTO = [
  { valor: "padrao", rotulo: "Padrão" },
  { valor: "medio", rotulo: "Médio" },
  { valor: "amplo", rotulo: "Amplo" },
];

const OPCOES_AMPLIACAO = [
  { valor: "100", rotulo: "100%" },
  { valor: "125", rotulo: "125%" },
  { valor: "150", rotulo: "150%" },
  { valor: "200", rotulo: "200%" },
];

function GrupoOpcoes({ legenda, descricao, nome, opcoes, valor, aoMudar }) {
  return (
    <fieldset className="pref__grupo">
      <legend className="pref__legenda">{legenda}</legend>
      <p className="pref__descricao">{descricao}</p>

      <div className="pref__opcoes">
        {opcoes.map(({ valor: opcao, rotulo, Icone }) => (
          <label key={opcao} className="pref__opcao">
            <input
              type="radio"
              name={nome}
              value={opcao}
              checked={valor === opcao}
              onChange={() => aoMudar(opcao)}
            />
            <span className="pref__opcao-visual">
              {Icone && <Icone size={16} aria-hidden="true" />}
              {rotulo}
              {valor === opcao && <Check size={14} aria-hidden="true" />}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Interruptor({ id, legenda, descricao, marcado, aoMudar }) {
  return (
    <div className="pref__interruptor">
      <div className="pref__texto">
        <label htmlFor={id} className="pref__legenda">
          {legenda}
        </label>
        <p id={`${id}-descricao`} className="pref__descricao">
          {descricao}
        </p>
      </div>

      <input
        id={id}
        type="checkbox"
        role="switch"
        className="pref__chave"
        checked={marcado}
        onChange={(evento) => aoMudar(evento.target.checked)}
        aria-describedby={`${id}-descricao`}
      />
    </div>
  );
}

//cargos disponíveis para seleção
const CARGOS = [
  "Engenheiro de Software",
  "DevOps / SRE",
  "Analista FinOps",
  "Arquiteto de Nuvem",
  "Gestor Financeiro",
  "Gestor de TI",
  "Outro",
];

//provedores disponíveis para seleção
const PROVEDORES_DISPONIVEIS = ["AWS", "Azure", "GCP", "Oracle"];

function Perfil() {
  //as preferências agora vêm do contexto (e ficam salvas no navegador)
  const { preferencias, atualizar: atualizarPreferencia, restaurar } = usePreferencias();

  //cargo selecionado pelo usuário
  const [cargo, setCargo] = useState("");

  //provedores selecionados pelo usuário (pode marcar mais de um)
  const [provedores, setProvedores] = useState([]);

  //estados de feedback
  const [salvando, setSalvando] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erro, setErro] = useState("");

  //pega a sessão do contexto para exibir o e-mail do usuário
  const { usuario } = useAuth();

  //quando a página abre, carrega os dados de perfil já salvos (se houver)
  useEffect(() => {
    if (!usuario) return;

    const metadados = usuario.user_metadata || {};
    if (metadados.cargo) setCargo(metadados.cargo);
    if (metadados.provedores) setProvedores(metadados.provedores);
  }, [usuario]);

  //adiciona ou remove um provedor da lista selecionada
  function alternarProvedor(provedor) {
    setProvedores((atual) =>
      atual.includes(provedor)
        ? atual.filter((p) => p !== provedor)
        : [...atual, provedor]
    );
  }

  //envia as informações de perfil para o Supabase Auth
  async function salvar(evento) {
    evento.preventDefault();
    setSalvando(true);
    setErro("");
    setSucesso(false);

    //o updateUser salva os dados em user_metadata na conta do usuário logado
    //não precisa de tabela no banco: o Supabase Auth guarda isso automaticamente
    const { error } = await supabase.auth.updateUser({
      data: { cargo, provedores },
    });

    if (error) {
      setErro("Não foi possível salvar. Tente novamente.");
    } else {
      setSucesso(true);
      //esconde a mensagem de sucesso depois de 3 segundos
      setTimeout(() => setSucesso(false), 3000);
    }

    setSalvando(false);
  }

  return (
    <section>
      <h1 className="pagina__titulo">Perfil</h1>

      <div className="cartao-vidro">
        {/*e-mail da conta, apenas informativo*/}
        <div className="perfil__campo">
          <span className="perfil__rotulo" id="perfil-email-rotulo">
            E-mail
          </span>
          <p className="perfil__valor" aria-labelledby="perfil-email-rotulo">
            {usuario?.email}
          </p>
        </div>

        <form onSubmit={salvar}>
          {/*seleção do cargo*/}
          <div className="perfil__campo">
            <label className="perfil__rotulo" htmlFor="cargo">
              Cargo / Função
            </label>
            <select
              id="cargo"
              className="perfil__select"
              value={cargo}
              onChange={(e) => setCargo(e.target.value)}
            >
              <option value="">Selecione seu cargo</option>
              {CARGOS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/*seleção dos provedores de nuvem (múltiplos)*/}
          <fieldset className="perfil__campo perfil__grupo-provedores">
            <legend className="perfil__rotulo">
              Provedores que você trabalha
            </legend>
            <div className="perfil__provedores">
              {PROVEDORES_DISPONIVEIS.map((p) => (
                <label key={p} className="perfil__provedor">
                  <input
                    type="checkbox"
                    checked={provedores.includes(p)}
                    onChange={() => alternarProvedor(p)}
                  />
                  {p}
                </label>
              ))}
            </div>
          </fieldset>

          {/*mensagens de erro e sucesso*/}
          {erro && (
            <p className="erro" role="alert">
              {erro}
            </p>
          )}
          {sucesso && (
            <p className="dica" role="status">
              Perfil salvo com sucesso!
            </p>
          )}

          <button
            type="submit"
            className="botao"
            disabled={salvando}
          >
            {salvando ? "Salvando..." : "Salvar perfil"}
          </button>
        </form>
      </div>

      <section className="pref" aria-labelledby="preferencias-titulo">
        <h2 className="pagina__titulo" id="preferencias-titulo">
          Preferências
        </h2>

        <p className="dica" role="note">
          Nos gráficos, o resumo e a identificação ficam sempre disponíveis.
          Com a opção acessível ativada, descrições detalhadas e tabelas ficam
          abertas; desativada, use o botão de cada gráfico para exibi-las. A
          navegação por teclado funciona nos dois estados.
        </p>


        <div className="pref__secoes">
          <div className="cartao-vidro pref__cartao">
            <h3>Aparência</h3>
            <GrupoOpcoes
              legenda="Tema"
              descricao="Escolha entre o fundo escuro e o fundo claro."
              nome="tema"
              opcoes={OPCOES_TEMA}
              valor={preferencias.tema}
              aoMudar={(valor) => atualizarPreferencia("tema", valor)}
            />
            <Interruptor
              id="alto-contraste"
              legenda="Alto contraste"
              descricao="Reforça a diferença entre texto, fundo e bordas."
              marcado={preferencias.altoContraste}
              aoMudar={(valor) => atualizarPreferencia("altoContraste", valor)}
            />
          </div>

          <div className="cartao-vidro pref__cartao">
            <h3>Texto</h3>
            <GrupoOpcoes
              legenda="Tamanho da fonte"
              descricao="Aumenta ou diminui o texto em todas as páginas."
              nome="tamanho-fonte"
              opcoes={OPCOES_FONTE}
              valor={preferencias.tamanhoFonte}
              aoMudar={(valor) => atualizarPreferencia("tamanhoFonte", valor)}
            />
            <GrupoOpcoes
              legenda="Espaçamento dos textos"
              descricao="Dá mais espaço entre letras, palavras e linhas."
              nome="espacamento"
              opcoes={OPCOES_ESPACAMENTO}
              valor={preferencias.espacamento}
              aoMudar={(valor) => atualizarPreferencia("espacamento", valor)}
            />
          </div>

          <div className="cartao-vidro pref__cartao">
            <h3>Leitura e navegação</h3>
            <Interruptor
              id="graficos-acessiveis"
              legenda="Gráficos acessíveis"
              descricao="Abre automaticamente a descrição detalhada e a tabela de cada gráfico. Desativada, elas podem ser exibidas pelo botão; o resumo, a identificação e a navegação por teclado permanecem disponíveis."
              marcado={preferencias.graficosAcessiveis}
              aoMudar={(valor) => atualizarPreferencia("graficosAcessiveis", valor)}
            />
            <GrupoOpcoes
              legenda="Ampliação da tela"
              descricao="Aumenta o tamanho de tudo, não só do texto."
              nome="ampliacao"
              opcoes={OPCOES_AMPLIACAO}
              valor={preferencias.ampliacao}
              aoMudar={(valor) => atualizarPreferencia("ampliacao", valor)}
            />
          </div>

          <button
            type="button"
            className="botao pref__restaurar"
            onClick={restaurar}
          >
            Restaurar padrão
          </button>
        </div>
      </section>
    </section>
  );
}

export default Perfil;