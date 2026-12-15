/* "Tónica Premiada, Lda." → "TP" */
export function iniciais(nome: string | null | undefined): string {
  if (!nome) return '?'
  const palavras = nome.replace(/,?\s*(lda|unipessoal|sa|s\.a)\.?$/i, '').split(/\s+/).filter((p) => p.length > 2 || /^[A-ZÁÉÍÓÚ]/.test(p))
  const a = palavras[0]?.[0] ?? nome[0]
  const b = palavras.length > 1 ? palavras[palavras.length - 1][0] : palavras[0]?.[1] ?? ''
  return (a + b).toUpperCase()
}
