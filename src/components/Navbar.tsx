import logo from "../assets/ap-logo.png";
import { PROJECTS } from "../constants";

const LINKS = [
  { href: `#${PROJECTS[0].id}`, label: "Projects" },
  { href: "#experience", label: "Experience" },
  { href: "#skills", label: "Skills" },
  { href: "#contact", label: "Contact" },
] as const;

const Navbar = () => (
  <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-4 sm:px-10 lg:px-16 lg:py-6">
    <a href="#top" aria-label="Abhijeet Palanki, back to top" className="flex min-h-11 items-center">
      <img src={logo} alt="" width={40} height={37} className="h-9 w-auto" />
    </a>
    <nav aria-label="Main">
      <ul className="flex items-center gap-5 text-sm sm:gap-7">
        {LINKS.map((link, i) => (
          <li key={link.href} className={i % 2 === 0 && i > 0 ? "hidden sm:block" : ""}>
            <a
              href={link.href}
              className="flex min-h-11 items-center text-stone-300 transition-colors hover:text-white active:text-amber"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  </header>
);

export default Navbar;
