import { expect, it } from "vitest";

import { LANGUAGES, normalizeLocale, registerCatalog, translate } from "@/lib/i18n";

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

it("uses a loaded catalog for whole strings and for text built around a number or a name", () => {
  registerCatalog("en", { "Oda kapatıldı": "Room closed", "{0} jeton": "{0} jetons", "{0} oyuncusuna {1} jeton gönderdin": "You sent {1} jetons to {0}", "Kalıcı": "Permanent", "Rozet: {0}": "Badge: {0}" });
  expect(translate("en", "Oda kapatıldı")).toBe("Room closed");
  expect(translate("en", "1.250 jeton")).toBe("1.250 jetons");
  expect(translate("en", "mert oyuncusuna 50 jeton gönderdin")).toBe("You sent 50 jetons to mert");
  expect(translate("en", "Rozet: Kalıcı")).toBe("Badge: Permanent");
  expect(translate("tr", "1.250 jeton")).toBe("1.250 jeton");
  expect(translate("ru", "1.250 jeton")).toBe("1.250 jeton");
});
