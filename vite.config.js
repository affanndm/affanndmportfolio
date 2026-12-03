import { relative, resolve } from "node:path";
import { defineConfig } from "vite";
import { projects } from "./portfolio-content.js";

const entries = {
  home: "index.html",
  experience: "experience/index.html",
  projects: "projects/index.html",
  ...Object.fromEntries(projects.map(({ slug }) => [slug, `projects/${slug}/index.html`])),
};

const pageSequence = [
  ["index.html", "Home", ""],
  ["experience/index.html", "Experience", "experience/"],
  ["projects/index.html", "Projects", "projects/"],
];

const emailAddress = "nadeemaffan23@gmail.com";
const gmailCompose = `https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=${encodeURIComponent(emailAddress)}`;
const socialLinks = [
  ["GitHub", "https://github.com/affanndm"],
  ["LinkedIn", "https://www.linkedin.com/in/affan-nadeem-9b4aa0250/"],
  ["Instagram", "https://www.instagram.com/afonne._/"],
  ["Email", gmailCompose],
];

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

function projectList(items, prefix) {
  return `<ul class="project-list project-rows" data-enter-list>${items.map(({ slug, title, detail, status }) => `
    <li>
      <div class="project-heading">
        <h3><a class="row-title" href="${prefix}projects/${slug}/" target="_blank" rel="noopener" data-project-title="${slug}">${title}</a></h3>
        <span class="meta">${status}</span>
      </div>
      <p>${detail}</p>
      <span class="project-rule" data-project-rule aria-hidden="true"></span>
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
      const page = pageSequence.findIndex(([file]) => file === segments.join("/"));
      const previous = page > 0 ? pageSequence[page - 1] : null;
      const next = page >= 0 ? pageSequence[page + 1] : null;
      const pageTurn = previous || next ? `
        <nav class="page-turn" aria-label="Continue reading"${page === 1 ? ' id="projects"' : ""}>
          ${previous ? `<a href="${prefix}${previous[2]}" target="_blank" rel="prev noopener"><span aria-hidden="true">←</span> ${previous[1]}</a>` : ""}
          ${next ? `<a href="${prefix}${next[2]}" target="_blank" rel="next noopener">${next[1]} <span aria-hidden="true">→</span></a>` : ""}
        </nav>
      ` : "";
      const socials = socialLinks.map(([label, href]) => `<li><a href="${href}" target="_blank" rel="noopener">${label}</a></li>`);
      return html
        .replace("<!-- selected-work -->", () => projectList(projects, prefix))
        .replace("<!-- research-projects -->", () => projectList(projects.filter(project => project.group === "research"), prefix))
        .replace("<!-- applied-projects -->", () => projectList(projects.filter(project => project.group === "applied"), prefix))
        .replace("<!-- project-back -->", `<a class="small-link back-link" href="${prefix}" target="_blank" rel="noopener" data-project-back><span aria-hidden="true">←&nbsp;</span><span>Back to home</span></a>`)
        .replace("<!-- site-header -->", `
          <a class="skip-link" href="#main">Skip to content</a>
          <header class="site-header">
            ${page === 0 ? '<span class="site-brand">Affan Nadeem</span>' : `<a class="site-brand" href="${prefix}" target="_blank" rel="noopener">Affan Nadeem</a>`}
            <ul class="socials" aria-label="Social and contact links">
              ${socials.join("")}
            </ul>
          </header>
        `)
        .replace("<!-- page-turn -->", pageTurn)
        .replace("<!-- site-footer -->", '<footer class="site-footer">© 2026 Affan Nadeem</footer>');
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
