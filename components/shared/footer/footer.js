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
        if (!download || download.dataset.cvInitialized === "true") return;
        download.dataset.cvInitialized = "true";

        download.addEventListener("click", (e) => {
            e.preventDefault();

            const pdf = window.pdfMake;
            if (!pdf) {
                console.error("PDFMake no está cargado.");
                return;
            }

            const main = document.querySelector("#main");
            const footer = document.querySelector("#footer");
            if (!main || !footer) return;

            const normalize = element => (element?.textContent || "").replace(/\s+/g, " ").trim();
            const getText = (root, selector) => normalize(root.querySelector(selector));
            const getItems = (root, selector) => Array.from(root.querySelectorAll(selector)).map(normalize).filter(Boolean);
            const getUrl = element => element?.href || "";
            const formatUrl = url => url.replace(/^https?:\/\//i, "").replace(/\/$/, "");

            const name = main.querySelector("#home .profile-photo img")?.alt.trim()
                || getText(main, "#home .home-content .name")
                || getText(main, "#h1");

            const role = getText(main, "#home .home-content #roles");
            const profile = getItems(main, "#about-me #phrases > .phrase");

            const labels = {
                profile: getText(main, "#about-me > .h2 h2") || "Perfil profesional",
                skills: getText(document, "#header #nav-skills") || "Competencias técnicas",
                experience: getText(main, "#experience > .h2 h2") || "Experiencia",
                education: getText(main, "#education > .h2 h2") || "Formación",
                projects: getText(main, "#projects .container > h2") || "Proyectos"
            };

            const location = getText(footer, '#info .info-container a[data-i18n="shared.location"]');
            const email = getText(footer, "#info #copy-mail")
                || footer.querySelector("#social a.email")?.href.replace(/^mailto:/i, "")
                || "";

            const phoneLink = footer.querySelector("#social a.phone");
            const phoneHref = getUrl(phoneLink);
            const phoneNumber = phoneHref.replace(/^tel:/i, "");
            const phoneDisplay = phoneNumber.replace(/^\+34(\d{3})(\d{3})(\d{3})$/, "+34 $1 $2 $3")
                || normalize(phoneLink);

            const github = footer.querySelector("#social a.github");
            const linkedin = footer.querySelector("#social a.linkedin");

            const addContact = (line, text, url) => {
                if (!text) return;
                if (line.length) line.push({ text: "  |  ", color: "#94a3b8" });
                line.push(url ? { text, link: url } : { text });
            };

            const contactLine1 = [];
            const contactLine2 = [];

            addContact(contactLine1, location);
            addContact(contactLine1, email, email ? `mailto:${email}` : "");
            addContact(contactLine1, phoneDisplay, phoneHref);

            addContact(contactLine2, github ? formatUrl(github.href) : "", getUrl(github));
            addContact(contactLine2, linkedin ? formatUrl(linkedin.href) : "", getUrl(linkedin));

            const skillGroups = Array.from(main.querySelectorAll("#skills > details")).map(group => ({
                title: normalize(group.querySelector("summary")),
                skills: getItems(group, "ul.content > li")
            })).filter(group => group.title && group.skills.length);

            const experiences = Array.from(main.querySelectorAll("#experience #jobs > .experience"));
            const education = Array.from(main.querySelectorAll("#education #courses > .education"));

            const content = [
                { text: name, style: "name" },
                ...(role ? [{ text: role.charAt(0).toLocaleUpperCase() + role.slice(1), style: "role" }] : []),
                ...(contactLine1.length ? [{ text: contactLine1, style: "contact" }] : []),
                ...(contactLine2.length ? [{ text: contactLine2, style: "contact" }] : [])
            ];

            if (profile.length) {
                content.push(
                    { text: labels.profile, style: "section" },
                    { ul: profile, style: "bulletList" }
                );
            }

            if (skillGroups.length) {
                content.push({ text: labels.skills, style: "section" });

                skillGroups.forEach(group => {
                    content.push({
                        text: [
                            { text: `${group.title}: `, bold: true },
                            { text: group.skills.join(", ") }
                        ],
                        style: "skillGroup"
                    });
                });
            }

            if (experiences.length) {
                const experienceContent = [];

                experiences.forEach(job => {
                    const title = getText(job, ".info .title .h3");
                    const company = getText(job, ".info .title .h4");
                    const metadata = getItems(job, ".info .data .list > .content");
                    const skills = getItems(job, ".description > .skills > .skill");
                    const duties = getItems(job, ".description > .phrases > p");

                    if (title) experienceContent.push({ text: title, style: "itemTitle" });
                    if (company) experienceContent.push({ text: company, style: "itemSubtitle" });
                    if (metadata.length) experienceContent.push({ text: metadata.join("  |  "), style: "meta" });
                    if (skills.length) experienceContent.push({ text: skills.join(", "), style: "skillGroup" });
                    if (duties.length) experienceContent.push({ ul: duties, style: "bulletList" });
                });

                if (experienceContent.length) {
                    content.push(
                        { text: labels.experience, style: "section" },
                        ...experienceContent
                    );
                }
            }

            if (education.length) {
                const educationContent = [];

                education.forEach(course => {
                    const title = getText(course, ".info .title .h3");
                    const degree = getText(course, ".info .title .h4");
                    const metadata = getItems(course, ".info .data .list > .content");
                    const skills = getItems(course, ".description > .skills > .skill");
                    const details = getItems(course, ".description > .phrases > p");

                    if (title) educationContent.push({ text: title, style: "itemTitle" });
                    if (degree) educationContent.push({ text: degree, style: "itemSubtitle" });
                    if (metadata.length) educationContent.push({ text: metadata.join("  |  "), style: "meta" });
                    if (skills.length) educationContent.push({ text: skills.join(", "), style: "skillGroup" });
                    if (details.length) educationContent.push({ ul: details, style: "bulletList" });
                });

                if (educationContent.length) {
                    content.push(
                        { text: labels.education, style: "section" },
                        ...educationContent
                    );
                }
            }

            const projectDescription = getText(main, "#projects .container > p");
            const projectLink = main.querySelector('#projects > a[data-i18n="portfolio.projects.button"]');

            if (projectDescription || projectLink) {
                content.push({ text: labels.projects, style: "section" });

                if (projectDescription) {
                    content.push({ text: projectDescription, style: "body" });
                }

                if (projectLink?.href) {
                    content.push({
                        text: normalize(projectLink),
                        link: projectLink.href,
                        style: "link"
                    });
                }
            }

            const docDefinition = {
                info: {
                    title: `CV - ${name}`,
                    author: name,
                    subject: "Curriculum vitae y experiencia profesional",
                    creator: "Portfolio personal"
                },
                pageSize: "A4",
                pageMargins: [42, 40, 42, 42],
                defaultStyle: {
                    font: "Roboto",
                    fontSize: 9.5,
                    color: "#1f2937",
                    lineHeight: 1.2
                },
                styles: {
                    name: {
                        fontSize: 25,
                        bold: true,
                        color: "#111827",
                        margin: [0, 0, 0, 3]
                    },
                    role: {
                        fontSize: 12,
                        color: "#4b5563",
                        margin: [0, 0, 0, 9]
                    },
                    contact: {
                        fontSize: 8.5,
                        color: "#334155",
                        margin: [0, 0, 0, 4]
                    },
                    section: {
                        fontSize: 13,
                        bold: true,
                        color: "#4f46e5",
                        margin: [0, 12, 0, 5]
                    },
                    itemTitle: {
                        fontSize: 10.5,
                        bold: true,
                        color: "#111827",
                        margin: [0, 5, 0, 1]
                    },
                    itemSubtitle: {
                        fontSize: 9.5,
                        bold: true,
                        color: "#374151",
                        margin: [0, 0, 0, 2]
                    },
                    meta: {
                        fontSize: 8.5,
                        color: "#64748b",
                        margin: [0, 0, 0, 3]
                    },
                    skillGroup: {
                        fontSize: 9,
                        margin: [0, 1, 0, 4]
                    },
                    bulletList: {
                        fontSize: 9,
                        margin: [0, 2, 0, 5],
                        lineHeight: 1.15
                    },
                    body: {
                        fontSize: 9.5,
                        margin: [0, 0, 0, 5]
                    },
                    link: {
                        color: "#4f46e5",
                        decoration: "underline",
                        fontSize: 9.5,
                        margin: [0, 2, 0, 5]
                    }
                },
                footer: (currentPage, pageCount) => ({
                    text: `${name}  |  ${currentPage} / ${pageCount}`,
                    alignment: "right",
                    fontSize: 8,
                    color: "#94a3b8",
                    margin: [0, 0, 42, 16]
                }),
                content
            };

            pdf.createPdf(docDefinition).download("CV-Carlos-Tormo-Castano.pdf");
        });
    }
}

new Footer().init();