/* ==========================================================================
   Bruno Giubilei · portfolio
   Tiny i18n layer: English, Portuguese and Spanish.
   - Static markup is translated through data-i18n* attributes.
   - Dynamic strings are exposed through window.I18N.t(key, vars).
   - The choice is persisted in localStorage and broadcast as "langchange".
   ========================================================================== */

(function () {
  "use strict";

  var SUPPORTED = ["en", "pt", "es"];
  var LOCALES = { en: "en-US", pt: "pt-BR", es: "es-ES" };
  var STORAGE_KEY = "lang";

  var translations = {
    en: {
      "meta.title": "Bruno Giubilei · Backend Developer",
      "meta.description":
        "Backend developer with 15+ years of experience in ERP integrations, event-driven Java and data tooling - plus hands-on AI-assisted development since 2024.",
      "skip": "Skip to content",
      "lang.label": "Language",

      "nav.about": "About",
      "nav.skills": "Skills",
      "nav.projects": "Projects",
      "nav.experience": "Experience",
      "nav.ai": "AI",
      "nav.contact": "Contact",

      "hero.eyebrow": "Backend Developer · Minas Gerais, Brazil",
      "hero.lead": "I build reliable backends, ERP integrations and the data tools around them.",
      "hero.sub": "15+ years turning messy business processes into systems that just work.",
      "hero.github": "GitHub",
      "hero.linkedin": "LinkedIn",
      "hero.email": "Email",
      "hero.status": "open to new opportunities",

      "about.kicker": "01 · About",
      "about.title1": "Backend by trade,",
      "about.title2": "curious by default.",
      "about.p1":
        "I'm a backend developer with 15+ years of experience, based in São Sebastião do Paraíso, Minas Gerais, working remotely with teams across Brazil.",
      "about.p2":
        "I specialize in ERP integrations (Protheus), webhook and queue-based systems in Java, and data tooling with Python, Streamlit and PostgreSQL. I started my career modernizing an ERP and building integrations with e-commerce platforms, and later worked at TOTVS, Topcon and UP Vendas.",
      "about.p3":
        "I also work across the stack with React, TypeScript, C#, MongoDB, Elasticsearch, AWS and Linux. Right now I'm studying event-driven architecture with Kafka and improving my open source projects.",
      "about.p4":
        "AI has been part of my daily work since 2024: GitHub Copilot at TOTVS (adopted on my own initiative), Gemini at Topcon, and a company-wide Claude ecosystem at UP Vendas. Today I work model-agnostic - OpenCode with DeepSeek, SubQ and Nemotron - more interested in picking the right model for each task than in loyalty to one vendor.",
      "about.cta": "Open to new opportunities.",
      "about.ctaLink": "Let's talk →",

      "skills.kicker": "02 · Skills",
      "skills.title": "The tools I reach for.",
      "skills.backend": "Backend",
      "skills.ai": "AI in development",
      "skills.multiModel": "Multi-model workflows",
      "skills.promptContext": "Prompt & context engineering",
      "skills.aiReview": "AI code review",
      "skills.codingAgents": "Coding agents",
      "skills.messaging": "Messaging & events",
      "skills.integrations": "Integrations",
      "skills.data": "Data",
      "skills.frontend": "Frontend",
      "skills.devops": "DevOps & cloud",
      "skills.observability": "Observability & testing",
      "skills.desktop": "Desktop & UI",
      "skills.hmac": "HMAC signatures",
      "skills.consumerGroups": "Consumer groups",
      "skills.idempotency": "Idempotency",
      "skills.retryDlq": "Retry & DLQ",
      "skills.outbox": "Outbox pattern",
      "skills.advancedSql": "Advanced SQL",
      "skills.ecommerce": "E-commerce platforms",
      "skills.eventDriven": "Event-driven design",
      "skills.dataAnalysis": "Data analysis",
      "skills.responsive": "Responsive design",

      "projects.kicker": "03 · Projects",
      "projects.title": "Things I've built.",
      "projects.intro": "Curated repositories, refreshed automatically from GitHub.",
      "projects.all": "All projects",
      "projects.searchLabel": "Search projects",
      "projects.languageLabel": "Filter by language",
      "projects.sortLabel": "Sort projects",
      "projects.searchPlaceholder": "Search by name, tag or topic…",
      "projects.allLanguages": "All languages",
      "projects.sortFeatured": "Sort: featured first",
      "projects.sortUpdated": "Sort: recently updated",
      "projects.sortStars": "Sort: most stars",
      "projects.sortName": "Sort: name (A–Z)",
      "projects.countOne": "1 project",
      "projects.countMany": "{count} projects",
      "projects.countFiltered": "{shown} of {total} projects",
      "projects.empty": "No projects match those filters.",
      "projects.clear": "Clear filters",
      "projects.errorTitle": "I couldn't load the project list right now.",
      "projects.errorHint": "You can still browse everything on my GitHub profile.",
      "projects.errorAction": "Open GitHub profile",
      "projects.noscriptTitle": "The project list needs JavaScript to load.",
      "projects.noscriptLink": "Browse my repositories on GitHub instead.",

      "experience.kicker": "04 · Experience",
      "experience.title": "Where I've worked.",
      "experience.upVendasDates": "Feb 2025 – Nov 2026",
      "experience.topconDates": "May 2024 – Jan 2025",
      "experience.totvsDates": "Jun 2021 – May 2024",
      "experience.duzaniDates": "Oct 2011 – Jun 2021",
      "experience.upVendasRole": "Software Programmer",
      "experience.topconRole": "Remote Developer",
      "experience.totvsRole": "Software Developer",
      "experience.duzaniRole": "Developer",
      "experience.aiUpVendas": "AI: full Claude ecosystem embedded across the company",
      "experience.aiTopcon": "AI: Gemini for day-to-day problem solving",
      "experience.aiTotvs": "AI: GitHub Copilot adopted on my own initiative",

      "ai.kicker": "05 · AI in practice",
      "ai.title": "How I actually use AI.",
      "ai.intro":
        "I watched AI go mainstream while building software for 15+ years. Since 2024 it is a working tool, not a chatbot: from one assistant, to a whole company ecosystem, to multiple models side by side.",
      "ai.phase1": "Adopted on my own initiative to speed up ERP integration work.",
      "ai.phase2": "Used to untangle problems and explore fixes faster.",
      "ai.phase3Role": "Claude ecosystem",
      "ai.phase3": "The whole company worked inside one AI ecosystem: chat, code and review in the same flow.",
      "ai.phase4When": "2026 – now",
      "ai.phase4": "Multi-model by choice: comparing models per task instead of trusting a single vendor.",
      "ai.c1Title": "The right tool per phase",
      "ai.c1Text": "Autocomplete, chat, an agent ecosystem, multiple models: each stage solved a different bottleneck.",
      "ai.c2Title": "Context beats prompt",
      "ai.c2Text": "What you feed the model - code, docs, constraints - matters more than clever wording.",
      "ai.c3Title": "AI proposes, I validate",
      "ai.c3Text": "Every suggestion goes through review, tests and ownership. Nothing ships unread.",
      "ai.c4Title": "Multi-model by default",
      "ai.c4Text": "Different models for different jobs, with no lock-in to a single provider.",

      "contact.kicker": "06 · Contact",
      "contact.title": "Let's build something reliable.",
      "contact.lead":
        "I'm open to backend, integration and data engineering roles, remote or around Minas Gerais. The fastest way to reach me is email.",
      "contact.email": "Email",
      "contact.linkedin": "LinkedIn",
      "contact.github": "GitHub",

      "footer.copyright": "© {year} Bruno Giubilei. Built with plain HTML, CSS and JavaScript.",
      "footer.refreshed": "Data refreshed on {date}.",
      "footer.refreshedFallback": "Project data is refreshed automatically from GitHub.",
      "footer.source": "Site source",

      "card.featured": "Featured",
      "card.spotlight": "Flagship project",
      "card.languages": "Languages",
      "card.technologies": "Technologies",
      "card.updated": "Updated {when}",
      "card.archived": "Archived",
      "card.code": "Code",
      "card.demo": "Demo ↗",
      "card.codeAria": "View {name} source code on GitHub",
      "card.demoAria": "Open the live demo of {name}",
      "card.starsTitle": "GitHub stars",
      "card.languageTitle": "Primary language",
      "card.updatedTitle": "Last push",

      "theme.toDark": "Switch to dark theme",
      "theme.toLight": "Switch to light theme"
    },

    pt: {
      "meta.title": "Bruno Giubilei · Desenvolvedor Backend",
      "meta.description":
        "Desenvolvedor backend com mais de 15 anos de experiência em integrações com ERP, Java orientado a eventos e ferramentas de dados - além de uso prático de IA no desenvolvimento desde 2024.",
      "skip": "Pular para o conteúdo",
      "lang.label": "Idioma",

      "nav.about": "Sobre",
      "nav.skills": "Habilidades",
      "nav.projects": "Projetos",
      "nav.experience": "Experiência",
      "nav.ai": "IA",
      "nav.contact": "Contato",

      "hero.eyebrow": "Desenvolvedor Backend · Minas Gerais, Brasil",
      "hero.lead": "Construo backends confiáveis, integrações com ERP e as ferramentas de dados ao redor delas.",
      "hero.sub": "15+ anos transformando processos de negócio bagunçados em sistemas que simplesmente funcionam.",
      "hero.github": "GitHub",
      "hero.linkedin": "LinkedIn",
      "hero.email": "E-mail",
      "hero.status": "aberto a novas oportunidades",

      "about.kicker": "01 · Sobre",
      "about.title1": "Backend por ofício,",
      "about.title2": "curioso por padrão.",
      "about.p1":
        "Sou desenvolvedor backend com mais de 15 anos de experiência, morando em São Sebastião do Paraíso, Minas Gerais, e trabalhando remotamente com equipes de todo o Brasil.",
      "about.p2":
        "Me especializo em integrações com ERP (Protheus), sistemas baseados em webhooks e filas em Java, e ferramentas de dados com Python, Streamlit e PostgreSQL. Comecei a carreira modernizando um ERP e criando integrações com plataformas de e-commerce, e depois passei por TOTVS, Topcon e UP Vendas.",
      "about.p3":
        "Também trabalho em toda a stack com React, TypeScript, C#, MongoDB, Elasticsearch, AWS e Linux. Agora estou estudando arquitetura orientada a eventos com Kafka e melhorando meus projetos open source.",
      "about.p4":
        "A IA faz parte do meu trabalho diário desde 2024: GitHub Copilot na TOTVS (adotado por conta própria), Gemini na Topcon e o ecossistema Claude embarcado na empresa toda na UP Vendas. Hoje trabalho de forma agnóstica de modelo - OpenCode com DeepSeek, SubQ e Nemotron - mais interessado em escolher o modelo certo para cada tarefa do que em fidelidade a um fornecedor.",
      "about.cta": "Aberto a novas oportunidades.",
      "about.ctaLink": "Vamos conversar →",

      "skills.kicker": "02 · Habilidades",
      "skills.title": "As ferramentas que eu uso.",
      "skills.backend": "Backend",
      "skills.ai": "IA no desenvolvimento",
      "skills.multiModel": "Fluxos multi-modelo",
      "skills.promptContext": "Engenharia de prompt e contexto",
      "skills.aiReview": "Revisão de código com IA",
      "skills.codingAgents": "Agentes de código",
      "skills.messaging": "Mensageria e eventos",
      "skills.integrations": "Integrações",
      "skills.data": "Dados",
      "skills.frontend": "Frontend",
      "skills.devops": "DevOps e cloud",
      "skills.observability": "Observabilidade e testes",
      "skills.desktop": "Desktop e UI",
      "skills.hmac": "Assinaturas HMAC",
      "skills.consumerGroups": "Grupos de consumidores",
      "skills.idempotency": "Idempotência",
      "skills.retryDlq": "Retry e DLQ",
      "skills.outbox": "Padrão outbox",
      "skills.advancedSql": "SQL avançado",
      "skills.ecommerce": "Plataformas de e-commerce",
      "skills.eventDriven": "Design orientado a eventos",
      "skills.dataAnalysis": "Análise de dados",
      "skills.responsive": "Design responsivo",

      "projects.kicker": "03 · Projetos",
      "projects.title": "Coisas que eu construí.",
      "projects.intro": "Repositórios curados, atualizados automaticamente pelo GitHub.",
      "projects.all": "Todos os projetos",
      "projects.searchLabel": "Buscar projetos",
      "projects.languageLabel": "Filtrar por linguagem",
      "projects.sortLabel": "Ordenar projetos",
      "projects.searchPlaceholder": "Buscar por nome, tag ou tópico…",
      "projects.allLanguages": "Todas as linguagens",
      "projects.sortFeatured": "Ordenar: destaque primeiro",
      "projects.sortUpdated": "Ordenar: atualizados recentemente",
      "projects.sortStars": "Ordenar: mais estrelas",
      "projects.sortName": "Ordenar: nome (A–Z)",
      "projects.countOne": "1 projeto",
      "projects.countMany": "{count} projetos",
      "projects.countFiltered": "{shown} de {total} projetos",
      "projects.empty": "Nenhum projeto corresponde a esses filtros.",
      "projects.clear": "Limpar filtros",
      "projects.errorTitle": "Não consegui carregar a lista de projetos agora.",
      "projects.errorHint": "Você ainda pode ver tudo no meu perfil do GitHub.",
      "projects.errorAction": "Abrir perfil no GitHub",
      "projects.noscriptTitle": "A lista de projetos precisa de JavaScript para carregar.",
      "projects.noscriptLink": "Veja meus repositórios no GitHub.",

      "experience.kicker": "04 · Experiência",
      "experience.title": "Onde eu trabalhei.",
      "experience.upVendasDates": "fev 2025 – nov 2026",
      "experience.topconDates": "mai 2024 – jan 2025",
      "experience.totvsDates": "jun 2021 – mai 2024",
      "experience.duzaniDates": "out 2011 – jun 2021",
      "experience.upVendasRole": "Programador de Software",
      "experience.topconRole": "Desenvolvedor Remoto",
      "experience.totvsRole": "Desenvolvedor de Software",
      "experience.duzaniRole": "Desenvolvedor",
      "experience.aiUpVendas": "IA: ecossistema Claude completo embarcado na empresa toda",
      "experience.aiTopcon": "IA: Gemini na resolução de problemas do dia a dia",
      "experience.aiTotvs": "IA: GitHub Copilot adotado por conta própria",

      "ai.kicker": "05 · IA na prática",
      "ai.title": "Como eu uso IA de verdade.",
      "ai.intro":
        "Vi a IA virar mainstream enquanto construía software há mais de 15 anos. Desde 2024 ela é ferramenta de trabalho, não chatbot: de um único assistente, para um ecossistema na empresa toda, e agora vários modelos lado a lado.",
      "ai.phase1": "Adotado por conta própria para acelerar o trabalho de integração com ERP.",
      "ai.phase2": "Usado para destrinchar problemas e explorar correções mais rápido.",
      "ai.phase3Role": "Ecossistema Claude",
      "ai.phase3": "A empresa toda trabalhando dentro de um ecossistema de IA: chat, código e revisão no mesmo fluxo.",
      "ai.phase4When": "2026 – hoje",
      "ai.phase4": "Multi-modelo por escolha: comparando modelos por tarefa em vez de confiar em um único fornecedor.",
      "ai.c1Title": "A ferramenta certa por fase",
      "ai.c1Text": "Autocomplete, chat, ecossistema de agentes, vários modelos: cada etapa resolveu um gargalo diferente.",
      "ai.c2Title": "Contexto vale mais que prompt",
      "ai.c2Text": "O que você entrega ao modelo - código, documentação, restrições - importa mais do que a frase bonita.",
      "ai.c3Title": "A IA propõe, eu valido",
      "ai.c3Text": "Toda sugestão passa por revisão, testes e responsabilidade. Nada vai para o ar sem leitura.",
      "ai.c4Title": "Multi-modelo por padrão",
      "ai.c4Text": "Modelos diferentes para trabalhos diferentes, sem lock-in de fornecedor.",

      "contact.kicker": "06 · Contato",
      "contact.title": "Vamos construir algo confiável.",
      "contact.lead":
        "Estou aberto a vagas de backend, integração e engenharia de dados, remoto ou perto de Minas Gerais. O jeito mais rápido de falar comigo é por e-mail.",
      "contact.email": "E-mail",
      "contact.linkedin": "LinkedIn",
      "contact.github": "GitHub",

      "footer.copyright": "© {year} Bruno Giubilei. Feito com HTML, CSS e JavaScript puros.",
      "footer.refreshed": "Dados atualizados em {date}.",
      "footer.refreshedFallback": "Os dados dos projetos são atualizados automaticamente pelo GitHub.",
      "footer.source": "Código do site",

      "card.featured": "Destaque",
      "card.spotlight": "Projeto principal",
      "card.languages": "Linguagens",
      "card.technologies": "Tecnologias",
      "card.updated": "Atualizado {when}",
      "card.archived": "Arquivado",
      "card.code": "Código",
      "card.demo": "Demo ↗",
      "card.codeAria": "Ver o código de {name} no GitHub",
      "card.demoAria": "Abrir a demo de {name}",
      "card.starsTitle": "Estrelas no GitHub",
      "card.languageTitle": "Linguagem principal",
      "card.updatedTitle": "Último push",

      "theme.toDark": "Mudar para o tema escuro",
      "theme.toLight": "Mudar para o tema claro"
    },

    es: {
      "meta.title": "Bruno Giubilei · Desarrollador Backend",
      "meta.description":
        "Desarrollador backend con más de 15 años de experiencia en integraciones con ERP, Java orientado a eventos y herramientas de datos - además de uso práctico de IA en el desarrollo desde 2024.",
      "skip": "Saltar al contenido",
      "lang.label": "Idioma",

      "nav.about": "Sobre mí",
      "nav.skills": "Habilidades",
      "nav.projects": "Proyectos",
      "nav.experience": "Experiencia",
      "nav.ai": "IA",
      "nav.contact": "Contacto",

      "hero.eyebrow": "Desarrollador Backend · Minas Gerais, Brasil",
      "hero.lead": "Construyo backends confiables, integraciones con ERP y las herramientas de datos que las rodean.",
      "hero.sub": "Más de 15 años convirtiendo procesos de negocio desordenados en sistemas que simplemente funcionan.",
      "hero.github": "GitHub",
      "hero.linkedin": "LinkedIn",
      "hero.email": "Email",
      "hero.status": "abierto a nuevas oportunidades",

      "about.kicker": "01 · Sobre mí",
      "about.title1": "Backend de oficio,",
      "about.title2": "curioso por naturaleza.",
      "about.p1":
        "Soy desarrollador backend con más de 15 años de experiencia, radicado en São Sebastião do Paraíso, Minas Gerais, y trabajando en remoto con equipos de todo Brasil.",
      "about.p2":
        "Me especializo en integraciones con ERP (Protheus), sistemas basados en webhooks y colas en Java, y herramientas de datos con Python, Streamlit y PostgreSQL. Empecé mi carrera modernizando un ERP y creando integraciones con plataformas de e-commerce, y luego pasé por TOTVS, Topcon y UP Vendas.",
      "about.p3":
        "También trabajo en todo el stack con React, TypeScript, C#, MongoDB, Elasticsearch, AWS y Linux. Ahora estoy estudiando arquitectura orientada a eventos con Kafka y mejorando mis proyectos open source.",
      "about.p4":
        "La IA es parte de mi trabajo diario desde 2024: GitHub Copilot en TOTVS (adoptado por iniciativa propia), Gemini en Topcon y el ecosistema de Claude embarcado en toda la empresa en UP Vendas. Hoy trabajo de forma agnóstica al modelo - OpenCode con DeepSeek, SubQ y Nemotron - más interesado en elegir el modelo correcto para cada tarea que en la fidelidad a un proveedor.",
      "about.cta": "Abierto a nuevas oportunidades.",
      "about.ctaLink": "Hablemos →",

      "skills.kicker": "02 · Habilidades",
      "skills.title": "Las herramientas que uso.",
      "skills.backend": "Backend",
      "skills.ai": "IA en el desarrollo",
      "skills.multiModel": "Flujos multi-modelo",
      "skills.promptContext": "Ingeniería de prompt y contexto",
      "skills.aiReview": "Revisión de código con IA",
      "skills.codingAgents": "Agentes de código",
      "skills.messaging": "Mensajería y eventos",
      "skills.integrations": "Integraciones",
      "skills.data": "Datos",
      "skills.frontend": "Frontend",
      "skills.devops": "DevOps y nube",
      "skills.observability": "Observabilidad y pruebas",
      "skills.desktop": "Escritorio y UI",
      "skills.hmac": "Firmas HMAC",
      "skills.consumerGroups": "Grupos de consumidores",
      "skills.idempotency": "Idempotencia",
      "skills.retryDlq": "Retry y DLQ",
      "skills.outbox": "Patrón outbox",
      "skills.advancedSql": "SQL avanzado",
      "skills.ecommerce": "Plataformas de comercio electrónico",
      "skills.eventDriven": "Diseño orientado a eventos",
      "skills.dataAnalysis": "Análisis de datos",
      "skills.responsive": "Diseño responsivo",

      "projects.kicker": "03 · Proyectos",
      "projects.title": "Cosas que he construido.",
      "projects.intro": "Repositorios curados, actualizados automáticamente desde GitHub.",
      "projects.all": "Todos los proyectos",
      "projects.searchLabel": "Buscar proyectos",
      "projects.languageLabel": "Filtrar por lenguaje",
      "projects.sortLabel": "Ordenar proyectos",
      "projects.searchPlaceholder": "Buscar por nombre, etiqueta o tema…",
      "projects.allLanguages": "Todos los lenguajes",
      "projects.sortFeatured": "Ordenar: destacados primero",
      "projects.sortUpdated": "Ordenar: actualizados recientemente",
      "projects.sortStars": "Ordenar: más estrellas",
      "projects.sortName": "Ordenar: nombre (A–Z)",
      "projects.countOne": "1 proyecto",
      "projects.countMany": "{count} proyectos",
      "projects.countFiltered": "{shown} de {total} proyectos",
      "projects.empty": "Ningún proyecto coincide con esos filtros.",
      "projects.clear": "Limpiar filtros",
      "projects.errorTitle": "No pude cargar la lista de proyectos ahora.",
      "projects.errorHint": "Todavía puedes ver todo en mi perfil de GitHub.",
      "projects.errorAction": "Abrir perfil de GitHub",
      "projects.noscriptTitle": "La lista de proyectos necesita JavaScript para cargarse.",
      "projects.noscriptLink": "Explora mis repositorios en GitHub.",

      "experience.kicker": "04 · Experiencia",
      "experience.title": "Dónde he trabajado.",
      "experience.upVendasDates": "feb 2025 – nov 2026",
      "experience.topconDates": "may 2024 – ene 2025",
      "experience.totvsDates": "jun 2021 – may 2024",
      "experience.duzaniDates": "oct 2011 – jun 2021",
      "experience.upVendasRole": "Programador de Software",
      "experience.topconRole": "Desarrollador Remoto",
      "experience.totvsRole": "Desarrollador de Software",
      "experience.duzaniRole": "Desarrollador",
      "experience.aiUpVendas": "IA: ecosistema Claude completo embarcado en toda la empresa",
      "experience.aiTopcon": "IA: Gemini para resolver problemas del día a día",
      "experience.aiTotvs": "IA: GitHub Copilot adoptado por iniciativa propia",

      "ai.kicker": "05 · IA en la práctica",
      "ai.title": "Cómo uso IA de verdad.",
      "ai.intro":
        "Vi la IA volverse mainstream mientras construía software durante más de 15 años. Desde 2024 es una herramienta de trabajo, no un chatbot: de un solo asistente, a un ecosistema en toda la empresa, y ahora varios modelos en paralelo.",
      "ai.phase1": "Adoptado por iniciativa propia para acelerar el trabajo de integración con ERP.",
      "ai.phase2": "Usado para desenredar problemas y explorar correcciones más rápido.",
      "ai.phase3Role": "Ecosistema Claude",
      "ai.phase3": "Toda la empresa trabajaba dentro de un ecosistema de IA: chat, código y revisión en el mismo flujo.",
      "ai.phase4When": "2026 – hoy",
      "ai.phase4": "Multi-modelo por elección: comparando modelos por tarea en lugar de confiar en un solo proveedor.",
      "ai.c1Title": "La herramienta correcta por fase",
      "ai.c1Text": "Autocompletado, chat, ecosistema de agentes, varios modelos: cada etapa resolvió un cuello de botella distinto.",
      "ai.c2Title": "El contexto vale más que el prompt",
      "ai.c2Text": "Lo que le das al modelo - código, documentación, restricciones - importa más que la frase ingeniosa.",
      "ai.c3Title": "La IA propone, yo valido",
      "ai.c3Text": "Toda sugerencia pasa por revisión, pruebas y responsabilidad. Nada sale sin ser leído.",
      "ai.c4Title": "Multi-modelo por defecto",
      "ai.c4Text": "Modelos diferentes para trabajos diferentes, sin dependencia de un solo proveedor.",

      "contact.kicker": "06 · Contacto",
      "contact.title": "Construyamos algo confiable.",
      "contact.lead":
        "Estoy abierto a puestos de backend, integración e ingeniería de datos, en remoto o cerca de Minas Gerais. La forma más rápida de contactarme es por email.",
      "contact.email": "Email",
      "contact.linkedin": "LinkedIn",
      "contact.github": "GitHub",

      "footer.copyright": "© {year} Bruno Giubilei. Hecho con HTML, CSS y JavaScript puros.",
      "footer.refreshed": "Datos actualizados el {date}.",
      "footer.refreshedFallback": "Los datos de los proyectos se actualizan automáticamente desde GitHub.",
      "footer.source": "Código del sitio",

      "card.featured": "Destacado",
      "card.spotlight": "Proyecto principal",
      "card.languages": "Lenguajes",
      "card.technologies": "Tecnologías",
      "card.updated": "Actualizado {when}",
      "card.archived": "Archivado",
      "card.code": "Código",
      "card.demo": "Demo ↗",
      "card.codeAria": "Ver el código de {name} en GitHub",
      "card.demoAria": "Abrir la demo de {name}",
      "card.starsTitle": "Estrellas en GitHub",
      "card.languageTitle": "Lenguaje principal",
      "card.updatedTitle": "Último push",

      "theme.toDark": "Cambiar al tema oscuro",
      "theme.toLight": "Cambiar al tema claro"
    }
  };

  var current = "en";

  function detectLanguage() {
    var stored = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      /* Storage may be unavailable. */
    }
    if (stored && SUPPORTED.indexOf(stored) !== -1) return stored;

    var browser = (navigator.language || "en").slice(0, 2).toLowerCase();
    return SUPPORTED.indexOf(browser) !== -1 ? browser : "en";
  }

  function t(key, vars) {
    var value = translations[current][key];
    if (value == null) value = translations.en[key];
    if (value == null) return key;

    if (vars) {
      value = value.replace(/\{(\w+)\}/g, function (match, name) {
        return vars[name] == null ? match : String(vars[name]);
      });
    }
    return value;
  }

  function apply() {
    var common = { year: String(new Date().getFullYear()) };

    document.querySelectorAll("[data-i18n]").forEach(function (element) {
      element.textContent = t(element.getAttribute("data-i18n"), common);
    });

    ["aria-label", "placeholder", "title", "alt"].forEach(function (attribute) {
      var dataAttribute = "data-i18n-" + attribute;
      document.querySelectorAll("[" + dataAttribute + "]").forEach(function (element) {
        element.setAttribute(attribute, t(element.getAttribute(dataAttribute), common));
      });
    });

    document.documentElement.lang = current;
    document.title = t("meta.title");

    var description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute("content", t("meta.description"));

    document.querySelectorAll("[data-lang]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.getAttribute("data-lang") === current));
    });
  }

  function setLanguage(language) {
    current = SUPPORTED.indexOf(language) === -1 ? "en" : language;
    try {
      localStorage.setItem(STORAGE_KEY, current);
    } catch (error) {
      /* Storage may be unavailable. */
    }
    apply();
    document.dispatchEvent(
      new CustomEvent("langchange", { detail: { lang: current, locale: LOCALES[current] } })
    );
  }

  function init() {
    current = detectLanguage();
    apply();

    document.querySelectorAll("[data-lang]").forEach(function (button) {
      button.addEventListener("click", function () {
        setLanguage(button.getAttribute("data-lang"));
      });
    });

    document.dispatchEvent(
      new CustomEvent("langchange", { detail: { lang: current, locale: LOCALES[current] } })
    );
  }

  window.I18N = {
    t: t,
    lang: function () {
      return current;
    },
    locale: function () {
      return LOCALES[current];
    },
    set: setLanguage,
    supported: SUPPORTED.slice()
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
