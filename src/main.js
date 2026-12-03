const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const running = new Set();

function prefersMotion() {
  return !motionPreference.matches && !document.hidden;
}

function stopMotion() {
  for (const animation of running) animation.revert();
  running.clear();
}

async function animateElements(elements, properties, { duration, delay = 0, stagger = 0, ease = "out(4)", stillRelevant }) {
  if (!elements.length || !prefersMotion()) return;

  try {
    const { waapi } = await import("animejs/waapi");
    if (!prefersMotion() || !stillRelevant()) return;

    const visible = elements.filter(element => !element.closest("[hidden]"));
    if (!visible.length) return;

    const animation = waapi.animate(visible, {
      ...properties,
      delay: (_target, index) => delay + index * stagger,
      duration,
      ease,
      onComplete(instance) {
        running.delete(instance);
        instance.revert();
      },
    });
    running.add(animation);
  } catch {
    // These effects enhance content that is already visible in the HTML.
  }
}

function slideIn(distance) {
  return {
    transform: { from: `translateY(${distance}px)`, to: "translateY(0px)" },
    opacity: { from: 0.76, to: 1 },
  };
}

motionPreference.addEventListener("change", () => {
  if (!prefersMotion()) stopMotion();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopMotion();
});

const pageEntering = () => performance.now() < 550 && !document.documentElement.dataset.projectTransition;
const introEase = "cubic-bezier(0.42, 0, 0.23, 1)";

animateElements(
  [...document.querySelectorAll("[data-name-enter]")],
  {
    transform: { from: "translateY(0.3em)", to: "translateY(0)" },
    opacity: { from: 0.65, to: 1 },
  },
  { duration: 390, stagger: 65, ease: introEase, stillRelevant: pageEntering },
);

animateElements(
  [...document.querySelectorAll("[data-intro-enter]")],
  slideIn(6),
  { duration: 300, delay: 115, stagger: 55, ease: introEase, stillRelevant: pageEntering },
);

animateElements(
  [...document.querySelectorAll("[data-enter], [data-enter-list] > li")],
  slideIn(7),
  { duration: 330, stagger: 42, stillRelevant: pageEntering },
);

animateElements(
  [...document.querySelectorAll("[data-project-rule]")],
  {
    transform: { from: "scaleX(0.06)", to: "scaleX(1)" },
    opacity: { from: 0.64, to: 0, ease: "in(3)" },
  },
  { duration: 460, stagger: 42, stillRelevant: pageEntering },
);

export function playSectionMotion(panel) {
  const started = performance.now();
  animateElements([panel], slideIn(5), {
    duration: 230,
    stillRelevant: () => !panel.hidden && performance.now() - started < 180,
  });
}

function projectLocation(url) {
  if (!url) return null;
  const match = new URL(url).pathname.match(/^(.*\/)projects\/([^/]+)\/(?:index\.html)?$/);
  return match && { base: match[1], slug: match[2] };
}

function connectProjectTitle(transition, from, to) {
  if (!transition || !from || !to) return;

  const origin = projectLocation(from);
  const destination = projectLocation(to);
  const project = destination ?? origin;
  const index = new URL(destination ? from : to).pathname.replace(/index\.html$/, "");
  const title = project && [...document.querySelectorAll("[data-project-title]")].find(item =>
    item.dataset.projectTitle === project.slug && !item.closest("[hidden]"),
  );

  if (!prefersMotion() || (origin && destination) || !title
      || (index !== project.base && index !== `${project.base}projects/`)) {
    transition.skipTransition();
    return;
  }

  stopMotion();
  document.documentElement.dataset.projectTransition = "true";
  title.style.viewTransitionName = "project-title";
  function clearTransition() {
    title.style.viewTransitionName = "";
    delete document.documentElement.dataset.projectTransition;
  }
  transition.finished.then(clearTransition, clearTransition);
}

window.addEventListener("pageswap", event => {
  connectProjectTitle(event.viewTransition, event.activation?.from?.url, event.activation?.entry?.url);
});

window.addEventListener("pagereveal", event => {
  const activation = window.navigation?.activation;
  connectProjectTitle(event.viewTransition, activation?.from?.url, activation?.entry?.url);
});
