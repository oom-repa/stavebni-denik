/**
 * Sdílený přihlašovací údaj pro zájemce: jméno „demo“, heslo „demo“.
 * Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server (app/api/auth/[...path]/route.ts)
 * tuto dvojici přeloží na skutečný demo účet s fiktivními daty. Heslo demo účtu
 * je jen v env `DEMO_PASSWORD`, v kódu není.
 */
export const DEMO_LOGIN = "demo";
export const DEMO_EMAIL = "demo@stavebni-denik-demo.cz";

/** `demo` / `demo` → e-mail demo účtu a `demoPassword`; bez `demoPassword` nebo jinak beze změny. */
export function resolveDemoLogin(email: string, password: string, demoPassword: string | undefined) {
  if (demoPassword && email.trim().toLowerCase() === DEMO_LOGIN && password === DEMO_LOGIN) {
    return { email: DEMO_EMAIL, password: demoPassword };
  }
  return { email, password };
}
