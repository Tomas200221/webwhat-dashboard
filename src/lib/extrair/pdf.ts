/* Lê o texto de um PDF em "células": pedaços de texto com posição.

   Porquê não usar simplesmente o extractText do unpdf: as notas de
   pagamento da webwhat? são impressas pelo Chrome com a fonte Inter e
   algarismos tabulares. Esses algarismos ficam no PDF como glifos de uso
   privado (U+E071…), e o pdf.js devolve-os como caracteres invisíveis —
   os valores desapareciam todos. Aqui convertem-se de volta.

   As células agrupam os itens da mesma linha que estão encostados uns
   aos outros; um espaço grande (colunas EMITENTE | CLIENTE, ou rótulo |
   valor) parte a linha em células diferentes. */

import { getDocumentProxy } from 'unpdf'

export interface Celula {
  texto: string
  x: number
  y: number // de cima para baixo (0 = topo da página)
  pagina: number
}

export interface TextoPdf {
  celulas: Celula[]
  linhas: string[] // células da mesma linha juntas, de cima para baixo
  avisos: string[]
}

const USO_PRIVADO: Record<number, string> = {
  0xe071: '0', 0xe072: '1', 0xe073: '2', 0xe074: '3', 0xe075: '4',
  0xe076: '5', 0xe077: '6', 0xe078: '7', 0xe079: '8', 0xe07a: '9',
  0xe088: '-', 0xe08b: '—', 0xe093: ',', 0xe094: '.', 0xee6b: '−',
}

function limpar(str: string, desconhecidos: Set<string>): string {
  let out = ''
  for (const c of str) {
    const n = c.codePointAt(0)!
    if (n >= 0xe000 && n <= 0xf8ff) {
      const m = USO_PRIVADO[n]
      if (m) out += m
      else desconhecidos.add('U+' + n.toString(16).toUpperCase())
    } else out += c
  }
  return out
}

interface Item { s: string; x: number; y: number; w: number; h: number }

export async function lerPdf(bytes: Uint8Array): Promise<TextoPdf> {
  const pdf = await getDocumentProxy(bytes)
  const desconhecidos = new Set<string>()
  const celulas: Celula[] = []
  const linhas: string[] = []
  const paginas = Math.min(pdf.numPages, 5)

  for (let p = 1; p <= paginas; p++) {
    const page = await pdf.getPage(p)
    const altura = page.getViewport({ scale: 1 }).height
    const tc = await page.getTextContent()
    const itens: Item[] = []
    for (const raw of tc.items as Array<{ str?: string; transform?: number[]; width?: number; height?: number }>) {
      if (typeof raw.str !== 'string' || !raw.transform) continue
      const s = limpar(raw.str, desconhecidos)
      if (!s.trim()) continue
      itens.push({ s, x: raw.transform[4], y: altura - raw.transform[5], w: raw.width ?? 0, h: Math.abs(raw.transform[3]) || 10 })
    }

    // Agrupar por linha (tolerância de 3pt na vertical)
    itens.sort((a, b) => a.y - b.y || a.x - b.x)
    const grupos: Item[][] = []
    for (const it of itens) {
      const g = grupos[grupos.length - 1]
      if (g && Math.abs(g[0].y - it.y) <= 3) g.push(it)
      else grupos.push([it])
    }

    for (const g of grupos) {
      g.sort((a, b) => a.x - b.x)
      const daLinha: Celula[] = []
      let atual: { texto: string; x: number; fim: number } | null = null
      for (const it of g) {
        const espaco = atual ? it.x - atual.fim : 0
        if (atual && espaco < Math.max(18, it.h * 2.2)) {
          atual.texto += espaco > it.h * 0.15 && !atual.texto.endsWith(' ') && !it.s.startsWith(' ') ? ' ' + it.s : it.s
          atual.fim = it.x + it.w
        } else {
          if (atual) daLinha.push({ texto: atual.texto, x: atual.x, y: g[0].y, pagina: p })
          atual = { texto: it.s, x: it.x, fim: it.x + it.w }
        }
      }
      if (atual) daLinha.push({ texto: atual.texto, x: atual.x, y: g[0].y, pagina: p })
      for (const c of daLinha) c.texto = c.texto.replace(/\s+/g, ' ').trim()
      const validas = daLinha.filter((c) => c.texto)
      celulas.push(...validas)
      if (validas.length) linhas.push(validas.map((c) => c.texto).join('   '))
    }
  }

  const avisos: string[] = []
  if (desconhecidos.size) avisos.push(`O PDF tem ${desconhecidos.size} símbolo(s) que não consegui ler (${[...desconhecidos].slice(0, 6).join(', ')}). Confirma os valores.`)
  if (!celulas.length) avisos.push('O PDF não tem texto (deve ser uma digitalização). Preenche à mão ou ativa a leitura por IA.')
  return { celulas, linhas, avisos }
}
