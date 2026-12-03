import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";

const PreferenciasContext = createContext(null);

//nome com que as preferências ficam guardadas no navegador (localStorage)
const CHAVE = "focus:preferencias";

//valores iniciais de cada preferência
const PADRAO = {
  tema: "escuro",
  altoContraste: false,
  tamanhoFonte: "padrao",
  espacamento: "padrao",
  graficosAcessiveis: false,
  ampliacao: "100",
};

//valores aceitos nas preferências de texto (qualquer outra coisa volta para o padrão)
const FONTES = ["pequeno", "padrao", "grande", "muito-grande"];
const ESPACAMENTOS = ["padrao", "medio", "amplo"];
const AMPLIACOES = ["100", "125", "150", "200"];

//lê o que a pessoa escolheu da última vez; se não houver nada (ou estiver corrompido), usa o padrão
function lerSalvas() {
  try {
    const texto = localStorage.getItem(CHAVE);
    if (!texto) return PADRAO;

    //mistura com o padrão: se uma preferência nova surgir no futuro, quem já tinha algo salvo continua funcionando
    const salvas = { ...PADRAO, ...JSON.parse(texto) };

    //dado que vem de fora (o navegador guarda texto que qualquer um pode editar) é conferido antes de ser usado
    salvas.tema = salvas.tema === "claro" ? "claro" : "escuro";
    salvas.tamanhoFonte = FONTES.includes(salvas.tamanhoFonte) ? salvas.tamanhoFonte : "padrao";
    salvas.espacamento = ESPACAMENTOS.includes(salvas.espacamento) ? salvas.espacamento : "padrao";
    salvas.ampliacao = AMPLIACOES.includes(salvas.ampliacao) ? salvas.ampliacao : "100";
    return salvas;
  } catch {
    //texto quebrado ou navegador sem armazenamento: segue com o padrão
    return PADRAO;
  }
}

export function PreferenciasProvider({ children }) {
  //passar a função (e não o resultado) faz o React ler o armazenamento só uma vez, na primeira exibição
  const [preferencias, setPreferencias] = useState(lerSalvas);

  //a cada mudança, guarda de novo para valer na próxima visita
  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(preferencias));
    } catch {
      //sem armazenamento disponível: a escolha vale só até recarregar a página
    }
  }, [preferencias]);

  //troca só a chave que mudou e mantém as outras como estavam
  function atualizar(chave, valor) {
    setPreferencias((atuais) => ({ ...atuais, [chave]: valor }));
  }

  function restaurar() {
    setPreferencias(PADRAO);
  }

  return (
    <PreferenciasContext.Provider value={{ preferencias, atualizar, restaurar }}>
      {children}
    </PreferenciasContext.Provider>
  );
}

export function usePreferencias() {
  const contexto = useContext(PreferenciasContext);
  if (!contexto) {
    throw new Error("usePreferencias precisa ser usado dentro do PreferenciasProvider");
  }
  return contexto;
}

//coloca a aparência escolhida na tag <html>, que é onde o CSS procura (data-tema="claro", data-contraste="alto")
//é chamado pelo Layout: assim ela só vale na área logada, e a landing e o login seguem no visual original
//useLayoutEffect roda antes de o navegador desenhar a tela, então não há "piscada" do tema errado
export function useAplicarAparencia() {
  const { preferencias } = usePreferencias();
  const { tema, altoContraste, tamanhoFonte, espacamento, ampliacao } = preferencias;

  useLayoutEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.tema = tema;
    raiz.dataset.fonte = tamanhoFonte;
    raiz.dataset.espacamento = espacamento;
    raiz.dataset.ampliacao = ampliacao;

    //no contraste normal o atributo nem existe; só aparece quando a opção está ligada
    if (altoContraste) raiz.dataset.contraste = "alto";

    //ao sair da área logada, os atributos são removidos e o site volta ao visual original
    return () => {
      delete raiz.dataset.tema;
      delete raiz.dataset.fonte;
      delete raiz.dataset.espacamento;
      delete raiz.dataset.ampliacao;
      delete raiz.dataset.contraste;
    };
  }, [tema, altoContraste, tamanhoFonte, espacamento, ampliacao]);
}