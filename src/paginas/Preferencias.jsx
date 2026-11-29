import { useState } from "react";
import { Check, Moon, Sun } from "lucide-react";

//valores iniciais de cada preferência
//por enquanto elas só vivem nesta página: mexer nelas ainda não altera o resto do site
const PADRAO = {
  tema: "escuro",
  altoContraste: false,
  tamanhoFonte: "padrao",
  espacamento: "padrao",
  leitorDeTela: false,
  graficosAcessiveis: false,
  ampliacao: "100",
};

//cada lista descreve as opções de um grupo: "valor" é o que o código guarda, "rotulo" é o que a pessoa lê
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

//grupo de opções em que só uma pode estar marcada (tema, tamanho da fonte...)
//usa rádios de verdade: o teclado (setas) e os leitores de tela já sabem lidar com eles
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
              {/*a opção marcada não depende só da cor: ganha também um visto*/}
              {valor === opcao && <Check size={14} aria-hidden="true" />}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

//liga/desliga (sim ou não)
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

function Preferencias() {
  //todas as preferências ficam em um único objeto: adicionar uma nova é só colocar mais uma chave
  const [preferencias, setPreferencias] = useState(PADRAO);

  //troca só a chave que mudou e mantém as outras como estavam
  function atualizar(chave, valor) {
    setPreferencias((atuais) => ({ ...atuais, [chave]: valor }));
  }

  return (
    <section className="pref">
      <h1 className="pagina__titulo">Preferências</h1>

      <p className="dica" role="note">
        Por enquanto estas opções são só visuais: elas ainda não mudam o site.
      </p>

      <div className="pref__secoes">
        <div className="cartao-vidro pref__cartao">
          <h2>Aparência</h2>

          <GrupoOpcoes
            legenda="Tema"
            descricao="Escolha entre o fundo escuro e o fundo claro."
            nome="tema"
            opcoes={OPCOES_TEMA}
            valor={preferencias.tema}
            aoMudar={(valor) => atualizar("tema", valor)}
          />

          <Interruptor
            id="alto-contraste"
            legenda="Alto contraste"
            descricao="Reforça a diferença entre texto, fundo e bordas."
            marcado={preferencias.altoContraste}
            aoMudar={(valor) => atualizar("altoContraste", valor)}
          />
        </div>

        <div className="cartao-vidro pref__cartao">
          <h2>Texto</h2>

          <GrupoOpcoes
            legenda="Tamanho da fonte"
            descricao="Aumenta ou diminui o texto em todas as páginas."
            nome="tamanho-fonte"
            opcoes={OPCOES_FONTE}
            valor={preferencias.tamanhoFonte}
            aoMudar={(valor) => atualizar("tamanhoFonte", valor)}
          />

          <GrupoOpcoes
            legenda="Espaçamento dos textos"
            descricao="Dá mais espaço entre letras, palavras e linhas."
            nome="espacamento"
            opcoes={OPCOES_ESPACAMENTO}
            valor={preferencias.espacamento}
            aoMudar={(valor) => atualizar("espacamento", valor)}
          />
        </div>

        <div className="cartao-vidro pref__cartao">
          <h2>Leitura e navegação</h2>

          <Interruptor
            id="leitor-de-tela"
            legenda="Otimizar para leitores de tela"
            descricao="Acrescenta descrições e avisos falados para quem usa leitor de tela."
            marcado={preferencias.leitorDeTela}
            aoMudar={(valor) => atualizar("leitorDeTela", valor)}
          />

          <Interruptor
            id="graficos-acessiveis"
            legenda="Gráficos acessíveis"
            descricao="Mostra os gráficos com padrões, rótulos nos valores e uma tabela com os dados."
            marcado={preferencias.graficosAcessiveis}
            aoMudar={(valor) => atualizar("graficosAcessiveis", valor)}
          />

          <GrupoOpcoes
            legenda="Ampliação da tela"
            descricao="Aumenta o tamanho de tudo, não só do texto."
            nome="ampliacao"
            opcoes={OPCOES_AMPLIACAO}
            valor={preferencias.ampliacao}
            aoMudar={(valor) => atualizar("ampliacao", valor)}
          />
        </div>

        <button
          type="button"
          className="botao pref__restaurar"
          onClick={() => setPreferencias(PADRAO)}
        >
          Restaurar padrão
        </button>
      </div>
    </section>
  );
}

export default Preferencias;