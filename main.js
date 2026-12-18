const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = x => Math.min(1, Math.max(0, x));

// copy the code
for (const button of $$(".copy")) {
  button.addEventListener("click", async () => {
    const code = $("code", button.parentElement);
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = "Copied";
    } catch {
      getSelection().selectAllChildren(code);
      button.textContent = "Selected";
    }
    setTimeout(() => button.textContent = "Copy", 1600);
  });
}

// a figure grows from its place to the full window, and shrinks back on a click or Escape
const dialog = $("dialog");
let opened;
const morph = (from, to, change) => {
  if (still || !document.startViewTransition) return change();
  from.style.viewTransitionName = "figure";
  document.startViewTransition(() => {
    from.style.viewTransitionName = "";
    change();
    to.style.viewTransitionName = "figure";
  }).finished.finally(() => to.style.viewTransitionName = "");
};
for (const button of $$(".zoom")) {
  button.addEventListener("click", () => {
    opened = $("img", button);
    const large = $("img", dialog);
    large.src = opened.src;
    large.alt = opened.alt;
    $("p", dialog).textContent = $("figcaption", button.closest("figure"))?.textContent ?? "";
    morph(opened, large, () => dialog.showModal());
  });
}
const close = () => dialog.open && morph($("img", dialog), opened, () => dialog.close());
dialog.addEventListener("click", close);
dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });

// mark the current part in the contents
const nav = $("nav");
const links = new Map($$("a", nav).map(a => [$(a.hash), a]));
const mark = () => {
  let current = $("#top");
  for (const part of links.keys()) if (part.getBoundingClientRect().top < innerHeight * .3) current = part;
  if (innerHeight + scrollY > document.documentElement.scrollHeight - 4) current = $("#cite");
  const section = current.closest("section");
  for (const [part, a] of links) a.classList.toggle("on", part === current || part === section);
  const link = links.get(current);
  nav.style.setProperty("--y", link.offsetTop + "px");
  nav.style.setProperty("--h", link.offsetHeight + "px");
};
addEventListener("scroll", mark, { passive: true });
addEventListener("resize", mark);
document.fonts.ready.then(mark);
mark();

// the glow under the film follows its pictures, and takes the colors of the logo where they are dark
const film = $("#film"), glow = $(".film canvas").getContext("2d");
const tint = glow.createLinearGradient(0, 27, 48, 0);
tint.addColorStop(0, "#1573b4");
tint.addColorStop(.45, "#17a5a0");
tint.addColorStop(1, "#45cf98");
const shine = (picture, share) => {
  glow.globalCompositeOperation = "source-over";
  glow.globalAlpha = share;
  glow.drawImage(picture, 0, 0, 48, 27);
  glow.globalCompositeOperation = "lighten";
  glow.globalAlpha = 1;
  glow.fillStyle = tint;
  glow.fillRect(0, 0, 48, 27);
};
const poster = new Image();
poster.onload = () => film.currentTime || shine(poster, 1);
poster.src = film.poster;
setInterval(() => {
  if (film.paused || film.readyState < 2 || document.hidden) return;
  shine(film, .2);
}, 80);

// everything below only moves, so it stays in its final state for visitors who prefer no motion
if (!still) {
  document.documentElement.classList.add("js");
  // the explainer plays without sound and with English captions, until the visitor asks for its narration
  const sound = $(".sound");
  film.muted = true;
  film.loop = true;
  film.play().catch(() => {});
  sound.addEventListener("click", () => {
    film.currentTime = 0;
    film.muted = false;
    film.play().catch(() => {});
  });
  film.addEventListener("volumechange", () => {
    film.loop = film.muted;
    sound.hidden = !film.muted;
  });
  film.addEventListener("ended", () => {
    film.muted = true;
    film.play().catch(() => {});
  });

  const whenSeen = (element, share, run) => new IntersectionObserver((entries, observer) => {
    if (!entries.at(-1).isIntersecting) return;
    observer.disconnect();
    run();
  }, { threshold: share }).observe(element);

  whenSeen($(".change"), .3, () => $(".change").classList.add("seen"));

  // the real turn: the reasoning appears token by token, then the action
  const turn = $(".turn"), quote = $("blockquote", turn);
  const tokens = quote.textContent.match(/\s?(?:[A-Za-z]+|\d|[^\sA-Za-z\d])/g);
  quote.replaceChildren(...tokens.map(token => Object.assign(document.createElement("span"), { className: "t in", textContent: token })));
  const words = $$(".t", quote);
  let run = 0;
  const think = () => {
    const id = ++run, start = performance.now();
    words.forEach(word => word.classList.remove("in"));
    turn.classList.add("busy");
    const step = now => {
      if (id !== run) return;
      const shown = (now - start - 250) / 17;
      words.forEach((word, i) => i < shown && word.classList.add("in"));
      if (shown < words.length + 12) requestAnimationFrame(step);
      else turn.classList.remove("busy");
    };
    requestAnimationFrame(step);
  };
  whenSeen(turn, .6, think);
  $(".again", turn).addEventListener("click", think);

  // the wait before each action, in real time, while it is on the screen
  const race = $(".race"), button = $(".again", race), clock = $("output", race), end = 37.8;
  const lanes = $$(".lane", race).map(lane => ({ seconds: +$("div", lane).dataset.seconds, blocks: $$("i", lane), count: lane.lastElementChild }));
  let time = end, last, playing = false, visible = false;
  const draw = () => {
    clock.textContent = time.toFixed(1) + " s";
    for (const { seconds, blocks, count } of lanes) {
      const done = Math.min(blocks.length, Math.floor(time / seconds + 1e-6));
      blocks.forEach((block, i) => {
        block.style.setProperty("--p", clamp(time / seconds - i));
        block.classList.toggle("wait", i >= done);
      });
      count.textContent = done === 1 ? "1 action" : done + " actions";
    }
    button.textContent = playing ? "Pause" : time < end ? "Play" : "Replay";
  };
  const tick = now => {
    if (!playing || !visible) return last = undefined;
    time = Math.min(end, time + Math.min(.25, (now - (last ?? now)) / 1000));
    last = now;
    if (time === end) playing = false;
    draw();
    requestAnimationFrame(tick);
  };
  const go = () => { last = undefined; requestAnimationFrame(tick); };
  button.addEventListener("click", () => {
    if (!playing && time === end) time = 0;
    playing = !playing;
    draw();
    if (playing) go();
  });
  new IntersectionObserver(entries => {
    const was = visible;
    visible = entries.at(-1).isIntersecting;
    if (visible && !was && playing) go();
  }, { threshold: .2 }).observe(race);
  whenSeen(race, .9, () => { time = 0; playing = true; visible = true; draw(); go(); });
}
