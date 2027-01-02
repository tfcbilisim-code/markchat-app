import { agreementFor } from "@/lib/user-agreement";
import { cn } from "@/lib/utils";

/** The full user agreement text in the given language; shared by the web showroom and Settings. */
export function AgreementText({ locale, className }: { locale: string; className?: string }) {
  const agreement = agreementFor(locale);
  return (
    <div translate="no" lang={locale} className={cn("text-sm leading-relaxed", className)}>
      <p className="text-center text-base font-black tracking-wide text-foreground">MARKCHAT</p>
      <h2 className="mt-1 text-center font-black text-foreground">{agreement.meta.title}</h2>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        <dt className="font-bold opacity-70">{agreement.meta.labels.version}</dt><dd>{agreement.meta.version}</dd>
        <dt className="font-bold opacity-70">{agreement.meta.labels.effectiveDate}</dt><dd>{agreement.meta.effectiveDate}</dd>
        <dt className="font-bold opacity-70">{agreement.meta.labels.platform}</dt><dd>{agreement.meta.platform}</dd>
        <dt className="font-bold opacity-70">{agreement.meta.labels.serviceArea}</dt><dd>{agreement.meta.serviceArea}</dd>
      </dl>
      {agreement.articles.map((article) => (
        <section key={article.title} className="mt-5">
          <h3 className="font-bold text-foreground">{article.title}</h3>
          {article.blocks.map((block, i) => Array.isArray(block) ? (
            <ul key={i} className="mt-2 list-disc space-y-1 pl-5">{block.map((item) => <li key={item}>{item}</li>)}</ul>
          ) : <p key={i} className="mt-2">{block}</p>)}
        </section>
      ))}
      <p className="mt-6 font-bold text-foreground">{agreement.meta.owner}</p>
    </div>
  );
}
