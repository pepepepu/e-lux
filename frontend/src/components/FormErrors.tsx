import { ApiError } from "../api/client";

export function FormErrors({ error }: { error: unknown }) {
  if (!error) return null;

  if (error instanceof ApiError) {
    return (
      <div className="alert" role="alert">
        <strong>{error.message}</strong>
        {error.issues && error.issues.length > 0 && (
          <ul>
            {error.issues.map((issue) => (
              <li key={`${issue.path}-${issue.message}`}>{issue.message}</li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="alert" role="alert">
      <strong>Não foi possível falar com o servidor. Ele está rodando?</strong>
    </div>
  );
}
