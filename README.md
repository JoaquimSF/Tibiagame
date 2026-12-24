# Que item é esse?

Jogar: https://tibiajogos.netlify.app/

Jogos de adivinhação do mundo de Tibia, numa lan house de 2005, em homenagem ao RubinOT: item, monstro, preço, mapa e outfit do Tibia, relíquias, outfits e perguntas do RubinOT, e oito desafios que mudam todo dia, quatro deles no Caderno Rubinot.

- `site/` é o site inteiro, sem etapa de montagem. Tudo que entra na `main` passa pelos testes e vai para o ar sozinho.
- `netlify.toml` deixa o mesmo repositório pronto para o Netlify: importe o projeto pelo GitHub e publique, sem preencher nada.
- `firestore.rules` são as regras do banco (ranking, placar do dia e recados). Mudou aqui, cole também no console do Firebase.
- Para ver no computador: `node site/ferramentas/servidor.mjs` e abra http://localhost:8124
- Para testar: `cd site` e `node teste.mjs` (e os outros `teste-*.mjs`).

Fã-site não oficial, sem ligação com o RubinOT. RubinOT pertence à D'FATO GAMES (dados e imagens: wiki.rubinot.com). Tibia e suas imagens pertencem à CipSoft GmbH. Imagens via TibiaWiki. Mapa: tibiamaps.io (MIT).
