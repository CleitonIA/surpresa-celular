'use strict';
/* ============================================================
 * HISTÓRIA: etapas do campeonato e todos os diálogos.
 * Cada fala é [quem, texto]. "quem" pode ser:
 *   'murilo', 'chara', 'dg', 'angolano', 'boss', 'alek', 'matt', 'narrador'
 * Use {BOSS} no texto para inserir o nome do chefe final.
 * Para adicionar falas, basta incluir novas linhas nas listas.
 * Tom: zoeira entre amigos (duplo sentido e humor negro leve).
 * ============================================================ */

const STAGES = [
  { key: 'chara',    difficulty: 'FACIL',        scenery: 'RUAS DA CIDADE',   tracks: ['c1', 'c2', 'c3'] },
  { key: 'dg',       difficulty: 'MEDIA',        scenery: 'SAO PAULO',        tracks: ['a1', 'a2', 'a3'] },
  { key: 'angolano', difficulty: 'DIFICIL',      scenery: 'SAVANA AFRICANA',  tracks: ['g1', 'g2', 'g3'] },
  { key: 'boss',     difficulty: 'MUITO DIFICIL', scenery: 'MONTE HARUNA',      tracks: ['b1', 'b2', 'b3'] },
  { key: 'alek',     difficulty: 'IMPOSSIVEL',    scenery: 'DESAFIO SECRETO',   tracks: ['s1'], secret: true },
];

