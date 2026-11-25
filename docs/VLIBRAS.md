# VLibras

O VLibras é uma iniciativa do Governo Federal e do Laboratório de Aplicações de Vídeo Digital da Universidade Federal da Paraíba (LAVID/UFPB). O VemPraEJA mantém seus próprios controles de acessibilidade e integra o widget de tradução em Libras como um componente separado.

O navegador carrega a [distribuição oficial](https://github.com/spbgovbr-vlibras/vlibras-portal/tree/f1ff36871e75b2a4e280834c07112b26b7f5719f/app) pelo jsDelivr na ativação do recurso. A integração está vinculada ao commit indicado, da geração 6, com verificação SHA-384 do carregador. Os executáveis do widget são entregues pela origem oficial via CDN. Este repositório contém o código da integração e os avisos de licença preservados.

- [Código do widget da geração 6](https://github.com/spbgovbr-vlibras/vlibras-web-browsers/tree/43249f10c3324496167b130cd393efc7d16f2268).
- [Código do player WebJS e arquivos do player correspondentes](https://github.com/spbgovbr-vlibras/vlibras-player-webjs/tree/b0ae2ce9b84d6a7e0bd7daefca613c0e90416510). Os cinco arquivos do player nesse commit coincidem com os arquivos do build oficial selecionado.
- [LGPL versão 3](../public/vlibras/LICENSE) e [avisos da distribuição oficial](https://github.com/spbgovbr-vlibras/vlibras-portal/tree/f1ff36871e75b2a4e280834c07112b26b7f5719f/app).

O navegador precisa alcançar `cdn.jsdelivr.net` e os serviços do VLibras usados pelo tradutor e pelo dicionário. O widget pode registrar uso junto ao serviço de estatísticas do VLibras. A validação das conexões e do tratamento de dados no ambiente institucional cabe ao GEATI e ao IFC. Em caso de atualização do widget, confira a origem e teste novamente a abertura, a tradução e a navegação com o recurso ativo.
