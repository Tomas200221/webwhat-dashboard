import FormLogin from './FormLogin'

export const metadata = { title: 'Entrar' }

export default function Login({ searchParams }: { searchParams: { erro?: string } }) {
  return (
    <main className="login">
      <FormLogin semAcesso={searchParams.erro === 'sem-acesso'} />
    </main>
  )
}
