# Publicar no Render grátis

Este projeto já está pronto para publicar no Render Free.

## O que você precisa

- Uma conta no Render.
- Uma conta no GitHub.
- Este projeto enviado para um repositório do GitHub.

## Passo a passo

1. Crie uma conta em:

```text
https://render.com
```

2. Crie um repositório no GitHub chamado, por exemplo:

```text
painel-de-estudos
```

3. Envie os arquivos desta pasta para esse repositório.

4. No Render, clique em:

```text
New > Web Service
```

5. Conecte sua conta GitHub e escolha o repositório `painel-de-estudos`.

6. Use estas configurações:

```text
Name: painel-de-estudos
Runtime: Python
Instance type: Free
Build command: deixe vazio
Start command: python app.py
```

7. Clique em:

```text
Deploy Web Service
```

Quando terminar, o Render vai gerar um link parecido com:

```text
https://painel-de-estudos.onrender.com
```

Esse link poderá ser aberto de qualquer máquina.

## Aviso importante

No Render grátis, o app pode dormir depois de alguns minutos sem uso. Ao abrir de novo, ele pode demorar um pouco para carregar.

O progresso atual é salvo em `data/progresso.json`. Em hospedagem gratuita, esse arquivo pode não ser uma solução definitiva para guardar dados para sempre. Para uso sério, o próximo passo é ligar o app a um banco gratuito.
