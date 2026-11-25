# VLibras

O VLibras é uma iniciativa do Governo Federal e do Laboratório de Aplicações de Vídeo Digital da Universidade Federal da Paraíba (LAVID/UFPB). O VemPraEJA mantém seus próprios controles de acessibilidade e integra o widget de tradução em Libras como um componente separado.

Ao ativar Libras, o navegador carrega o widget 6.0.0 e seus módulos JavaScript, imagens e fontes no VemPraEJA. O build oficial original fixava o caminho público no portal do fornecedor. Quando o portal mudou de geração, o módulo dinâmico desapareceu desse endereço. O build GEATI usa `publicPath: '/vlibras/'` e gera o carregador e seu módulo na mesma compilação.

- [Código do widget da geração 6](https://github.com/spbgovbr-vlibras/vlibras-web-browsers/tree/43249f10c3324496167b130cd393efc7d16f2268).
- [Código do player WebJS e arquivos do player correspondentes](https://github.com/spbgovbr-vlibras/vlibras-player-webjs/tree/b0ae2ce9b84d6a7e0bd7daefca613c0e90416510). Os cinco arquivos do player nesse commit coincidem com os arquivos do build oficial selecionado.
- [LGPL versão 3](../public/vlibras/LICENSE), [GPL versão 3](../public/vlibras/licenses/GPL-3.0.txt), [avisos da compilação](../public/vlibras/vlibras-plugin.chunk.js.LICENSE.txt), [licenças das dependências JavaScript](../public/vlibras/licenses/DEPENDENCIAS-JAVASCRIPT.txt) e [patches e lockfiles](../public/vlibras/source).

Os arquivos de fonte do widget mantêm seus próprios termos. A fonte Open Sans Semibold 1.10 traz copyright de 2011 da Google Corporation e usa a [Apache 2.0](../public/vlibras/licenses/OpenSans-Apache-2.0.txt). A família Rawline, derivada da Raleway, usa a [SIL OFL 1.1](../public/vlibras/licenses/Rawline-OFL-1.1.txt) e mantém o [aviso de copyright do projeto](../public/vlibras/licenses/Rawline-Copyright.txt). Os arquivos usados estão no código oficial do widget fixado acima.

O player Unity/WebGL é o [conjunto oficial fixado de junho de 2024](https://github.com/spbgovbr-vlibras/vlibras-portal/tree/f1ff36871e75b2a4e280834c07112b26b7f5719f/app/target), entregue pelo jsDelivr. A instalação GEATI não redistribui esses binários. O navegador precisa alcançar o CDN e os serviços oficiais de tradução e dicionário. O IFC e o GEATI devem validar essas conexões e o tratamento de dados.

As adaptações GEATI incluem o caminho público, a compilação com Dart Sass, a remoção da contagem de uso do widget, a troca dos endereços de homologação pelos serviços oficiais de produção e a troca da biblioteca de requisições antiga por `fetch` no tradutor. Para reproduzir o build JavaScript em Linux com Git e Docker, execute `sh scripts/vlibras/rebuild.sh /caminho/novo/vlibras-build`. Compare `widget-geati/` com os artefatos distribuídos.

Em homologação, entre na seleção de nível, ative **Tradução em Libras**, feche o menu e selecione o título da página. Confira se o avatar sinaliza o conteúdo e se houve resposta do tradutor oficial. Feche e reabra o painel e prossiga até o mapa com o recurso ativo.
