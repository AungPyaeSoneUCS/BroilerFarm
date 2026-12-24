/**
 * Loads the legacy JavaScript modules in their exact original document order.
 * `defer` keeps execution in order and before DOMContentLoaded, which the
 * original JSP page scripts rely on.
 */
export default function LegacyScripts({
  urls,
  inlineHtml,
}: {
  urls: string[];
  inlineHtml?: string;
}) {
  return (
    <>
      {urls.map((src, index) => (
        <script key={`${src}-${index}`} src={src} defer />
      ))}
      {inlineHtml ? (
        <script dangerouslySetInnerHTML={{ __html: inlineHtml }} />
      ) : null}
    </>
  );
}
