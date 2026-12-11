import config from "../../../scripts/utils/config.js";
import { clickCopy } from "../../../scripts/features/click-copy.js";

class Footer {
    constructor() {
        this.footer = document.getElementById("footer");
    }

    init() {
        if (!this.footer) return;
        this.#render();
        this.#setYear();
        this.#setLocalTime();
        this.#setCopy();
        this.#downloadCV();
    }

    #render() {
        const info = this.footer.querySelector("#info");
        const social = this.footer.querySelector("#social");
        const stats = this.footer.querySelector("#stats");
        if (!info || !social || !stats) return;

        const isSubpage = this.footer.dataset.subpage === "true";
        const basePath = isSubpage ? "../../" : "";
        const infoItems = config.info?.items;
        const infoLen = infoItems?.length ?? 0;

        let infoHtml = `<h2 data-i18n="${config.info?.title?.i18n ?? ""}">${config.info?.title?.h2 ?? ""}</h2><div class="info-container">`;

        for (let i = 0; i < infoLen; i++) {
            const item = infoItems[i];
            const isCV = item.i18n === "shared.cv";
            if (isCV && isSubpage) continue;
            const rawHref = item.href;
            const hrefVal = rawHref && !isCV && !rawHref.startsWith("http") && !rawHref.startsWith("mailto:") && !rawHref.startsWith("tel:") ? `${basePath}${rawHref}` : isCV ? null : rawHref;
            const hrefAttr = isCV ? 'href="#"' : hrefVal != null ? `href="${hrefVal}"` : "";
            const idAttr = item.icon === "copy" ? 'id="copy-mail"' : "";
            const i18nAttr = item.i18n ? `data-i18n="${item.i18n}"` : "";
            const targetAttr = !isCV && item.href?.startsWith("http") ? 'target="_blank"' : "";
            const relAttr = targetAttr ? 'rel="noopener noreferrer"' : "";

            infoHtml += `
                <div class="list">
                    <svg class="icon" aria-hidden="true" focusable="false"><use href="${basePath}sources/svgs/sprite.svg#${item.icon}"></use></svg>
                    <a ${idAttr} ${hrefAttr} ${targetAttr} ${relAttr} class="source" ${i18nAttr}>${item.text}</a>
                    ${item.i18n === "shared.localtime" ? '<span id="localtime"></span>' : ""}
                </div>`;
        }

        infoHtml += "</div>";
        info.innerHTML = infoHtml;

        const socialItems = config.social?.items;
        const socialLen = socialItems?.length ?? 0;
        let socialHtml = `<h2 data-i18n="${config.social?.title?.i18n ?? ""}">${config.social?.title?.h2 ?? ""}</h2><div class="buttons-container">`;

        for (let i = 0; i < socialLen; i++) {
            const item = socialItems[i];
            const rawHref = item.href;
            const hrefVal = rawHref && !rawHref.startsWith("http") && !rawHref.startsWith("mailto:") && !rawHref.startsWith("tel:") ? `${basePath}${rawHref}` : rawHref;
            const hrefAttr = hrefVal != null ? `href="${hrefVal}"` : "";
            const targetAttr = item.target && !rawHref?.startsWith("mailto:") && !rawHref?.startsWith("tel:") ? `target="${item.target}"` : "";
            const relAttr = targetAttr && item.rel ? `rel="${item.rel}"` : "";

            socialHtml += `
                <div class="button-item">
                    <a ${hrefAttr} ${targetAttr} ${relAttr} class="${item.class}">
                        <svg aria-hidden="true" focusable="false"><use href="${basePath}sources/svgs/sprite.svg#${item.icon}"></use></svg>
                        ${item.i18n ? `<span data-i18n="${item.i18n}">${item.text}</span>` : item.text}
                    </a>
                </div>`;
        }

        socialHtml += "</div>";
        social.innerHTML = socialHtml;

        stats.innerHTML = `
            <h2 data-i18n="shared.stats">Estadísticas</h2>
            <div class="image-stats">
                <img data-i18n="shared.github-stats" data-i18n-attr="alt" class="img"
                loading="lazy" alt="GitHub statistics for Carlos Tormo">
                <a href="https://github.com/CarlostcDev" target="_blank" rel="noopener noreferrer" hidden>GitHub · CarlostcDev</a>
            </div>`;

