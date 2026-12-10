const ALIGNABLE_CONTENT_TAGS = new Set([
  "P",
  "H1",
  "H2",
  "H3",
  "UL",
  "OL",
  "LI",
  "BLOCKQUOTE",
]);
const ALLOWED_TEXT_ALIGNMENTS = new Set(["left", "center", "right", "justify"]);
const ALIGNABLE_CONTENT_SELECTOR = "p, h1, h2, h3, ul, ol, li, blockquote";

function getTextAlignment(element: Element): string | null {
  const styleAlignment = /(?:^|;)\s*text-align\s*:\s*(left|center|right|justify|start|end)\b/i.exec(
    element.getAttribute("style") ?? "",
  )?.[1];
  const value = (
    styleAlignment ??
    element.getAttribute("align") ??
    element.getAttribute("data-align") ??
    ""
  ).toLowerCase();
  if (value === "start") return "left";
  if (value === "end") return "right";
  return ALLOWED_TEXT_ALIGNMENTS.has(value) ? value : null;
}

function normalizeTextAlignments(root: ParentNode): void {
  root.querySelectorAll(`${ALIGNABLE_CONTENT_SELECTOR}, div`).forEach((element) => {
    const alignment = getTextAlignment(element);
    if (alignment) element.setAttribute("data-align", alignment);
  });

  Array.from(root.querySelectorAll("div"))
    .reverse()
    .forEach((element) => {
      const alignment = element.getAttribute("data-align");
      if (!alignment) return;
      element.querySelectorAll(ALIGNABLE_CONTENT_SELECTOR).forEach((child) => {
        if (!child.hasAttribute("data-align")) {
          child.setAttribute("data-align", alignment);
        }
      });
    });
}

