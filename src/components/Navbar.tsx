import { useEffect, useRef, useState } from "react";
import logo from "../assets/ap-logo.png";
import { PROJECTS } from "../constants";

const LINKS = [
  { id: PROJECTS[0].id, label: "Projects" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Contact" },
] as const;

type SectionId = (typeof LINKS)[number]["id"];

/**
 * Stays at the top. While the 3D runs, the scene draws a solid key behind each of these links (it finds them
 * by `data-menu`) and holds down the one you are in. Without it, an amber line slides between them.
 */
const Navbar = () => {
  const listRef = useRef<HTMLUListElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState<SectionId | null>(null);

  useEffect(() => {
    let queued = 0;
    const update = (): void => {
      queued = 0;
      const line = window.innerHeight * 0.45;
      const passed = LINKS.filter(({ id }) => {
        const section = document.getElementById(id);
        return section !== null && section.getBoundingClientRect().top <= line;
      });
      const atEnd =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      setActive(atEnd ? "contact" : (passed.at(-1)?.id ?? null));
    };
    const onScroll = (): void => {
      if (queued === 0) queued = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    const list = listRef.current;
    const line = lineRef.current;
    if (!list || !line) return;
    const place = (): void => {
      const link = list.querySelector<HTMLElement>('[aria-current="true"]');
      line.style.opacity = link ? "1" : "0";
      if (!link) return;
      line.style.width = `${link.offsetWidth}px`;
      line.style.translate = `${link.offsetLeft}px 0`;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => observer.disconnect();
  }, [active]);

  return (
    <header className="fixed inset-x-0 top-0 z-20 flex h-14 items-center justify-between gap-2 bg-ground px-4 sm:px-10 lg:px-16 live:bg-transparent">
      <a
        href="#top"
        data-menu="top"
        aria-label="Abhijeet Palanki, back to top"
        className="group/logo flex min-h-11 min-w-9 items-center"
      >
        <img
          src={logo}
          alt=""
          width={40}
          height={37}
          className="solid-menu:opacity-0 h-8 w-auto transition-[rotate,scale] duration-500 ease-spring group-hover/logo:-rotate-6 group-active/logo:scale-90"
        />
      </a>
      <nav aria-label="Main" className="relative">
        <ul ref={listRef} className="flex items-center gap-1.5 text-[13px] sm:gap-3 sm:text-sm">
          {LINKS.map((link) => (
            <li key={link.id}>
              <a
                href={`#${link.id}`}
                data-menu={link.id}
                aria-current={active === link.id ? "true" : undefined}
                className="menu-link flex min-h-11 items-center px-2 text-stone-300 transition-[color,translate] duration-200 hover:text-white active:translate-y-1 active:text-amber sm:px-3.5 aria-[current=true]:text-white solid-menu:text-stone-100 solid-menu:aria-[current=true]:translate-y-1"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <span
          ref={lineRef}
          aria-hidden="true"
          className="solid-menu:hidden absolute bottom-1.5 left-0 h-0.5 rounded-full bg-amber opacity-0 transition-[translate,width,opacity] duration-500 ease-spring"
        />
      </nav>
    </header>
  );
};

export default Navbar;
