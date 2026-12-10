import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import FundoQuadrados from "../componentes/FundoQuadrados";
import Logo from "../componentes/Logo";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexto/AuthContext";

const MENSAGENS_DE_ERRO = {
    same_password: "A nova senha precisa ser diferente da atual.",
    weak_password: "Senha fraca. Use pelo menos 6 caracteres.",
};

function RedefinirSenha() {
    const [senha, setSenha] = useState("");
    const [confirmacao, setConfirmacao] = useState("");
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState("");

    const { usuario, carregando } = useAuth();
    const navegar = useNavigate();

    useEffect(() => {
        document.title = "Nova senha | FOCUS Multi-Cloud";
    }, []);

    async function salvar(evento) {
        evento.preventDefault();
        setErro("");

        //erro de digitação não precisa ir ao servidor
        if (senha !== confirmacao) {
            setErro("As senhas não são iguais.");
            return;
        }

        setEnviando(true);

        try {
            const { error } = await supabase.auth.updateUser({ password: senha });

            if (error) {
                setErro(MENSAGENS_DE_ERRO[error.code] ?? "Não foi possível salvar. Tente novamente.");
                return;
            }

            navegar("/app", { replace: true });
        } catch {
            setErro("Não consegui falar com o servidor. Verifique sua conexão.");
        } finally {
            setEnviando(false);
        }
    }

    //espera o supabase ler o link do e-mail
    if (carregando) return null;

    return (
        <main className="login">
            <FundoQuadrados />

            <div className="login__lado">
                <div className="login__cartao">
                    <Logo />
                    <h1>Nova senha</h1>

                    {/*o link válido já cria uma sessão; sem ela, o link não serve*/}
                    {usuario ? (
                        <form onSubmit={salvar} className="login__form">
                            <div className="campo">
                                <label htmlFor="nova-senha">Nova senha</label>
                                <input
                                    id="nova-senha"
                                    type="password"
                                    value={senha}
                                    onChange={(evento) => setSenha(evento.target.value)}
                                    autoComplete="new-password"
                                    minLength={6}
                                    required
                                />
                            </div>

                            <div className="campo">
                                <label htmlFor="confirmacao">Repita a nova senha</label>
                                <input
                                    id="confirmacao"
                                    type="password"
                                    value={confirmacao}
                                    onChange={(evento) => setConfirmacao(evento.target.value)}
                                    autoComplete="new-password"
                                    minLength={6}
                                    required
                                />
                            </div>

                            {erro && (
                                <p className="erro" role="alert">
                                    {erro}
                                </p>
                            )}

                            <button type="submit" className="botao" disabled={enviando}>
                                {enviando ? "Salvando..." : "Salvar nova senha"}
                            </button>
                        </form>
                    ) : (
                        <>
                            <p className="erro" role="alert">
                                Esse link é inválido ou já expirou.
                            </p>
                            <Link to="/login" className="login__voltar">
                                Voltar ao login e pedir um novo link
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </main>
    );
}

export default RedefinirSenha;