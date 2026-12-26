export const translations = {
  en: {
    sections: {
      experience: "Experience",
      projects: "Projects",
      skills: "Skills",
      contact: "Contact",
    },
    home: {
      role: "Full-Stack Developer",
      name: "Daniel Hurník",
      bio: "Full-stack developer from Ostrava, five years into building SaaS platforms and web apps. React and TypeScript on the front, .NET and Node.js behind it, with AI built into how I work.",
      languages: "Languages",
      spoken: "Czech, English, Russian",
      location: "Ostrava, CZ · Hybrid / Remote",
      linkedin: "LinkedIn",
      github: "GitHub",
      resumePage: "/resume-en.html",
      resumeUrl: "/resume-en.pdf",
      resumeRead: "Read the CV",
      resumeLabel: "Download PDF",
      resumeClose: "Close the CV",
      loading: "Firing up the furnace",
    },
    experience: {
      sectionLabel: "Work Experience",
      partTime: "Earlier",
      stack: "Tech stack",
      highlights: "Highlights",
      positions: [
        {
          title: "AI-Powered Full-Stack Developer",
          company: "ITIXO",
          meta: "Ostrava · Hybrid · Contract",
          period: "May 2026 – Present",
          skills: ["C#", ".NET", "Entity Framework", "React", "TypeScript", "SQL", "REST APIs", "AI Integration"],
          link: { label: "See Screentix", url: "https://www.screentix.cz/", preview: "/screentix-en.webp" },
          advancements: ["A product in live use", "Startup-style team", "Full-stack ownership"],
          description: `- My main work is Screentix, a platform that runs the screens in conferences, shops, restaurants and offices from one dashboard
- Pair a TV with a code, design a layout, schedule it to the minute and publish: every screen changes within seconds
- It ran 40+ screens at Update Conference in Prague, a three-day event with more than 1,000 people
- We work like a startup: I move between the .NET back end, the React front end, the data model and deployment, and have a say in scope and technical direction
- Coding agents are part of my everyday work, from the first draft to review`,
        },
        {
          title: "Freelance Full-Stack Developer",
          company: "Self-employed",
          meta: "Remote · Project-based",
          period: "Aug 2025 – Present",
          skills: ["React", "Next.js", "TypeScript", "Node.js", "Express", "Prisma", "PostgreSQL", "Supabase", "Tailwind CSS"],
          advancements: ["End-to-end project ownership", "Client communication", "Scoping and estimation"],
          description: `- Main clients so far: Daddy's Garage and SVX, alongside my main job
- Daddy's Garage, in progress: a complete redesign for a seller of premium and sports cars, with a blog and an admin where the client manages cars, articles and texts
- It runs on React, Express and PostgreSQL, sends pages with their data straight from the server, and brings over 65 articles from the old WordPress site
- SVX: contract work on the company's administration system. They handed me issues, and I solved them in their existing code
- I take a project from the first conversation and estimate through to deployment and handover`,
        },
        {
          title: "Frontend Developer",
          company: "First Information Systems, s.r.o.",
          meta: "Ostrava · On-site · Full-time",
          period: "Feb 2023 – Aug 2025",
          skills: ["React", "TypeScript", "Tailwind CSS", "Redux", "Jest", "Webpack", "Vite", "TanStack Query"],
          link: { label: "See RSV.online", url: "https://rsv.online/en/", preview: "/rsv.webp" },
          advancements: ["A budgeting app from scratch", "Much faster builds", "Mentoring QA testers"],
          description: `- Worked on RSV.online, the platform where construction companies run a project from the first bid to the warranty: budgets, schedules, documents and approvals
- Five of the top 10 construction companies manage their projects in it
- Delivered a new budgeting application, built from scratch and used by major clients including ČEZ and SKANSKA
- One of five front-end developers in a team of ten that built three products on the platform
- Moved the build from Webpack to Vite, which made it much faster, and wrote a GitHub Action that announces pull requests in Microsoft Teams
- Introduced bug report templates and testing guidelines, and mentored junior QA testers`,
        },
        {
          title: "Frontend Developer",
          company: "Webdevel s.r.o.",
          meta: "Ostrava · On-site · Full-time",
          period: "Nov 2021 – Jan 2023",
          skills: ["Vue.js", "Laravel", "PHP", "MySQL", "WordPress", "Bootstrap", "Sass", "Git"],
          advancements: ["Project management", "Hiring process", "Client-facing work", "Mentoring juniors"],
          description: `- Built application front ends in Vue.js from wireframes and designs, with partial backend work in Laravel
- Maintained live websites including hosting, DNS, WordPress and e-commerce platforms
- Took part in hiring by assessing candidates for technical and team fit
- Worked directly with clients to gather requirements and align solutions with expectations`,
        },
      ],
      partTimeJobs: [
        { role: "Bartender", company: "Ypsilon s.r.o.", period: "2020 – 2021" },
        { role: "Replenishment Analyst", company: "D-SPORT s.r.o.", period: "2018 – 2019" },
      ],
    },
    skills: {
      groups: {
        frontend: "Frontend",
        backend: "Backend & Data",
        ai: "AI & Automation",
        tooling: "Tooling & Workflow",
      },
    },
    projects: {
      wip: "In progress",
      prototype: "Prototype",
      private: "The code is private for now",
      live: "Live site",
      code: "Code",
      joke: "you're already here dummy",
      demo: {
        open: "Try the demo",
        name: "demo",
        steps: "Things to try",
        newTab: "Open in a new tab",
        close: "Close the demo",
        loading: "Loading the demo",
        /** In the same order as `items`. Null while a project has no demo. */
        guides: [
          {
            steps: [
              "Watch a ticket turn into a map of the code it affects",
              "Open Queries at the bottom to read the graph queries it ran",
              "Open Trace to see how long each step and model call took",
            ],
            note: "A recording of a real run on my own computer.",
          },
          {
            steps: [
              "Tap Continue with Google, then join the board games and say hello in the chat",
              "Hold the map to drop a pin, then wait for someone to join",
              "Switch to a quiet night and see what the app offers",
            ],
            note: "Made-up people and no server. The map is a sketch; the phone app has a real one.",
          },
          {
            steps: [
              "Take the tofu run in Jobs and collect the pay a second later",
              "Buy an engine upgrade and watch the car's rating go up",
              "Race a rival and follow the gap corner by corner",
            ],
            note: "The real app. The Go server's rules run in this page and the timers are 60 times faster.",
          },
          {
            steps: [
              "Follow the green button: hit the paywall, get a key, buy a report",
              "Set a $0.50 limit, then try to read the $1.50 benchmark",
              "Ask about hydrogen compressors and watch the publisher's side",
            ],
            note: "The project's real rules, with a made-up knowledge base and no real money.",
          },
          {
            steps: [
              "Hover over a match score, or tap it, to see the reasons",
              "Search for Java backend and see the ranking change",
              "In Saved, track the Tramvaj 99 job and see why it stops you",
            ],
            note: "The real screens and ranking, with invented jobs and companies.",
          },
        ],
      },
      items: [
        {
          title: "Blast Radius",
          description: "Paste a ticket, point it at a git repository, and get a brief: which code will likely change, what depends on it and what could go wrong. Everything runs on your own computer, the language model included.",
          points: [
            "A LangGraph agent that pauses for a person's approval and survives a crash",
            "A Neo4j code graph combined with full-text and vector search",
            "Plain code checks the model's plan and sends it back if it names something that does not exist",
          ],
        },
        {
          title: "ThirdSpace",
          description: "A mobile app that brings people together. My close friends say it's easier to find a relationship than friends these days, and I want to change that with this app. Drop a pin where you're heading, and someone nearby can join you.",
          points: [
            "Expired meetups and their chats are deleted within minutes",
            "The database never stores where a user is, only the venue",
            "Tested with ten people tapping Join on the last five seats at the same instant: exactly five get in",
          ],
        },
        {
          title: "Hairpin",
          description: "An idle racing game about Japanese mountain passes. Work a job, spend the money on your car, race another player's saved build down the mountain and climb the ladder.",
          points: [
            "The Go server decides every race, price and reward, so the app cannot cheat",
            "Tests that attack the game's economy, including with simultaneous requests",
            "8-bit cars drawn from code, with seven bodies and seven liveries",
          ],
        },
        {
          title: "paid-mcp-gate",
          description: "Turns a knowledge base into a paid service for AI agents. Searching is free, reading costs money, and an agent can buy a whole document or only the passages it needs.",
          points: [
            "Prepaid accounts, with a price limit on each purchase",
            "A license and a citation come with every delivery",
            "A dashboard with revenue and the questions the knowledge base could not answer",
          ],
        },
        {
          title: "2LLazy",
          description: "A job-search and application tracker for developers. It collects postings from public job boards and company hiring systems, ranks them and follows each application through to the interview.",
          points: [
            "Scores each job by title, keywords, city, level, date and salary, and shows the reasons",
            "The rules are fixed and readable, and the ranking learns from what you save and hide",
            "Works without API keys or paid services",
          ],
        },
        {
          title: "Portfolio",
          description: "This site: an Ostrava ironworks you can explore. Every landmark holds a section and the train carries my projects, by day or by night, in English or Czech.",
          points: [
            "Every building, wagon and worker is modelled in code",
            "The same content opens as plain panels when 3D is not available",
            "Five things are hidden around the works. The cat is one of them",
          ],
        },
      ],
    },
    contact: {
      intro: "Have a project for me, or just a question? Drop me a line.",
      emailLabel: "Email",
      phoneLabel: "Phone",
    },
    nav: {
      en: "EN",
      cs: "CS",
      skip: "Skip to content",
      sections: "Sections",
      light: "Switch to day",
      dark: "Switch to night",
    },
    eggs: {
      cat: "You found the cat. It runs this place.",
      duck: "Quack. Try explaining the bug to me out loud.",
      permon: "A permoník! Miners say they knock before trouble. So do my tests.",
      whistle: "Toot! The projects are running on time.",
      ufo: "They came for the source code.",
      found: "found",
      all: "That's all five. You'd make a good tester.",
    },
    game: {
      play: "Explore on foot",
      leave: "Overview",
      hint: "WASD to walk, move the mouse to look around. E or a click uses things, Shift runs, Space jumps.",
      hintTouch: "Walk with the stick. Drag anywhere else to look around. Signposts show the way.",
      jump: "Jump",
      discovered: "discovered",
      complete: "You've seen it all. The red phone box is by the mine tower.",
      job: "Ask Daniel about",
      look: "Look at",
      call: "Call Daniel",
      cv: "Take the CV",
      cvTaken: "Here you go, one CV. Hot off the furnace.",
      talk: "Say hi",
      lift: "Look at a button to choose a floor",
      /** On the buttons of the lift, in the order of the jobs. */
      floors: ["ITIXO", "Self-employed", "FirstIS", "Webdevel"],
      ground: "Ground",
      trolleyUp: "Ride the trolley to the top",
      trolleyDown: "Ride the trolley down",
      eggs: { cat: "Pet the cat", duck: "Ask the duck", permon: "Talk to the permoník", whistle: "Blow the whistle", ufo: "Wave at the visitors" },
      talks: [
        "Welcome to the works! The wagons carry Daniel's projects, the lift goes up to the jobs. And do pet the cat.",
        "Every platform is a different year, each with its own Daniel. The newest job is at the top.",
        "These four stoves hold the skills. The gauges are for show. Nobody measures TypeScript in degrees.",
        "Need Daniel? The red phone box works. The little fellow under the tower only knocks.",
      ],
    },
    tour: {
      hint: "Click a landmark, drag to look around, or scroll to take the tour.",
      hintTouch: "Tap a landmark, or drag to look around.",
      previous: "Previous",
      next: "Next",
      close: "Back to the overview",
      overview: "Overview",
    },
  },
  cs: {
    sections: {
      experience: "Zkušenosti",
      projects: "Projekty",
      skills: "Dovednosti",
      contact: "Kontakt",
    },
    home: {
      role: "Full-Stack Developer",
      name: "Daniel Hurník",
      bio: "Full-stack vývojář z Ostravy, už pět let stavím SaaS platformy a webové aplikace. React a TypeScript na frontendu, .NET a Node.js za ním a AI zapojená přímo do vývoje.",
      languages: "Jazyky",
      spoken: "Čeština, angličtina, ruština",
      location: "Ostrava, CZ · Hybridně / Na dálku",
      linkedin: "LinkedIn",
      github: "GitHub",
      resumePage: "/resume-cs.html",
      resumeUrl: "/resume-cs.pdf",
      resumeRead: "Přečíst životopis",
      resumeLabel: "Stáhnout PDF",
      resumeClose: "Zavřít životopis",
      loading: "Roztápíme vysokou pec",
    },
    experience: {
      sectionLabel: "Pracovní zkušenosti",
      partTime: "Dřívější praxe",
      stack: "Technologie",
      highlights: "Přínosy",
      positions: [
        {
          title: "AI-Powered Full-Stack Developer",
          company: "ITIXO",
          meta: "Ostrava · Hybridně · Na smlouvu",
          period: "Květen 2026 – Současnost",
          skills: ["C#", ".NET", "Entity Framework", "React", "TypeScript", "SQL", "REST APIs", "AI Integrace"],
          link: { label: "Prohlédnout Screentix", url: "https://www.screentix.cz/", preview: "/screentix-cs.webp" },
          advancements: ["Produkt v ostrém provozu", "Tým jako ve startupu", "Full-stack odpovědnost"],
          description: `- Hlavně pracuji na Screentixu, platformě, která z jednoho místa řídí obrazovky na konferencích, v obchodech, restauracích a kancelářích
- Televizi spárujete kódem, připravíte layout, naplánujete ho na minutu přesně a po publikování se obrazovky změní během pár sekund
- Screentix řídil přes 40 obrazovek na třídenní Update Conference v Praze, kam přišlo více než 1000 lidí
- Fungujeme jako startup: pohybuji se mezi backendem v .NET, frontendem v Reactu, datovým modelem i nasazením a mluvím do rozsahu a technického směru
- Kódovací agenty používám každý den, od prvního návrhu po review`,
        },
        {
          title: "Freelance Full-Stack Developer",
          company: "Samostatná výdělečná činnost",
          meta: "Na dálku · Projektově",
          period: "Srpen 2025 – Současnost",
          skills: ["React", "Next.js", "TypeScript", "Node.js", "Express", "Prisma", "PostgreSQL", "Supabase", "Tailwind CSS"],
          advancements: ["Kompletní vedení projektů", "Komunikace s klienty", "Scoping a odhady"],
          description: `- Hlavní klienti jsou zatím Daddy's Garage a SVX, vedle mé hlavní práce
- Daddy's Garage, ve vývoji: kompletní redesign webu pro prodejce prémiových a sportovních aut, s blogem a administrací, kde si klient spravuje auta, články i texty
- Běží na Reactu, Expressu a PostgreSQL, stránky posílá ze serveru rovnou s daty a převádí 65 článků ze starého WordPressu
- SVX: kontraktní práce na administračním systému firmy. Dostával jsem konkrétní úkoly a řešil je v jejich stávajícím kódu
- Projekt vedu od prvního rozhovoru a odhadu až po nasazení a předání`,
        },
        {
          title: "Frontend Developer",
          company: "First Information Systems, s.r.o.",
          meta: "Ostrava · Na místě · Plný úvazek",
          period: "Únor 2023 – Srpen 2025",
          skills: ["React", "TypeScript", "Tailwind CSS", "Redux", "Jest", "Webpack", "Vite", "TanStack Query"],
          link: { label: "Prohlédnout RSV.online", url: "https://rsv.online/", preview: "/rsv.webp" },
          advancements: ["Rozpočtová aplikace od nuly", "Výrazně rychlejší buildy", "Mentoring QA testerů"],
          description: `- Vyvíjel jsem RSV.online, platformu, ve které stavební firmy řídí projekt od nabídky až po záruku: rozpočty, harmonogramy, dokumenty i schvalování
- Své projekty v ní řídí pět z TOP 10 stavebních firem
- Podílel jsem se na nové rozpočtové aplikaci, která vznikla od nuly a používají ji významní klienti včetně ČEZ a SKANSKA
- Byl jsem jedním z pěti frontend vývojářů v desetičlenném týmu, který na platformě stavěl tři produkty
- Převedl jsem build z Webpacku na Vite, čímž se výrazně zrychlil, a napsal GitHub Action, která hlásí pull requesty do Microsoft Teams
- Zavedl jsem šablony pro hlášení chyb a postupy testování a vedl juniorní QA testery`,
        },
        {
          title: "Frontend Developer",
          company: "Webdevel s.r.o.",
          meta: "Ostrava · Na místě · Plný úvazek",
          period: "Listopad 2021 – Leden 2023",
          skills: ["Vue.js", "Laravel", "PHP", "MySQL", "WordPress", "Bootstrap", "Sass", "Git"],
          advancements: ["Správa projektů", "Nábor zaměstnanců", "Komunikace s klienty", "Mentoring juniorů"],
          description: `- Tvorba frontendu webových aplikací ve Vue.js podle grafických návrhů, s částečným přesahem do backendu v Laravelu
- Správa běžících webů včetně hostingu, DNS, WordPressu a e-commerce platforem
- Účast na náboru zaměstnanců: posouzení technické způsobilosti a zapadnutí do týmu
- Přímá komunikace s klienty, zjišťování požadavků a návrh odpovídajících řešení`,
        },
      ],
      partTimeJobs: [
        { role: "Barman", company: "Ypsilon s.r.o.", period: "2020 – 2021" },
        { role: "Analytik zásob", company: "D-SPORT s.r.o.", period: "2018 – 2019" },
      ],
    },
    skills: {
      groups: {
        frontend: "Frontend",
        backend: "Backend a data",
        ai: "AI a automatizace",
        tooling: "Nástroje a workflow",
      },
    },
    projects: {
      wip: "Ve vývoji",
      prototype: "Prototyp",
      private: "Kód je zatím neveřejný",
      live: "Web",
      code: "Kód",
      joke: "vždyť už tu jsi, ty trdlo",
      demo: {
        open: "Vyzkoušet demo",
        name: "demo",
        steps: "Co vyzkoušet",
        newTab: "Otevřít v nové záložce",
        close: "Zavřít demo",
        loading: "Demo se načítá",
        /** In the same order as `items`. Null while a project has no demo. */
        guides: [
          {
            steps: [
              "Sledujte, jak ze zadání vzniká mapa dotčeného kódu",
              "Dole otevřete Queries a přečtěte si dotazy do grafu",
              "V záložce Trace uvidíte, jak dlouho trval každý krok",
            ],
            note: "Záznam skutečného běhu na mém počítači.",
          },
          {
            steps: [
              "Klepněte na Continue with Google, přidejte se k deskovým hrám a napište do chatu",
              "Podržte místo na mapě, založte setkání a počkejte na hosta",
              "Přepněte na klidnou noc a podívejte se, co aplikace nabídne",
            ],
            note: "Lidé jsou vymyšlení a server tu není. Mapa je jen náčrt, v telefonu je skutečná.",
          },
          {
            steps: [
              "V záložce Jobs vezměte rozvoz tofu a za vteřinu si vyzvedněte výplatu",
              "Kupte vylepšení motoru a sledujte, jak stoupne hodnocení auta",
              "Zajeďte závod a sledujte náskok zatáčku po zatáčce",
            ],
            note: "Skutečná aplikace. Pravidla serveru v Go tu běží přímo ve stránce a čas plyne 60krát rychleji.",
          },
          {
            steps: [
              "Jděte za zeleným tlačítkem: narazte na paywall, získejte klíč a kupte dokument",
              "Nastavte limit 0,50 $ a zkuste otevřít zprávu za 1,50 $",
              "Zeptejte se anglicky na vodíkové kompresory a sledujte stranu vydavatele",
            ],
            note: "Skutečná pravidla projektu, vymyšlená znalostní báze a žádné skutečné peníze.",
          },
          {
            steps: [
              "Najeďte na shodu v procentech nebo na ni klepněte a uvidíte důvody",
              "Vyhledejte Java backend a sledujte, jak se pořadí změní",
              "V uložených (Saved) stiskněte Track u nabídky Tramvaj 99 a uvidíte, proč vás zastaví",
            ],
            note: "Skutečné obrazovky i řazení, jen nabídky a firmy jsou vymyšlené.",
          },
        ],
      },
      items: [
        {
          title: "Blast Radius",
          description: "Vložíte zadání, ukážete na git repozitář a dostanete rozbor: který kód se nejspíš změní, co na něm závisí a co se může pokazit. Všechno běží na vašem počítači, včetně jazykového modelu.",
          points: [
            "Agent v LangGraphu, který čeká na schválení člověkem a přežije i pád",
            "Graf kódu v Neo4j spojený s fulltextovým a vektorovým hledáním",
            "Plán modelu kontroluje běžný kód a vrátí ho, když zmiňuje něco, co neexistuje",
          ],
        },
        {
          title: "ThirdSpace",
          description: "Mobilní aplikace, která spojuje lidi. Podle mých blízkých kamarádů je dnes jednodušší najít si vztah než kamarády, a to chci touhle appkou změnit. Dáte na mapu špendlík, kam se chystáte, a někdo z okolí se k vám přidá.",
          points: [
            "Prošlá setkání i jejich chaty se během pár minut smažou",
            "Databáze nikdy neukládá polohu uživatele, jen místo setkání",
            "Vyzkoušeno na deseti lidech, kteří v jednu chvíli klepnou na posledních pět míst: dostane se jich přesně pět",
          ],
        },
        {
          title: "Hairpin",
          description: "Idle závodní hra o japonských horských silnicích. Vyděláte si v práci, peníze dáte do auta, pustíte se z hory proti uloženému autu jiného hráče a stoupáte žebříčkem.",
          points: [
            "O závodech, cenách i odměnách rozhoduje server v Go, takže aplikace nemůže podvádět",
            "Testy, které útočí na herní ekonomiku, i souběžnými požadavky",
            "8bitová auta kreslená kódem, sedm karoserií a sedm polepů",
          ],
        },
        {
          title: "paid-mcp-gate",
          description: "Udělá ze znalostní báze placenou službu pro AI agenty. Hledání je zdarma, čtení se platí a agent si může koupit celý dokument, nebo jen pasáže, které potřebuje.",
          points: [
            "Předplacené účty s cenovým limitem pro každý nákup",
            "S každým obsahem se dodává licence a citace",
            "Přehled příjmů a otázek, na které znalostní báze neměla odpověď",
          ],
        },
        {
          title: "2LLazy",
          description: "Nástroj na hledání práce a správu přihlášek pro vývojáře. Sbírá nabídky z veřejných pracovních portálů a náborových systémů firem, řadí je a sleduje každou přihlášku až k pohovoru.",
          points: [
            "Hodnotí nabídky podle názvu, klíčových slov, města, úrovně, data a mzdy a ukazuje důvody",
            "Pravidla jsou pevná a čitelná a pořadí se učí z toho, co si uložíte a skryjete",
            "Funguje bez API klíčů a placených služeb",
          ],
        },
        {
          title: "Portfolio",
          description: "Tento web: ostravské železárny, které si můžete projít. Každá stavba skrývá jednu sekci a vlak veze moje projekty, ve dne i v noci, česky i anglicky.",
          points: [
            "Každá budova, vagon i dělník jsou vymodelované v kódu",
            "Když 3D není k dispozici, stejný obsah se otevře v obyčejných panelech",
            "V areálu je schovaných pět věcí. Jednou z nich je kočka",
          ],
        },
      ],
    },
    contact: {
      intro: "Máte pro mě projekt, nebo se chcete jen na něco zeptat? Napište mi.",
      emailLabel: "E-mail",
      phoneLabel: "Telefon",
    },
    nav: {
      en: "EN",
      cs: "CS",
      skip: "Přejít na obsah",
      sections: "Sekce",
      light: "Přepnout na den",
      dark: "Přepnout na noc",
    },
    eggs: {
      cat: "Našli jste kočku. Šéfuje to tady ona.",
      duck: "Kvák. Zkus mi tu chybu vysvětlit nahlas.",
      permon: "Permoník! Horníkům prý klepe, než se něco stane. Moje testy taky.",
      whistle: "Húúú! Projekty jedou načas.",
      ufo: "Přiletěli si pro zdrojový kód.",
      found: "nalezeno",
      all: "To je všech pět. Byl by z vás dobrý tester.",
    },
    game: {
      play: "Projít se pěšky",
      leave: "Přehled",
      hint: "Chodíte klávesami WASD, rozhlížíte se myší. E nebo kliknutí něco udělá, Shift je běh, mezerník skok.",
      hintTouch: "Páčkou chodíte. Tažením kdekoli jinde se rozhlédnete. Cestu ukazují rozcestníky.",
      jump: "Skok",
      discovered: "objeveno",
      complete: "Viděli jste všechno. Červená telefonní budka stojí u těžní věže.",
      job: "Zeptat se Daniela na",
      look: "Prohlédnout si",
      call: "Zavolat Danielovi",
      cv: "Vzít si životopis",
      cvTaken: "Prosím, jeden životopis. Čerstvě z pece.",
      talk: "Pozdravit",
      lift: "Podívejte se na tlačítko patra",
      floors: ["ITIXO", "OSVČ", "FirstIS", "Webdevel"],
      ground: "Přízemí",
      trolleyUp: "Vyjet vozíkem nahoru",
      trolleyDown: "Sjet vozíkem dolů",
      eggs: { cat: "Pohladit kočku", duck: "Zeptat se kachničky", permon: "Promluvit s permoníkem", whistle: "Zapískat", ufo: "Zamávat návštěvě" },
      talks: [
        "Vítejte v železárnách! Vagony vezou Danielovy projekty, výtah jezdí nahoru k pracím. A pohlaďte kočku.",
        "Každá plošina je jiný rok a na každé je jiný Daniel. Nejnovější práce je úplně nahoře.",
        "V těchhle čtyřech ohřívačích jsou dovednosti. Ukazatele jsou jen na okrasu. TypeScript se ve stupních neměří.",
        "Sháníte Daniela? Červená budka funguje. Ten malý pod věží jenom klepe.",
      ],
    },
    tour: {
      hint: "Klikněte na stavbu, tažením se rozhlédněte, kolečkem myši spustíte prohlídku.",
      hintTouch: "Klepněte na stavbu nebo se tažením rozhlédněte.",
      previous: "Předchozí",
      next: "Další",
      close: "Zpět na přehled",
      overview: "Přehled",
    },
  },
} as const;

export type Copy = (typeof translations)[keyof typeof translations];
