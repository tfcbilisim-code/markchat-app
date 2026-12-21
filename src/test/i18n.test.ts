import { expect, it } from "vitest";

import { LANGUAGES, normalizeLocale, translate } from "@/lib/i18n";

it("offers Turkish, English, Russian, Portuguese, Brazilian Portuguese and Indonesian", () => {
  expect(LANGUAGES.map((language) => language.id)).toEqual(["tr", "en", "ru", "pt", "pt-BR", "id"]);
  expect(normalizeLocale("ru")).toBe("ru");
  expect(normalizeLocale("de")).toBe("tr");
});

it("translates interface copy and leaves unknown text as written", () => {
  expect(translate("tr", "Giriş yap")).toBe("Giriş yap");
  expect(translate("en", "Giriş yap")).toBe("Sign in");
  expect(translate("ru", "Giriş yap")).toBe("Войти");
  expect(translate("id", "Giriş yap")).toBe("Masuk");
  expect(translate("ru", " Mesajlar ")).toBe(" Сообщения ");
  expect(translate("ru", "oyuncunun kendi yazdığı bir cümle")).toBe("oyuncunun kendi yazdığı bir cümle");
});

it("uses Brazil's own words where they differ from Portugal's", () => {
  expect(translate("pt", "Şifre")).toBe("Palavra-passe");
  expect(translate("pt-BR", "Şifre")).toBe("Senha");
  expect(translate("pt-BR", "Mesajlar")).toBe("Mensagens");
});
