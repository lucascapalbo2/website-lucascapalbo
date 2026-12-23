import { assertSentence } from "./voice";

export type Locale = "pt" | "en";

export type InspectCopy = {
  does: string;
  serves: string;
  parts: string[];
};

export type PieceCopy = {
  title: string;
  opening: string;
  body: string[];
  action: string;
  inspect: InspectCopy;
};

export type Piece = {
  id: "nubank" | "ajudme" | "couvert" | "antes";
  label: Record<Locale, string>;
  /** Its page on the App Store. */
  store?: string;
  pt: PieceCopy;
  en: PieceCopy;
};

export const door = {
  name: "Lucas Capalbo",
  pt: "Sou entusiasta de tecnologia, amante de código e vivo explorando IA, dentro e fora do Nubank. Minha história tá aqui embaixo.",
  en: "I’m a tech enthusiast who loves code and never stops exploring AI, at Nubank and on my own time. My story is right below.",
  /** Only where the objects can move. A still page would be promising something it does not have. */
  play: { pt: "Vai descendo, pode mexer em tudo.", en: "Scroll down, and play with anything you find." },
} as const;

export const closing = {
  pt: {
    title: "Me escreve.",
    opening:
      "Pode ser sobre trabalho, IA, código ou um restaurante que eu preciso conhecer.",
  },
  en: {
    title: "Write to me.",
    opening: "About work, AI, code, or a restaurant I need to try.",
  },
} as const;