const STORY = {
  /* Abertura (NOVO JOGO) */
  opening: [
    ['narrador', 'Murilo sempre foi apaixonado por carros. Tão apaixonado que a família já desistiu de perguntar pela namorada.'],
    ['narrador', 'E existe um que não sai da cabeça dele: um Chevrolet Chevette. O carro dos sonhos dele e do mecânico, que vive desse carro.'],
    ['narrador', 'Certo dia, Murilo descobre um campeonato organizado entre amigos. E o grande prêmio é... um Chevette!'],
    ['murilo', 'Um Chevette?! Eu PRECISO desse carro. Pode me inscrever. Se eu morrer na pista, pelo menos morro feliz.'],
    ['narrador', 'Mas o caminho não vai ser fácil: Chara, DG, Angolano... e o próprio dono do Chevette estão na disputa.'],
  ],

  chara: {
    intro: [
      ['chara', 'Então você resolveu aparecer? Bem-vindo ao meu circuito, Murilo. Aqui é tudo inclusivo: todo mundo tem o direito de perder pra mim.'],
      ['murilo', 'Relaxa, Chara. Só vim buscar o que é meu.'],
      ['chara', 'Minha Brasília tem bandeira do arco-íris, adesivo de "AMOR É AMOR" e um motor que não respeita ninguém. Igualdade, mas na pista eu sou superior.'],
      ['murilo', 'Só não me pede pra empurrar por trás quando ela morrer na subida.'],
      ['chara', 'Hoje quem vai ficar atrás, cheirando o meu escapamento, é você, meu bem!'],
    ],
    pre: [
      null,
      [['chara', 'Sorte de principiante não dura pra sempre, Murilo! Igual a vida: um dia acaba, geralmente numa curva.'],
       ['murilo', 'Credo, Chara. Então eu vou ter sorte até o meu velório.'],
       ['chara', 'Pode deixar que eu levo flores. Coloridas, obviamente.']],
      [['chara', 'Última corrida, e logo na Parada da Paulista! Trouxe glitter, bandeira e três drag queens que torcem por mim. Hoje é dia de orgulho!'],
       ['murilo', 'E eu trouxe só a coragem e um seguro de vida vencido.'],
       ['chara', 'Então engole o meu glitter... digo, a minha poeira!']],
    ],
    lose: [['chara', 'Chegou atrás de novo? Pelo menos você é ótimo em ficar por baixo... da tabela!']],
    defeat: [
      ['chara', 'Tá bom, tá bom... você venceu. Mas ano que vem eu volto na Parada com um carro alegórico. Com turbo.'],
      ['murilo', 'Se ele tiver freio, já é melhor que a sua Brasília.'],
      ['chara', 'Freio é pra quem tem medo de ser feliz, Murilo.'],
    ],
  },

  dg: {
    intro: [
      ['dg', 'Ouvi dizer que você venceu o Chara. Não se empolga: comigo a história é outra, e geralmente termina no IML.'],
      ['murilo', 'Todo mundo fala isso antes de ver minha traseira, DG.'],
      ['dg', 'Ninguém quer ver a sua traseira, Murilo. Mas você vai ver a minha a corrida inteira.'],
      ['dg', 'Bem-vindo a Sampa! Na Marginal tem uma rampa por cima do Tietê. Se cair, relaxa: lá embaixo tem três sofás e um defunto pra te fazer companhia.'],
    ],
    pre: [
      null,
      [['dg', 'Hoje a serra tá lotada e cheia de túnel. Se raspar na parede, pelo menos o caixão já sai lacrado e o velório sai mais barato.'],
       ['murilo', 'Que alto astral, DG. Você faz bico de agente funerário?'],
       ['dg', 'Só no fim de semana. Paga bem e o cliente nunca reclama.']],
      [['dg', 'Agora é no elevado: reta comprida, túnel e trânsito. Aqui ninguém tem medo de morrer, tem medo é do preço do estacionamento.'],
       ['murilo', 'Pode deixar, eu enfio o pé no fundo e não tiro até o final.'],
       ['dg', 'Sempre desconfiei que você era desses.']],
    ],
    lose: [['dg', 'Viu só? Comigo a história é outra. Pode velar o seu orgulho, que eu pago a coroa de flores.']],
    defeat: [
      ['dg', 'Caramba... perdi. Vou pedir pra escreverem na minha lápide: "Morreu de vergonha na Marginal".'],
      ['murilo', 'Escreve também: "mas o carro era bonito".'],
    ],
  },

  angolano: {
    intro: [
      ['murilo', 'E aí, mano! Preparado pra competir de verdade?'],
      ['angolano', 'Então você é o sujeito que está vencendo todo mundo? Vamos ver se você mantém a fama. Ou a vida.'],
      ['murilo', 'A fama eu não sei. Mas o Chevette tá me esperando.'],
      ['angolano', 'Aqui a pista é da bicharada também. O último piloto que parou pra tirar foto de leão virou almoço. Sobrou o capacete e a selfie.'],
    ],
    pre: [
      null,
      [['angolano', 'Essas curvas do baobá já engoliram muito piloto bom. O baobá não: o crocodilo do rio do lado.'],
       ['murilo', 'Se o elefante entrar na frente, eu buzino!'],
       ['angolano', 'Se ele entrar na frente, você vira tapete. Mas um tapete bonito, pelo menos.']],
      [['angolano', 'Terra vermelha, poeira e manada atravessando. Quero ver esse carrinho aguentar uma pancada de rinoceronte.'],
       ['murilo', 'O carro aguenta. Quem não aguenta é a minha coluna.'],
       ['angolano', 'Relaxa: se der ruim, os urubus daqui são rapidinhos. Em meia hora não sobra nem a multa.']],
    ],
    lose: [['angolano', 'Aqui na savana quem manda sou eu, rapaz! Volta antes que as hienas sintam o cheiro da derrota.']],
    defeat: [
      ['angolano', 'Você merece respeito. Mas agora vai enfrentar o último piloto... Deixa o testamento pronto e a senha do celular anotada.'],
    ],
  },

  boss: {
    intro: [
      ['boss', 'Olha só quem chegou até aqui! Derrotou o Chara, o DG e até o Angolano... Mas acha mesmo que vai levar meu Chevette?'],
      ['murilo', 'Pode preparar a chave, porque hoje eu vou embora dirigindo esse carro!'],
      ['boss', 'Te espero no Japão, na serra do Monte Haruna, descendo de noite. Lá o guard-rail é só decoração: quem erra a curva chega no lago antes do resgate.'],
    ],
    pre: [
      null,
      [['boss', 'Ganhou uma? Foi pra você não ir embora triste. Agora são os grampos: quem erra a freada cai no lago, e os peixes de lá já conhecem gosto de piloto.'],
       ['murilo', 'Vai polindo o Chevette pra mim...'],
       ['boss', 'Eu dou polimento nele todo dia. Com carinho, bem devagarinho. Você nunca vai entender esse amor.']],
      [['narrador', 'A GRANDE FINAL. A descida inteira do Monte Haruna, três voltas. Tudo se decide agora.'],
       ['boss', 'Se você ganhar, o Chevette é seu. Se perder... vai a pé pra casa. Ou de rabecão, depende da curva.'],
       ['murilo', 'Pode deixar o tanque cheio pra mim!'],
       ['boss', 'Cheio eu deixo. O freio eu não garanto.']],
    ],
    lose: [['boss', 'O Chevette continua na minha garagem! Quer tentar de novo ou eu já ligo pra funerária?']],
    // A continuação ("Cuida bem desse carro...") acontece na cena da entrega das chaves (cutscene.js)
    defeat: [
      ['boss', 'É... não tem jeito. Você realmente conseguiu.'],
      ['murilo', 'Eu falei que ia conseguir!'],
    ],
  },

  /* CHEFE SECRETO: aparece depois dos créditos finais */
  alek: {
    // conversa logo depois da cena "CHEFE SECRETO DESBLOQUEADO"
    reveal: [
      ['narrador', 'Quando tudo parecia terminado... alguém apareceu no meio da noite. Pelo cheiro de cimento, a coisa era séria.'],
      ['alek', 'Então você é o tal do Murilo. O dono do Chevette mais falado da cidade.'],
      ['murilo', 'Quem é você?!'],
      ['alek', 'Meu nome é Alek. E eu vim buscar esse Chevette.'],
      ['murilo', 'Ah, é? E vai correr comigo com o quê?'],
      ['alek', 'Com isso aqui.'],
      ['narrador', 'Alek puxa da escuridão... um carrinho de mão.'],
      ['murilo', '...Um carrinho de mão? Isso aí é pra correr ou pra levar o corpo de quem perder?'],
      ['alek', 'As duas coisas. Ninguém nunca me venceu com ele. Se eu ganhar, o Chevette é meu.'],
      ['murilo', 'Fechado. Te espero na pista!'],
    ],
    intro: [
      ['alek', 'Chegou a hora, Murilo. O carrinho tá calibrado e a pá já tá na caçamba.'],
      ['murilo', 'Pra que uma pá?!'],
      ['alek', 'Pra enterrar a sua carreira. E, se precisar, o resto.'],
    ],
    pre: [null],
    lose: [['alek', 'Perdeu pra um carrinho de mão! E o melhor: já dá pra te levar direto pro cemitério nele.']],
    defeat: [
      ['alek', 'Impossível... ninguém nunca tinha vencido o meu carrinho.'],
      ['murilo', 'O Chevette continua comigo!'],
      ['alek', 'Tá bom, tá bom... Fica com esse carrinho de lembrança. Mas um dia eu volto. Com DOIS carrinhos.'],
    ],
  },
};

