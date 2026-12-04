import { relative, resolve } from "node:path";
import { defineConfig } from "vite";
import { projects } from "./portfolio-content.js";

const entries = {
  home: "index.html",
  experience: "experience/index.html",
  projects: "projects/index.html",
  ...Object.fromEntries(projects.map(({ slug }) => [slug, `projects/${slug}/index.html`])),
};

const navigationLinks = [
  ["Home", ""],
  ["Experience", "experience/"],
  ["Projects", "projects/"],
];

const emailAddress = "nadeemaffan23@gmail.com";
const gmailCompose = `https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=${encodeURIComponent(emailAddress)}`;
const socialLinks = [
  ["GitHub", "https://github.com/affanndm"],
  ["LinkedIn", "https://www.linkedin.com/in/affan-nadeem-9b4aa0250/"],
  ["Instagram", "https://www.instagram.com/afonne._/"],
  ["Email", gmailCompose],
];

const otherPageLink = 'a:not([target]):not([href^="#"]):not([aria-current="page"])';
const navigationPrefetch = JSON.stringify({
  prefetch: [{
    where: {
      and: [
        { href_matches: "/*" },
        { selector_matches: `.site-nav ${otherPageLink}` },
      ],
    },
    eagerness: "immediate",
  }, {
    where: {
      and: [
        { href_matches: "/*" },
        { selector_matches: `${otherPageLink}:not(.site-nav a)` },
      ],
    },
    eagerness: "eager",
  }],
});

const directoryRoutes = new Set(Object.values(entries)
  .filter(file => file !== "index.html")
  .map(file => `/${file.replace(/\/index\.html$/, "")}`));

function redirectDirectoryRoutes(server) {
  server.middlewares.use((request, response, next) => {
    if (request.method !== "GET" && request.method !== "HEAD") return next();

    const { pathname, search } = new URL(request.url, "http://localhost");
    if (!directoryRoutes.has(pathname)) return next();

    response.writeHead(308, { Location: `${pathname}/${search}` });
    response.end();
  });
}

function projectList(items, prefix, { compact = false } = {}) {
  return `<ul class="project-list project-rows${compact ? " home-projects" : ""}">${items.map(({ slug, title, shortTitle = title, summary, detail, status }) => `
    <li>
      <div class="project-heading">
        <h3><a class="row-title" href="${prefix}projects/${slug}/">${compact ? shortTitle : title}</a></h3>
        ${compact ? "" : `<span class="meta">${status}</span>`}
      </div>
      <p>${compact ? summary : detail}</p>
    </li>
  `).join("")}</ul>`;
}

const sharedShell = {
  name: "portfolio-shell",
  configureServer: redirectDirectoryRoutes,
  configurePreviewServer: redirectDirectoryRoutes,
  transformIndexHtml: {
    order: "pre",
    handler(html, { filename }) {
      const segments = relative(import.meta.dirname, filename).split(/[\\/]/);
      const prefix = "../".repeat(segments.length - 1) || "./";
      const file = segments.join("/");
      const nameElement = file === entries.home ? "h1" : "p";
      const navigation = navigationLinks.map(([label, path]) => {
        const current = file === `${path}index.html` ? "page" : path && file.startsWith(path) ? "location" : "";
        return `<li><a href="${prefix}${path}"${current ? ` aria-current="${current}"` : ""}>${label}</a></li>`;
      });
      const socials = socialLinks.map(([label, href]) => `<li><a href="${href}" target="_blank" rel="noopener">${label}</a></li>`);
      return html
        .replace("<!-- site-icon -->", '<meta name="theme-color" content="#000000">\n    <link rel="icon" href="/favicon-ayn-initial.svg" type="image/svg+xml" sizes="any">')
        .replace("<!-- site-name -->", `<${nameElement} class="page-name">Affan Nadeem</${nameElement}>`)
        .replace("<!-- selected-work -->", () => projectList(projects, prefix, { compact: true }))
        .replace("<!-- research-projects -->", () => projectList(projects.filter(project => project.group === "research"), prefix))
        .replace("<!-- applied-projects -->", () => projectList(projects.filter(project => project.group === "applied"), prefix))
        .replace("<!-- site-header -->", `
          <a class="skip-link" href="#main">Skip to content</a>
          <header class="site-header">
            ${file === entries.home ? '<span class="site-brand">Affan Nadeem</span>' : `<a class="site-brand" href="${prefix}">Affan Nadeem</a>`}
            <nav class="site-nav" aria-label="Main navigation">
              <ul>${navigation.join("")}</ul>
            </nav>
            <ul class="socials" aria-label="Social and contact links">
              ${socials.join("")}
            </ul>
          </header>
        `)
        .replace("<!-- site-footer -->", `
          <footer class="site-footer">© 2026 Affan Nadeem</footer>
          <script type="speculationrules">${navigationPrefetch}</script>
        `);
    },
  },
};

export default defineConfig({
  base: "./",
  appType: "mpa",
  plugins: [sharedShell],
  server: { open: false },
  build: {
    rollupOptions: {
      input: Object.fromEntries(Object.entries(entries).map(([key, file]) => [
        key,
        resolve(import.meta.dirname, file),
      ])),
    },
  },
});
