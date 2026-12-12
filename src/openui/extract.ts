import { parseMessage } from "@openuidev/lang-core";

/**
 * Turns a gateway answer into bare OpenUI Lang for <Renderer>.
 * Cloud mode wraps the program in `]]>openui:content … ]]>openui:end` markers and a
 * ```openui-lang fence; local mode sends it bare. While streaming, a last line that
 * may be a marker or fence cut mid-way is held back.
 */
export function extractOpenUI(raw: string, { streaming = false } = {}): string {
  let body = parseMessage(raw, { streaming }).content;
  const fence = body.match(/^\s*```[^\n]*(\n|$)/);
  if (fence) {
    body = body.slice(fence[0].length);
    const close = body.lastIndexOf("```");
    if (close !== -1) body = body.slice(0, close);
    else if (streaming) body = body.replace(/\n?`{1,2}$/, "");
  } else if (streaming && /^\s*`{1,3}[^\n]*$/.test(body)) {
    return "";
  }
  return body.trim() === "" ? "" : body.replace(/\s+$/, "");
}
