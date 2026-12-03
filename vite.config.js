import { relative, resolve } from "node:path";
import { defineConfig } from "vite";
import { projects } from "./portfolio-content.js";

const entries = {
  home: "index.html",
  experience: "experience/index.html",
  projects: "projects/index.html",
  ...Object.fromEntries(projects.map(({ slug }) => [slug, `projects/${slug}/index.html`])),
  notes: "notes/index.html",
  rho: "notes/rho/index.html",
};

const pageSequence = [
  ["index.html", "Home", ""],
  ["experience/index.html", "Experience", "experience/"],
  ["projects/index.html", "Projects", "projects/"],
  ["notes/index.html", "Notes", "notes/"],
];

const socialLinks = [
  ["GitHub", "https://github.com/affanndm"],
  ["LinkedIn", "https://www.linkedin.com/in/affan-nadeem-9b4aa0250/"],
  ["Instagram", "https://www.instagram.com/afonne._/"],
];

const emailAddress = "nadeemaffan23@gmail.com";
const gmailCompose = `https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=${encodeURIComponent(emailAddress)}`;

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
        <h3><a class="row-title" href="${prefix}projects/${slug}/" data-project-title="${slug}">${title}</a></h3>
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
          ${previous ? `<a href="${prefix}${previous[2]}" rel="prev"><span aria-hidden="true">←</span> ${previous[1]}</a>` : ""}
          ${next ? `<a href="${prefix}${next[2]}" rel="next">${next[1]} <span aria-hidden="true">→</span></a>` : ""}
        </nav>
      ` : "";
      const socials = socialLinks.map(([label, href]) => `<li><a href="${href}">${label}</a></li>`);
      return html
        .replace("<!-- selected-work -->", () => projectList(projects, prefix))
        .replace("<!-- research-projects -->", () => projectList(projects.filter(project => project.group === "research"), prefix))
        .replace("<!-- applied-projects -->", () => projectList(projects.filter(project => project.group === "applied"), prefix))
        .replace("<!-- project-back -->", `<a class="small-link back-link" href="${prefix}" data-project-back><span aria-hidden="true">←&nbsp;</span><span>Back to home</span></a>`)
        .replace("<!-- site-header -->", `
          <a class="skip-link" href="#main">Skip to content</a>
          <header class="site-header">
            ${page === 0 ? '<span class="site-brand">Affan Nadeem</span>' : `<a class="site-brand" href="${prefix}">Affan Nadeem</a>`}
            <ul class="socials" aria-label="Social and contact links">
              ${socials.join("")}
              <li class="email-item">
                <a href="${gmailCompose}" data-email-address="${emailAddress}">Email</a>
                <span class="email-status" role="status"></span>
              </li>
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
