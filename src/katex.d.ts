// Минимальное описание типов KaTeX (используем только renderToString)
declare module 'katex' {
  const katex: {
    renderToString(tex: string, options?: { displayMode?: boolean; throwOnError?: boolean; strict?: string | boolean }): string;
  };
  export default katex;
}
