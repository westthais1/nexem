# Nexem

**15 minutos por dia para o ENEM.** Dez questões no nível do estudante, um tutor que dá pistas em vez de respostas e um caderno que traz os erros de volta até eles serem dominados.

![Nexem](public/og.png)

- Site: https://nexem.com.br
- Versão atual: **1.0** (veja o [CHANGELOG](CHANGELOG.md))
- Editor: [projeto no Lovable](https://lovable.dev/projects/d01fe974-1d0a-418f-b25b-4e024e89bd61)

## O que tem dentro

| Área | O que faz | Plano |
|---|---|---|
| Desafio Diário | 10 questões: 2 de aquecimento, 6 no nível do aluno, 2 de chefe final | Grátis |
| Caderno de Erros | Questões erradas voltam em 1, 3 e 7 dias; três acertos seguidos dominam | Grátis |
| Tutor Nex | Pistas e perguntas, nunca a resposta | Grátis: 3 a cada 24h · Pro: sem limite |
| Redação Inteligente | Correção de treino nas cinco competências, por texto ou foto | Grátis |
| Estatísticas e Raio-X | Evolução por área e o que mais cai na prova | Grátis |
| Meus Materiais | PDFs, notas e fotos viram resumo, flashcards e trilha | Grátis |
| Etapas de Maestria | 15 trilhas por matéria em três etapas | Pro |
| Prova Completa | Os dois dias do ENEM, 90 questões por dia | Pro |

## Tecnologia

React 19, TanStack Start, Tailwind 4 e Supabase. Regras puras e testadas ficam em `src/lib/*.ts`; o que decide recompensa ou gabarito roda em `src/lib/*.functions.ts`, no servidor. As decisões de arquitetura estão em [AGENTS.md](AGENTS.md).

## Desenvolvimento

```sh
bun install
bun run dev      # servidor local
bun test         # regras
bunx tsc --noEmit
bun run build
```

Tudo que entra na `main` sincroniza com o Lovable. Publicar no site é um passo separado, no editor.