export const pieces: Piece[] = [
  {
    id: "nubank",
    label: { pt: "Nubank", en: "Nubank" },
    pt: {
      title: "IA sem começar do zero.",
      opening:
        "No Nubank, criei o AI Enablement, a plataforma que governa e facilita o uso de IA. O que um time inventa, outro aproveita.",
      body: [
        "Quando alguém cria uma skill, a plataforma procura outras parecidas. Já temos mais de mil plugins e skills no catálogo.",
        "Entrei no Nubank em 2021 pra trabalhar com RPA e só depois fui pra IA. Hoje sou Lead Software Engineer.",
      ],
      action: "Por dentro do AI Enablement",
      inspect: {
        does: "No AI Enablement, um time publica um plugin ou uma skill e escolhe quem pode usar. Outros times podem aproveitar o que já passou por aprovação.",
        serves:
          "Engenheiros e colegas de outras áreas do Nubank.",
        parts: [
          "No console ficam as políticas, os acessos e o acompanhamento dos agentes de IA que os times usam. Fiz a interface em React e o backend em Clojure e Python.",
          "Agrupamos plugins e skills por função e área do banco.",
          "Quem não programa cria uma skill por um fluxo mais simples.",
        ],
      },
    },
    en: {
      title: "AI without starting from scratch.",
      opening:
        "At Nubank I created AI Enablement, the platform that governs AI across the bank and makes it easier to use. What one team invents, another can reuse.",
      body: [
        "When someone creates a skill, the platform looks for similar ones in the catalog. There are now over a thousand plugins and skills to choose from.",
        "I joined Nubank in 2021 to work on RPA and only later moved to AI. Today I’m a Lead Software Engineer.",
      ],
      action: "Inside AI Enablement",
      inspect: {
        does: "On AI Enablement, teams publish plugins and skills and decide who gets access. Other teams can reuse what has already been approved.",
        serves:
          "Engineers and colleagues from other areas of Nubank.",
        parts: [
          "The console brings together policies, access and monitoring for the AI agents teams use. I built the interface in React and the backend in Clojure and Python.",
          "We bundle plugins and skills by role and business unit.",
          "People who don’t code can create a skill through a simpler flow.",
        ],
      },
    },
  },
  {
    id: "ajudme",
    label: { pt: "Ajudme", en: "Ajudme" },
    pt: {
      title: "Minhas notas respondem.",
      opening:
        "Fiz o Ajudme pra montar um RAG do meu jeito. É um app de notas com um chat que busca pelo sentido e responde com o que eu escrevi.",
      body: [
        "Se a nota diz “reservar uma mesa pra sexta”, dá pra perguntar “que jantar eu marquei?”. O chat encontra, mesmo sem nenhuma palavra em comum.",
        "Escrevi a API por trás disso. Ela transforma cada nota em vetor, faz uma busca híbrida, por sentido e por palavra, e monta o contexto que vai pro modelo.",
      ],
      action: "Ver como o chat funciona",
      inspect: {
        does: "O Ajudme organiza as notas com tags e calendário e importa as que estavam em outro app. No chat, dá pra perguntar sobre as notas ou conversar com uma só.",
        serves:
          "Fiz pra mim e pra quem tem muito mais disposição pra anotar do que pra organizar pastas.",
        parts: [
          "Fiz o app em React Native e a API em Flask, com as notas guardadas no Azure Cosmos DB.",
          "Cada nota salva vira um vetor. Quando pergunto, a API compara os vetores e dá um peso extra pras palavras iguais.",
          "As notas mais próximas, no máximo cinco, viram o contexto da resposta. Se a resposta não estiver nelas, o chat é instruído a dizer que não achou, em vez de inventar.",
        ],
      },
    },
    en: {
      title: "My notes talk back.",
      opening:
        "I built Ajudme to make a RAG system my own way. It’s a notes app with a chat that searches by meaning and answers from what I’ve written.",
      body: [
        "If a note says “book a table for Friday,” I can ask “Do I have any dinner plans?” and the chat finds it, even though the two don’t share a single word.",
        "I wrote the API behind it. It turns each note into an embedding, runs a hybrid search, by meaning and by keyword, and builds the context the model gets.",
      ],
      action: "How the chat works",
      inspect: {
        does: "Ajudme organizes notes with tags and a calendar, and it can import the ones you have in another app. You can ask the chat about your notes or talk to just one.",
        serves:
          "I made it for myself and anyone else who would rather take notes than sort them into folders.",
        parts: [
          "I built the app in React Native and the API in Flask, with notes stored in Azure Cosmos DB.",
          "Every saved note becomes a vector. When I ask something, the API compares vectors and gives matching words extra weight.",
          "The closest notes, five at most, become the context for the reply. If the answer isn’t there, the chat is told to say so and not make one up.",
        ],
      },
    },
  },
  {
    id: "couvert",
    label: { pt: "Couvert", en: "Couvert" },
    store: "https://apps.apple.com/br/app/couvert/id6744262946",
    pt: {
      title: "Onde a gente come hoje?",
      opening:
        "Fiz o Couvert pra essa hora. É um app completo, com mapa, chat e diário, publicado na App Store e com gente usando de verdade.",
      body: [
        "São cerca de 2 mil restaurantes e bares de São Paulo, com 17 premiações e os favoritos de mais de 250 chefs e especialistas. Você conta a ocasião e o bairro, e o chat indica onde ir e explica por quê.",
        "Publiquei meu primeiro site com quase 12 anos: um de filmes, em HTML e CSS. O Couvert veio 14 anos depois, feito de noite e nos fins de semana, e foi meu primeiro app na App Store.",
      ],
      action: "Por dentro do Couvert",
      inspect: {
        does: "O Couvert ajuda antes, durante e depois da mesa: indica onde ir, combina a saída com os amigos e guarda o que cada um achou.",
        serves:
          "Quem gosta de sair pra comer e não quer escolher pela média de avaliações de desconhecidos.",
        parts: [
          "O guia tem mapa, busca, prêmios de cada ano e listas de chefs que dá pra seguir.",
          "O chat considera o pedido, o seu gosto, os prêmios e a distância. Ele aprende o que você conta, e dá pra apagar o que ele sabe.",
          "No diário, cada visita tem sua própria nota. As listas podem ser feitas a várias mãos.",
          "Dá pra ver por onde os amigos andaram e chamar o grupo pra sair.",
          "O app é em React Native, com widgets e atalhos da Siri no iPhone. A API é em FastAPI, na Azure.",
        ],
      },
    },
    en: {
      title: "Where are we eating tonight?",
      opening:
        "I made Couvert for that very moment. It’s a full app, with a map, a chat and a journal, live on the App Store and used by real people.",
      body: [
        "It covers about 2,000 restaurants and bars in São Paulo, follows 17 awards and gathers the favorites of over 250 chefs and food experts. Give the chat an occasion and a neighborhood, and it suggests where to go and says why.",
        "I published my first website when I was almost 12, a movie site in plain HTML and CSS. Couvert came 14 years later, built on nights and weekends, and was my first app on the App Store.",
      ],
      action: "Inside Couvert",
      inspect: {
        does: "Couvert helps before, during and after the meal: it suggests where to go, gets friends together and keeps track of what everyone thought.",
        serves:
          "People who love eating out and don’t want to choose by the average rating from a roomful of strangers.",
        parts: [
          "The guide has a map, search, each year’s awards and chefs’ lists you can follow.",
          "The chat weighs the request, your taste, awards and distance. It learns from what you tell it, and you can erase what it knows.",
          "In the journal, every visit gets its own rating. Friends can edit a list together.",
          "You can see where friends have been and invite the group out.",
          "The app is in React Native, with widgets and Siri shortcuts on iPhone. The API is in FastAPI, on Azure.",
        ],
      },
    },
  },
  {
    id: "antes",
    label: { pt: "Antes", en: "Before" },
    pt: {
      title: "Passei anos fazendo robôs.",
      opening:
        "Enquanto cursava Sistemas de Informação na USP, estagiei na Oxiteno e depois fui pra Nestlé. Foi lá que comecei a trabalhar com RPA, automatizando o que vinha antes do relatório.",
      body: [
        "Em 2021, levei isso pro Nubank e automatizei com RPA a portabilidade de investimentos (STVM), que passa ativos de uma corretora pra outra sem o cliente precisar vender nada. Conectada direto ao app, ela já atendeu milhões de pessoas.",
        "Também criei a plataforma de automação do banco, reconhecida pela UiPath em 2023. Os projetos de RPA já economizaram mais de um milhão de horas.",
      ],
      action: "Ver o que eu automatizava",
      inspect: {
        does: "Eu conectava sistemas e criava robôs pra tarefas repetitivas, primeiro no SAP e depois nas áreas de negócio do Nubank.",
        serves: "Equipes de operação e de negócio na Oxiteno, na Nestlé Brasil e no Nubank.",
        parts: [
          "Na Oxiteno, usava SQL pra consultar os dados e Tableau pra montar os relatórios.",
          "Na Nestlé, desenvolvia as automações e montava painéis no Power BI.",
          "No Nubank, a plataforma de automação coordena cerca de 100 mil execuções por dia em mais de 250 sistemas e agentes.",
          "Em uma semana, meu time refez um robô que tratava 6 mil itens por mês. Ele passou a dar conta de 123 mil.",
          "Também participei do primeiro projeto de RPA com IA do Nu Colômbia.",
        ],
      },
    },
    en: {
      title: "I spent years building bots.",
      opening:
        "While studying information systems at USP, I interned at Oxiteno and then joined Nestlé. That’s where I got into RPA, automating the work that went into a report.",
      body: [
        "In 2021 I took that to Nubank, where I used RPA to build the investment transfer feature (STVM). It moves assets from one brokerage to another without the customer having to sell anything. Connected directly to the app, it has served millions of people.",
        "I also created the bank’s automation platform, recognized by UiPath in 2023. The RPA projects have saved more than a million hours.",
      ],
      action: "What I automated",
      inspect: {
        does: "I connected systems and built bots for repetitive tasks, first in SAP and then for Nubank’s business teams.",
        serves: "Operations and business teams at Oxiteno, Nestlé Brazil and Nubank.",
        parts: [
          "At Oxiteno I queried data with SQL and built reports in Tableau.",
          "At Nestlé I wrote automations and built Power BI dashboards.",
          "At Nubank, the automation platform handles about 100,000 runs a day across more than 250 systems and agents.",
          "In one week, my team rebuilt a bot that processed 6,000 items a month. It went on to handle 123,000.",
          "I also worked on Nu Colombia’s first RPA project with AI.",
        ],
      },
    },
  },
];

for (const piece of pieces) {
  for (const locale of ["pt", "en"] as const) {
    assertSentence(piece[locale].title, `${piece.id}.${locale}.title`);
    assertSentence(piece[locale].opening, `${piece.id}.${locale}.opening`);
  }
}

for (const locale of ["pt", "en"] as const) {
  assertSentence(door[locale], `door.${locale}`);
  assertSentence(closing[locale].title, `closing.${locale}.title`);
}
