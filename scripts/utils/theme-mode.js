import config from "./config.js";
import { translateElement } from "./i18n.js";

const root = document.documentElement;
const toggles = document.querySelectorAll(".theme-toggle");
const dropdowns = document.querySelectorAll(".color-theme-dropdown");
const favicon = document.querySelector("link[rel*='icon']");

let storedColorTheme;

try {
    storedColorTheme = localStorage.getItem("colorTheme");
} catch {
    storedColorTheme = null;
}

if (config.themes.includes(storedColorTheme)) {
    root.classList.remove(...config.themes);
    root.classList.add(storedColorTheme);
} else if (!config.themes.some(theme => root.classList.contains(theme)) && config.themes.length) {
    const randomTheme = config.themes[Math.floor(Math.random() * config.themes.length)];
    root.classList.add(randomTheme);
}

function getThemeName(theme) {
    return theme.replace(/-theme$/, "").split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

function changeTheme(newTheme) {
    root.classList.remove("dark-theme", "light-theme");
    root.classList.add(newTheme);

    const icon = newTheme === "dark-theme" ? "light-mode" : "dark-mode";
    document.querySelectorAll(".theme-toggle use").forEach(use => {
        use.setAttribute("href", `/sources/svgs/sprite.svg#${icon}`);
    });

    const colorTheme = config.themes.find(colorTheme => root.classList.contains(colorTheme));
    if (favicon && colorTheme) favicon.setAttribute("href", `/sources/svgs/favicon/${newTheme}/favicon.${newTheme}.${colorTheme}.svg`);
}

function closeDropdown(dropdown) {
    dropdown.classList.remove("active");
    dropdown.querySelector(".color-theme-options").hidden = true;
    dropdown.querySelector(".color-theme-selected").setAttribute("aria-expanded", "false");
}

function updateDropdowns() {
    const colorTheme = config.themes.find(theme => root.classList.contains(theme));
    if (!colorTheme) return;

    dropdowns.forEach(dropdown => {
        const name = dropdown.querySelector(".color-theme-name");
        name.dataset.i18n = `global.themes.${colorTheme}`;
        name.textContent = getThemeName(colorTheme);
        translateElement(name);

        dropdown.querySelectorAll("[data-theme]").forEach(option => {
            option.classList.toggle("selected", option.dataset.theme === colorTheme);
            option.setAttribute("aria-pressed", String(option.dataset.theme === colorTheme));
        });
    });
}

function changeColorTheme(newColorTheme) {
    if (!config.themes.includes(newColorTheme)) return;

    root.classList.remove(...config.themes);
    root.classList.add(newColorTheme);

    try {
        localStorage.setItem("colorTheme", newColorTheme);
    } catch {}

    const currentTheme = root.classList.contains("dark-theme") ? "dark-theme" : "light-theme";
    changeTheme(currentTheme);
    updateDropdowns();
}

const currentTheme = root.classList.contains("dark-theme") ? "dark-theme" : "light-theme";
changeTheme(currentTheme);

dropdowns.forEach(dropdown => {
    const selected = dropdown.querySelector(".color-theme-selected");
    const options = dropdown.querySelector(".color-theme-options");

    options.innerHTML = config.themes.map(theme => {
        return `<li><button type="button" data-theme="${theme}" data-i18n="global.themes.${theme}">${getThemeName(theme)}</button></li>`;
    }).join("");

    selected.addEventListener("click", () => {
        const active = !dropdown.classList.contains("active");
        dropdowns.forEach(closeDropdown);
        dropdown.classList.toggle("active", active);
        options.hidden = !active;
        selected.setAttribute("aria-expanded", String(active));
    });

    options.querySelectorAll("[data-theme]").forEach(option => {
        translateElement(option);
        option.addEventListener("click", () => {
            changeColorTheme(option.dataset.theme);
            closeDropdown(dropdown);
            selected.focus();
        });
    });

    document.addEventListener("click", event => {
        if (!dropdown.contains(event.target)) closeDropdown(dropdown);
    });

    dropdown.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeDropdown(dropdown);
            selected.focus();
        }
    });
});

updateDropdowns();

toggles.forEach(toggle => {
    toggle.addEventListener("click", () => {
        const currentTheme = root.classList.contains("dark-theme") ? "dark-theme" : "light-theme";
        const newTheme = currentTheme === "dark-theme" ? "light-theme" : "dark-theme";

        changeTheme(newTheme);

        try {
            localStorage.setItem("theme", newTheme);
        } catch {}
    });
});