        const statsImage = stats.querySelector("img");
        const statsFallback = stats.querySelector(".image-stats a");
        statsImage.addEventListener("error", () => {
            statsImage.remove();
            statsFallback.hidden = false;
        }, { once: true });
        statsImage.src = "https://raw.githubusercontent.com/CarlostcDev/CarlostcDev.github.io/HEAD/sources/profile/github-stats.svg";
    }

    #setYear() {
        const year = this.footer.querySelector("#year");
        if (!year) return;
        year.textContent = String(new Date().getFullYear());
    }

    #setLocalTime() {
        const clock = this.footer.querySelector("#localtime");
        if (!clock) return;

        const timeFormatter = new Intl.DateTimeFormat("es-ES", {
            timeZone: "Europe/Madrid",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });

        const updateTime = () => {
            clock.textContent = timeFormatter.format(new Date());
        };

        updateTime();
        setInterval(updateTime, 1000);
    }

    #setCopy() {
        clickCopy("copy-mail");
    }

    #downloadCV() {
        const download = this.footer.querySelector('[data-i18n="shared.cv"]');
        if (this.footer.dataset.subpage === "true" || !download || download.dataset.cvInitialized === "true") return;
        download.dataset.cvInitialized = "true";

        download.addEventListener("click", (e) => {
            e.preventDefault();

            const pdf = window.pdfMake;
            const main = document.querySelector("#main");

            if (!pdf || !main) {
                console.error("PDFMake o el contenido del portafolio no está disponible.");
                return;
            }

            const normalize = element => (element?.textContent || "").replace(/\s+/g, " ").trim();
            const getText = (root, selector) => normalize(root.querySelector(selector));
            const getItems = (root, selector) => Array.from(root.querySelectorAll(selector)).map(normalize).filter(Boolean);
            const getUrl = element => element?.href || "";
            const formatUrl = url => url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
            const unique = items => [...new Set(items.filter(Boolean))];

            const root = document.documentElement;
            const theme = getComputedStyle(root);
            const isDark = root.classList.contains("dark-theme");
            const language = root.lang || "en";

            const toHex = values => `#${values.map(value => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0")).join("")}`;
            const toRgb = color => color.slice(1).match(/.{2}/g).map(value => parseInt(value, 16));

            const parseColor = (value, fallback) => {
                value = value.trim();

                if (/^#[0-9a-f]{6}$/i.test(value)) return value;

                if (/^#[0-9a-f]{3}$/i.test(value)) {
                    return `#${value.slice(1).split("").map(character => character.repeat(2)).join("")}`;
                }

                if (/^rgba?\(/i.test(value)) {
                    const values = value.match(/\d+(?:\.\d+)?/g)?.map(Number);
                    if (values?.length >= 3 && (values.length === 3 || values[3] >= 0.95)) {
                        return toHex(values.slice(0, 3));
                    }
                }

                return fallback;
            };

            const readColor = (property, fallback) => parseColor(theme.getPropertyValue(property), fallback);

            const primary = readColor("--primary", "#2cc8dd");
            const secondary = readColor("--secondary", "#138797");
            const gray = readColor("--gray", "#283337");
            const dark = readColor("--dark", "#1a1f22");
            const black = readColor("--black", "#000a0c");
            const light = readColor("--light", isDark ? "#ffffff" : "#131313");

            const mix = (first, second, amount) => {
                const firstRgb = toRgb(first);
                const secondRgb = toRgb(second);
                return toHex(firstRgb.map((value, index) => value * (1 - amount) + secondRgb[index] * amount));
            };

            const luminance = color => {
                return toRgb(color).map(value => value / 255)
                    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
                    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
            };

            const contrast = (first, second) => {
                const firstLuminance = luminance(first);
                const secondLuminance = luminance(second);
                return (Math.max(firstLuminance, secondLuminance) + 0.05) / (Math.min(firstLuminance, secondLuminance) + 0.05);
            };

            const readable = (foreground, background) => {
                if (contrast(foreground, background) >= 4.5) return foreground;
                return contrast("#ffffff", background) > contrast("#111111", background) ? "#ffffff" : "#111111";
            };

            const darken = color => {
                let rgb = toRgb(color);

                while (contrast(toHex(rgb), "#ffffff") < 4.5) {
                    rgb = rgb.map(value => Math.floor(value * 0.92));
                }

                return toHex(rgb);
            };

            const accent = darken(secondary);
            const palePrimary = mix(primary, "#ffffff", 0.88);
            const paleSecondary = mix(secondary, "#ffffff", 0.91);
            const headerBackground = mix(dark, black, 0.25);
            const headerText = readable(light, headerBackground);
            const headerAccent = readable(isDark ? primary : accent, headerBackground);
            const sectionText = readable("#111111", primary);
            const entryBackground = isDark ? gray : mix(gray, "#ffffff", 0.25);
            const entryText = readable(light, entryBackground);

            const name = main.querySelector("#home .profile-photo img")?.alt.trim()
                || getText(main, "#home .home-content .name");

            const profile = getItems(main, "#about-me #phrases > .phrase");

            const skillGroups = Array.from(main.querySelectorAll("#skills details")).map(group => ({
                title: normalize(group.querySelector("summary")),
                skills: unique(getItems(group, "ul.content > li"))
            })).filter(group => group.title && group.skills.length);

            const experiences = Array.from(main.querySelectorAll("#experience #jobs > .experience"));
            const education = Array.from(main.querySelectorAll("#education #courses > .education"));

            if (!name || !main.querySelector("#about-me #phrases") || !main.querySelector("#experience #jobs") || !main.querySelector("#education #courses") || !main.querySelector("#skills details")) {
                console.error("El contenido del portafolio todavía no está disponible.");
                return;
            }

            if (profile.length < (config.phrases?.length ?? 0) || experiences.length < (config.experience?.length ?? 0) || education.length < (config.education?.length ?? 0)) {
                console.error("El contenido del portafolio todavía no se ha cargado por completo.");
                return;
            }

            const role = experiences.length ? getText(experiences[0], ".info .title .h3") : "";

            const sectionNames = {
                es: { profile: "Perfil profesional", experience: "Experiencia profesional", skills: "Competencias técnicas", education: "Formación académica", projects: "Proyectos" },
                en: { profile: "Professional Summary", experience: "Work Experience", skills: "Technical Skills", education: "Education", projects: "Projects" },
                va: { profile: "Perfil professional", experience: "Experiència professional", skills: "Competències tècniques", education: "Formació acadèmica", projects: "Projectes" },
                ca: { profile: "Perfil professional", experience: "Experiència professional", skills: "Competències tècniques", education: "Formació acadèmica", projects: "Projectes" },
                fr: { profile: "Profil professionnel", experience: "Expérience professionnelle", skills: "Compétences techniques", education: "Formation", projects: "Projets" },
                de: { profile: "Berufliches Profil", experience: "Berufserfahrung", skills: "Technische Kenntnisse", education: "Ausbildung", projects: "Projekte" },
                it: { profile: "Profilo professionale", experience: "Esperienza professionale", skills: "Competenze tecniche", education: "Formazione", projects: "Progetti" },
                pt: { profile: "Perfil profissional", experience: "Experiência profissional", skills: "Competências técnicas", education: "Formação académica", projects: "Projetos" },
                zh: { profile: "个人简介", experience: "工作经历", skills: "技术技能", education: "教育背景", projects: "项目" },
                ja: { profile: "プロフィール", experience: "職務経歴", skills: "技術スキル", education: "学歴", projects: "プロジェクト" },
                ko: { profile: "프로필", experience: "경력", skills: "기술 역량", education: "학력", projects: "프로젝트" }
            };

            const labels = sectionNames[language] ?? sectionNames[language.split("-")[0]] ?? {
                profile: getText(main, "#about-me > .h2 h2"),
                experience: getText(main, "#experience > .h2 h2"),
                skills: getText(document, "#header #nav-skills"),
                education: getText(main, "#education > .h2 h2"),
                projects: getText(main, "#projects .container > h2")
            };

            const footer = this.footer;
            const location = getText(footer, '#info .info-container a[data-i18n="shared.location"]');
            const emailLink = footer.querySelector("#social a.email");
            const email = getUrl(emailLink).replace(/^mailto:/i, "") || getText(footer, "#info #copy-mail");
            const phoneHref = getUrl(footer.querySelector("#social a.phone"));
            const phone = phoneHref.replace(/^tel:/i, "").replace(/^\+34(\d{3})(\d{3})(\d{3})$/, "+34 $1 $2 $3");
            const github = getUrl(footer.querySelector("#social a.github"));
            const linkedin = getUrl(footer.querySelector("#social a.linkedin"));
            const portfolio = document.querySelector('link[rel="canonical"]')?.href || "";

            const contactLine = items => items.filter(item => item.text).flatMap((item, index) => index ? [{ text: "  |  " }, item] : [item]);

            const contacts = [
                contactLine([
                    { text: location },
                    { text: email, link: email ? `mailto:${email}` : undefined },
                    { text: phone, link: phoneHref || undefined }
                ]),
                contactLine([
                    { text: formatUrl(linkedin), link: linkedin || undefined },
                    { text: formatUrl(github), link: github || undefined }
                ]),
                contactLine([
                    { text: formatUrl(portfolio), link: portfolio || undefined }
                ])
            ];

            const panel = (stack, background, margin = [0, 0, 0, 0], padding = [12, 8, 12, 8]) => ({
                table: {
                    widths: ["*"],
                    dontBreakRows: true,
                    body: [[{
                        stack,
                        fillColor: background
                    }]]
                },
                layout: {
                    hLineWidth: () => 0,
                    vLineWidth: () => 0,
                    paddingLeft: () => padding[0],
                    paddingTop: () => padding[1],
                    paddingRight: () => padding[2],
                    paddingBottom: () => padding[3]
                },
                margin
            });

            const section = text => ({
                ...panel([
                    {
                        text: text.toLocaleUpperCase(language),
                        style: "sectionTitle"
                    }
                ], primary, [0, 24, 0, 0], [13, 8, 13, 8]),
                headlineLevel: 1
            });

            const content = [
                panel([
                    {
                        text: name,
                        style: "name"
                    },
                    ...(role ? [{
                        text: role,
                        style: "role"
                    }] : []),
                    ...contacts.filter(line => line.length).map(line => ({
                        text: line,
                        style: "contact"
                    }))
                ], headerBackground, [0, 0, 0, 0], [22, 23, 22, 19]),
                {
                    canvas: [{
                        type: "line",
                        x1: 0,
                        y1: 0,
                        x2: 515.28,
                        y2: 0,
                        lineWidth: 4,
                        lineColor: primary
                    }],
                    margin: [0, 0, 0, 3]
                }
            ];

            if (profile.length) {
                content.push(section(labels.profile));
                content.push(panel([
                    {
                        text: profile.join(" "),
                        style: "profile"
                    }
                ], palePrimary, [0, 0, 0, 2], [13, 12, 13, 12]));
            }

            const addEntries = (label, entries) => {
                if (!entries.length) return;

                entries.forEach((entry, index) => {
                    const title = getText(entry, ".info .title .h3");
                    const subtitle = getText(entry, ".info .title .h4");
                    const metadata = unique(getItems(entry, ".info .data .list > .content"));
                    const descriptions = getItems(entry, ".description > .phrases > p");
                    const skills = unique(getItems(entry, ".description > .skills > .skill"));

                    const block = [];

                    if (index === 0) {
                        block.push(section(label));
                    }

                    const heading = [
                        ...(title ? [{
                            text: title,
                            style: "itemTitle"
                        }] : []),
                        ...(subtitle ? [{
                            text: subtitle,
                            style: "itemSubtitle"
                        }] : []),
                        ...(metadata.length ? [{
                            text: metadata.join("  |  "),
                            style: "meta"
                        }] : [])
                    ];

                    if (heading.length) {
                        block.push(panel(heading, entryBackground, [0, index ? 9 : 0, 0, 0], [13, 11, 13, 11]));
                    }

                    if (descriptions.length) {
                        block.push({
                            ul: descriptions,
                            style: "bulletList",
                            margin: [17, 10, 10, 7]
                        });
                    }

                    if (skills.length) {
                        block.push(panel([
                            {
                                text: skills.join(", "),
                                style: "entrySkills"
                            }
                        ], paleSecondary, [0, 2, 0, 3], [13, 9, 13, 9]));
                    }

                    content.push({
                        id: `cv-block-${label}-${index}`,
                        stack: block
                    });
                });
            };

            addEntries(labels.experience, experiences);
            addEntries(labels.education, education);

            const projectDescriptions = getItems(main, "#projects .container > p");
            const projectLinks = Array.from(main.querySelectorAll('#projects > a[href]')).filter(link => link.href);

            if (projectDescriptions.length || projectLinks.length) {
                content.push(section(labels.projects));

                const projects = [
                    ...projectDescriptions.map(text => ({
                        text,
                        style: "body"
                    })),
                    ...projectLinks.map(link => ({
                        text: `${normalize(link)}: ${formatUrl(link.href)}`,
                        link: link.href,
                        style: "link"
                    }))
                ];

                content.push(panel(projects, palePrimary, [0, 0, 0, 0], [13, 12, 13, 12]));
            }

            if (skillGroups.length) {
                content.push(section(labels.skills));

                skillGroups.forEach((group, index) => {
                    content.push(panel([
                        {
                            text: group.title,
                            style: "skillTitle"
                        },
                        {
                            text: group.skills.join(", "),
                            style: "skillGroup"
                        }
                    ], index % 2 === 0 ? palePrimary : paleSecondary, [0, index ? 3 : 0, 0, 0], [13, 10, 13, 10]));
                });
            }

            const docDefinition = {
                info: {
                    title: `CV - ${name}`,
                    author: name,
                    subject: role,
                    creator: "Portfolio"
                },
                pageSize: "A4",
                pageMargins: [40, 35, 40, 48],
                defaultStyle: {
                    font: "Roboto",
                    fontSize: 10,
                    color: "#20252b",
                    lineHeight: 1.16
                },
                styles: {
                    name: {
                        fontSize: 29,
                        bold: true,
                        color: headerText,
                        margin: [0, 0, 0, 5]
                    },
                    role: {
                        fontSize: 14,
                        bold: true,
                        color: headerAccent,
                        margin: [0, 0, 0, 12]
                    },
                    contact: {
                        fontSize: 9,
                        color: headerText,
                        lineHeight: 1.2,
                        margin: [0, 0, 0, 4]
                    },
                    sectionTitle: {
                        fontSize: 12.5,
                        bold: true,
                        color: sectionText,
                        characterSpacing: 0.5
                    },
                    profile: {
                        fontSize: 10,
                        color: "#20252b",
                        lineHeight: 1.23
                    },
                    itemTitle: {
                        fontSize: 12,
                        bold: true,
                        color: entryText,
                        margin: [0, 0, 0, 3]
                    },
                    itemSubtitle: {
                        fontSize: 10.5,
                        bold: true,
                        color: entryText,
                        margin: [0, 0, 0, 4]
                    },
                    meta: {
                        fontSize: 9,
                        color: entryText,
                        lineHeight: 1.15
                    },
                    entrySkills: {
                        fontSize: 9.5,
                        bold: true,
                        color: readable(accent, paleSecondary),
                        lineHeight: 1.35
                    },
                    skillTitle: {
                        fontSize: 11,
                        bold: true,
                        color: accent,
                        margin: [0, 0, 0, 4]
                    },
                    skillGroup: {
                        fontSize: 9.5,
                        color: "#20252b",
                        lineHeight: 1.2
                    },
                    bulletList: {
                        fontSize: 10,
                        color: "#20252b",
                        lineHeight: 1.17
                    },
                    body: {
                        fontSize: 10,
                        color: "#20252b",
                        lineHeight: 1.2,
                        margin: [0, 0, 0, 5]
                    },
                    link: {
                        fontSize: 9.5,
                        bold: true,
                        color: accent,
                        decoration: "underline",
                        margin: [0, 3, 0, 0]
                    }
                },
                pageBreakBefore: (currentNode, followingNodesOnPage) => {
                    if (currentNode.id?.startsWith("cv-block-")) {
                        return currentNode.pageNumbers.length > 1 && currentNode.startPosition.verticalRatio > 0.05;
                    }

                    return (currentNode.headlineLevel === 1 || currentNode.headlineLevel === 2) && followingNodesOnPage.length === 0;
                },
                footer: (currentPage, pageCount) => ({
                    stack: [
                        {
                            canvas: [{
                                type: "line",
                                x1: 0,
                                y1: 0,
                                x2: 515.28,
                                y2: 0,
                                lineWidth: 1.5,
                                lineColor: primary
                            }]
                        },
                        {
                            text: `${name}  |  ${currentPage} / ${pageCount}`,
                            alignment: "right",
                            fontSize: 8,
                            color: accent,
                            margin: [0, 7, 0, 0]
                        }
                    ],
                    margin: [40, 7, 40, 0]
                }),
                content
            };

            pdf.createPdf(docDefinition).download(`CV-Carlos-Tormo-Castano-${new Date().getFullYear()}.pdf`);
        });
    }
}

new Footer().init();