/* ============================================================
 * BLITZ DO MATT: falas da abordagem e das tentativas de suborno.
 * money e kiss têm várias respostas; uma é sorteada a cada vez.
 * ============================================================ */
const BLITZ_STORY = {
  stop: [
    ['matt', 'Encosta aí, piloto! Documento do carro e habilitação, por favor...'],
    ['murilo', 'Calma, seu guarda... dá pra gente conversar, né?'],
    ['matt', 'Conversar? Você passou voando na minha blitz! O último que fez isso hoje virou estatística. Me convence de que eu não devo te levar...'],
  ],
  burger: [
    ['murilo', 'Que tal um hambúrguer artesanal? Com cheddar e bacon...'],
    ['matt', '...Com CHEDDAR?! Meu cardiologista vai me matar, mas morro feliz. Tá liberado! Some daqui antes que eu mude de ideia!'],
  ],
  money: [
    [['murilo', 'E se eu te desse um dinheirinho pro café?'], ['matt', 'Tá me achando com cara de corrupto?! Vai pra viatura agora!']],
    [['murilo', 'Quanto custa pra esquecer que me viu?'], ['matt', 'Dinheiro?! Aqui é sério, rapaz! Agora, se fosse um lanche... TARDE DEMAIS, TÁ PRESO!']],
  ],
  kiss: [
    [['murilo', 'E se eu te desse um beijinho?'], ['matt', 'SAI PRA LÁ!!! Isso é desacato! Tá preso!']],
    [['murilo', 'Um beijo resolve? Eu sou carinhoso...'], ['matt', 'Guarda o carinho pro seu colega de cela! Algema nele!']],
  ],
};

/** Nome exibido para cada personagem nos diálogos */
function speakerName(who) {
  if (who === 'narrador') return '';
  if (who === 'murilo') return PLAYER_INFO.name;
  if (NPCS[who]) return NPCS[who].name;
  return RIVALS[who].name;
}

/* ============================================================
 * CLARA: por que ela vive atrapalhando o Murilo nas corridas.
 * Aparece na primeira vez que ela surge numa corrida (a corrida pausa).
 * ============================================================ */
const CLARA_STORY = {
  intro: [
    ['narrador', 'De repente, um bugre de praia azul-petróleo aparece buzinando no retrovisor... e passa voando pelo Murilo.'],
    ['clara', 'AÍ, MURILO! Lembra de mim? Copacabana, verão de 2019?'],
    ['murilo', '...Não?'],
    ['clara', 'Tu subiu com o carro no calçadão e passou POR CIMA da minha barraca de praia! Cadeira, guarda-sol, cooler de mate e um engradado INTEIRO de Guaravita. Tudo amassado!'],
    ['murilo', 'Ah... foi mal? Eu tava aprendendo a dirigir. Nem sabia onde era o freio.'],
    ['clara', 'Foi mal nada! Eu jurei no Arpoador, vendo o pôr do sol: vou devolver cada cadeira, cada guarda-sol e cada Guaravita... NO MEIO DAS TUAS CORRIDAS!'],
    ['clara', 'E se tu quiser que eu pare, vai ter que me ultrapassar. Coisa que tu não consegue nem com reza brava, mermão!'],
    ['murilo', 'Ótimo. Agora até a praia tá contra mim.'],
  ],
};
