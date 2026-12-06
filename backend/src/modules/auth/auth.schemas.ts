import { z } from "zod";
import { emailField, plainText } from "../../lib/sanitize";

// Senha NÃO é sanitizada nem "trimada": é comparada byte a byte via argon2
// e nunca é exibida. Só limitamos o tamanho.
const password = z.string({ error: "Senha é obrigatória" }).max(128, "Senha muito longa");

export const registerSchema = z.object({
  name: plainText({ min: 2, max: 100, label: "Nome" }),
  email: emailField,
  password: password.min(8, "Senha precisa ter pelo menos 8 caracteres"),
});

export const loginSchema = z.object({
  email: emailField,
  password: password.min(1, "Informe a senha"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