export function sanitizeContentHtml(value: string): string {
  if (typeof DOMParser === "undefined") {
    return value.replace(/<script[\s\S]*?<\/script>/gi, "");
  }
  const document = new DOMParser().parseFromString(value, "text/html");
  normalizeTextAlignments(document.body);
  document.body.querySelectorAll("div").forEach((element) => {
    const alignment = element.getAttribute("data-align");
    if (element.querySelector("h1, h2, h3, p, ul, ol, blockquote")) {
      element.replaceWith(...Array.from(element.childNodes));
      return;
    }
    const paragraph = document.createElement("p");
    if (alignment) paragraph.setAttribute("data-align", alignment);
    paragraph.innerHTML = element.innerHTML;
    element.replaceWith(paragraph);
  });
  document.body.querySelectorAll("b, i").forEach((element) => {
    const replacement = document.createElement(element.tagName === "B" ? "strong" : "em");
    replacement.innerHTML = element.innerHTML;
    element.replaceWith(replacement);
  });
  const allowed = new Set([
    "P", "BR", "STRONG", "EM", "U", "H1", "H2", "H3", "UL", "OL", "LI", "BLOCKQUOTE", "A",
  ]);
  const alignable = ALIGNABLE_CONTENT_TAGS;
  const alignments = ALLOWED_TEXT_ALIGNMENTS;
  document.body.querySelectorAll(ALIGNABLE_CONTENT_SELECTOR).forEach((element) => {
    const alignment = element.getAttribute("data-align");
    if (alignment && alignments.has(alignment)) {
      element.setAttribute("style", `text-align: ${alignment}`);
    }
  });
  document.body.querySelectorAll("*").forEach((element) => {
    if (!allowed.has(element.tagName)) {
      element.replaceWith(...Array.from(element.childNodes));
      return;
    }
    Array.from(element.attributes).forEach((attribute) => {
      if (element.tagName === "A" && attribute.name === "href" && /^https?:\/\//i.test(attribute.value)) return;
      if (
        alignable.has(element.tagName) &&
        attribute.name === "style" &&
        /^text-align:\s*(left|center|right|justify)\s*;?$/i.test(attribute.value)
      ) {
        return;
      }
      if (
        alignable.has(element.tagName) &&
        attribute.name === "data-align" &&
        alignments.has(attribute.value)
      ) {
        return;
      }
      element.removeAttribute(attribute.name);
    });
  });
  return document.body.innerHTML;
}

/**
 * Clean HTML pasted from Word / Google Docs / web pages.
 *
 * Those sources emit presentational markup — styled <span>/<font> elements,
 * mso-* classes, <style> blocks, Office namespaces — none of which survive
 * sanitizeContentHtml's semantic whitelist. This converts the meaningful
 * styling into semantic tags first, then sanitizes.
 */
export function cleanPastedHtml(html: string): string {
  if (typeof DOMParser === "undefined") return sanitizeContentHtml(html);
  const doc = new DOMParser().parseFromString(html, "text/html");
  const body = doc.body;
  const styleOf = (el: Element) => el.getAttribute("style") ?? "";

  // Google Docs wraps the whole fragment in <b style="font-weight:normal">.
  // Unwrap those so the entire paste doesn't become bold.
  body.querySelectorAll("b, strong").forEach((el) => {
    if (/font-weight\s*:\s*normal/i.test(styleOf(el))) {
      el.replaceWith(...Array.from(el.childNodes));
    }
  });

  // Normalize heading levels to the H1–H3 whitelist.
  body.querySelectorAll("h4, h5, h6").forEach((el) => {
    const h = doc.createElement("h3");
    h.innerHTML = el.innerHTML;
    el.replaceWith(h);
  });

  // Convert styled inline elements (span/font) into semantic tags.
  body.querySelectorAll("span, font").forEach((el) => {
    const style = styleOf(el);
    const bold =
      /font-weight\s*:\s*(bold|[6-9]00)/i.test(style) ||
      el.tagName === "FONT" && /bold/i.test(el.getAttribute("weight") ?? "");
    const italic = /font-style\s*:\s*italic/i.test(style);
    const underline = /text-decoration[^;]*underline/i.test(style);
    if (!bold && !italic && !underline) return;

    let inner = el.innerHTML;
    if (underline) inner = `<u>${inner}</u>`;
    if (italic) inner = `<em>${inner}</em>`;
    if (bold) inner = `<strong>${inner}</strong>`;
    const wrapper = doc.createElement("span");
    wrapper.innerHTML = inner;
    el.replaceWith(...Array.from(wrapper.childNodes));
  });

  // Word/Docs also emit presentational tags the whitelist drops — map the
  // common ones to semantic equivalents before sanitizing.
  body.querySelectorAll("strike, s").forEach((el) => {
    const s = doc.createElement("em");
    s.innerHTML = el.innerHTML;
    el.replaceWith(s);
  });

  const cleaned = sanitizeContentHtml(body.innerHTML);
  return cleaned.replace(/<!--[\s\S]*?-->/g, "");
}

export function highlightContentHtml(value: string, query: string): string {
  const document = new DOMParser().parseFromString(sanitizeContentHtml(value), "text/html");
  const normalizedQuery = query.trim();
  if (!normalizedQuery) return document.body.innerHTML;

  const escaped = normalizedQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(escaped, "gi");
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let node: Node | null;
  while ((node = walker.nextNode())) nodes.push(node as Text);

  nodes.forEach((textNode) => {
    const text = textNode.nodeValue ?? "";
    if (!pattern.test(text)) {
      pattern.lastIndex = 0;
      return;
    }
    pattern.lastIndex = 0;
    const fragment = document.createDocumentFragment();
    let lastIndex = 0;
    text.replace(pattern, (match, offset: number) => {
      fragment.append(text.slice(lastIndex, offset));
      const mark = document.createElement("mark");
      mark.textContent = match;
      fragment.append(mark);
      lastIndex = offset + match.length;
      return match;
    });
    fragment.append(text.slice(lastIndex));
    textNode.replaceWith(fragment);
  });
  return document.body.innerHTML;
}

export function countTextMatches(value: string, query: string): number {
  const text = new DOMParser()
    .parseFromString(sanitizeContentHtml(value), "text/html")
    .body.textContent ?? "";
  const normalizedQuery = query.trim();
  if (!normalizedQuery) return 0;
  return text.match(new RegExp(normalizedQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"))?.length ?? 0;
}
