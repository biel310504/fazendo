# Painel de Estudos

Aplicativo local em Python criado a partir da planilha de estudos.

## Como rodar

No terminal, dentro desta pasta:

```powershell
python app.py
```

Depois abra:

```text
http://127.0.0.1:8501
```

## Acessar de outro computador na mesma rede

1. Rode o app no seu computador.
2. Descubra o IP local do seu computador com:

```powershell
ipconfig
```

3. Em outro computador ou celular na mesma rede Wi-Fi, abra:

```text
http://SEU-IP-LOCAL:8501
```

Exemplo:

```text
http://192.168.0.10:8501
```

Se o Windows pedir permissão de firewall para o Python, permita em rede privada.

## Publicar para acessar de qualquer lugar

Este projeto já está preparado para hospedagens Python que usam a variável `PORT`.

Configuração típica:

```text
Build command: deixe vazio
Start command: python app.py
```

Também existe um `Procfile` com:

```text
web: python app.py
```

Observação: o app salva os dados em `data/progresso.json`. Em hospedagens gratuitas, os dados podem ser apagados se o serviço reiniciar. Para uso definitivo na internet, o ideal é trocar esse arquivo por um banco de dados.

## O que ele faz

- Mostra um painel geral por matéria e módulo.
- Permite marcar estudo, revisão de 1 dia e revisão de 7 dias com símbolos.
- Salva acertos e erros por tópico.
- Calcula taxa de acertos e progresso.
- Exporta os dados em CSV ou JSON.

Os dados salvos ficam em:

```text
data/progresso.json
```
