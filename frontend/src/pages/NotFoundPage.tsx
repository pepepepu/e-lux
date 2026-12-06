import { ArrowLeft, MapTrifold } from "@phosphor-icons/react";
import { Link } from "react-router";
import { FallbackScreen } from "../components/FallbackScreen";

type Props = {
  /** O que não foi encontrado, para a mensagem: "curso", "aula"… (padrão: página) */
  what?: { singular: string; article: "o" | "a" };
  /** Dentro do painel de conteúdo, com o menu ao lado (ex.: aula de um curso). */
  inline?: boolean;
  /** Botão principal de volta (padrão: "Voltar" + "Ir para o início"). */
  back?: { to: string; label: string };
};

/**
 * 404: endereço que não existe, ID inválido na URL ou conteúdo removido /
 * não publicado. Mesma tela para todos os casos de "URL errada".
 */
export function NotFoundPage({ what, inline, back }: Props) {
  const title = what
    ? `${what.article === "a" ? "Essa" : "Esse"} ${what.singular} não existe (mais)`
    : "Essa página saiu da trilha";
  const description = what
    ? `O endereço pode estar errado ou ${what.article} ${what.singular} foi removid${what.article} ou despublicad${what.article}.`
    : "O endereço pode ter mudado ou o conteúdo foi removido. Volte e siga de onde parou.";

  return (
    <FallbackScreen
      code="404"
      icon={MapTrifold}
      title={title}
      description={description}
      inline={inline}
      actions={
        back ? (
          <Link to={back.to} className="btn btn--primary">
            <ArrowLeft size={18} weight="bold" /> {back.label}
          </Link>
        ) : undefined
      }
    />
  );
}
