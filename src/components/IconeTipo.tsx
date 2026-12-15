import type { TipoDoc } from '@/lib/tipos'
import { IcoDespesas, IcoDocumentos, IcoOrcamentos, IcoReceber, IcoCheck } from './Icones'

const MAPA: Record<TipoDoc, { Ico: (p: { className?: string }) => JSX.Element; cor: string }> = {
  nota_pagamento: { Ico: IcoReceber, cor: 'verde' },
  fatura: { Ico: IcoDocumentos, cor: 'verde' },
  recibo: { Ico: IcoCheck, cor: '' },
  orcamento: { Ico: IcoOrcamentos, cor: 'escuro' },
  despesa: { Ico: IcoDespesas, cor: 'ocre' },
}

export default function IconeTipo({ tipo }: { tipo: TipoDoc }) {
  const { Ico, cor } = MAPA[tipo]
  return <span className={`chip-ico ${cor}`}><Ico /></span>
}
