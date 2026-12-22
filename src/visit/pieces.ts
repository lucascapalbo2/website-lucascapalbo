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
  pt: "No Nubank, criei a plataforma que governa e facilita o uso de IA. Também fiz um app só pra lembrar onde comi bem.",
  en: "I created the platform that governs AI at Nubank and makes it easier to use. I also made an app just to keep track of my favorite restaurants.",
} as const;

export const closing = {
  pt: {
    title: "Essa ninguém fez ainda.",
    opening:
      "Pode me escrever sobre trabalho ou pra indicar um restaurante. Dessa vez eu anoto o nome.",
  },
  en: {
    title: "Nobody’s built this one yet.",
    opening: "Write to me about work, or just to recommend a restaurant. This time I’ll write the name down.",
  },
} as const;

export const pieces: Piece[] = [
  {
    id: "nubank",
    label: { pt: "Nubank", en: "Nubank" },
    pt: {
      title: "Alguém já fez essa integração?",
      opening:
        "Criei o AI Enablement, a plataforma que governa e facilita o uso de IA no Nubank. Queria que um time pudesse aproveitar o que outro já tinha feito.",
      body: [
        "Por isso, quando alguém cria uma skill, a plataforma procura outras parecidas. Já temos mais de mil plugins e skills no catálogo.",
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
      title: "Has anyone built this integration yet?",
      opening:
        "I created AI Enablement, the platform that governs AI at Nubank and makes it easier to use. I wanted teams to be able to build on each other’s work.",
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
        "Se eu anotar “reservar uma mesa pra sexta”, quero achar essa nota procurando por “jantar”. A busca do Ajudme leva em conta tanto as palavras quanto o sentido.",
        "Também posso fazer uma pergunta direto no chat. Estou testando a versão de iPhone pelo TestFlight.",
      ],
      action: "Ver como a busca funciona",
      inspect: {
        does: "Posso perguntar “o que combinei pra sexta?” e o Ajudme procura a resposta nas minhas anotações.",
        serves:
          "Fiz pra mim e pra quem tem muito mais disposição pra anotar do que pra organizar pastas.",
        parts: [
          "O app em React Native salva as notas por uma API que fiz em Flask.",
          "O Azure AI Search combina a busca por palavras com a comparação de vetores de texto.",
          "O chat usa os trechos encontrados como contexto pra gerar a resposta.",
        ],
      },
    },
    en: {
      title: "I know I wrote that down.",
      opening:
        "I built Ajudme because I can usually remember what a note was about. The exact words I used are another story.",
      body: [
        "If I write “book a table for Friday,” I want that note to come up when I search for “dinner.” Ajudme looks for matches in both wording and meaning.",
        "I can also ask a question in the chat. I’m testing the iPhone version on TestFlight.",
      ],
      action: "How search works",
      inspect: {
        does: "I can ask “What did I agree to do on Friday?” and Ajudme looks through my notes for the answer.",
        serves:
          "I made it for myself and anyone else who would rather take notes than sort them into folders.",
        parts: [
          "The React Native app saves notes through a Flask API I wrote.",
          "Azure AI Search combines keyword matches with vector similarity.",
          "The chat uses the passages it finds as context for its reply.",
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
        "É só um amigo pedir uma indicação que eu esqueço o nome de todos os restaurantes onde já comi. Foi por isso que fiz o Couvert.",
      body: [
        "Registro a visita, dou uma nota e escrevo o que pediria de novo. Na hora de indicar um lugar, posso mandar uma lista inteira.",
        "Publiquei meu primeiro site com quase 12 anos. O Couvert veio 14 anos depois, feito em noites e fins de semana. É meu primeiro app na App Store.",
      ],
      action: "Por dentro do Couvert",
      inspect: {
        does: "O Couvert é um diário de restaurantes. Dá pra consultar visitas passadas, montar listas e trocar recomendações com amigos.",
        serves:
          "Quem gosta de sair pra comer e prefere a indicação de um amigo à média de avaliações de desconhecidos.",
        parts: [
          "Fiz o app em React Native, com uma API em Flask na Azure. Ele usa a localização do celular pra encontrar o restaurante.",
          "Cada visita tem sua própria avaliação. Posso voltar ao mesmo lugar e mudar de opinião.",
          "Criei um servidor MCP pra que agentes de IA possam consultar os dados do app.",
        ],
      },
    },
    en: {
      title: "What was that place called?",
      opening:
        "I made Couvert for the moment a friend asks where to eat and I forget the name of every restaurant I’ve ever been to.",
      body: [
        "I log each visit, give it a rating and jot down what I’d order again. Next time someone asks, I can send a whole list.",
        "I published my first website when I was almost 12. Couvert came 14 years later, built on nights and weekends. It’s my first app on the App Store.",
      ],
      action: "Inside Couvert",
      inspect: {
        does: "Couvert is a restaurant journal. I can look up past visits, make lists and trade recommendations with friends.",
        serves:
          "People who would take a friend’s recommendation over the average rating from a roomful of strangers.",
        parts: [
          "I built the app in React Native, with a Flask API on Azure. It uses the phone’s location to find the restaurant.",
          "I rate each visit separately, so I can go back and change my mind.",
          "I wrote an MCP server that lets AI agents query the app’s data.",
        ],
      },
    },
  },
  {
    id: "antes",
    label: { pt: "Antes", en: "Before" },
    pt: {
      title: "Comecei pelos relatórios.",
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
      title: "I started with reports.",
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
