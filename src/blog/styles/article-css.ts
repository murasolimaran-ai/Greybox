/**
 * Typography for article content. Used by the public page and the admin preview,
 * so both look the same. `contain: paint` stops article CSS drawing outside it.
 */
export const ARTICLE_CSS = `
.gb-article{position:relative;contain:paint;color:#171B2D;font:1.125rem/1.75 "Source Serif 4",Georgia,serif;overflow-wrap:break-word}
.gb-article>*+*{margin-top:1.2em}
.gb-article h2,.gb-article h3,.gb-article h4{font-family:"Source Serif 4",Georgia,serif;line-height:1.25;font-weight:700;margin-top:1.8em;scroll-margin-top:96px}
.gb-article h2{font-size:1.65rem}.gb-article h3{font-size:1.35rem}.gb-article h4{font-size:1.15rem}
.gb-article a{color:#635BDB;text-decoration:underline;text-underline-offset:3px}
.gb-article ul{list-style:disc;padding-left:1.4em}.gb-article ol{list-style:decimal;padding-left:1.4em}
.gb-article li+li{margin-top:.4em}
.gb-article img,.gb-article video{max-width:100%;height:auto;border-radius:12px;display:block;margin-inline:auto}
:where(.gb-article svg){display:inline-block;vertical-align:middle;max-width:100%}
:where(.gb-article svg[viewBox][width]){height:auto}
.gb-article figcaption{font:.85rem/1.5 Inter,system-ui,sans-serif;color:#686D80;text-align:center;margin-top:.5em}
.gb-article blockquote{border-left:4px solid #635BDB;background:#F7F8FC;padding:.8em 1.2em;border-radius:0 10px 10px 0;font-style:italic}
.gb-article pre{background:#171B2D;color:#F7F8FC;padding:1em 1.2em;border-radius:12px;overflow:auto;font:.9rem/1.6 ui-monospace,Consolas,monospace}
.gb-article :not(pre)>code{background:#E9E8FF;padding:.1em .35em;border-radius:5px;font-size:.88em;font-family:ui-monospace,Consolas,monospace}
.gb-article table{display:block;overflow-x:auto;border-collapse:collapse;font:.95rem/1.5 Inter,system-ui,sans-serif}
.gb-article th,.gb-article td{border:1px solid #E7E8EF;padding:.6em .8em;text-align:left;min-width:7em}
.gb-article th{background:#F7F8FC;font-weight:600}
.gb-article hr{border:0;border-top:1px solid #E7E8EF;margin-block:2em}
`;
