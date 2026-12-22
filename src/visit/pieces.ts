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
  pt: "No Nubank, criei a plataforma que governa e facilita o uso de IA. Também fiz o Couvert, um guia dos restaurantes de São Paulo.",
  en: "I created the platform that governs AI at Nubank and makes it easier to use. I also made Couvert, a guide to São Paulo’s restaurants.",
} as const;

export const closing = {
  pt: {
    title: "Me escreve.",
    opening:
      "Pode ser sobre trabalho ou pra indicar um restaurante. Dessa vez eu anoto o nome.",
  },
  en: {
    title: "Write to me.",
    opening: "It can be about work, or just to recommend a restaurant. This time I’ll remember the name.",
  },
} as const;

export const pieces: Piece[] = [
  {
    id: "nubank",
    label: { pt: "Nubank", en: "Nubank" },
    pt: {
      title: "IA sem começar do zero.",
      opening:
        "Criei o AI Enablement, a plataforma que governa e facilita o uso de IA no Nubank. Com ela, um time aproveita o que outro já fez.",
      body: [
        "Quando alguém cria uma skill, a plataforma procura outras parecidas. Já temos mais de mil plugins e skills no catálogo.",
        "Entrei no Nubank em 2021 pra trabalhar com RPA e só depois fui pra IA. Hoje sou Lead Software Engineer e referência técnica pra cerca de 40 engenheiros.",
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
        "I created AI Enablement, the platform that governs AI at Nubank and makes it easier to use. With it, teams can build on each other’s work.",
      body: [
        "When someone creates a skill, the platform looks for similar ones in the catalog. There are now over a thousand plugins and skills to choose from.",
        "I joined Nubank in 2021 to work on RPA and only later moved to AI. Today I’m a Lead Software Engineer and the technical go-to for about 40 engineers.",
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
      title: "Eu sei que anotei isso.",
      opening:
        "Fiz o Ajudme porque quase sempre lembro do assunto de uma nota. Das palavras que usei, nem tanto.",
      body: [
        "Se eu anotar “reservar uma mesa pra sexta”, quero poder perguntar “que jantar eu marquei?”. O chat do Ajudme procura pelo sentido e responde com o que eu escrevi.",
        "Também dá pra conversar sobre uma nota só. Estou testando a versão de iPhone pelo TestFlight.",
      ],
      action: "Ver como o chat funciona",
      inspect: {
        does: "No Ajudme, organizo as notas com tags e calendário e posso importar as que estavam em outro app. Quando não sei onde anotei, pergunto no chat.",
        serves:
          "Fiz pra mim e pra quem tem muito mais disposição pra anotar do que pra organizar pastas.",
        parts: [
          "Fiz o app em React Native e a API em Flask, com as notas guardadas no Azure Cosmos DB.",
          "Cada nota salva vira um vetor. Quando pergunto, a API compara os vetores e dá um peso extra pras palavras iguais.",
          "As notas mais próximas, no máximo cinco, viram o contexto da resposta.",
        ],
      },
    },
    en: {
      title: "I know I wrote that down.",
      opening:
        "I built Ajudme because I can usually remember what a note was about. The exact words I used are another story.",
      body: [
        "If I write “book a table for Friday,” I want to be able to ask “What dinner did I plan?” Ajudme’s chat searches by meaning and answers with what I wrote.",
        "I can also chat about a single note. I’m testing the iPhone version on TestFlight.",
      ],
      action: "How the chat works",
      inspect: {
        does: "In Ajudme I organize notes with tags and a calendar, and I can import the ones I kept in another app. When I don’t know where I wrote something, I ask the chat.",
        serves:
          "I made it for myself and anyone else who would rather take notes than sort them into folders.",
        parts: [
          "I built the app in React Native and the API in Flask, with notes stored in Azure Cosmos DB.",
          "Every saved note becomes a vector. When I ask something, the API compares vectors and gives matching words extra weight.",
          "The closest notes, five at most, become the context for the reply.",
        ],
      },
    },
  },
  {
    id: "couvert",
    label: { pt: "Couvert", en: "Couvert" },
    store: "https://apps.apple.com/br/app/couvert/id6744262946",
    pt: {
      title: "Qual era o nome daquele lugar?",
      opening:
        "É só um amigo pedir uma indicação que eu esqueço todos os lugares onde já comi. Fiz o Couvert por isso, e ele virou um guia de São Paulo inteiro.",
      body: [
        "São cerca de 2 mil restaurantes e bares, com 17 premiações e os favoritos de mais de 250 chefs e especialistas. Conto a ocasião e o bairro, e o chat indica onde ir e explica por quê.",
        "Publiquei meu primeiro site com quase 12 anos. O Couvert veio 14 anos depois, feito em noites e fins de semana, e foi meu primeiro app na App Store.",
      ],
      action: "Por dentro do Couvert",
      inspect: {
        does: "O Couvert ajuda antes, durante e depois da mesa: indica onde ir, combina a saída com os amigos e guarda o que cada um achou.",
        serves:
          "Quem gosta de sair pra comer e não quer escolher pela média de avaliações de desconhecidos.",
        parts: [
          "O guia tem mapa, busca, prêmios de cada ano e listas de chefs que dá pra seguir.",
          "O chat considera o pedido, meu gosto, os prêmios e a distância. Ele aprende o que eu conto, e posso apagar o que ele sabe.",
          "No diário, cada visita tem sua própria nota. As listas podem ser feitas a várias mãos.",
          "Vejo por onde meus amigos andaram e chamo o grupo pra sair.",
          "O app é em React Native, com widgets e atalhos da Siri no iPhone. A API é em FastAPI, na Azure. Hoje somos dois no código.",
        ],
      },
    },
    en: {
      title: "What was that place called?",
      opening:
        "I made Couvert for the moment a friend asks where to eat and I forget every place I’ve ever been. It grew into a guide to all of São Paulo.",
      body: [
        "It covers about 2,000 restaurants and bars, with 17 awards and the favorites of over 250 chefs and food experts. I give the chat an occasion and a neighborhood, and it suggests where to go and says why.",
        "I published my first website when I was almost 12. Couvert came 14 years later, built on nights and weekends, and was my first app on the App Store.",
      ],
      action: "Inside Couvert",
      inspect: {
        does: "Couvert helps before, during and after the meal: it suggests where to go, gets friends together and keeps what everyone thought.",
        serves:
          "People who love eating out and don’t want to choose by the average rating from a roomful of strangers.",
        parts: [
          "The guide has a map, search, each year’s awards and chefs’ lists you can follow.",
          "The chat weighs the request, my taste, awards and distance. It learns from what I tell it, and I can erase what it knows.",
          "In the journal, every visit gets its own rating. Friends can edit a list together.",
          "I see where my friends have been and invite the group out.",
          "The app is in React Native, with widgets and Siri shortcuts on iPhone. The API is in FastAPI, on Azure. Today there are two of us writing the code.",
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
        "Em 2021, levei isso pro Nubank. Lá fiz com RPA a portabilidade de investimentos (STVM), que leva ativos de uma corretora pra outra sem o cliente precisar vender nada. Conectada direto ao app, ela já atendeu milhões de pessoas.",
        "Também fundei a plataforma de automação do banco, reconhecida pela UiPath em 2023. Os projetos de RPA já economizaram mais de um milhão de horas.",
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
        "In 2021 I took that to Nubank. There I used RPA to build investment transfers (STVM), which move assets from one brokerage to another without the customer having to sell anything. Connected directly to the app, they have served millions of people.",
        "I also founded the bank’s automation platform, recognized by UiPath in 2023. The RPA projects have saved more than a million hours.",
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
