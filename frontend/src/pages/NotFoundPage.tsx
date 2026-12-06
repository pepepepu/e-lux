import { ArrowLeft, MapTrifold } from "@phosphor-icons/react";
import { Link } from "react-router";
import { FallbackScreen } from "../components/FallbackScreen";

type Props = {
  what?: { singular: string; article: "o" | "a" };
  inline?: boolean;
  back?: { to: string; label: string };
};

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
