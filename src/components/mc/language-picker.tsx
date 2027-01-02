import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { languageSettingsQuery, saveLanguageSettings } from "@/lib/data";
import { LANGUAGES, normalizeLocale, useI18n, type Locale } from "@/lib/i18n";

/** Account choice wins once loaded; a missing choice retains the device language. */
export function AccountLanguage({ userId }: { userId: string }) {
  const { data } = useQuery(languageSettingsQuery(userId));
  const { setLocale } = useI18n();
  useEffect(() => { if (data) setLocale(data); }, [data, setLocale]);
  return null;
}

export function LanguagePicker({ userId, id, className }: { userId?: string; id?: string; className?: string }) {
  const { locale, setLocale, t } = useI18n();
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: (next: Locale) => userId ? saveLanguageSettings(userId, next) : Promise.resolve(),
    onMutate: async (next) => {
      if (userId) await client.cancelQueries({ queryKey: languageSettingsQuery(userId).queryKey });
      const previous = locale;
      const stored = userId ? client.getQueryData<Locale | null>(languageSettingsQuery(userId).queryKey) : undefined;
      setLocale(next);
      if (userId) client.setQueryData(languageSettingsQuery(userId).queryKey, next);
      return { previous, stored };
    },
    onError: (_error, _next, context) => {
      if (context) {
        setLocale(context.previous);
        if (userId) client.setQueryData(languageSettingsQuery(userId).queryKey, context.stored ?? null);
      }
      toast.error(t("Dil tercihin kaydedilemedi. Tekrar dene."));
    },
    onSettled: () => userId ? client.invalidateQueries({ queryKey: languageSettingsQuery(userId).queryKey }) : undefined,
  });
  return (
    <Select value={locale} onValueChange={(value) => save.mutate(normalizeLocale(value))} disabled={save.isPending}>
      <SelectTrigger id={id} aria-label={t("Uygulama dili")} translate="no" className={className ?? "w-40 shrink-0 bg-secondary"}><SelectValue /></SelectTrigger>
      <SelectContent translate="no" className="language-list border-0 bg-dialog-surface text-dialog-ink p-1 shadow-xl">{LANGUAGES.map((language) => <SelectItem key={language.id} value={language.id} className="min-h-12 rounded-sm px-4 pr-9 text-base focus:bg-primary/10 focus:text-primary [&_svg]:text-primary">{language.name}</SelectItem>)}</SelectContent>
    </Select>
  );
}
